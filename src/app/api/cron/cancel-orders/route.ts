import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { expireUnpaidOrders } from "@/lib/order-expiry";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const authHeader = req.headers.get("authorization");
        const cronSecret = process.env.CRON_SECRET;

        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
        }

        const now = new Date();
        const expiredOrders = await expireUnpaidOrders(now);
        await db.authRateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
        await db.otpCode.deleteMany({ where: { expiresAt: { lte: now } } });

        return NextResponse.json({
            success: true,
            message: `${expiredOrders.count} سفارش لغو شد.`
        });

    } catch {
        console.error("Order expiry failed");
        return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
    }
}
