import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { Package, ShoppingCart, Users, DollarSign, TrendingUp, Award } from "lucide-react";
import SalesChart from "@/components/admin/SalesChart";

export default async function AdminDashboardPage() {
    const session = await getServerSession(authOptions);

    // گرفتن آمار کلی
    const productsCount = await db.product.count();
    const ordersCount = await db.order.count();
    const usersCount = await db.user.count();

    // 🔥 فقط سفارشاتی که پولشان داده شده را برای محاسبه درآمد می‌گیریم
    const validOrders = await db.order.findMany({
        where: {
            status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] }
        },
        select: { totalAmount: true, status: true, createdAt: true }
    });

    // 🔥 محاسبه درآمد واقعی
    const totalRevenue = validOrders.reduce((sum, order) => sum + order.totalAmount, 0);

    // گرفتن ۵ محصول پرفروش بر اساس تعداد فروش در OrderItem
    // (اگر سفارشی ثبت نشده باشد، به صورت خودکار یک آرایه خالی برمی‌گرداند بدون اینکه ارور بدهد)
    const topOrderItems = await db.orderItem.groupBy({
        by: ['variantId'],
        _sum: {
            quantity: true,
        },
        orderBy: {
            _sum: {
                quantity: 'desc',
            },
        },
        take: 5,
    });

    // پیدا کردن اطلاعات کامل محصولاتِ پرفروش
    const topProducts = [];
    for (const item of topOrderItems) {
        const variant = await db.variant.findUnique({
            where: { id: item.variantId },
            include: { product: { include: { images: true } } }
        });
        if (variant?.product) {
            topProducts.push({
                ...variant.product,
                totalSold: item._sum.quantity || 0,
                mainImage: variant.product.images[0]?.url || "/images/matin-logo.png"
            });
        }
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-black text-foreground">داشبورد مدیریت</h1>
                <p className="text-sm text-foreground/60 mt-1">خوش آمدید، {session?.user?.name || "مدیر عزیز"}. وضعیت کلی فروشگاه را در یک نگاه بررسی کنید.</p>
            </div>

            {/* کارت‌های آماری سریع */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card p-6 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                        <DollarSign className="w-6 h-6" />
                    </div>
                    <div>
                        <span className="text-xs text-foreground/50 block">مجموع فروش کل</span>
                        <span className="text-lg font-black text-foreground">{totalRevenue.toLocaleString("fa-IR")} <span className="text-xs font-normal">تومان</span></span>
                    </div>
                </div>

                <div className="bg-card p-6 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center text-secondary">
                        <ShoppingCart className="w-6 h-6" />
                    </div>
                    <div>
                        <span className="text-xs text-foreground/50 block">کل سفارشات</span>
                        <span className="text-lg font-black text-foreground">{ordersCount.toLocaleString("fa-IR")} سفارش</span>
                    </div>
                </div>

                <div className="bg-card p-6 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center text-accent">
                        <Package className="w-6 h-6" />
                    </div>
                    <div>
                        <span className="text-xs text-foreground/50 block">محصولات فروشگاه</span>
                        <span className="text-lg font-black text-foreground">{productsCount.toLocaleString("fa-IR")} محصول</span>
                    </div>
                </div>

                <div className="bg-card p-6 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-500">
                        <Users className="w-6 h-6" />
                    </div>
                    <div>
                        <span className="text-xs text-foreground/50 block">کاربران ثبت‌نامی</span>
                        <span className="text-lg font-black text-foreground">{usersCount.toLocaleString("fa-IR")} نفر</span>
                    </div>
                </div>
            </div>

            {/* بخش نمودار و محصولات پرفروش (Grid دو قسمتی) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* نمودار شماتیک روند فروش (سمت راست - ۲ ستون) */}
                <div className="lg:col-span-2 bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-primary" />
                            <h2 className="text-lg font-black text-foreground">روند فروشگاه</h2>
                        </div>
                        <span className="text-xs bg-secondary/10 text-secondary font-bold px-3 py-1 rounded-full">
                            وضعیت زنده
                        </span>
                    </div>

                    {/* کادر مدرن برای نمایش نمودار یا حالت خالی */}
                    {/* نمودار روند فروش */}
                    <div className="lg:col-span-2 bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-primary" />
                                <h2 className="text-lg font-black text-foreground">روند فروشگاه</h2>
                            </div>
                            <span className="text-xs bg-secondary/10 text-secondary font-bold px-3 py-1 rounded-full">
                                وضعیت زنده
                            </span>
                        </div>

                        {/* جایگزینی کادر خالی با کامپوننت نمودار و ارسال سفارشات به آن */}
                        <SalesChart orders={validOrders} />
                    </div>
                </div>

                {/* ۵ محصول پرفروش (سمت چپ - ۱ ستون) */}
                <div className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">
                    <div className="flex items-center gap-2 pb-4 border-b border-border/50">
                        <Award className="w-5 h-5 text-accent" />
                        <h2 className="text-lg font-black text-foreground">محصولات پرفروش</h2>
                    </div>

                    {topProducts.length === 0 ? (
                        <div className="bg-background p-6 rounded-2xl border border-dashed border-border/80 text-center">
                            <Package className="w-8 h-8 text-foreground/20 mx-auto mb-2" />
                            <p className="text-xs text-foreground/50 font-medium">هنوز فروشی ثبت نشده است.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {topProducts.map((product, index) => (
                                <div key={`${product.id}-${index}`} className="flex items-center gap-4 bg-background p-3 rounded-2xl border border-border/50">
                                    <span className="text-xs font-black text-foreground/40 w-4">{index + 1}</span>
                                    <div className="w-12 h-12 rounded-xl bg-secondary/5 overflow-hidden shrink-0 border border-border/50">
                                        <img src={product.mainImage} alt={product.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-bold text-xs text-foreground truncate">{product.name}</h3>
                                        <span className="text-[10px] text-foreground/50">{product.totalSold} فروش</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}