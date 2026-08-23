"use client";

import { useCartStore } from "@/store/useCartStore";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CartPage() {
    const [isMounted, setIsMounted] = useState(false);

    // 🔥 تابع getTotalSavings هم از استور استخراج شد
    const { items, removeItem, updateQuantity, getTotalPrice, getTotalSavings } = useCartStore();

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <div className="min-h-screen flex items-center justify-center">در حال بارگذاری سبد خرید...</div>;
    }

    if (items.length === 0) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center text-center space-y-4">
                <div className="w-20 h-20 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mb-2">
                    <ShoppingBag className="w-10 h-10" />
                </div>
                <h1 className="text-2xl font-black text-foreground">سبد خرید شما خالی است</h1>
                <p className="text-foreground/50 text-sm">هنوز هیچ محصولی به سبد خرید خود اضافه نکرده‌اید.</p>
                <Link href="/products" className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-opacity">
                    بازگشت به فروشگاه <ArrowLeft className="w-4 h-4" />
                </Link>
            </div>
        );
    }

    const totalSavings = getTotalSavings();

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
            <div className="flex items-center gap-3 mb-8">
                <ShoppingBag className="w-8 h-8 text-primary" />
                <h1 className="text-2xl md:text-3xl font-black text-foreground">سبد خرید</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* لیست محصولات */}
                <div className="lg:col-span-2 space-y-4">
                    {items.map((item) => (
                        <div key={item.id} className="bg-card p-4 rounded-3xl border border-border/50 shadow-sm flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                            <div className="w-full sm:w-24 h-24 bg-secondary/10 rounded-2xl overflow-hidden shrink-0 border border-border/50">
                                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            </div>

                            <div className="flex-1 text-center sm:text-right w-full">
                                <h3 className="font-bold text-base text-foreground line-clamp-1">{item.name}</h3>
                                <p className="text-xs font-bold text-foreground/50 mt-1 bg-secondary/10 inline-block px-2 py-0.5 rounded-md">
                                    {item.variantName}
                                </p>

                                {/* 🔥 نمایش قیمت خط‌خورده و تخفیف */}
                                <div className="text-primary font-black mt-2 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                                    {item.discountPercent > 0 && (
                                        <span className="text-xs text-foreground/40 line-through font-normal">
                                            {item.originalPrice.toLocaleString("fa-IR")}
                                        </span>
                                    )}
                                    <div className="flex items-center gap-2 justify-center sm:justify-start">
                                        <span>{item.price.toLocaleString("fa-IR")} <span className="text-xs font-normal text-foreground">تومان</span></span>
                                        {item.discountPercent > 0 && (
                                            <span className="bg-red-500/10 text-red-500 text-[10px] px-1.5 py-0.5 rounded-md border border-red-500/20">
                                                {item.discountPercent}٪
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-border/50 pt-4 sm:pt-0">
                                <div className="flex items-center bg-background border border-border/50 rounded-xl overflow-hidden">
                                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-10 h-10 flex items-center justify-center hover:bg-secondary/10 transition-colors text-foreground">
                                        <Minus className="w-4 h-4" />
                                    </button>
                                    <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= item.stock} className="w-10 h-10 flex items-center justify-center hover:bg-secondary/10 transition-colors text-foreground disabled:opacity-30 disabled:cursor-not-allowed">
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                                <button onClick={() => removeItem(item.id)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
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

                            {/* 🔥 نمایش سود مشتری در فاکتور */}
                            {totalSavings > 0 && (
                                <div className="flex items-center justify-between text-green-600 font-bold bg-green-500/10 p-2 rounded-xl border border-green-500/20">
                                    <span>سود شما از این خرید:</span>
                                    <span>{totalSavings.toLocaleString("fa-IR")} تومان</span>
                                </div>
                            )}

                            <div className="flex items-center justify-between text-foreground/70">
                                <span>هزینه ارسال:</span>
                                <span className="font-bold">وابسته به آدرس</span>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                            <span className="font-bold">مبلغ قابل پرداخت:</span>
                            <span className="text-xl font-black text-primary">
                                {getTotalPrice().toLocaleString("fa-IR")} <span className="text-xs font-normal text-foreground">تومان</span>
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