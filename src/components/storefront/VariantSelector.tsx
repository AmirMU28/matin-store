"use client";

import { useState } from "react";
import { defaultProductVariant, discountedPrice } from "@/lib/product-pricing";
import { imageUrl } from "@/lib/seo";
import AddToCartButton from "../AddToCartButton";
import { saleQuantityLimit } from "@/lib/sale-quantity";

import Link from "next/link";
import type { ProductOptions } from "@/lib/catalog-card";
import { attributes, optionTargets, variantPath } from "@/lib/variant-pages";

type Props = { product: ProductOptions; detail?: boolean; variantId?: string };

export default function VariantSelector({ product, detail, variantId }: Props) {
    const variants = product.variants.filter(v => v.isActive);
    const [quickId, setQuickId] = useState<string>();
    const id = detail ? variantId : quickId;
    const matchedVariant = id ? variants.find(v => v.id === id) : defaultProductVariant(variants);
    if ((product.variants.length || id) && !matchedVariant) {
        return <p className="rounded-xl border p-4 text-sm">موقتاً غیرقابل سفارش</p>;
    }
    const selected = new Map(matchedVariant ? attributes(matchedVariant) : []);
    const groups: ReturnType<typeof optionTargets> = matchedVariant ? optionTargets(variants, matchedVariant) : new Map();
    const unavailable = product.availability === "UNAVAILABLE";
    const reserved = matchedVariant && "temporarilyReserved" in matchedVariant && matchedVariant.temporarilyReserved === true;
    const originalPrice = matchedVariant?.price ?? product.basePrice;
    const variantDiscount = matchedVariant?.discountPercent ?? 0;
    const productDiscount = product.discountPercent;
    const appliedDiscount = variantDiscount > 0 ? variantDiscount : productDiscount;
    const finalPrice = discountedPrice(originalPrice, variantDiscount, productDiscount);
    const stock = unavailable ? 0 : saleQuantityLimit(product.availability, matchedVariant?.stockCount ?? product.stock);
    const savedAmount = originalPrice - finalPrice;
    const mainImage = imageUrl(product.images[0]?.url);
    const targetId = matchedVariant?.id ?? product.id;

    return (
        <div className="space-y-6">
            {detail && matchedVariant && <p className="text-sm break-all">کد کالا: <bdi>{matchedVariant.sku}</bdi></p>}
            {product.availability === "SOURCED" && <p className="text-sm font-semibold">قابل تهیه از بازار</p>}
            {groups.size > 0 && <div className="space-y-5 bg-background p-5 rounded-2xl border border-border/50 shadow-sm">
                {[...groups].map(([key, choices]) => (
                    <div key={key} className="space-y-3">
                        <p className="text-sm font-black">{key}: {selected.get(key)}</p>
                        <div className="flex overflow-x-auto gap-2.5 pb-1">
                            {[...choices].map(([value, target]) => {
                                const current = target.id === matchedVariant?.id;
                                const style = "shrink-0 px-5 py-2.5 rounded-xl border-2 text-sm font-bold " +
                                    (current ? "border-primary bg-primary/10 text-primary" : "border-border/60 hover:border-primary/50");
                                return detail ? (
                                    <Link key={value} href={variantPath(product.slug, target.id)} scroll={false}
                                        prefetch={false} aria-current={current ? "true" : undefined} className={style}>{value}</Link>
                                ) : (
                                    <button key={value} type="button" className={style} aria-pressed={current}
                                        onClick={() => setQuickId(target.id)}>{value}</button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>}
            <div className="flex items-end justify-between pt-4 border-t border-border/50">
                <div>
                    {appliedDiscount > 0 && (
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-sm font-medium text-foreground/40 line-through decoration-red-500/50">
                                {originalPrice.toLocaleString("fa-IR")}
                            </span>
                            <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm shadow-red-500/20">
                                {appliedDiscount}٪ تخفیف
                            </span>
                        </div>
                    )}
                    <p className="text-2xl font-black text-primary flex flex-col">
                        <span>{finalPrice.toLocaleString("fa-IR")} <span className="text-sm font-normal text-foreground">تومان</span></span>
                        {appliedDiscount > 0 && (
                            <span className="text-xs font-bold text-green-600 mt-1.5">
                                سود شما: {savedAmount.toLocaleString("fa-IR")} تومان
                            </span>
                        )}
                    </p>
                </div>

                <span className={stock > 0 ? "text-sm text-green-700" : "text-sm text-red-600"}>
                    {unavailable ? "موقتاً غیرقابل سفارش" : reserved ? "رزرو موقت" : stock <= 0 ? "ناموجود" : product.availability === "SOURCED" ? "قابل تهیه" : "موجود"}
                </span>
            </div>
            {reserved ? (
                <p className="text-sm leading-7">
                    این تنوع فعلاً رزرو شده است. کمی بعد دوباره بررسی کنید یا تنوع دیگری را انتخاب کنید.
                    {" "}اگر خودتان سفارش داده‌اید، <Link prefetch={false} href="/dashboard/orders" className="underline">سفارش‌های من</Link> را ببینید.
                </p>
            ) : !unavailable && stock > 0 ? (
                <AddToCartButton
                    product={{
                        id: targetId,
                        name: product.name,
                        price: finalPrice,
                        originalPrice: originalPrice,
                        discountPercent: appliedDiscount,
                        category: product.category?.name,
                        image: mainImage,
                        stock: stock
                    }}
                    variantName={[...selected.values()].join(" | ") || "ساده"}
                />
            ) : <button disabled className="w-full h-14 rounded-2xl border">{unavailable ? "غیرقابل سفارش" : "ناموجود"}</button>}
        </div>
    );
}
