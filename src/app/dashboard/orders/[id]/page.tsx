import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkoutDeadline } from "@/lib/checkout-order";
import { gatewayConfig, isPaymentAuthority, paymentUrl } from "@/lib/zarinpal";
import { cancelPendingPayment, refreshPayment } from "@/app/payment/actions";
import Link from "next/link";
import { ArrowRight, Package, PhoneCall, Clock, CheckCircle2, XCircle, type LucideIcon } from "lucide-react";

export default async function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) redirect("/");

    const { id } = await params;

    const order = await db.order.findUnique({
        where: { id, userId: session.user.id },
        include: {
            items: {
                include: { variant: { include: { product: true, options: { include: { option: { include: { attribute: true } } } } } } }
            }
        }
    });

    if (!order) redirect("/dashboard/orders");

    // استایل وضعیت سفارش (آپدیت شده با PROCESSING و رفع ارور تایپ‌اسکریپت)
    const statusConfig: Record<string, { text: string; color: string; bg: string; icon: LucideIcon }> = {
        PENDING: { text: "در انتظار پرداخت", color: "text-yellow-600", bg: "bg-yellow-500/10", icon: Clock },
        PAID: { text: "پرداخت شده", color: "text-blue-600", bg: "bg-blue-500/10", icon: CheckCircle2 },
        PROCESSING: { text: "در حال آماده‌سازی", color: "text-indigo-600", bg: "bg-indigo-500/10", icon: Package }, // 🔥 این خط جا مانده بود!
        SHIPPED: { text: "ارسال شده", color: "text-purple-600", bg: "bg-purple-500/10", icon: Package },
        DELIVERED: { text: "تحویل داده شده", color: "text-green-600", bg: "bg-green-500/10", icon: CheckCircle2 },
        CANCELLED: { text: "لغو شده", color: "text-red-500", bg: "bg-red-500/10", icon: XCircle },
    };

    // اگر به هر دلیلی وضعیتی بود که در لیست بالا نبود، سیستم کرش نکند و یک وضعیت پیش‌فرض نشان دهد
    const expired = order.status === "PENDING" && checkoutDeadline(order) <= new Date();
    const currentStatus = expired ? statusConfig.CANCELLED : statusConfig[order.status] || statusConfig.PENDING;
    const StatusIcon = currentStatus.icon;
    const pendingPayment = !order.refId && order.paymentGateway === "ZARINPAL" && isPaymentAuthority(order.authority);
    const canContinue = pendingPayment && order.status === "PENDING" && !expired;
    const gateway = canContinue ? gatewayConfig(order.paymentSandbox) : null;
    const payLink = gateway && order.authority ? paymentUrl(gateway, order.authority) : null;

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-2xl font-black text-foreground">جزئیات سفارش</h1>
                <Link href="/dashboard/orders" className="flex items-center gap-2 text-sm font-bold text-foreground/60 hover:text-primary">
                    <ArrowRight className="w-4 h-4" /> بازگشت
                </Link>
            </div>

            <div className="bg-card border border-border/50 rounded-3xl p-6 shadow-sm space-y-6">
                {/* هدر سفارش */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-6">
                    <div>
                        <p className="text-sm text-foreground/50 mb-1">کد پیگیری سفارش:</p>
                        <p className="text-lg font-mono font-black">{order.orderNumber}</p>
                    </div>
                    <div className="text-left">
                        <p className="text-sm text-foreground/50 mb-1">تاریخ ثبت:</p>
                        <p className="font-bold">{new Date(order.createdAt).toLocaleDateString("fa-IR")}</p>
                    </div>
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm ${currentStatus.bg} ${currentStatus.color}`}>
                        <StatusIcon className="w-5 h-5" />
                        {expired ? "مهلت پرداخت پایان یافته" : currentStatus.text}
                    </div>
                </div>

                {order.inventoryReviewRequired && <p className="rounded-xl bg-amber-500/10 p-3 text-sm">
                    پرداخت شما ثبت شده است و فروشگاه در حال بررسی امکان تأمین سفارش است.
                </p>}
                {order.paymentGateway === "ZARINPAL" && !order.refId && (pendingPayment || order.status === "PENDING") && <div className="flex flex-wrap gap-3">
                    {payLink && <a className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" href={payLink}>ادامهٔ پرداخت</a>}
                    {pendingPayment && <form action={refreshPayment.bind(null, order.id)}>
                        <button className="rounded-xl border border-border px-4 py-2 text-sm font-bold">بررسی نتیجهٔ پرداخت</button>
                    </form>}
                    {order.status === "PENDING" && !expired && <form action={cancelPendingPayment.bind(null, order.id)}>
                        <button className="rounded-xl border border-border px-4 py-2 text-sm font-bold">لغو سفارش پرداخت‌نشده</button>
                    </form>}
                </div>}

                {/* لیست اقلام */}
                <div className="space-y-4">
                    <h2 className="font-bold text-lg">اقلام سفارش</h2>
                    {order.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-4 bg-background p-4 rounded-2xl border border-border/50">
                            <div className="flex-1">
                                <h3 className="font-bold text-sm md:text-base">{item.variant.product.name}</h3>
                                <p className="text-xs text-foreground/50 mt-1">
                                    تعداد: {item.quantity} عدد | قیمت واحد: {item.priceAtSale.toLocaleString("fa-IR")} تومان
                                </p>
                            </div>
                            <div className="text-left font-black text-primary">
                                {(item.priceAtSale * item.quantity).toLocaleString("fa-IR")} <span className="text-xs font-normal">تومان</span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* مبالغ و آدرس */}
                <div className="grid md:grid-cols-2 gap-6 pt-6 border-t border-border/50">
                    <div className="space-y-2 text-sm leading-relaxed">
                        <p className="font-bold text-foreground/70 mb-2">آدرس ارسال:</p>
                        <p>{order.shippingAddress}</p>
                    </div>
                    <div className="bg-secondary/10 p-4 rounded-2xl space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-foreground/70">{order.refId ? "مبلغ پرداخت‌شده" : "مبلغ سفارش"}</span>
                            <span className="font-black text-lg text-primary">{order.totalAmount.toLocaleString("fa-IR")} تومان</span>
                        </div>
                        {order.refId && (
                            <div className="flex justify-between border-t border-border/50 pt-2">
                                <span className="text-foreground/70">شماره رسید بانکی:</span>
                                <span className="font-mono font-bold">{order.refId}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 🔥 پیام پشتیبانی اختصاصی */}
            <div className="mt-8 bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center shrink-0">
                        <PhoneCall className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-blue-600 mb-1">نیاز به ویرایش یا لغو سفارش دارید؟</h3>
                        <p className="text-xs text-blue-600/80 leading-relaxed">
                            برای هرگونه تغییر در سفارش، انصراف از خرید یا پیگیری ارسال، لطفاً کد سفارش خود ({order.orderNumber}) را به واحد پشتیبانی اعلام کنید.
                        </p>
                    </div>
                </div>
                <div className="text-left shrink-0">
                    <a href="https://rubika.ir/@kalayekhab_matin1" className="font-black text-xl text-blue-600 dir-ltr">پیام در روبیکا</a>
                    <p className="font-black text-xl text-blue-600 dir-ltr mt-1">09217002464</p>
                </div>
            </div>
        </div>
    );
}
