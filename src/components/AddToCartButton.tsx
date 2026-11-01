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
    const { items, addItem, updateQuantity, removeItem } = useCartStore();
    const cartItem = items.find((item) => item.id === product.id);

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
            variantName: "ساده",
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
                size="sm"
                disabled={product.stock === 0}
                className="w-full h-10 sm:h-12 rounded-xl text-xs sm:text-sm font-bold shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <ShoppingBag className="ml-1.5 w-4 h-4" />
                {product.stock === 0 ? "ناموجود" : "افزودن به سبد"}
            </Button>
        );
    }

    return (
        <div className="w-full flex items-center justify-between gap-1 sm:gap-2 h-10 sm:h-12 bg-secondary/10 border border-border/50 rounded-xl p-1 shadow-sm transition-all animate-in fade-in zoom-in-95 duration-200">

            {/* مدیریت تعداد (سمت راست) */}
            <div className="flex items-center gap-1 sm:gap-2 bg-background rounded-lg px-1 py-1 shadow-sm border border-border/30 h-full">
                <button
                    onClick={handleIncrease}
                    disabled={cartItem.quantity >= product.stock}
                    className="w-6 h-full flex items-center justify-center rounded-md bg-secondary/20 hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-40"
                >
                    <Plus className="w-3 h-3" />
                </button>

                <span className="font-bold text-xs w-4 text-center select-none text-foreground flex-shrink-0">
                    {cartItem.quantity.toLocaleString('fa-IR')}
                </span>

                <button
                    onClick={handleDecrease}
                    className={`w-6 h-full flex items-center justify-center rounded-md transition-colors ${cartItem.quantity === 1
                            ? "bg-destructive/10 hover:bg-destructive/20 text-destructive"
                            : "bg-secondary/20 hover:bg-secondary/40 text-foreground"
                        }`}
                >
                    {cartItem.quantity === 1 ? <Trash2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                </button>
            </div>

            {/* رفتن به سبد (سمت چپ) */}
            <Link href="/cart" className="flex-1 h-full">
                <Button variant="default" className="w-full h-full rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm flex items-center justify-center gap-1 text-[10px] sm:text-xs p-0">
                    تکمیل خرید
                    <ArrowLeft className="w-3 h-3 hidden sm:block" />
                </Button>
            </Link>
        </div>
    );
}