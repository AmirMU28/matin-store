"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useWishlist } from "@/components/storefront/WishlistProvider";

export default function WishlistButton({ productId }: { productId: string }) {
    const { ids, loading, signedIn, update } = useWishlist();
    const [pending, setPending] = useState(false);
    const router = useRouter();
    const isWished = ids.has(productId);

    async function toggleWishlist(event: React.MouseEvent) {
        event.preventDefault();
        event.stopPropagation();
        if (!signedIn) {
            router.push("/login");
            return;
        }
        setPending(true);
        try {
            const response = await fetch("/api/wishlist", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
            });
            if (response.status === 401) router.push("/login");
            if (response.ok) {
                const data = await response.json();
                update(productId, data.status === "added");
            }
        } catch {
            // A failed request leaves the last confirmed state visible.
        } finally {
            setPending(false);
        }
    }

    return (
        <button type="button" onClick={toggleWishlist} disabled={loading || pending} aria-pressed={isWished}
            aria-label={isWished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
            className="absolute left-0 top-0 z-30 rounded-br-2xl bg-background/80 p-2.5 text-foreground/40 shadow-sm hover:text-red-500 disabled:opacity-50">
            <Heart className={`size-5 ${isWished ? "fill-red-500 text-red-500" : ""}`} />
        </button>
    );
}
