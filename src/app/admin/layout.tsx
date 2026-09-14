import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Tags, Package, ShoppingCart, FileText, ArrowRight, MessageSquare } from "lucide-react";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== "ADMIN") {
        redirect("/");
    }

    return (
        <div className="min-h-screen bg-background pb-12">

            {/* نوار شیشه‌ای و چسبان مخصوص موبایل */}
            <div className="lg:hidden sticky top-0 z-40 w-full bg-background/70 backdrop-blur-xl border-b border-border/50 py-3 shadow-sm px-4">
                <nav className="flex items-center gap-2 overflow-x-auto hide-scrollbar snap-x">
                    <Link href="/admin" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary/10 text-primary font-bold text-sm whitespace-nowrap snap-start border border-primary/20">
                        <LayoutDashboard className="w-4 h-4" />
                        داشبورد
                    </Link>
                    <Link href="/admin/categories" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <Tags className="w-4 h-4" />
                        دسته‌بندی
                    </Link>
                    <Link href="/admin/attributes" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <Tags className="w-4 h-4" />
                        ویژگی ها
                    </Link>
                    <Link href="/admin/products" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <Package className="w-4 h-4" />
                        محصولات
                    </Link>
                    <Link href="/admin/orders" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <ShoppingCart className="w-4 h-4" />
                        سفارشات
                    </Link>
                    <Link href="/admin/articles" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <FileText className="w-4 h-4" />
                        مقالات وبلاگ
                    </Link>
                    <Link href="/admin/reviews" className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/60 text-foreground/80 hover:bg-secondary/20 font-medium text-sm whitespace-nowrap snap-start border border-border/50 shadow-sm">
                        <MessageSquare className="w-4 h-4" />
                        نظرات
                    </Link>
                </nav>
            </div>

            <div className="container mx-auto px-4 py-6 md:py-12">
                <div className="flex flex-col lg:flex-row gap-8 items-start">

                    {/* سایدبار کلاسیک مخصوص دسکتاپ */}
                    <aside className="hidden lg:block w-full lg:w-1/4 bg-card p-6 rounded-3xl border border-border/50 shadow-sm sticky top-28 space-y-2">
                        <div className="flex items-center justify-between pb-6 mb-4 border-b border-border/50">
                            <h1 className="font-black text-foreground text-base">پنل مدیریت متین</h1>
                            <span className="text-[10px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">مدیر کل</span>
                        </div>

                        <nav className="space-y-1">
                            <Link href="/admin" className="flex items-center p-3 rounded-2xl bg-primary/10 text-primary font-bold text-sm transition-colors">
                                <LayoutDashboard className="w-5 h-5 ml-3" />
                                داشبورد
                            </Link>
                            <Link href="/admin/categories" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <Tags className="w-5 h-5 ml-3" />
                                دسته‌بندی
                            </Link>
                            <Link href="/admin/attributes" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <Tags className="w-5 h-5 ml-3" />
                                ویژگی ها
                            </Link>
                            <Link href="/admin/products" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <Package className="w-5 h-5 ml-3" />
                                محصولات
                            </Link>
                            <Link href="/admin/orders" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <ShoppingCart className="w-5 h-5 ml-3" />
                                سفارشات
                            </Link>
                            <Link href="/admin/articles" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <FileText className="w-5 h-5 ml-3" />
                                مقالات وبلاگ
                            </Link>
                            <Link href="/admin/reviews" className="flex items-center p-3 rounded-2xl text-foreground/70 hover:bg-secondary/10 hover:text-foreground font-medium text-sm transition-colors">
                                <MessageSquare className="w-5 h-5 ml-3" />
                                مدیریت نظرات
                            </Link>
                        </nav>

                        <div className="pt-4 mt-4 border-t border-border/50">
                            <Link href="/" className="flex items-center p-3 rounded-2xl text-secondary hover:bg-secondary/10 font-medium text-sm transition-colors">
                                <ArrowRight className="w-5 h-5 ml-3" />
                                بازگشت به سایت
                            </Link>
                        </div>
                    </aside>

                    {/* محتوای اصلی صفحات ادمین */}
                    <div className="w-full lg:w-3/4 space-y-8">
                        {children}
                    </div>

                </div>
            </div>
        </div>
    );
}