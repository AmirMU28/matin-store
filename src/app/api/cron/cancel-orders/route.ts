import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import { reconcileDuePayments } from "@/lib/order-payment";
import { paymentJson } from "@/lib/payment-http";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const authHeader = req.headers.get("authorization") ?? "";
        const cronSecret = process.env.CRON_SECRET;
        const digest = (value: string) => createHash("sha256").update(value).digest();

        if (!cronSecret || authHeader.length > 1024 || !timingSafeEqual(digest(authHeader), digest("Bearer " + cronSecret))) {
            return paymentJson({ error: "دسترسی غیرمجاز" }, 401);
        }
        if (!await consumeRateLimit("payment-maintenance", 10, 60_000)) {
            return paymentJson({ error: "زمان‌بندی بیش از حد فراخوانی شده است." }, 429, 60);
        }

        const now = new Date();
        const expiredOrders = await expireUnpaidOrders(now);
        await db.authRateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
        await db.otpCode.deleteMany({ where: { expiresAt: { lte: now } } });

        const reconciliation = await reconcileDuePayments(now);
        if (reconciliation.errors) console.error("Payment reconciliation deferred:", reconciliation.errors);
        return paymentJson({ success: true, expired: expiredOrders.count, ...reconciliation });

    } catch {
        console.error("Payment maintenance failed");
        return paymentJson({ error: "خطای داخلی سرور" }, 500);
    }
}
