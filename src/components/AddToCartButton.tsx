"use client";

import { Button } from "@/components/ui/button";
import { ShoppingBag, Plus, Minus, Trash2, ArrowLeft } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import Link from "next/link";

interface AddToCartProps {
    product: {
        id: string;
        name: string;
        price: number;
        originalPrice?: number;
        discountPercent?: number;
        category?: string;
        image: string;
        stock: number;
    };
}

export default function AddToCartButton({ product }: AddToCartProps) {
    // گرفتن توابع و آیتم‌ها از Zustand
    const { items, addItem, updateQuantity, removeItem } = useCartStore();

    // بررسی اینکه آیا این محصول در حال حاضر در سبد خرید وجود دارد یا خیر
    const cartItem = items.find((item) => item.id === product.id);

    // افزودن برای اولین بار
    const handleAdd = () => {
        addItem({
            id: product.id,
            productId: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice || product.price,
            discountPercent: product.discountPercent || 0,
            quantity: 1,
            image: product.image || "/images/matin-logo.png",
            variantName: "ساده", // اگر سیستم متغیرها (رنگ/سایز) جدا مدیریت می‌شود، اینجا باید آپدیت شود
            stock: product.stock
        });
    };

    // افزایش تعداد
    const handleIncrease = () => {
        if (cartItem && cartItem.quantity < product.stock) {
            updateQuantity(product.id, cartItem.quantity + 1);
        }
    };

    // کاهش تعداد یا حذف (اگر 1 بود)
    const handleDecrease = () => {
        if (cartItem) {
            if (cartItem.quantity > 1) {
                updateQuantity(product.id, cartItem.quantity - 1);
            } else {
                removeItem(product.id);
            }
        }
    };

    // حالت اول: محصول در سبد خرید نیست
    if (!cartItem) {
        return (
            <Button
                onClick={handleAdd}
                size="lg"
                disabled={product.stock === 0}
                className="w-full sm:w-1/2 h-14 rounded-2xl text-lg font-bold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <ShoppingBag className="ml-2 w-5 h-5" />
                {product.stock === 0 ? "ناموجود" : "افزودن به سبد خرید"}
            </Button>
        );
    }

    // حالت دوم: محصول در سبد خرید است (دکمه دو تکه)
    return (
        <div className="w-full sm:w-1/2 flex items-center justify-between gap-3 h-14 bg-secondary/5 border border-border/50 rounded-2xl p-1.5 shadow-sm transition-all animate-in fade-in zoom-in-95 duration-200">

            {/* بخش سمت راست: مدیریت تعداد */}
            <div className="flex items-center gap-2 bg-background rounded-xl px-1.5 py-1 shadow-sm border border-border/30 h-full">
                <button
                    onClick={handleIncrease}
                    disabled={cartItem.quantity >= product.stock}
                    aria-label="افزایش تعداد"
                    className="w-8 h-full flex items-center justify-center rounded-lg bg-secondary/20 hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-40"
                >
                    <Plus className="w-4 h-4" />
                </button>

                <span className="font-bold text-sm w-5 text-center select-none text-foreground flex-shrink-0">
                    {cartItem.quantity.toLocaleString('fa-IR')}
                </span>

                <button
                    onClick={handleDecrease}
                    aria-label={cartItem.quantity === 1 ? "حذف از سبد" : "کاهش تعداد"}
                    className={`w-8 h-full flex items-center justify-center rounded-lg transition-colors ${cartItem.quantity === 1
                            ? "bg-destructive/10 hover:bg-destructive/20 text-destructive"
                            : "bg-secondary/20 hover:bg-secondary/40 text-foreground"
                        }`}
                >
                    {cartItem.quantity === 1 ? <Trash2 className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                </button>
            </div>

            {/* بخش سمت چپ: رفتن به سبد خرید */}
            <Link href="/cart" className="flex-1 h-full">
                <Button variant="default" className="w-full h-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm flex items-center justify-center gap-1.5 text-sm">
                    سبد خرید
                    <ArrowLeft className="w-4 h-4" />
                </Button>
            </Link>
        </div>
    );
}