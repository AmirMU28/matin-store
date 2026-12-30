import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import { ShoppingBag, Clock, CheckCircle2, Package, XCircle, ArrowLeft, SearchX, type LucideIcon } from "lucide-react";
import { checkoutDeadline } from "@/lib/checkout-order";

export default async function OrdersListPage() {
    // ۱. دریافت اطلاعات کاربر لاگین شده
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) redirect("/");

    // ۲. استخراج تمام سفارش‌های این کاربر از دیتابیس (از جدید به قدیم)
    const dbUser = await db.user.findUnique({
        where: { id: session.user.id },
        select: { orders: {
            orderBy: { createdAt: "desc" },
            select: { id: true, orderNumber: true, createdAt: true, totalAmount: true, status: true, paymentExpiresAt: true },
        } },
    });
    if (!dbUser) redirect("/login");
    const { orders } = dbUser;
    const now = new Date();

    // استایل وضعیت‌ها دقیقاً مثل صفحه جزئیات
    const statusConfig: Record<string, { text: string; color: string; bg: string; icon: LucideIcon }> = {
        PENDING: { text: "در انتظار پرداخت", color: "text-yellow-600", bg: "bg-yellow-500/10", icon: Clock },
        PAID: { text: "پرداخت شده", color: "text-blue-600", bg: "bg-blue-500/10", icon: CheckCircle2 },
        PROCESSING: { text: "در حال آماده‌سازی", color: "text-indigo-600", bg: "bg-indigo-500/10", icon: Package },
        SHIPPED: { text: "ارسال شده", color: "text-purple-600", bg: "bg-purple-500/10", icon: Package },
        DELIVERED: { text: "تحویل داده شده", color: "text-green-600", bg: "bg-green-500/10", icon: CheckCircle2 },
        CANCELLED: { text: "لغو شده", color: "text-red-500", bg: "bg-red-500/10", icon: XCircle },
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">

            <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl font-black text-foreground">سفارش‌های من</h1>
                    <p className="text-sm text-foreground/50 mt-1">تاریخچه تمام خریدهای شما از فروشگاه</p>
                </div>
            </div>

            {orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-card border border-dashed border-border/80 rounded-3xl text-center">
                    <div className="w-16 h-16 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mb-4">
                        <SearchX className="w-8 h-8" />
                    </div>
                    <p className="font-bold text-foreground">هنوز هیچ سفارشی ثبت نکرده‌اید.</p>
                    <Link href="/products" className="mt-4 text-sm font-bold text-primary hover:underline">
                        شروع خرید از فروشگاه
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4">
                    {orders.map((order) => {
                        const expired = order.status === "PENDING" && checkoutDeadline(order) <= now;
                        const currentStatus = expired ? statusConfig.CANCELLED : statusConfig[order.status] || statusConfig.PENDING;
                        const StatusIcon = currentStatus.icon;

                        return (
                            <Link
                                href={`/dashboard/orders/${order.id}`}
                                key={order.id}
                                className="group bg-card border border-border/50 rounded-2xl p-4 sm:p-6 hover:shadow-md hover:border-primary/30 transition-transform duration-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                            >
                                <div className="space-y-3 flex-1 w-full">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-foreground/50">کد سفارش:</span>
                                            <span className="font-mono font-black text-sm">{order.orderNumber}</span>
                                        </div>
                                        <div className="text-xs text-foreground/50">
                                            {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/50 pt-3">
                                        <div className="flex flex-col">
                                            <span className="text-xs text-foreground/50 mb-0.5">مبلغ کل</span>
                                            <span className="font-black text-primary">
                                                {order.totalAmount.toLocaleString("fa-IR")} <span className="text-xs font-normal">تومان</span>
                                            </span>
                                        </div>

                                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-xs ${currentStatus.bg} ${currentStatus.color}`}>
                                            <StatusIcon className="w-4 h-4" />
                                            {expired ? "مهلت پرداخت پایان یافته" : currentStatus.text}
                                        </div>
                                    </div>
                                </div>

                                <div className="hidden sm:flex shrink-0 w-10 h-10 rounded-full bg-secondary/10 text-secondary items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                    <ArrowLeft className="w-5 h-5" />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}

        </div>
    );
}
