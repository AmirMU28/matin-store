"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Check } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

interface AddToCartProps {
    product: {
        id: string;
        name: string;
        price: number; // قیمت نهایی با تخفیف
        originalPrice?: number; // 🔥 فیلد جدید: قیمت بدون تخفیف
        discountPercent?: number; // 🔥 فیلد جدید: درصد تخفیف
        category?: string;
        image: string;
        stock: number;
    };
}

export default function AddToCartButton({ product }: AddToCartProps) {
    const addItem = useCartStore((state) => state.addItem);
    const [isAdded, setIsAdded] = useState(false);

    const handleAdd = () => {
        addItem({
            id: product.id,
            productId: product.id,
            name: product.name,
            price: product.price,
            // 🔥 این دو خط اضافه شدند تا استور سبد خرید ارور ندهد
            originalPrice: product.originalPrice || product.price,
            discountPercent: product.discountPercent || 0,
            quantity: 1,
            image: product.image || "/images/matin-logo.png",
            variantName: "ساده",
            stock: product.stock
        });

        // یک افکت کوتاه برای اینکه کاربر بفهمد به سبد اضافه شد
        setIsAdded(true);
        setTimeout(() => setIsAdded(false), 2000);
    };

    return (
        <Button
            onClick={handleAdd}
            size="lg"
            className={`w-full sm:w-1/2 h-14 rounded-2xl text-lg font-bold shadow-md transition-transform duration-300 ${isAdded
                ? "bg-green-500 hover:bg-green-600 text-white shadow-green-500/20"
                : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20"
                }`}
        >
            {isAdded ? (
                <>
                    <Check className="ml-2 w-5 h-5" />
                    اضافه شد
                </>
            ) : (
                <>
                    <ShoppingBag className="ml-2 w-5 h-5" />
                    افزودن به سبد خرید
                </>
            )}
        </Button>
    );
}