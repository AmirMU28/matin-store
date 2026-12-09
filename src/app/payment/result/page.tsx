import Link from "next/link";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkoutDeadline } from "@/lib/checkout-order";
import { resultCookie } from "@/lib/payment-http";
import { refreshPayment } from "../actions";
import ClearPurchasedCart from "./clear-purchased-cart";

export default async function PaymentResult() {
    const userId = (await getServerSession(authOptions))?.user?.id;
    const orderId = (await cookies()).get(resultCookie)?.value;
    const order = userId && orderId && /^[A-Za-z0-9_-]{1,128}$/.test(orderId) ? await db.order.findUnique({
        where: { id: orderId, userId, paymentGateway: "ZARINPAL" },
        select: { id: true, orderNumber: true, refId: true, status: true, inventoryReviewRequired: true,
            createdAt: true, paymentExpiresAt: true, authority: true },
    }) : null;
    const expired = order && checkoutDeadline(order) <= new Date();
    const title = order?.refId ? "پرداخت تأیید شد"
        : order?.status === "CANCELLED" ? "سفارش لغو شده است"
        : expired ? "مهلت پرداخت پایان یافته"
        : order ? "پرداخت در حال بررسی است" : "پیگیری نتیجهٔ پرداخت";
    const description = order?.refId
        ? order.inventoryReviewRequired ? "پرداخت ثبت شد. پشتیبانی وضعیت تأمین کالا را با شما هماهنگ می‌کند." : "می‌توانید مراحل ارسال را از حساب کاربری دنبال کنید."
        : order ? "اگر مبلغ از حسابتان کم شده، وضعیت را بررسی کنید. تأیید درگاه ممکن است با کمی تأخیر ثبت شود."
        : "برای مشاهدهٔ نتیجه و شمارهٔ پیگیری به سفارش‌ها در حساب کاربری بروید.";

    return (
        <main className="mx-auto max-w-lg px-4 py-12">
            <div className="space-y-5 rounded-3xl border border-border bg-card p-6 text-start shadow-sm sm:p-8">
                <h1 className="text-2xl font-black">{title}</h1>
                <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                {order?.refId && <ClearPurchasedCart orderId={order.id} />}
                {order?.refId && <dl className="space-y-3 rounded-2xl bg-muted/60 p-4 text-sm">
                    <div className="space-y-1"><dt>شماره سفارش</dt><dd dir="ltr" className="break-all text-start font-mono font-bold">{order.orderNumber}</dd></div>
                    <div className="space-y-1"><dt>شماره پیگیری بانکی</dt><dd dir="ltr" className="font-mono font-bold">{order.refId}</dd></div>
                </dl>}
                <div className="flex flex-wrap gap-3">
                    {order?.authority && !order.refId && <form action={refreshPayment.bind(null, order.id)}>
                        <button className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">بررسی دوبارهٔ پرداخت</button>
                    </form>}
                    <Link className="rounded-xl border border-border px-4 py-3 text-sm font-bold"
                        href={order ? "/dashboard/orders/" + order.id : userId ? "/dashboard/orders" : "/login"}>
                        {order ? "مشاهدهٔ سفارش" : userId ? "سفارش‌های من" : "ورود به حساب"}
                    </Link>
                </div>
            </div>
        </main>
    );
}
