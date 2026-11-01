"use client";

import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";

export default function WishlistButton({ productId }: { productId: string }) {
    const [isWished, setIsWished] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    // 🚀 گرفتن وضعیت قلب از دیتابیس در زمان لود شدن صفحه
    useEffect(() => {
        const checkWishlistStatus = async () => {
            try {
                const res = await fetch(`/api/wishlist/check?productId=${productId}`);
                if (res.ok) {
                    const data = await res.json();
                    setIsWished(data.isWished);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setIsLoading(false);
            }
        };
        checkWishlistStatus();
    }, [productId]);

    const toggleWishlist = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation(); // 🔥 بسیار مهم: تا وقتی روی قلب میزنه، وارد صفحه محصول نشه

        // تغییر رنگ سریع برای حس بهتر کاربر
        const previousState = isWished;
        setIsWished(!isWished);

        try {
            const res = await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId })
            });

            if (res.status === 401) {
                setIsWished(previousState); // برگرداندن رنگ
                router.push("/login");
                return;
            }

            if (res.ok) {
                const data = await res.json();
                setIsWished(data.status === "added");
                // 🔥 ارسال سیگنال به هدر برای آپدیت عدد
                window.dispatchEvent(new Event("update-wishlist-count"));
            } else {
                setIsWished(previousState);
            }
        } catch (error) {
            setIsWished(previousState);
        }
    };

    return (
        <button
            onClick={toggleWishlist}
            disabled={isLoading}
            aria-label="افزودن به علاقه‌مندی‌ها"
            className="absolute top-0 left-0 z-30 p-2.5 bg-background/80 backdrop-blur-md text-foreground/40 hover:text-red-500 transition-all rounded-br-2xl shadow-sm group disabled:opacity-50"
        >
            <Heart className={`w-5 h-5 transition-colors ${isWished ? "fill-red-500 text-red-500" : "group-hover:fill-red-500/20"}`} />
        </button>
    );
}