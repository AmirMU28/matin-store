import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkOrderPayment, paymentOrderSelect } from "@/lib/order-payment";
import { paymentHeaders, paymentJson, paymentOrigin, resultCookie } from "@/lib/payment-http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isPaymentAuthority } from "@/lib/zarinpal";

export async function HEAD() {
    return new Response(null, { status: 204, headers: paymentHeaders });
}

export async function GET(request: NextRequest) {
    const origin = paymentOrigin();
    if (!origin) return paymentJson({ error: "نتیجهٔ پرداخت موقتاً در دسترس نیست." }, 503);
    const response = NextResponse.redirect(new URL("/payment/result", origin), { status: 303, headers: paymentHeaders });
    const cookie = { httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax", path: "/payment" } as const;
    response.cookies.set(resultCookie, "", { ...cookie, maxAge: 0 });

    if (request.nextUrl.search.length > 512) return response;
    const authorities = request.nextUrl.searchParams.getAll("Authority");
    const statuses = request.nextUrl.searchParams.getAll("Status");
    if (authorities.length !== 1 || !isPaymentAuthority(authorities[0])
        || statuses.length !== 1 || !["OK", "NOK"].includes(statuses[0])) return response;

    try {
        const order = await db.order.findUnique({
            where: { authority: authorities[0], paymentGateway: "ZARINPAL" }, select: paymentOrderSelect,
        });
        if (!order) return response;
        const user = await getServerSession(authOptions).catch(() => null);
        if (user?.user?.id === order.userId) {
            response.cookies.set(resultCookie, order.id, { ...cookie, maxAge: 60 * 60 });
        }
        if (!order.refId && await consumeRateLimit("payment-return-gateway", 120, 60_000)) {
            await checkOrderPayment(order);
        }
    } catch {
        console.error("Payment return requires reconciliation");
    }
    return response;
}
