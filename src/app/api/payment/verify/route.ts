import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkOrderPayment, paymentOrderSelect } from "@/lib/order-payment";
import { allowsPaymentMutation, paymentJson, paymentOrigin, readPaymentJson } from "@/lib/payment-http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isPaymentAuthority } from "@/lib/zarinpal";

const previousRequest = z.object({ authority: z.string().refine(isPaymentAuthority), status: z.enum(["OK", "NOK"]) });

export async function POST(request: Request) {
    const origin = paymentOrigin();
    if (!origin || !allowsPaymentMutation(request, origin)) return paymentJson({ error: "درخواست نامعتبر است." }, 403);
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return paymentJson({ error: "ابتدا وارد حساب شوید." }, 401);
    const input = previousRequest.safeParse(await readPaymentJson(request, 1024));
    if (!input.success) return paymentJson({ error: "درخواست نامعتبر است." }, 400);
    if (!await consumeRateLimit("payment-status:" + session.user.id, 12, 60_000)) {
        return paymentJson({ error: "کمی بعد دوباره بررسی کنید." }, 429, 60);
    }

    const order = await db.order.findFirst({
        where: { authority: input.data.authority, userId: session.user.id, paymentGateway: "ZARINPAL" },
        select: paymentOrderSelect,
    });
    if (!order) return paymentJson({ error: "وضعیت این پرداخت در حساب شما در دسترس نیست." }, 404);
    await checkOrderPayment(order).catch(() => console.error("Payment verification failed"));
    const receipt = await db.order.findUnique({ where: { id: order.id }, select: { refId: true, orderNumber: true } });
    return receipt?.refId
        ? paymentJson({ success: true, ...receipt })
        : paymentJson({ success: false, error: "تأیید پرداخت هنوز ثبت نشده است. وضعیت سفارش را دوباره بررسی کنید." }, 202);
}
