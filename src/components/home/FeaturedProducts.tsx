import { catalogCard } from "@/lib/catalog-card";
import { getProductFeedPage } from "@/lib/product-feed";
import { getBestSellerVariantIds, getHomeArticles } from "@/lib/home-content";
import { measureStorefront } from "@/lib/storefront-timing";
import { getStoreCategories, matchingCategoryPath } from "@/lib/store-categories";
import { detailPath, imageUrl } from "@/lib/seo";
import { db } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import ProductCard from "@/components/storefront/ProductCard";
import ProductFeed from "@/components/home/ProductFeed";
import { ArrowLeft, Percent } from "lucide-react";

const sectionLink = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

// کامپوننت کمکی برای تیترهای خط‌دار
const SectionTitle = ({ title }: { title: string }) => (
    <div className="flex items-center justify-center gap-4 mb-10 md:mb-14">
        <div className="h-px bg-border flex-1 max-w-[60px] md:max-w-[150px]"></div>
        <h2 className="text-lg md:text-2xl font-black text-foreground tracking-tight">{title}</h2>
        <div className="h-px bg-border flex-1 max-w-[60px] md:max-w-[150px]"></div>
    </div>
);

export default async function FeaturedProducts() {
    const [newProducts, discountedProducts, ranked, articles, categories, productFeed] = await Promise.all([
        measureStorefront("home.newProducts", () => db.product.findMany({
            where: { isArchived: false }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 10, select: catalogCard,
        })),
        measureStorefront("home.discounts", () => db.product.findMany({
            where: { isArchived: false, discountPercent: { gt: 0 } }, orderBy: [{ discountPercent: "desc" }, { id: "asc" }], take: 10, select: catalogCard,
        })),
        getBestSellerVariantIds(),
        getHomeArticles(),
        getStoreCategories(),
        getProductFeedPage(2),
    ]);

    const variants = ranked.length ? await measureStorefront("home.bestSellers.cards", () => db.variant.findMany({
        where: { id: { in: ranked }, product: { isArchived: false } },
        select: { id: true, product: { select: catalogCard } },
    })) : [];
    const productsByVariant = new Map(variants.map(({ id, product }) => [id, product]));
    const seen = new Set<string>();
    const bestSellers = ranked.length ? ranked.flatMap((variantId) => {
        const product = productsByVariant.get(variantId);
        if (!product || seen.has(product.id)) return [];
        seen.add(product.id);
        return [product];
    }) : newProducts;

    // 🔥 استایل جادویی اسکرول: در موبایل نامرئی، در دسکتاپ یک نوار نازک و شیکِ رنگی
    const carouselClasses = "flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 pb-6 " +
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden " +
        "md:[scrollbar-width:thin] md:[&::-webkit-scrollbar]:block md:[&::-webkit-scrollbar]:h-2 " +
        "md:[&::-webkit-scrollbar-track]:bg-secondary/10 md:[&::-webkit-scrollbar-track]:rounded-full " +
        "md:[&::-webkit-scrollbar-thumb]:bg-primary/50 md:hover:[&::-webkit-scrollbar-thumb]:bg-primary md:[&::-webkit-scrollbar-thumb]:rounded-full transition-transform";

    return (
        <div className="container mx-auto px-4 py-8 space-y-20 md:space-y-32 max-w-[1400px]">

            {/* سکشن ۱: جدیدترین محصولات */}
            {newProducts.length > 0 && (
                <section>
                    <SectionTitle title="جدیدترین محصولات" />
                    <div className={carouselClasses}>
                        {newProducts.map(p => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {/* سکشن ۲: چهار دسته‌بندی اصلی */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {[
                    { id: 1, name: "کالکشن روتختی", slug: "روتختی", img: "/images/categories/banner-1.jpg" },
                    { id: 2, name: "حوله‌های تن‌پوش", slug: "حوله-تن-پوش", img: "/images/categories/banner-2.jpg" },
                    { id: 3, name: "انواع پتو و ملحفه", slug: "پتو", img: "/images/categories/banner-3.jpg" },
                    { id: 4, name: "بالش‌های طبی", slug: "بالش-طبی", img: "/images/categories/banner-4.jpg" },
                ].map((banner) => (
                    <Link
                        key={banner.id}
                        href={matchingCategoryPath(categories, banner.slug)}
                        className="relative group h-[200px] md:h-[320px] rounded-3xl overflow-hidden bg-secondary/10 block"
                    >
                        <Image src={banner.img} alt={banner.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105 saturate-[0.85] contrast-[1.1] brightness-[0.9]" />
                        <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors duration-500"></div>
                        <div className="absolute bottom-4 right-4 md:bottom-8 md:right-8 z-10 bg-white/10 backdrop-blur-md border border-white/20 text-white px-5 py-2.5 rounded-full flex items-center justify-center shadow-lg group-hover:bg-white/20 group-hover:border-white/40 transition-transform duration-300">
                            <span className="font-bold text-sm md:text-base tracking-wide drop-shadow-md">
                                {banner.name}
                            </span>
                        </div>
                    </Link>
                ))}
            </section>

            {/* سکشن ۳: پیشنهاد شگفت‌انگیز */}
            {discountedProducts.length > 0 && (
                <section className="bg-red-500/5 dark:bg-red-500/10 border border-red-500/20 rounded-3xl p-6 md:p-10 relative overflow-hidden shadow-sm">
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
                    <div className={carouselClasses}>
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
                    <div className={carouselClasses}>
                        {bestSellers.map(p => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {articles.length > 0 && (
                <section aria-labelledby="shopping-guides" className="rounded-2xl bg-[#efe7dc] px-4 pt-3 pb-4 text-[#2b241d] sm:p-7">
                    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 sm:mb-6">
                        <h2 id="shopping-guides" className="text-xl font-black sm:text-3xl">راهنمای خرید و نگهداری</h2>
                        <Link href="/articles" prefetch={false} className={sectionLink}>
                            همهٔ مقاله‌ها
                            <ArrowLeft className="size-4" aria-hidden="true" />
                        </Link>
                    </div>
                    <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                        {articles.map((article) => {
                            const image = imageUrl(article.image);
                            return (
                                <li key={article.id}>
                                    <Link href={detailPath("articles", article.slug)} prefetch={false} className="group flex h-full min-h-24 overflow-hidden rounded-lg border border-[#dacebf] bg-[#faf6f0] hover:border-[#7a6452] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current sm:flex-col">
                                        <div className="relative w-24 shrink-0 overflow-hidden bg-[#e5dbcd] sm:aspect-[16/9] sm:w-full">
                                            <Image src={image} alt="" fill sizes="(max-width: 639px) 96px, (max-width: 1279px) 33vw, 370px" unoptimized={!image.startsWith("/")} className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]" />
                                        </div>
                                        <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-4">
                                            <h3 className="text-sm leading-6 font-bold sm:text-base">{article.title}</h3>
                                            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                                        </div>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            {productFeed.products.length > 0 && (
                <section aria-label="محصولات بیشتر">
                    <SectionTitle title="محصولات بیشتر" />
                    <ProductFeed initial={productFeed} />
                </section>
            )}
        </div>
    );
}
