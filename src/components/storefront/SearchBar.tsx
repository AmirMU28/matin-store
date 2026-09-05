"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SearchIcon } from "lucide-react";

export default function SearchBar() {
    const [query, setQuery] = useState("");
    const router = useRouter();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        // هدایت کاربر به صفحه محصولات با پارامتر جستجو
        router.push(`/products?search=${encodeURIComponent(query)}`);
    };

    return (
        <form onSubmit={handleSearch} className="relative w-full max-w-md">
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجوی محصول (مثلاً روتختی نخی)..."
                className="w-full h-11 bg-background/80 border border-border/60 rounded-2xl pr-4 pl-12 text-xs md:text-sm outline-none focus:border-primary transition-colors font-medium text-foreground"
            />
            <button
                type="submit"
                aria-label="جستجوی محصولات" // 🔥 برای درک AI Agent و رفع ارور دسترسی‌پذیری
                title="جستجو"
                // 🔥 سایز دکمه h-10 و w-10 شد تا ارور تاچ تارگت رفع شود، اما آیکون داخلش همون سایز می‌مونه
                className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center text-foreground/50 hover:text-primary transition-colors"
            >
                {/* آیکون ذره‌بین تو اینجاست (مثلا با سایز w-5 h-5) */}
                <SearchIcon className="w-5 h-5" />
            </button>
        </form>
    );
}