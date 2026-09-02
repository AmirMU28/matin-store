export const dynamic = 'force-dynamic';
import { db } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import ProductCard from "@/components/storefront/ProductCard";
import { Percent } from "lucide-react"; // آیکون درصد برای بخش شگفت‌انگیز

// کامپوننت کمکی برای تیترهای خط‌دار (استایل هرمدر)
const SectionTitle = ({ title }: { title: string }) => (
    <div className="flex items-center justify-center gap-4 mb-10 md:mb-14">
        <div className="h-px bg-border flex-1 max-w-[60px] md:max-w-[150px]"></div>
        <h2 className="text-lg md:text-2xl font-black text-foreground tracking-tight">{title}</h2>
        <div className="h-px bg-border flex-1 max-w-[60px] md:max-w-[150px]"></div>
    </div>
);

export default async function FeaturedProducts() {
    // 🔥 کوئری جامع برای لود شدن تمام مشخصات و واریانت‌ها جهت استفاده در پاپ‌آپ
    const productInclude = {
        images: true,
        variants: {
            include: {
                options: { include: { option: { include: { attribute: true } } } }
            }
        }
    };

    // ۱. جدیدترین محصولات (۱۰ تا)
    const newProducts = await db.product.findMany({
        where: { isArchived: false },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: productInclude
    });

    // ۲. محصولات تخفیف‌دار (شگفت‌انگیز)
    const discountedProducts = await db.product.findMany({
        where: { isArchived: false, discountPercent: { gt: 0 } },
        orderBy: { discountPercent: "desc" },
        take: 10,
        include: productInclude
    });

    // ۳. پرفروش‌ترین محصولات (بازیابی منطق هوشمندِ خودت با سپر امنیتی)
    let bestSellers: any[] = [];
    try {
        const topOrderItems = await db.orderItem.groupBy({
            by: ['variantId'],
            _sum: { quantity: true },
            orderBy: { _sum: { quantity: 'desc' } },
            take: 10,
        });

        if (topOrderItems.length > 0) {
            const variantIds = topOrderItems.map(item => item.variantId);
            const variants = await db.variant.findMany({
                where: { id: { in: variantIds }, product: { isArchived: false } },
                include: { product: { include: productInclude } }
            });
            for (const v of variants) {
                if (v.product && !bestSellers.some(p => p.id === v.product.id)) {
                    bestSellers.push(v.product);
                }
            }
        }
    } catch (error) {
        console.log("جدول سفارشات هنوز خالی است یا ساخته نشده.");
    }

    // اگر محصول پرفروشی نبود، موقتاً ۱۰ محصول رندوم/قدیمی‌تر را نشان بده تا سایت خالی نماند
    if (bestSellers.length === 0) {
        bestSellers = await db.product.findMany({
            where: { isArchived: false },
            take: 10,
            include: productInclude
        });
    }

    // ۴. مقالات
    let articles: any[] = [];
    try {
        // @ts-ignore
        articles = await db.article.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
        });
    } catch (error) {
        console.log("جدول مقالات هنوز ساخته نشده است.");
    }

    return (
        <div className="container mx-auto px-4 py-8 space-y-20 md:space-y-32 max-w-[1400px]">

            {/* سکشن ۱: جدیدترین محصولات */}
            {newProducts.length > 0 && (
                <section>
                    <SectionTitle title="جدیدترین محصولات" />
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {newProducts.map(p => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {/* سکشن ۲: چهار دسته‌بندی اصلی (بنرهای بزرگ) */}
            {/* سکشن ۲: چهار دسته‌بندی اصلی (بنرهای بزرگ) */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {[
                    { id: 1, name: "کالکشن روتختی", slug: "روتختی", img: "/images/categories/banner-1.jpg" },
                    { id: 2, name: "حوله‌های تن‌پوش", slug: "حوله-تن-پوش", img: "/images/categories/banner-2.jpg" },
                    { id: 3, name: "انواع پتو و ملحفه", slug: "پتو", img: "/images/categories/banner-3.jpg" },
                    { id: 4, name: "بالش‌های طبی", slug: "بالش", img: "/images/categories/banner-4.jpg" },
                ].map((banner) => (
                    <Link key={banner.id} href={`/category/${banner.slug}`} className="relative group h-[200px] md:h-[320px] rounded-3xl overflow-hidden bg-secondary/10 flex items-center justify-center">
                        <Image src={banner.img} alt={banner.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors duration-500"></div>
                        <div className="relative z-10 bg-background/80 backdrop-blur-sm px-6 py-3 rounded-xl flex items-center gap-3 shadow-lg">
                            <span className="font-bold text-foreground text-sm md:text-base">{banner.name}</span>
                            <span className="text-xs bg-primary text-white px-2 py-1 rounded-md">مشاهده</span>
                        </div>
                    </Link>
                ))}
            </section>

            {/* 🔥 سکشن ۳: پیشنهاد شگفت‌انگیز (فقط در صورت وجود تخفیف) */}
            {discountedProducts.length > 0 && (
                <section className="bg-red-500/5 dark:bg-red-500/10 border border-red-500/20 rounded-3xl p-6 md:p-10 relative overflow-hidden shadow-sm">
                    {/* هاله نوری تزئینی در پس‌زمینه */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>

                    <div className="flex items-center justify-between mb-8 relative z-10">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-red-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/30">
                                <Percent className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-xl md:text-3xl font-black text-red-600 dark:text-red-400 tracking-tight">پیشنهاد شگفت‌انگیز</h2>
                                <p className="text-xs md:text-sm text-red-600/70 dark:text-red-400/70 font-medium mt-1">فرصت محدود با بالاترین تخفیف‌ها</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden relative z-10">
                        {discountedProducts.map(p => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {/* سکشن ۴: پرفروش‌ترین محصولات */}
            {bestSellers.length > 0 && (
                <section>
                    <SectionTitle title="پرفروش‌ترین محصولات" />
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {bestSellers.map(p => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {/* سکشن ۵: مجله دکوراسیون */}
            {articles.length > 0 && (
                <section>
                    <SectionTitle title="مجله دکوراسیون متین" />
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {articles.map((article) => (
                            <Link key={article.id} href={`/articles/${article.slug}`} className="w-[260px] md:w-[320px] shrink-0 snap-start group flex flex-col">
                                <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden mb-4 bg-secondary/10 border border-border/50">
                                    <Image src={article.imageUrl || "/images/matin-logo.png"} alt={article.title} fill className="object-cover transition-transform duration-700 group-hover:scale-105" />
                                </div>
                                <h3 className="font-black text-sm md:text-base text-foreground line-clamp-2 leading-relaxed group-hover:text-primary transition-colors px-1">
                                    {article.title}
                                </h3>
                                <p className="text-xs text-foreground/50 mt-2 px-1">
                                    {new Date(article.createdAt).toLocaleDateString("fa-IR")}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

        </div>
    );
}