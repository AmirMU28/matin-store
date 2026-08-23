"use client";

import { useState, useMemo, useEffect } from "react";
import { ShoppingCart, CheckCircle2 } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

export default function VariantSelector({ product }: { product: any }) {
    // ۱. استخراج و حفظ ترتیب ویژگی‌ها
    const availableAttributes = useMemo(() => {
        const attrs: Record<string, string[]> = {};
        product.variants?.forEach((variant: any) => {
            variant.options.forEach((vo: any) => {
                const attrName = vo.option.attribute.name;
                const attrValue = vo.option.value;
                if (!attrs[attrName]) attrs[attrName] = [];
                if (!attrs[attrName].includes(attrValue)) attrs[attrName].push(attrValue);
            });
        });
        return attrs;
    }, [product.variants]);

    const attrKeys = Object.keys(availableAttributes);

    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [isAdded, setIsAdded] = useState(false);

    const addItem = useCartStore((state) => state.addItem);

    // ۲. هسته هوشمند: زنجیره آبشاری (منطق دی‌سلکت حذف شد)
    const handleOptionChange = (attrName: string, value: string) => {
        let newSelections = { ...selectedOptions };
        const changedIndex = attrKeys.indexOf(attrName);

        // ثبت انتخاب جدید
        newSelections[attrName] = value;

        // پاک کردن تمام ویژگی‌های زیردست (چون با تغییر والد، فرزندان باید دوباره بررسی شوند)
        for (let i = changedIndex + 1; i < attrKeys.length; i++) {
            delete newSelections[attrKeys[i]];
        }

        // پر کردن خودکار زیردست‌ها بر اساس مسیر جدید
        for (let i = changedIndex + 1; i < attrKeys.length; i++) {
            const currentAttr = attrKeys[i];
            const validVariants = product.variants.filter((v: any) => {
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

    // ۳. تابع دریافت گزینه‌های معتبر
    const getAvailableValuesForDropdown = (targetAttr: string) => {
        const targetIndex = attrKeys.indexOf(targetAttr);
        const higherPrioritySelections = Object.entries(selectedOptions).filter(([k, _]) => {
            return attrKeys.indexOf(k) < targetIndex;
        });

        const validVariants = product.variants.filter((v: any) => {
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

    // ۴. تشخیص اتمام انتخاب‌ها
    const matchedVariant = product.variants?.find((variant: any) => {
        if (variant.options.length !== Object.keys(selectedOptions).length) return false;
        return Object.entries(selectedOptions).every(([attrName, selectedVal]) => {
            return variant.options.some((vo: any) => vo.option.attribute.name === attrName && vo.option.value === selectedVal);
        });
    });

    const hasVariants = product.variants && product.variants.length > 0;
    const isAllSelected = hasVariants ? matchedVariant !== undefined : true;

    // ۵. ریاضیات تخفیف و قیمت‌گذاری
    const originalPrice = matchedVariant ? matchedVariant.price : product.basePrice;
    const variantDiscount = matchedVariant?.discountPercent || 0;
    const productDiscount = product.discountPercent || 0;

    const appliedDiscount = variantDiscount > 0 ? variantDiscount : productDiscount;
    const finalPrice = appliedDiscount > 0
        ? originalPrice - Math.floor((originalPrice * appliedDiscount) / 100)
        : originalPrice;

    const savedAmount = originalPrice - finalPrice;
    const stock = matchedVariant ? matchedVariant.stockCount : product.stock;
    const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";

    const handleAddToCart = () => {
        if (hasVariants && !matchedVariant) return;
        if (stock <= 0) return;

        const variantName = hasVariants ? Object.values(selectedOptions).join(" - ") : "ساده";
        const targetId = hasVariants ? matchedVariant.id : product.id;

        addItem({
            id: targetId,
            productId: product.id,
            name: product.name,
            price: finalPrice,
            originalPrice: originalPrice,
            discountPercent: appliedDiscount,
            quantity: 1,
            image: mainImage,
            variantName: variantName,
            stock: stock
        });

        setIsAdded(true);
        setTimeout(() => setIsAdded(false), 2000);
    };

    // ۶. انتخاب خودکار (هوشمندانه اولین گزینه موجود را لود می‌کند تا کاربر گیج نشود)
    useEffect(() => {
        if (product.variants && product.variants.length > 0 && Object.keys(selectedOptions).length === 0) {
            const firstAvailable = product.variants.find((v: any) => v.stockCount > 0) || product.variants[0];
            if (firstAvailable) {
                const initialSelections: Record<string, string> = {};
                firstAvailable.options.forEach((vo: any) => {
                    initialSelections[vo.option.attribute.name] = vo.option.value;
                });
                setSelectedOptions(initialSelections);
            }
        }
    }, [product.variants]);

    return (
        <div className="space-y-6">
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
                                                    // 🔥 تغییر مهم: اگر قابل انتخاب است و الان انتخاب نشده، پس انتخابش کن (دی‌سلکت غیرفعال شد)
                                                    if (isAvailable && !isSelected) {
                                                        handleOptionChange(attrName, val);
                                                    }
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
                        <span className="text-xs font-bold text-green-600 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                            موجود در انبار
                        </span>
                    ) : (
                        <span className="text-xs font-bold text-red-600 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">
                            ناموجود
                        </span>
                    )
                ) : (
                    <span className="text-xs font-bold text-yellow-600 bg-yellow-500/10 px-3 py-1 rounded-full border border-yellow-500/20">
                        در حال انتخاب...
                    </span>
                )}
            </div>

            <button
                onClick={handleAddToCart}
                disabled={!isAllSelected || stock <= 0 || isAdded}
                className={`w-full flex items-center justify-center gap-2 h-14 rounded-2xl font-black transition-all ${isAdded
                    ? "bg-green-500 text-white shadow-lg shadow-green-500/30"
                    : "bg-primary text-primary-foreground hover:opacity-90 hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    }`}
            >
                {isAdded ? (
                    <>
                        <CheckCircle2 className="w-5 h-5 animate-bounce" />
                        اضافه شد
                    </>
                ) : (
                    <>
                        <ShoppingCart className="w-5 h-5" />
                        {!isAllSelected
                            ? "لطفاً ویژگی‌ها را تکمیل کنید"
                            : stock > 0
                                ? "افزودن به سبد خرید"
                                : "ناموجود"}
                    </>
                )}
            </button>
        </div>
    );
}