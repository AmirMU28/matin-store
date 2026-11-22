import Link from "next/link";
import { listingPath } from "@/lib/catalog-pagination";

export default function CatalogPagination({ path, page, pages, search = "" }: { path: string; page: number; pages: number; search?: string }) {
    if (pages <= 1) return null;
    const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((number) => number >= 1 && number <= pages).sort((a, b) => a - b);
    return <nav aria-label="صفحه‌بندی" className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-6">
        {page > 1 && <Link href={listingPath(path, page - 1, search)} className="rounded-lg border border-border px-3 py-2 text-sm" rel="prev">قبلی</Link>}
        {numbers.map((number, i) => <span className="flex items-center gap-2" key={number}>
            {i > 0 && number - numbers[i - 1] > 1 && <span aria-hidden="true">…</span>}
            <Link href={listingPath(path, number, search)} aria-current={number === page ? "page" : undefined}
                className={`rounded-lg border border-border px-3 py-2 text-sm ${number === page ? "bg-foreground font-bold text-background" : ""}`}>{number.toLocaleString("fa-IR")}</Link>
        </span>)}
        {page < pages && <Link href={listingPath(path, page + 1, search)} className="rounded-lg border border-border px-3 py-2 text-sm" rel="next">بعدی</Link>}
    </nav>;
}
