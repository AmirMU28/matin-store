"use client";

import { Button } from "@/components/ui/button";
import { ShoppingBag, Plus, Minus, Trash2, ArrowLeft } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import Link from "next/link";

interface AddToCartProps {
    product: {
        id: string; // این آیدیِ دقیق همون تنوع (مثلاً تخت آبی) است
        name: string;
        price: number;
        originalPrice?: number;
        discountPercent?: number;
        category?: string;
        image: string;
        stock: number;
    };
    variantName?: string; // 🔥 این خط اضافه شد تا پاپ‌آپ بتونه نام سایز/رنگ رو به دکمه پاس بده
}

export default function AddToCartButton({ product, variantName = "ساده" }: AddToCartProps) {
    const { items, addItem, updateQuantity, removeItem } = useCartStore();

    // چک کردن هوشمند: آیا دقیقاً همین تنوع تو سبد هست؟
    const cartItem = items.find((item) => item.id === product.id);

    const handleAdd = () => {
        addItem({
            id: product.id,
            productId: product.id, // آیدی اصلی کالا برای لینک دادن به صفحه محصول در سبد خرید
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice || product.price,
            discountPercent: product.discountPercent || 0,
            quantity: 1,
            image: product.image || "/images/matin-logo.png",
            variantName: variantName,
            stock: product.stock
        });
    };

    const handleIncrease = () => {
        if (cartItem && cartItem.quantity < product.stock) {
            updateQuantity(product.id, cartItem.quantity + 1);
        }
    };

    const handleDecrease = () => {
        if (cartItem) {
            if (cartItem.quantity > 1) {
                updateQuantity(product.id, cartItem.quantity - 1);
            } else {
                removeItem(product.id);
            }
        }
    };

    if (!cartItem) {
        return (
            <Button
                onClick={handleAdd}
                size="lg"
                disabled={product.stock === 0}
                className="w-full h-14 rounded-2xl text-lg font-black shadow-md bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <ShoppingBag className="ml-2 w-5 h-5" />
                {product.stock === 0 ? "ناموجود" : "افزودن به سبد خرید"}
            </Button>
        );
    }

    return (
        <div className="w-full flex items-center justify-between gap-3 h-14 bg-secondary/5 border border-border/50 rounded-2xl p-1.5 shadow-sm transition-all animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-2 bg-background rounded-xl px-1.5 py-1 shadow-sm border border-border/30 h-full">
                <button onClick={handleIncrease} disabled={cartItem.quantity >= product.stock} className="w-8 h-full flex items-center justify-center rounded-lg bg-secondary/20 hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-40">
                    <Plus className="w-4 h-4" />
                </button>
                <span className="font-bold text-sm w-5 text-center select-none text-foreground flex-shrink-0">
                    {cartItem.quantity.toLocaleString('fa-IR')}
                </span>
                <button onClick={handleDecrease} className={`w-8 h-full flex items-center justify-center rounded-lg transition-colors ${cartItem.quantity === 1 ? "bg-destructive/10 hover:bg-destructive/20 text-destructive" : "bg-secondary/20 hover:bg-secondary/40 text-foreground"}`}>
                    {cartItem.quantity === 1 ? <Trash2 className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                </button>
            </div>
            <Link href="/cart" className="flex-1 h-full">
                <Button variant="default" className="w-full h-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm flex items-center justify-center gap-1.5 text-sm">
                    تکمیل خرید <ArrowLeft className="w-4 h-4" />
                </Button>
            </Link>
        </div>
    );
}