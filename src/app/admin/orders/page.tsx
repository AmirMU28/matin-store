export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { ShoppingCart, Clock, CheckCircle2, Truck, PackageCheck, XCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Link from "next/link";
import OrderFilter from "./OrderFilter";

export default async function AdminOrdersPage({
    searchParams
}: {
    searchParams: { filter?: string }
}) {
    const filter = searchParams.filter || "all";

    // 🚀 محاسبه بازه‌های زمانی برای فیلتر دیتابیس
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // ساعت 00:00 امروز
    let dateFilter: any = undefined;

    switch (filter) {
        case "today":
            dateFilter = { gte: today };
            break;
        case "yesterday":
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            dateFilter = { gte: yesterday, lt: today };
            break;
        case "last3days":
            const last3Days = new Date(today);
            last3Days.setDate(last3Days.getDate() - 3);
            dateFilter = { gte: last3Days };
            break;
        case "thisWeek":
            const thisWeek = new Date(today);
            thisWeek.setDate(thisWeek.getDate() - 7);
            dateFilter = { gte: thisWeek };
            break;
        case "lastWeek":
            const lastWeekStart = new Date(today);
            lastWeekStart.setDate(lastWeekStart.getDate() - 14);
            const lastWeekEnd = new Date(today);
            lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);
            dateFilter = { gte: lastWeekStart, lt: lastWeekEnd };
            break;
        case "thisMonth":
            const thisMonth = new Date(today);
            thisMonth.setDate(thisMonth.getDate() - 30);
            dateFilter = { gte: thisMonth };
            break;
        case "last3months":
            const last3Months = new Date(today);
            last3Months.setDate(last3Months.getDate() - 90);
            dateFilter = { gte: last3Months };
            break;
    }

    const orders = await db.order.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        include: {
            user: true,
            items: {
                include: {
                    variant: {
                        include: {
                            product: { include: { images: true } },
                            options: { include: { option: { include: { attribute: true } } } }
                        }
                    }
                }
            }
        },
        orderBy: { createdAt: "desc" }
    });

    async function updateOrderStatus(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const orderId = formData.get("orderId") as string;
        const status = formData.get("status") as any;

        await db.order.update({
            where: { id: orderId },
            data: { status }
        });

        revalidatePath("/admin/orders");
    }

    const statusBadge = (status: string) => {
        switch (status) {
            case "PENDING":
                return <span className="bg-yellow-500/10 text-yellow-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><Clock className="w-3 h-3" /> در انتظار پرداخت</span>;
            case "PAID":
                return <span className="bg-blue-500/10 text-blue-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><CheckCircle2 className="w-3 h-3" /> پرداخت شده</span>;
            case "PROCESSING":
                return <span className="bg-purple-500/10 text-purple-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><PackageCheck className="w-3 h-3" /> در حال پردازش</span>;
            case "SHIPPED":
                return <span className="bg-orange-500/10 text-orange-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><Truck className="w-3 h-3" /> ارسال شده</span>;
            case "DELIVERED":
                return <span className="bg-green-500/10 text-green-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><CheckCircle2 className="w-3 h-3" /> تحویل داده شده</span>;
            case "CANCELLED":
                return <span className="bg-red-500/10 text-red-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><XCircle className="w-3 h-3" /> لغو شده</span>;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto px-4 sm:px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-foreground">مدیریت سفارشات</h1>
                    <p className="text-xs text-foreground/50 mt-1">
                        {orders.length} سفارش در بازه زمانی انتخاب شده
                    </p>
                </div>

                {/* 🚀 فیلتر زمانی اضافه شد */}
                <OrderFilter />
            </div>

            <div className="space-y-4">
                {orders.map((order) => (
                    <div key={order.id} className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-4 transition-all hover:border-primary/30">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border/50">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-black text-sm text-foreground">سفارش #{order.orderNumber}</span>
                                    {statusBadge(order.status)}
                                </div>
                                <div className="flex flex-col gap-1 text-xs text-foreground/50 mt-2">
                                    <p>
                                        مشتری: <strong className="text-foreground">{order.user.name || order.user.phoneNumber}</strong> |
                                        مبلغ کل: <strong className="text-primary">{order.totalAmount.toLocaleString("fa-IR")} تومان</strong>
                                    </p>
                                    <p className="text-foreground/40 mt-1">
                                        ثبت: {new Date(order.createdAt).toLocaleDateString("fa-IR")} ساعت {new Date(order.createdAt).toLocaleTimeString("fa-IR", { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    {order.refId && (
                                        <p className="bg-secondary/10 w-fit px-2 py-1 rounded-md text-foreground/70 mt-1">
                                            رسید بانکی: <strong className="text-primary font-mono">{order.refId}</strong>
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <form action={updateOrderStatus} className="flex items-center gap-2">
                                    <input type="hidden" name="orderId" value={order.id} />
                                    <select
                                        name="status"
                                        defaultValue={order.status}
                                        className="bg-background border border-border/50 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-primary"
                                    >
                                        <option value="PENDING">در انتظار پرداخت</option>
                                        <option value="PAID">پرداخت شده</option>
                                        <option value="PROCESSING">در حال پردازش</option>
                                        <option value="SHIPPED">ارسال شده</option>
                                        <option value="DELIVERED">تحویل داده شده</option>
                                        <option value="CANCELLED">لغو شده</option>
                                    </select>
                                    <Button type="submit" size="sm" className="rounded-xl h-9 text-xs font-bold">
                                        بروزرسانی
                                    </Button>
                                </form>

                                <Link href={`/admin/orders/${order.id}`}>
                                    <Button variant="outline" size="sm" className="rounded-xl h-9 text-xs font-bold flex items-center gap-1 border-primary/20 text-primary hover:bg-primary/5">
                                        <Eye className="w-3.5 h-3.5" /> جزئیات
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        <div className="text-xs text-foreground/70 bg-background p-3 rounded-2xl border border-border/30">
                            <strong>آدرس تحویل:</strong> {order.shippingAddress || "آدرسی ثبت نشده است"}
                        </div>

                        <div className="space-y-2 pt-2">
                            <p className="text-xs font-bold text-foreground/60">محصولات:</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {order.items.map((item) => {
                                    const img = item.variant.product.images[0]?.url || "/images/matin-logo.png";
                                    return (
                                        <div key={item.id} className="flex items-center gap-3 bg-background p-3 rounded-2xl border border-border/50">
                                            <div className="w-12 h-12 rounded-xl bg-secondary/10 overflow-hidden shrink-0 border border-border/50">
                                                <img src={img} alt={item.variant.product.name} className="w-full h-full object-cover" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-xs text-foreground truncate">{item.variant.product.name}</h4>
                                                <div className="flex flex-wrap items-center gap-1 text-[10px] text-foreground/60 mt-0.5">
                                                    {item.variant.options.map(vo => (
                                                        <span key={vo.optionId} className="bg-primary/5 text-primary px-1.5 py-0.5 rounded">
                                                            {vo.option.attribute.name}: {vo.option.value}
                                                        </span>
                                                    ))}
                                                    <span className="bg-secondary/20 px-1.5 py-0.5 rounded">× {item.quantity}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ))}

                {orders.length === 0 && (
                    <div className="bg-card p-12 rounded-3xl border border-dashed border-border/80 text-center space-y-3">
                        <ShoppingCart className="w-12 h-12 text-foreground/20 mx-auto" />
                        <p className="text-sm font-bold text-foreground/60">سفارشی در این بازه زمانی یافت نشد.</p>
                    </div>
                )}
            </div>
        </div>
    );
}