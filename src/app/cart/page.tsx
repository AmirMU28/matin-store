"use client";

import { useCartStore } from "@/store/useCartStore";
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, Truck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CartPage() {
    const [isMounted, setIsMounted] = useState(false);
    const { items, removeItem, updateQuantity, getTotalPrice, getTotalSavings } = useCartStore();

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <div className="min-h-screen flex items-center justify-center text-foreground/50 font-bold">در حال بارگذاری سبد خرید...</div>;
    }

    if (items.length === 0) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center text-center space-y-4">
                <div className="w-20 h-20 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mb-2">
                    <ShoppingBag className="w-10 h-10" />
                </div>
                <h1 className="text-2xl font-black text-foreground">سبد خرید شما خالی است</h1>
                <p className="text-foreground/50 text-sm">هنوز هیچ محصولی به سبد خرید خود اضافه نکرده‌اید.</p>
                <Link href="/products" className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
                    بازگشت به فروشگاه <ArrowLeft className="w-4 h-4" />
                </Link>
            </div>
        );
    }

    const totalSavings = getTotalSavings();
    const totalPrice = getTotalPrice();
    // 🔥 تعریف سقف ارسال رایگان (۳ میلیون تومان)
    const FREE_SHIPPING_THRESHOLD = 3000000;
    const isFreeShipping = totalPrice >= FREE_SHIPPING_THRESHOLD;
    const remainingForFreeShipping = FREE_SHIPPING_THRESHOLD - totalPrice;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
            <div className="flex items-center gap-3 mb-6">
                <ShoppingBag className="w-8 h-8 text-primary" />
                <h1 className="text-2xl md:text-3xl font-black text-foreground">سبد خرید</h1>
            </div>

            {/* 🔥 بنر داینامیکِ ارسال رایگان */}
            <div className={`mb-8 p-4 rounded-2xl border flex items-center gap-3 transition-colors ${isFreeShipping
                    ? "bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-400"
                    : "bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-400"
                }`}>
                <div className={`p-2 rounded-full ${isFreeShipping ? "bg-green-500/20" : "bg-blue-500/20"}`}>
                    <Truck className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                    <span className="font-bold text-sm md:text-base">
                        {isFreeShipping
                            ? "🎉 تبریک! سفارش شما مشمول ارسال رایگان شد."
                            : "سفارش‌های بالای ۳ میلیون تومان، ارسال رایگان!"}
                    </span>
                    {!isFreeShipping && (
                        <span className="text-xs md:text-sm font-medium opacity-80 mt-1">
                            فقط {remainingForFreeShipping.toLocaleString("fa-IR")} تومان دیگر تا ارسال رایگان فاصله دارید.
                        </span>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* لیست محصولات */}
                <div className="lg:col-span-2 space-y-4">
                    {items.map((item) => {
                        const itemTotalPrice = item.price * item.quantity;
                        const itemOriginalTotalPrice = item.originalPrice * item.quantity;
                        const itemTotalDiscount = itemOriginalTotalPrice - itemTotalPrice;

                        return (
                            <div key={item.id} className="bg-card p-4 sm:p-5 rounded-3xl border border-border/50 shadow-sm flex flex-col gap-4 hover:border-primary/30 transition-colors">
                                {/* بخش بالا: عکس و مشخصات */}
                                <div className="flex gap-4 items-start">
                                    <div className="w-24 h-24 sm:w-28 sm:h-28 bg-secondary/5 rounded-2xl overflow-hidden shrink-0 border border-border/50 relative">
                                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                        {item.discountPercent > 0 && (
                                            <span className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-black px-2 py-1 rounded-lg shadow-sm">
                                                {item.discountPercent}٪
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex-1 flex flex-col pt-1 sm:pt-2">
                                        <h3 className="font-bold text-sm sm:text-base text-foreground leading-loose line-clamp-2">
                                            {item.name}
                                        </h3>
                                        <div className="mt-2.5">
                                            <span className="text-[11px] sm:text-xs font-bold text-foreground/70 bg-secondary/10 px-3 py-1.5 rounded-xl">
                                                {item.variantName}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="w-full h-px bg-border/40"></div>

                                {/* بخش پایین: کنترل تعداد و قیمت */}
                                <div className="flex items-end justify-between">
                                    <div className="flex items-center bg-background border border-border/60 rounded-2xl overflow-hidden h-10 sm:h-11 shadow-sm">
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            disabled={item.quantity >= item.stock}
                                            className="w-10 sm:w-12 h-full flex items-center justify-center hover:bg-secondary/10 text-foreground/70 hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                        >
                                            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                                        </button>
                                        <span className="w-6 sm:w-8 text-center font-black text-sm sm:text-base select-none mt-1">
                                            {item.quantity}
                                        </span>
                                        {item.quantity === 1 ? (
                                            <button
                                                onClick={() => removeItem(item.id)}
                                                className="w-10 sm:w-12 h-full flex items-center justify-center hover:bg-destructive/10 text-destructive transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4 sm:w-4 sm:h-4" />
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                className="w-10 sm:w-12 h-full flex items-center justify-center hover:bg-secondary/10 text-foreground/70 hover:text-foreground transition-colors"
                                            >
                                                <Minus className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex flex-col items-end gap-1">
                                        {item.discountPercent > 0 && (
                                            <span className="text-[10px] sm:text-xs text-red-500 font-bold">
                                                {itemTotalDiscount.toLocaleString("fa-IR")} تومان تخفیف
                                            </span>
                                        )}
                                        <div className="font-black text-base sm:text-lg text-foreground flex items-center gap-1">
                                            {itemTotalPrice.toLocaleString("fa-IR")}
                                            <span className="text-[10px] sm:text-xs font-normal text-foreground/60">تومان</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* فاکتور و پرداخت */}
                <div className="lg:col-span-1">
                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm sticky top-24 space-y-6">
                        <h2 className="text-lg font-black border-b border-border/50 pb-4">خلاصه سفارش</h2>

                        <div className="space-y-3 text-sm">
                            <div className="flex items-center justify-between text-foreground/70">
                                <span>مجموع اقلام:</span>
                                <span className="font-bold">{items.reduce((acc, item) => acc + item.quantity, 0)} عدد</span>
                            </div>

                            {totalSavings > 0 && (
                                <div className="flex items-center justify-between text-green-600 font-bold bg-green-500/10 p-3 rounded-2xl border border-green-500/20">
                                    <span>سود شما از این خرید:</span>
                                    <span>{totalSavings.toLocaleString("fa-IR")} تومان</span>
                                </div>
                            )}

                            {/* 🔥 نمایش وضعیت هزینه ارسال در فاکتور */}
                            <div className="flex items-center justify-between text-foreground/70">
                                <span>هزینه ارسال:</span>
                                <span className={`font-bold ${isFreeShipping ? "text-green-600 dark:text-green-400" : ""}`}>
                                    {isFreeShipping ? "رایگان" : "پس کرایه (تیپاکس)"}
                                </span>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                            <span className="font-bold">مبلغ قابل پرداخت:</span>
                            <span className="text-xl font-black text-primary">
                                {totalPrice.toLocaleString("fa-IR")} <span className="text-xs font-normal text-foreground">تومان</span>
                            </span>
                        </div>

                        <Link href="/checkout" className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground h-14 rounded-2xl font-black hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
                            ثبت سفارش و پرداخت <ArrowLeft className="w-5 h-5" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}