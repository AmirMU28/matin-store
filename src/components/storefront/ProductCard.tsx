"use client";

import Link from "next/link";
import Image from "next/image";
import WishlistButton from "./WishlistButton";
import AddToCartButton from "../AddToCartButton";

export default function ProductCard({ product }: { product: any }) {
    const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";
    const originalPrice = product.basePrice;
    const discount = product.discountPercent || 0;
    const finalPrice = discount > 0
        ? originalPrice - Math.floor((originalPrice * discount) / 100)
        : originalPrice;

    return (
        <div className="w-[160px] sm:w-[240px] shrink-0 snap-start group flex flex-col relative bg-card rounded-2xl border border-border/50 hover:shadow-lg hover:border-primary/30 transition-all duration-300 pb-2">

            {/* عکس محصول و بج‌ها */}
            <div className="relative aspect-[4/5] w-full bg-secondary/5 rounded-t-2xl overflow-hidden mb-3">
                {/* بج تخفیف */}
                {discount > 0 && (
                    <div className="absolute top-2 right-2 z-10 bg-red-500 text-white text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full shadow-sm">
                        {discount}٪
                    </div>
                )}

                {/* دکمه قلب (مماس به چپ و بالا) */}
                <WishlistButton productId={product.id} />

                {/* عکس محصول */}
                <Link href={`/products/${product.slug}`} aria-label={`مشاهده جزئیات ${product.name}`} title={`مشاهده جزئیات ${product.name}`} className="block w-full h-full">
                    <Image
                        src={mainImage}
                        alt={`تصویر ${product.name}`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                </Link>
            </div>

            {/* مشخصات محصول */}
            <Link href={`/products/${product.slug}`} className="flex flex-col px-3 mb-3">
                <h3 className="font-bold text-xs sm:text-sm text-foreground/80 line-clamp-1 group-hover:text-primary transition-colors">
                    {product.name}
                </h3>
                <div className="flex items-center gap-2 mt-1.5 h-6">
                    {discount > 0 && (
                        <span className="text-[10px] sm:text-xs text-foreground/40 line-through font-normal">
                            {originalPrice.toLocaleString("fa-IR")}
                        </span>
                    )}
                    <span className="font-black text-sm sm:text-base text-foreground">
                        {finalPrice.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-foreground/60">تومان</span>
                    </span>
                </div>
            </Link>

            {/* 🔥 دکمه اضافه به سبد خرید دو تکه (مخصوص کارت) */}
            <div className="px-2 mt-auto">
                <AddToCartButton
                    product={{
                        id: product.id,
                        name: product.name,
                        price: finalPrice,
                        originalPrice: originalPrice,
                        discountPercent: discount,
                        category: product.category?.name,
                        image: mainImage,
                        stock: product.stock || 10 // اگه فیلد استاک نبود، پیش‌فرض ۱۰ در نظر بگیره
                    }}
                />
            </div>
        </div>
    );
}