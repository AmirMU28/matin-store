export const dynamic = 'force-dynamic';
import { db } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Sparkles, Flame, PackageX, Percent } from "lucide-react";

export default async function FeaturedProducts() {
    const discountedProducts = await db.product.findMany({
        where: { discountPercent: { gt: 0 }, isArchived: false },
        orderBy: { discountPercent: "desc" },
        take: 4,
        include: { images: true }
    });

    const newProducts = await db.product.findMany({
        where: { isArchived: false },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { images: true }
    });

    const topOrderItems = await db.orderItem.groupBy({
        by: ['variantId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 8,
    });

    let bestSellers: any[] = [];
    if (topOrderItems.length > 0) {
        const variantIds = topOrderItems.map(item => item.variantId);
        const variants = await db.variant.findMany({
            where: {
                id: { in: variantIds },
                product: { isArchived: false }
            },
            include: { product: { include: { images: true } } }
        });

        for (const variant of variants) {
            if (variant.product && !bestSellers.some(p => p.id === variant.product.id)) {
                bestSellers.push(variant.product);
            }
            if (bestSellers.length === 4) break;
        }
    }

    if (bestSellers.length === 0) {
        bestSellers = await db.product.findMany({
            where: { isArchived: false },
            take: 4,
            include: { images: true }
        });
    }

    // کامپوننت داخلی رندر کارت
    const renderProductCard = (product: any, isSpecialBg = false) => {
        const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";
        const originalPrice = product.basePrice;
        const discount = product.discountPercent || 0;
        const finalPrice = discount > 0
            ? originalPrice - Math.floor((originalPrice * discount) / 100)
            : originalPrice;

        return (
            <Link
                href={`/products/${product.slug}`}
                key={product.id}
                // 🔥 جادوی اسکرول افقی در موبایل: عرض ثابت برای موبایل، منعطف برای دسکتاپ
                className="w-[160px] sm:w-[220px] md:w-auto shrink-0 snap-start group bg-card rounded-2xl border border-border/50 overflow-hidden hover:shadow-2xl hover:shadow-primary/10 hover:border-primary/30 transition-all duration-500 flex flex-col relative"
            >
                {discount > 0 && (
                    <div className="absolute top-2 right-2 md:top-3 md:right-3 z-10 bg-red-500 text-white text-[10px] md:text-xs font-black px-2 py-0.5 md:px-2.5 md:py-1 rounded-full shadow-md">
                        {discount}٪
                    </div>
                )}

                <div className="relative aspect-square w-full bg-secondary/5 overflow-hidden">
                    <Image
                        src={mainImage}
                        alt={product.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className="object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                    />
                </div>

                <div className="p-3 md:p-5 flex flex-col flex-1">
                    <h3 className="font-black text-xs md:text-base text-foreground mb-1 md:mb-2 line-clamp-2 md:line-clamp-1 group-hover:text-primary transition-colors leading-relaxed">
                        {product.name}
                    </h3>

                    <div
                        className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none line-clamp-3"
                        dangerouslySetInnerHTML={{ __html: product.description || "" }}
                    />

                    <div className="mt-auto pt-2 md:pt-4 border-t border-border/40 flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1 md:gap-2">
                                {discount > 0 && (
                                    <span className="text-[10px] md:text-xs text-foreground/40 line-through font-normal">
                                        {originalPrice.toLocaleString()}
                                    </span>
                                )}
                            </div>
                            <span className="font-black text-sm md:text-base text-foreground">
                                {finalPrice.toLocaleString()} <span className="text-[10px] md:text-xs font-normal text-foreground/60">تومان</span>
                            </span>
                        </div>
                        <div className="hidden md:flex w-8 h-8 md:w-10 md:h-10 rounded-xl bg-secondary/10 text-secondary items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500">
                            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 -rotate-45 group-hover:rotate-0 transition-transform duration-500" />
                        </div>
                    </div>
                </div>
            </Link>
        );
    };

    return (
        <div className="container mx-auto px-4 py-8 md:py-16 space-y-12 md:space-y-24 max-w-7xl">
            {discountedProducts.length > 0 && (
                <section className="bg-red-500 rounded-3xl p-4 md:p-8 shadow-xl shadow-red-500/10">
                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <Percent className="w-6 h-6 text-white" />
                                <h2 className="text-xl md:text-3xl font-black text-white">تخفیف‌های ویژه</h2>
                            </div>
                            <p className="text-xs md:text-sm text-white/80">حراج با بالاترین درصد تخفیف</p>
                        </div>
                        <Link href="/products?filter=discounted" className="hidden sm:flex items-center gap-2 text-sm font-bold text-white hover:text-white/80 transition-colors">
                            مشاهده همه <ArrowLeft className="w-4 h-4" />
                        </Link>
                    </div>
                    {/* 🔥 اسکرول افقی در موبایل / شبکه در دسکتاپ */}
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-4 md:grid md:grid-cols-4 md:gap-6 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {discountedProducts.map(p => renderProductCard(p, true))}
                    </div>
                </section>
            )}

            <section>
                <div className="flex items-end justify-between mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                            <h2 className="text-xl md:text-3xl font-black text-foreground">تازه‌های متین</h2>
                        </div>
                        <p className="text-xs md:text-sm text-foreground/60">جدیدترین کالاهای خواب</p>
                    </div>
                    <Link href="/products" className="hidden sm:flex items-center gap-2 text-sm font-bold text-primary hover:text-primary/80 transition-colors">
                        مشاهده همه <ArrowLeft className="w-4 h-4" />
                    </Link>
                </div>
                {newProducts.length === 0 ? (
                    <div className="flex items-center justify-center py-12 bg-card rounded-3xl border border-dashed border-border/80 text-foreground/50 text-sm font-bold">
                        <PackageX className="w-5 h-5 ml-2" /> محصولی یافت نشد.
                    </div>
                ) : (
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-4 md:grid md:grid-cols-4 md:gap-6 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {newProducts.map(p => renderProductCard(p))}
                    </div>
                )}
            </section>

            <section>
                <div className="flex items-end justify-between mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <Flame className="w-5 h-5 md:w-6 md:h-6 text-orange-500" />
                            <h2 className="text-xl md:text-3xl font-black text-foreground">پرفروش‌ترین‌ها</h2>
                        </div>
                        <p className="text-xs md:text-sm text-foreground/60">محصولات پرطرفدار</p>
                    </div>
                    <Link href="/products" className="hidden sm:flex items-center gap-2 text-sm font-bold text-orange-500 hover:text-orange-600 transition-colors">
                        مشاهده همه <ArrowLeft className="w-4 h-4" />
                    </Link>
                </div>
                {bestSellers.length === 0 ? (
                    <div className="flex items-center justify-center py-12 bg-card rounded-3xl border border-dashed border-border/80 text-foreground/50 text-sm font-bold">
                        <PackageX className="w-5 h-5 ml-2" /> محصولی یافت نشد.
                    </div>
                ) : (
                    <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-4 md:grid md:grid-cols-4 md:gap-6 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {bestSellers.map(p => renderProductCard(p))}
                    </div>
                )}
            </section>
        </div>
    );
}