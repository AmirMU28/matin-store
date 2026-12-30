import { notFound, permanentRedirect } from "next/navigation";
import { catalogPage, catalogPageSize, listingPath, type CatalogQuery } from "@/lib/catalog-pagination";
import { catalogCard } from "@/lib/catalog-card";
import { productSearchQuery, searchTerm } from "@/lib/product-search";
import { pageMetadata } from "@/lib/seo";
import CatalogPagination from "@/components/storefront/CatalogPagination";
import { db } from "@/lib/db";
import { measureStorefront } from "@/lib/storefront-timing";
import Link from "next/link";
import { PackageX, SearchX } from "lucide-react";
import ProductCard from "@/components/storefront/ProductCard"; // 🔥 کامپوننت فوق‌العاده‌مان اضافه شد

type Props = { searchParams: Promise<CatalogQuery> };

async function loadCatalog(term: string, skip: number) {
    const where = { isArchived: false };
    if (term) {
        const matches = await measureStorefront("catalog.search", () =>
            db.$queryRaw<{ id: string; total: number }[]>(productSearchQuery(term, catalogPageSize, skip)));
        if (!matches.length) return { totalCount: 0, products: [] };
        const cards = await measureStorefront("catalog.cards", () => db.product.findMany({
            where: { ...where, id: { in: matches.map(row => row.id) } }, select: catalogCard,
        }));
        const byId = new Map(cards.map(card => [card.id, card]));
        return { totalCount: matches[0].total, products: matches.flatMap(row => byId.get(row.id) ?? []) };
    }
    const [totalCount, products] = await Promise.all([
        measureStorefront("catalog.count", () => db.product.count({ where })),
        measureStorefront("catalog.cards", () => db.product.findMany({
            where, select: catalogCard, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: catalogPageSize, skip,
        })),
    ]);
    return { totalCount, products };
}

export async function generateMetadata({ searchParams }: Props) {
    const query = await searchParams;
    const q = searchTerm(query.search);
    const page = catalogPage(query.page);
    return pageMetadata({
        title: q ? `جست‌وجوی «${q}» | متین هوم` : `محصولات کالای خواب${page > 1 ? `، صفحه ${page.toLocaleString("fa-IR")}` : ""} | متین هوم`,
        description: "انواع روتختی، بالش، پتو و دیگر محصولات کالای خواب را در متین هوم ببینید و مقایسه کنید.",
        path: listingPath("/products", page, q),
        index: !q,
    });
}

export default async function ProductsPage({ searchParams }: Props) {
    const query = await searchParams;
    const searchQuery = searchTerm(query.search);
    const currentPage = catalogPage(query.page);
    if (query.page !== undefined && (currentPage === 1 || query.page !== String(currentPage))) {
        permanentRedirect(listingPath("/products", currentPage, searchQuery));
    }

    const { totalCount, products } = await loadCatalog(searchQuery, (currentPage - 1) * catalogPageSize);
    const totalPages = Math.ceil(totalCount / catalogPageSize);
    if (currentPage > 1 && currentPage > totalPages) notFound();

    return (
        <main className="container mx-auto px-4 py-6 md:py-12 max-w-[1400px]">
            {/* هدر صفحه */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 md:mb-10 pb-4 md:pb-6 border-b border-border/50">
                <div>
                    <h1 className="text-2xl md:text-4xl font-black text-foreground mb-2">
                        {searchQuery ? `نتیجه جستجو: "${searchQuery}"` : "تمام محصولات فروشگاه"}
                    </h1>
                    <p className="text-xs md:text-sm text-foreground/60">
                        {searchQuery ? "محصولات منطبق با کلمه کلیدی شما" : "جدیدترین کالاهای خواب متین را کشف کنید"}
                    </p>
                </div>
                <span className="bg-primary/10 text-primary px-4 py-2 rounded-full text-xs md:text-sm font-bold w-fit">
                    {totalCount} محصول پیدا شد
                </span>
            </div>

            {searchQuery && (
                <div className="mb-6 md:mb-8">
                    <Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-primary bg-primary/5 px-4 py-2 rounded-lg hover:bg-primary/10 transition-colors">
                        ← بازگشت به همه محصولات
                    </Link>
                </div>
            )}

            {/* لیست محصولات */}
            {products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-secondary/5 rounded-3xl border border-border/50">
                    <div className="w-16 h-16 bg-card text-foreground/40 rounded-full flex items-center justify-center mb-4 shadow-sm">
                        {searchQuery ? <SearchX className="w-8 h-8" /> : <PackageX className="w-8 h-8" />}
                    </div>
                    <p className="font-bold text-base text-foreground/70">
                        {searchQuery ? "هیچ محصولی با این نام پیدا نکردیم." : "هنوز محصولی در فروشگاه ثبت نشده است."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {/* 🔥 جادوی تمیزی کد: فقط کامپوننت ProductCard را صدا زدیم */}
                    {products.map((product, index) => (
                        <ProductCard key={product.id} product={product} imagePriority={index === 0 ? "high" : index === 1 ? "early" : undefined} />
                    ))}
                </div>
            )}

            <CatalogPagination path="/products" page={currentPage} pages={totalPages} search={searchQuery} />
        </main>
    );
}
