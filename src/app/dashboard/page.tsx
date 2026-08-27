import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import ProfileForm from "./ProfileForm";
import { LayoutDashboard, ShoppingBag, MapPin, User, LogOut, PackageCheck } from "lucide-react";

// ترجمه وضعیت‌های دیتابیس به فارسی
const statusMap: Record<string, string> = {
    PENDING: "در انتظار پرداخت",
    PAID: "پرداخت شده",
    PROCESSING: "در حال پردازش",
    SHIPPED: "ارسال شده",
    DELIVERED: "تحویل شده",
    CANCELLED: "لغو شده",
};

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
        redirect("/login");
    }

    // گرفتن کاربر به همراه تمام سفارشاتش از جدید به قدیم
    const dbUser = await db.user.findUnique({
        where: { id: session.user.id },
        include: {
            orders: {
                orderBy: { createdAt: "desc" },

            },
            addresses: true, // اضافه کردن آدرس‌ها به کوئری
        }
    });

    if (!dbUser) {
        redirect("/login");
    }

    const firstLetter = dbUser.name ? dbUser.name.charAt(0) : "ک";

    // محاسبه آمار سفارش‌ها
    const totalOrdersCount = dbUser.orders.length;
    const deliveredOrdersCount = dbUser.orders.filter(order => order.status === "DELIVERED").length;

    return (
        <main className="min-h-screen bg-background pb-12">

            {/* 📱 منوی شیشه‌ای و چسبان مخصوص موبایل */}
            <div className="lg:hidden sticky top-0 z-40 w-full bg-background/70 backdrop-blur-xl border-b border-border/50 py-3 shadow-sm px-4">
                <nav className="flex items-center gap-2 overflow-x-auto hide-scrollbar snap-x">
                    <a href="#overview" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary/10 text-primary font-bold text-sm whitespace-nowrap snap-start border border-primary/20">
                        <LayoutDashboard className="w-4 h-4" />
                        خلاصه وضعیت
                    </a>
                    <a href="/dashboard/orders" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <ShoppingBag className="w-4 h-4" />
                        سفارش‌ها
                    </a>
                    <a href="/dashboard/addresses" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <MapPin className="w-4 h-4" />
                        آدرس‌ها
                    </a>
                    <a href="/dashboard/profile" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <User className="w-4 h-4" />
                        حساب کاربری
                    </a>
                    <Link href="/api/auth/signout?callbackUrl=/" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-destructive/10 text-destructive font-medium text-sm whitespace-nowrap snap-start border border-destructive/20">
                        <LogOut className="w-4 h-4" />
                        خروج
                    </Link>
                </nav>
            </div>

            <div className="container mx-auto px-4 py-6 md:py-12">
                <div className="flex flex-col lg:flex-row gap-8 items-start">

                    {/* 💻 سایدبار دسکتاپ */}
                    <aside className="hidden lg:block w-full lg:w-1/4 bg-card p-6 rounded-3xl border border-border/50 shadow-sm sticky top-28 space-y-2">
                        <div className="flex items-center gap-3 pb-6 mb-4 border-b border-border/50">
                            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary font-black text-lg">
                                {firstLetter}
                            </div>
                            <div>
                                <h2 className="font-bold text-foreground">{dbUser.name || "کاربر عزیز"}</h2>
                                <span className="text-xs text-foreground/50 dir-ltr block mt-1">{dbUser.phoneNumber}</span>
                            </div>
                        </div>

                        <nav className="space-y-1">
                            <a href="#overview" className="flex items-center p-3 rounded-2xl bg-primary/10 text-primary font-bold text-sm transition-colors">
                                <LayoutDashboard className="w-5 h-5 ml-3" />
                                خلاصه وضعیت
                            </a>
                            <a href="/dashboard/orders" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <ShoppingBag className="w-5 h-5 ml-3" />
                                سفارش‌های من
                            </a>
                            <a href="/dashboard/addresses" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <MapPin className="w-5 h-5 ml-3" />
                                آدرس‌های من
                            </a>
                            <a href="/dashboard/profile" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <User className="w-5 h-5 ml-3" />
                                اطلاعات حساب
                            </a>
                        </nav>

                        <div className="pt-4 mt-4 border-t border-border/50">
                            <Link href="/api/auth/signout?callbackUrl=/" className="flex items-center p-3 rounded-2xl text-destructive hover:bg-destructive/10 font-medium text-sm transition-colors">
                                <LogOut className="w-5 h-5 ml-3" />
                                خروج از حساب
                            </Link>
                        </div>
                    </aside>

                    {/* 📄 محتوای اصلی داشبورد */}
                    <div className="w-full lg:w-3/4 space-y-8">

                        {/* بخش آمار */}
                        <div id="overview" className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm">
                            <div className="lg:hidden flex items-center gap-3 mb-6 pb-4 border-b border-border/50">
                                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary font-black text-lg">
                                    {firstLetter}
                                </div>
                                <div>
                                    <h1 className="text-lg font-black text-foreground">{dbUser.name} عزیز، سلام 👋</h1>
                                    <span className="text-xs text-foreground/50 dir-ltr block mt-1">{dbUser.phoneNumber}</span>
                                </div>
                            </div>

                            <h1 className="hidden lg:block text-2xl font-black text-foreground mb-2">سلام، {dbUser.name} عزیز 👋</h1>
                            <p className="hidden lg:block text-sm text-foreground/60 mb-6">به پنل مدیریت حساب کاربری خود در متین خوش آمدید.</p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="bg-background p-4 rounded-2xl border border-border/50 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                        <ShoppingBag className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-foreground/50 block">کل سفارش‌ها</span>
                                        <span className="text-lg font-black text-foreground">{totalOrdersCount} سفارش</span>
                                    </div>
                                </div>
                                <div className="bg-background p-4 rounded-2xl border border-border/50 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center text-accent">
                                        <PackageCheck className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-foreground/50 block">تحویل شده</span>
                                        <span className="text-lg font-black text-foreground">{deliveredOrdersCount} سفارش</span>
                                    </div>
                                </div>
                                <div className="bg-background p-4 rounded-2xl border border-border/50 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center text-secondary">
                                        <MapPin className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-foreground/50 block">وضعیت آدرس</span>
                                        <span className="text-lg font-black text-foreground">
                                            {dbUser.addresses && dbUser.addresses.length > 0 ? "ثبت شده" : "ثبت نشده"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}