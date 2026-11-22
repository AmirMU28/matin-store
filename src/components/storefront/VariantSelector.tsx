"use client";

import { useState, useMemo } from "react";
import { defaultProductVariant, discountedPrice } from "@/lib/product-pricing";
import { imageUrl } from "@/lib/seo";
import AddToCartButton from "../AddToCartButton";
import { saleQuantityLimit } from "@/lib/sale-quantity";

export default function VariantSelector({ product }: { product: any }) {
    const variants = useMemo(() => product.variants?.filter((variant: { isActive?: boolean }) => variant.isActive !== false) ?? [], [product.variants]);
    const availableAttributes = useMemo(() => {
        const attrs: Record<string, string[]> = {};
        variants?.forEach((variant: any) => {
            variant.options.forEach((vo: any) => {
                const attrName = vo.option.attribute.name;
                const attrValue = vo.option.value;
                if (!attrs[attrName]) attrs[attrName] = [];
                if (!attrs[attrName].includes(attrValue)) attrs[attrName].push(attrValue);
            });
        });
        return attrs;
    }, [variants]);

    const attrKeys = Object.keys(availableAttributes);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
        const initial = defaultProductVariant<{ stockCount: number; options: { option: { attribute: { name: string }; value: string } }[] }>(variants);
        return Object.fromEntries(initial?.options.map(({ option }) => [option.attribute.name, option.value]) ?? []);
    });

    const handleOptionChange = (attrName: string, value: string) => {
        let newSelections = { ...selectedOptions };
        const changedIndex = attrKeys.indexOf(attrName);
        newSelections[attrName] = value;

        for (let i = changedIndex + 1; i < attrKeys.length; i++) {
            delete newSelections[attrKeys[i]];
        }

        for (let i = changedIndex + 1; i < attrKeys.length; i++) {
            const currentAttr = attrKeys[i];
            const validVariants = variants.filter((v: any) => {
                return Object.entries(newSelections).every(([k, val]) => {
                    return v.options.some((o: any) => o.option.attribute.name === k && o.option.value === val);
                });
            });

            const availableValues = Array.from(new Set(
                validVariants.flatMap((v: any) =>
                    v.options.filter((o: any) => o.option.attribute.name === currentAttr).map((o: any) => o.option.value)
                )
            )) as string[];

            if (availableValues.length === 1) {
                newSelections[currentAttr] = availableValues[0];
            } else if (availableValues.length > 1) {
                break;
            }
        }
        setSelectedOptions(newSelections);
    };

    const getAvailableValuesForDropdown = (targetAttr: string) => {
        const targetIndex = attrKeys.indexOf(targetAttr);
        const higherPrioritySelections = Object.entries(selectedOptions).filter(([k, _]) => {
            return attrKeys.indexOf(k) < targetIndex;
        });

        const validVariants = variants.filter((v: any) => {
            return higherPrioritySelections.every(([k, val]) => {
                return v.options.some((o: any) => o.option.attribute.name === k && o.option.value === val);
            });
        });

        return Array.from(new Set(
            validVariants.flatMap((v: any) =>
                v.options.filter((o: any) => o.option.attribute.name === targetAttr).map((o: any) => o.option.value)
            )
        )) as string[];
    };

    const matchedVariant = variants?.find((variant: any) => {
        if (variant.options.length !== Object.keys(selectedOptions).length) return false;
        return Object.entries(selectedOptions).every(([attrName, selectedVal]) => {
            return variant.options.some((vo: any) => vo.option.attribute.name === attrName && vo.option.value === selectedVal);
        });
    });

    const hasVariants = variants && variants.length > 0;
    const isAllSelected = hasVariants ? matchedVariant !== undefined : true;

    const originalPrice = matchedVariant ? matchedVariant.price : product.basePrice;
    const variantDiscount = matchedVariant?.discountPercent || 0;
    const productDiscount = product.discountPercent || 0;

    const appliedDiscount = variantDiscount > 0 ? variantDiscount : productDiscount;
    const finalPrice = discountedPrice(originalPrice, variantDiscount, productDiscount);

    const savedAmount = originalPrice - finalPrice;
    const stock = saleQuantityLimit(product.availability, matchedVariant ? matchedVariant.stockCount : product.stock);
    const mainImage = imageUrl(product.images?.[0]?.url);
    const targetId = hasVariants && matchedVariant ? matchedVariant.id : product.id;

    if (product.availability === "UNAVAILABLE" || (product.variants?.length && !variants.length)) {
        return <p className="rounded-xl border border-border bg-muted p-4 text-sm font-bold">موقتاً غیرقابل سفارش</p>;
    }

    return (
        <div className="space-y-6">
            {product.availability === "SOURCED" && <p className="text-sm font-semibold">قابل تهیه از بازار</p>}
            <div className="space-y-5 bg-background p-5 rounded-2xl border border-border/50 shadow-sm">
                {attrKeys.length > 0 ? (
                    attrKeys.map((attrName, index) => {
                        const availableValuesForThisDropdown = getAvailableValuesForDropdown(attrName);
                        return (
                            <div key={attrName} className="space-y-3 flex flex-col relative animate-in fade-in duration-300">
                                <label className="text-sm font-black text-foreground/90 flex items-center justify-between">
                                    {attrName}: <span className="font-medium text-foreground/60 text-xs mr-1">{selectedOptions[attrName] || "انتخاب نشده"}</span>
                                </label>
                                <div className="flex overflow-x-auto gap-2.5 pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                    {availableAttributes[attrName].map((val) => {
                                        const isAvailable = availableValuesForThisDropdown.includes(val);
                                        const isSelected = selectedOptions[attrName] === val;
                                        return (
                                            <button
                                                key={val}
                                                disabled={!isAvailable}
                                                onClick={() => {
                                                    if (isAvailable && !isSelected) handleOptionChange(attrName, val);
                                                }}
                                                className={`flex-shrink-0 px-5 py-2.5 rounded-xl border-2 text-sm font-bold transition-all duration-200 select-none ${isSelected
                                                    ? "border-primary bg-primary/10 text-primary shadow-sm"
                                                    : isAvailable
                                                        ? "border-border/60 bg-background text-foreground/80 hover:border-primary/50"
                                                        : "border-border/30 bg-secondary/20 text-foreground/40 line-through cursor-not-allowed opacity-60"
                                                    }`}
                                            >
                                                {val}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <p className="text-sm font-medium text-foreground/50 text-center py-2">این محصول تنوعی ندارد.</p>
                )}
            </div>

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

                {isAllSelected ? (
                    stock > 0 ? (
                        <span className="text-xs font-bold text-green-600 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">{product.availability === "SOURCED" ? "قابل تهیه" : "موجود"}</span>
                    ) : (
                        <span className="text-xs font-bold text-red-600 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">ناموجود</span>
                    )
                ) : (
                    <span className="text-xs font-bold text-yellow-600 bg-yellow-500/10 px-3 py-1 rounded-full border border-yellow-500/20">در حال انتخاب...</span>
                )}
            </div>

            {/* 🔥 دکمه هوشمند جایگزین شد! بدون دست زدن به لاجیک‌های اصلی */}
            {!isAllSelected ? (
                <button disabled className="w-full flex items-center justify-center h-14 rounded-2xl font-black bg-secondary/50 text-foreground/50 opacity-50 cursor-not-allowed border border-border/50">
                    لطفاً ویژگی‌ها را تکمیل کنید
                </button>
            ) : (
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
                    variantName={hasVariants ? Object.values(selectedOptions).join(" | ") : "ساده"}
                />
            )}
        </div>
    );
}
