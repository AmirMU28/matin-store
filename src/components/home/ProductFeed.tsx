"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/storefront/ProductCard";
import type { ProductFeedPage } from "@/lib/product-feed";

type LoadingState = "idle" | "loading" | "error" | "done";

export default function ProductFeed({ initial }: { initial: ProductFeedPage }) {
    const [products, setProducts] = useState(initial.products);
    const [status, setStatus] = useState<LoadingState>(initial.nextCursor ? "idle" : "done");
    const nextCursor = useRef(initial.nextCursor);
    const inFlight = useRef(false);
    const sentinel = useRef<HTMLDivElement>(null);

    const loadMore = useCallback(async () => {
        const after = nextCursor.current;
        if (!after || inFlight.current) return;

        inFlight.current = true;
        setStatus("loading");
        try {
            const response = await fetch(`/api/products/feed?after=${encodeURIComponent(after)}`);
            if (!response.ok) throw new Error("Could not load the next products");
            const page: ProductFeedPage = await response.json();

            nextCursor.current = page.nextCursor;
            setProducts((current) => [...current, ...page.products]);
            setStatus(page.nextCursor ? "idle" : "done");
        } catch {
            setStatus("error");
        } finally {
            inFlight.current = false;
        }
    }, []);

    useEffect(() => {
        const target = sentinel.current;
        if (status !== "idle" || !target || !("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                observer.disconnect();
                void loadMore();
            }
        });
        observer.observe(target);
        return () => observer.disconnect();
    }, [loadMore, products.length, status]);

    return (
        <>
            <ul className="mx-auto flex max-w-[68.5rem] flex-wrap justify-center gap-3 md:gap-6">
                {products.map((product) => (
                    <li key={product.id} className="flex min-w-0 max-w-44 basis-[calc(50%_-_0.375rem)] sm:max-w-64 md:basis-[calc(25%_-_1.125rem)] [&>div]:w-full">
                        <ProductCard product={product} />
                    </li>
                ))}
            </ul>
            <div ref={sentinel} className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                {status !== "done" && (
                    <button
                        type="button"
                        onClick={loadMore}
                        disabled={status === "loading"}
                        className="min-h-11 rounded-lg border px-4 text-sm font-bold hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60"
                    >
                        {status === "loading" ? "در حال بارگذاری…" : status === "error" ? "تلاش دوباره" : "نمایش محصولات بیشتر"}
                    </button>
                )}
                <Link href="/products" prefetch={false} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    همهٔ محصولات
                </Link>
                <span role="status" className={status === "error" ? "w-full text-center text-sm text-foreground/75" : "sr-only"}>
                    {status === "error" ? "بارگذاری محصولات انجام نشد." : status === "loading" ? "در حال دریافت محصولات بیشتر." : `${products.length.toLocaleString("fa-IR")} محصول نمایش داده شد.`}
                </span>
            </div>
        </>
    );
}
