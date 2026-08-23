"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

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
            <button type="submit" className="absolute left-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-foreground/50 hover:text-primary transition-colors">
                <Search className="w-4 h-4" />
            </button>
        </form>
    );
}