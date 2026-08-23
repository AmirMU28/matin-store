import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { ArrowRight, Package, Clock, CheckCircle2, XCircle, User, Phone, MapPin, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function AdminOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") redirect("/");

    const { id } = await params;

    // 🔥 کوئری حرفه‌ای: هم اطلاعات کاربر را می‌گیریم، هم محصولات و هم عکس‌ها
    const order = await db.order.findUnique({
        where: { id },
        include: {
            user: true, // گرفتن اطلاعات کامل خریدار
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
        }
    });

    if (!order) redirect("/admin/orders");

    // 🔥 سرور اکشنِ درون‌خطی: ادمین مستقیماً از همین صفحه می‌تواند وضعیت را آپدیت کند
    async function updateStatusFromDetails(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") throw new Error("دسترسی غیرمجاز!");

        const status = formData.get("status") as any;
        await db.order.update({
            where: { id },
            data: { status }
        });

        revalidatePath(`/admin/orders/${id}`);
        revalidatePath(`/admin/orders`);
    }

    const statusConfig: Record<string, { text: string; color: string; bg: string; icon: any }> = {
        PENDING: { text: "در انتظار پرداخت", color: "text-yellow-600", bg: "bg-yellow-500/10", icon: Clock },
        PAID: { text: "پرداخت شده", color: "text-blue-600", bg: "bg-blue-500/10", icon: CheckCircle2 },
        PROCESSING: { text: "در حال آماده‌سازی", color: "text-indigo-600", bg: "bg-indigo-500/10", icon: Package },
        SHIPPED: { text: "ارسال شده", color: "text-purple-600", bg: "bg-purple-500/10", icon: Package },
        DELIVERED: { text: "تحویل داده شده", color: "text-green-600", bg: "bg-green-500/10", icon: CheckCircle2 },
        CANCELLED: { text: "لغو شده", color: "text-red-500", bg: "bg-red-500/10", icon: XCircle },
    };

    const currentStatus = statusConfig[order.status] || statusConfig["PENDING"];
    const StatusIcon = currentStatus.icon;

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-foreground">پرونده سفارش #{order.orderNumber}</h1>
                    <p className="text-xs text-foreground/50 mt-1">جزئیات کامل پرداخت، مشتری و اقلام ارسالی</p>
                </div>
                <Link href="/admin/orders" className="flex items-center gap-2 text-sm font-bold text-foreground/60 hover:text-primary transition-colors">
                    <ArrowRight className="w-4 h-4" /> بازگشت به لیست
                </Link>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* ستون راست: اطلاعات مشتری و وضعیت */}
                <div className="lg:col-span-1 space-y-6">
                    {/* کارت تغییر وضعیت */}
                    <div className="bg-card border border-border/50 rounded-3xl p-5 shadow-sm space-y-4">
                        <div className={`flex items-center gap-2 px-4 py-3 rounded-2xl font-bold text-sm justify-center ${currentStatus.bg} ${currentStatus.color}`}>
                            <StatusIcon className="w-5 h-5" />
                            {currentStatus.text}
                        </div>

                        <form action={updateStatusFromDetails} className="space-y-3 pt-2 border-t border-border/50">
                            <label className="text-xs font-bold text-foreground/70">تغییر وضعیت سفارش:</label>
                            <select
                                name="status"
                                defaultValue={order.status}
                                className="w-full bg-background border border-border/50 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-primary"
                            >
                                <option value="PENDING">در انتظار پرداخت</option>
                                <option value="PAID">پرداخت شده</option>
                                <option value="PROCESSING">در حال پردازش / بسته‌بندی</option>
                                <option value="SHIPPED">تحویل پست / ارسال شده</option>
                                <option value="DELIVERED">تحویل داده شده</option>
                                <option value="CANCELLED">لغو شده</option>
                            </select>
                            <Button type="submit" className="w-full rounded-xl font-bold">
                                اعمال تغییرات
                            </Button>
                        </form>
                    </div>

                    {/* کارت اطلاعات مشتری */}
                    <div className="bg-card border border-border/50 rounded-3xl p-5 shadow-sm space-y-4">
                        <h3 className="font-bold text-sm border-b border-border/50 pb-3 flex items-center gap-2">
                            <User className="w-4 h-4 text-primary" /> اطلاعات خریدار
                        </h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-foreground/50">نام کاربر:</span>
                                <span className="font-bold">{order.user.name || "ثبت نشده"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-foreground/50">شماره موبایل (حساب):</span>
                                <span className="font-mono font-bold text-primary">{order.user.phoneNumber}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-foreground/50">تاریخ ثبت:</span>
                                <span className="font-bold text-xs">{new Date(order.createdAt).toLocaleString("fa-IR")}</span>
                            </div>
                        </div>

                        <h3 className="font-bold text-sm border-b border-border/50 pb-3 pt-4 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-primary" /> اطلاعات ارسال
                        </h3>
                        <p className="text-xs leading-loose text-foreground/80 bg-secondary/10 p-3 rounded-xl border border-border/30">
                            {order.shippingAddress}
                        </p>
                    </div>
                </div>

                {/* ستون چپ: لیست محصولات و مالی */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-card border border-border/50 rounded-3xl p-6 shadow-sm">
                        <h2 className="font-black text-lg mb-4 flex items-center gap-2">
                            <Package className="w-5 h-5 text-primary" /> اقلام خریداری شده
                        </h2>

                        <div className="space-y-4">
                            {order.items.map((item) => {
                                const img = item.variant.product.images[0]?.url || "/images/matin-logo.png";
                                return (
                                    <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-4 bg-background p-4 rounded-2xl border border-border/50">
                                        <div className="w-16 h-16 rounded-xl bg-secondary/10 overflow-hidden shrink-0 border border-border/50">
                                            <img src={img} alt={item.variant.product.name} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <h3 className="font-bold text-sm md:text-base">{item.variant.product.name}</h3>
                                            <div className="flex flex-wrap items-center gap-2 text-xs mt-2">
                                                {item.variant.options.map(vo => (
                                                    <span key={vo.optionId} className="bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-md">
                                                        {vo.option.attribute.name}: {vo.option.value}
                                                    </span>
                                                ))}
                                                <span className="bg-secondary/20 font-bold text-foreground/70 px-2 py-0.5 rounded-md">
                                                    SKU: {item.variant.sku}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-left bg-secondary/5 p-3 rounded-xl min-w-[120px]">
                                            <p className="text-xs text-foreground/60 mb-1">تعداد: {item.quantity} عدد</p>
                                            <p className="font-black text-primary">
                                                {(item.priceAtSale * item.quantity).toLocaleString("fa-IR")} <span className="text-[10px] text-foreground/50">تومان</span>
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* اطلاعات مالی */}
                    <div className="bg-card border border-border/50 rounded-3xl p-6 shadow-sm space-y-4">
                        <h2 className="font-black text-lg border-b border-border/50 pb-3 flex items-center gap-2">
                            <ReceiptText className="w-5 h-5 text-primary" /> اطلاعات مالی
                        </h2>
                        <div className="grid sm:grid-cols-2 gap-4">
                            <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-2xl text-center">
                                <p className="text-xs text-green-600/70 font-bold mb-1">مبلغ نهایی پرداخت شده</p>
                                <p className="text-xl font-black text-green-600">{order.totalAmount.toLocaleString("fa-IR")} تومان</p>
                            </div>
                            <div className="bg-secondary/10 border border-border/50 p-4 rounded-2xl text-center flex flex-col justify-center">
                                <p className="text-xs text-foreground/60 font-bold mb-1">شماره رسید بانکی (RefID)</p>
                                <p className="text-lg font-mono font-black text-foreground">
                                    {order.refId ? order.refId : <span className="text-red-500/70 text-sm">عدم پرداخت / نامشخص</span>}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}