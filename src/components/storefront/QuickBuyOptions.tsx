"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductOptions } from "@/lib/catalog-card";

type PurchaseOptions = {
    product: ProductOptions;
    Selector: typeof import("./VariantSelector").default;
};

export default function QuickBuyOptions({ id, path, exploreSlug }: { id: string; path: string; exploreSlug?: string }) {
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<PurchaseOptions | "error" | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const query = exploreSlug ? `?${new URLSearchParams({ explore: exploreSlug })}` : "";
        const options = fetch(`/api/products/${encodeURIComponent(id)}/options${query}`, { signal: controller.signal }).then((response) => {
            if (!response.ok) throw new Error("Could not load product options");
            return response.json() as Promise<ProductOptions>;
        });
        Promise.all([options, import("./VariantSelector")])
            .then(([product, { default: Selector }]) => {
                if (!controller.signal.aborted) setResult({ product, Selector });
            })
            .catch(() => {
                if (!controller.signal.aborted) setResult("error");
            });
        return () => controller.abort();
    }, [attempt, exploreSlug, id]);

    if (result === "error") {
        return (
            <div className="space-y-3 text-sm">
                <p role="status">دریافت گزینه‌های خرید انجام نشد.</p>
                <div className="flex flex-wrap items-center gap-4">
                    <button type="button" className="min-h-11 rounded-lg border px-3 font-bold" onClick={() => {
                        setResult(null);
                        setAttempt((value) => value + 1);
                    }}>تلاش دوباره</button>
                    <Link href={path} prefetch={false} className="underline underline-offset-4">صفحهٔ محصول</Link>
                </div>
            </div>
        );
    }
    if (!result) return <p role="status" className="text-sm">در حال دریافت گزینه‌های خرید…</p>;
    return <result.Selector product={result.product} />;
}
