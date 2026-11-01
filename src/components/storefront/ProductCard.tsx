"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import VariantSelector from "@/components/storefront/VariantSelector";
import WishlistButton from "./WishlistButton";

export default function ProductCard({ product }: { product: any }) {
    const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";
    const originalPrice = product.basePrice;
    const discount = product.discountPercent || 0;
    const finalPrice = discount > 0
        ? originalPrice - Math.floor((originalPrice * discount) / 100)
        : originalPrice;

    return (
        <div className="w-[160px] sm:w-[240px] shrink-0 snap-start group flex flex-col relative bg-card rounded-2xl border border-border/50 hover:shadow-lg hover:border-primary/30 transition-all duration-300 pb-3">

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

                {/* 🔥 فقط همین دکمه پاپ‌آپ (Dialog) روی عکس باقی ماند */}
                <Dialog>
                    <DialogTrigger aria-label="انتخاب گزینه‌ها و خرید" title="انتخاب گزینه‌ها و خرید" className="absolute bottom-2 left-2 sm:-bottom-12 sm:group-hover:bottom-2 transition-transform duration-300 z-20 bg-background/90 backdrop-blur-md text-foreground p-2.5 sm:p-3 rounded-xl shadow-lg hover:bg-primary hover:text-white">
                        <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                    </DialogTrigger>

                    {/* محتوای پاپ‌آپ */}
                    <DialogContent className="sm:max-w-[425px] p-0 overflow-hidden bg-background rounded-3xl">
                        <div className="max-h-[85vh] overflow-y-auto hide-scrollbar p-6">
                            <DialogTitle className="sr-only">خرید سریع {product.name}</DialogTitle>

                            <div className="flex gap-4 items-center border-b border-border/50 pb-4 mb-4">
                                <div className="w-20 h-20 relative rounded-xl overflow-hidden bg-secondary/10 shrink-0 border border-border/30">
                                    <Image src={mainImage} alt={`تصویر ${product.name}`} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover" />
                                </div>
                                <div>
                                    <h3 className="font-black text-sm sm:text-base leading-tight">{product.name}</h3>
                                    <p className="text-primary font-bold text-sm mt-2">{finalPrice.toLocaleString("fa-IR")} تومان</p>
                                </div>
                            </div>

                            {/* کامپوننت انتخابگر که خودش دکمه خرید هوشمند رو داخلش داره */}
                            <VariantSelector product={product} />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {/* مشخصات محصول (فقط نمایش اطلاعات) */}
            <Link href={`/products/${product.slug}`} className="flex flex-col px-3 flex-1 justify-between">
                <h3 className="font-bold text-xs sm:text-sm text-foreground/80 line-clamp-2 group-hover:text-primary transition-colors">
                    {product.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-2 h-auto">
                    {discount > 0 && (
                        <span className="text-[10px] sm:text-xs text-foreground/40 line-through font-normal">
                            {originalPrice.toLocaleString("fa-IR")}
                        </span>
                    )}
                    <span className="font-black text-sm sm:text-base text-foreground w-full">
                        {finalPrice.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-foreground/60">تومان</span>
                    </span>
                </div>
            </Link>
        </div>
    );
}