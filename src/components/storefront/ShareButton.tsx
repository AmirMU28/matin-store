"use client";

import { useState } from "react";
import { Share2, CheckCircle2 } from "lucide-react";

type ShareButtonProps = {
    title: string;
    text: string;
};

export default function ShareButton({ title, text }: ShareButtonProps) {
    const [isCopied, setIsCopied] = useState(false);

    const handleShare = async () => {
        const currentUrl = window.location.href; // گرفتن آدرس دقیق همین صفحه

        // بررسی اینکه آیا مرورگر از منوی اشتراک‌گذاری موبایل پشتیبانی می‌کند یا خیر
        if (navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    text: text,
                    url: currentUrl,
                });
            } catch (error) {
                console.log("اشتراک‌گذاری لغو شد یا خطایی رخ داد", error);
            }
        } else {
            // اگر در کامپیوتر بود (یا مرورگر قدیمی)، لینک را کپی کن
            try {
                await navigator.clipboard.writeText(currentUrl);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2000); // بعد از ۲ ثانیه برگرد به حالت اول
            } catch (error) {
                alert("مرورگر شما از کپی خودکار پشتیبانی نمی‌کند.");
            }
        }
    };

    return (
        <button
            onClick={handleShare}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${isCopied
                    ? "bg-green-500/10 text-green-600 border border-green-500/20"
                    : "bg-secondary/10 text-secondary hover:bg-secondary hover:text-white"
                }`}
        >
            {isCopied ? (
                <>
                    <CheckCircle2 className="w-4 h-4" /> لینک مقاله کپی شد!
                </>
            ) : (
                <>
                    <Share2 className="w-4 h-4" /> اشتراک‌گذاری با دوستان
                </>
            )}
        </button>
    );
}