import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { HeartCrack, Heart } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/storefront/ProductCard";
import { Button } from "@/components/ui/button";

// 🔥 اطمینان از اینکه صفحه همیشه داینامیک رندر می‌شود (بدون کش شدن استاتیک)
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
    // ۱. گرفتن نشست (Session) کاربر فعلی
    const session = await getServerSession(authOptions);

    if (!session?.user) {
        redirect("/login");
    }

    // ۲. دریافت علاقه‌مندی‌ها مستقیماً از دیتابیس همراه با دیتای محصول
    const wishlists = await db.wishlist.findMany({
        where: {
            userId: session.user.id
        },
        include: {
            product: {
                include: {
                    images: true,
                    category: true
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    // استخراج محصولات از داخل لیست علاقه‌مندی‌ها
    const products = wishlists.map(w => w.product);

    return (
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-[1400px] min-h-[60vh] animate-in fade-in duration-500">

            {/* هدر صفحه */}
            <div className="flex items-center gap-3 mb-8 border-b border-border/50 pb-4">
                <Heart className="w-6 h-6 text-primary fill-primary/20" />
                <h1 className="text-xl md:text-2xl font-black text-foreground tracking-tight">
                    علاقه‌مندی‌های من
                </h1>
                <span className="bg-primary/10 border border-primary/20 text-primary py-1 px-3 rounded-xl text-xs md:text-sm font-bold shadow-sm mr-2">
                    {products.length} کالا
                </span>
            </div>

            {/* حالت‌های مختلف نمایش */}
            {products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-card rounded-3xl border border-border/50 text-center shadow-sm">
                    <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mb-6">
                        <HeartCrack className="w-10 h-10 text-foreground/40" />
                    </div>
                    <h2 className="text-xl font-black text-foreground mb-3">
                        لیست علاقه‌مندی‌های شما خالی است
                    </h2>
                    <p className="text-sm text-foreground/60 mb-8 max-w-md mx-auto leading-relaxed px-4">
                        هنوز هیچ کالایی را به لیست خود اضافه نکرده‌اید. با کلیک روی آیکون قلب روی هر محصول، آن را برای خریدهای بعدی ذخیره کنید.
                    </p>
                    <Link href="/products">
                        <Button size="lg" className="rounded-2xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 px-8 h-12">
                            مشاهده فروشگاه
                        </Button>
                    </Link>
                </div>
            ) : (
                /* گرید نمایش محصولات */
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {products.map((p) => (
                        // اطمینان از اینکه ProductCard همان کامپوننت Storefront تو است
                        <ProductCard key={p.id} product={p} />
                    ))}
                </div>
            )}

        </div>
    );
}