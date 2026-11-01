"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface WishlistButtonProps {
    productId: string;
    initialIsWished?: boolean;
}

export default function WishlistButton({ productId, initialIsWished = false }: WishlistButtonProps) {
    const { data: session } = useSession();
    const router = useRouter();
    const [isWished, setIsWished] = useState(initialIsWished);
    const [isLoading, setIsLoading] = useState(false);

    const toggleWishlist = async (e: React.MouseEvent) => {
        e.preventDefault(); // برای جلوگیری از کلیک شدن لینکِ کارت محصول

        if (!session) {
            router.push("/login"); // اگر لاگین نبود بفرستش صفحه ورود
            return;
        }

        // تغییر ظاهر فوری (Optimistic UI) برای حس سرعت بالا
        setIsWished(!isWished);
        setIsLoading(true);

        try {
            const res = await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId })
            });
            const data = await res.json();

            if (!res.ok) {
                setIsWished(isWished); // اگر ارور داد برگرد به حالت قبل
            } else {
                setIsWished(data.status === "added");
                window.dispatchEvent(new Event("update-wishlist-count"));
            }
        } catch (error) {
            setIsWished(isWished); // بازگشت به حالت قبل در صورت قطعی اینترنت
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <button
            onClick={toggleWishlist}
            disabled={isLoading}
            aria-label="افزودن به علاقه‌مندی‌ها"
            className="absolute top-2 left-2 z-10 p-2 bg-background/80 backdrop-blur-md rounded-full text-foreground/40 hover:text-red-500 transition-all shadow-sm group"
        >
            <Heart
                className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-300 ${isWished
                    ? "fill-red-500 text-red-500 scale-110"
                    : "group-hover:scale-110"
                    }`}
            />
        </button>
    );
}