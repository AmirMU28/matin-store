import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkoutSchema, prepareCheckout } from "@/lib/checkout-order";
import { db } from "@/lib/db";
import { allowsPaymentMutation, paymentJson, paymentOrigin, readPaymentJson } from "@/lib/payment-http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { gatewayConfig, isPaymentAuthority, paymentsInSandbox, paymentUrl, requestPayment } from "@/lib/zarinpal";

export async function POST(request: Request) {
    const origin = paymentOrigin();
    const sandbox = paymentsInSandbox();
    const gateway = gatewayConfig(sandbox);
    if (!origin || !gateway || (!sandbox && !origin.startsWith("https:"))) {
        return paymentJson({ error: "درگاه پرداخت موقتاً در دسترس نیست." }, 503);
    }
    if (!allowsPaymentMutation(request, origin)) return paymentJson({ error: "درخواست پرداخت معتبر نیست." }, 403);

    try {
        const session = await getServerSession(authOptions);
        const userId = session?.user?.id;
        if (!userId) return paymentJson({ error: "برای ثبت سفارش ابتدا وارد سایت شوید." }, 401);

        const input = checkoutSchema.safeParse(await readPaymentJson(request, 24_576));
        if (!input.success) return paymentJson({ error: "اطلاعات سبد خرید یا نشانی نامعتبر است." }, 400);
        if (!await consumeRateLimit("payment-checkout:" + userId, 12, 10 * 60_000)) {
            return paymentJson({ error: "تعداد درخواست‌ها زیاد است. چند دقیقه دیگر دوباره تلاش کنید." }, 429, 600);
        }

        const prepared = await prepareCheckout(userId, input.data, sandbox);
        if (prepared.kind === "ready" && isPaymentAuthority(prepared.authority)) {
            return paymentJson({ success: true, orderId: prepared.id, paymentUrl: paymentUrl(gateway, prepared.authority) });
        }
        if (prepared.kind === "invalid") return paymentJson({ error: prepared.message }, 409);
        if (prepared.kind === "quote") return paymentJson({ revisedTotal: prepared.total, error: "مبلغ سفارش به‌روز شد. مبلغ جدید را بررسی کنید." }, 409);
        if (prepared.kind === "changed") return paymentJson({ error: "درخواست قبلی با این سبد متفاوت است. دوباره اقدام کنید.", retry: true }, 409);
        if (prepared.kind === "paid") return paymentJson({ error: "این سفارش قبلاً پرداخت شده است. سفارش‌هایتان را بررسی کنید." }, 409);
        if (prepared.kind === "waiting") return paymentJson({ error: "در حال آماده‌سازی پرداخت است. چند لحظه دیگر دوباره تلاش کنید." }, 409, 5);
        if (prepared.kind !== "create") return paymentJson({ error: "مهلت این سفارش پایان یافته است. برای سفارش جدید دوباره اقدام کنید.", retry: true }, 409);

        const claim = { id: prepared.id, paymentRequestedAt: prepared.claim, authority: null };
        if (!await consumeRateLimit("payment-create-gateway", 120, 60_000)) {
            await db.order.updateMany({ where: claim, data: { paymentRequestedAt: null } });
            return paymentJson({ error: "درگاه شلوغ است. یک دقیقهٔ دیگر دوباره تلاش کنید." }, 429, 60);
        }
        const authority = await requestPayment(gateway, prepared.amount, "پرداخت سفارش فروشگاه متین", new URL("/payment/verify", origin).href);
        if (!authority) {
            await db.order.updateMany({ where: claim, data: { paymentRequestedAt: null } });
            return paymentJson({ error: "ارتباط با درگاه کامل نشد. برای ادامهٔ همین سفارش دوباره تلاش کنید." }, 502);
        }

        const now = new Date();
        const saved = await db.order.updateMany({
            where: { ...claim, status: "PENDING", refId: null, paymentExpiresAt: { gt: now } },
            data: { authority, paymentCheckAfter: new Date(+now + 60_000) },
        });
        if (!saved.count) return paymentJson({ error: "این تلاش پرداخت دیگر قابل استفاده نیست. وضعیت سفارش را بررسی کنید.", retry: true }, 409);
        return paymentJson({ success: true, orderId: prepared.id, paymentUrl: paymentUrl(gateway, authority) });
    } catch {
        console.error("Checkout failed");
        return paymentJson({ error: "خطایی در ثبت سفارش رخ داد. دوباره تلاش کنید." }, 500);
    }
}
