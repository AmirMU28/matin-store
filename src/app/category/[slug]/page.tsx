import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { catalogCard } from "@/lib/catalog-card";
import { catalogPage, catalogPageSize, listingPath, type CatalogQuery } from "@/lib/catalog-pagination";
import { listExplorePaths } from "@/lib/explore";
import { breadcrumbSchema, decodeRouteSlug, detailPath, pageMetadata, serializeJsonLd } from "@/lib/seo";
import ProductCard from "@/components/storefront/ProductCard";
import CatalogPagination from "@/components/storefront/CatalogPagination";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<CatalogQuery> };

const getCategory = cache(async (slug: string) => {
    const select = { id: true, name: true, slug: true };
    const decoded = decodeRouteSlug(slug);
    return await db.category.findUnique({ where: { slug }, select })
        ?? (decoded === slug ? null : await db.category.findUnique({ where: { slug: decoded }, select }))
        ?? db.category.findFirst({
        where: { OR: [{ name: decoded }, { slug: decoded.replace(/-/g, " ") }, { slug: decoded.replace(/\s+/g, "-") }] },
        select, orderBy: { id: "asc" },
    });
});

const categoryProductCount = cache((categoryId: string) => db.product.count({ where: { categoryId, isArchived: false } }));

export async function generateMetadata({ params, searchParams }: Props) {
    const [{ slug }, query] = await Promise.all([params, searchParams]);
    const category = await getCategory(slug);
    if (!category) notFound();
    const page = catalogPage(query.page);
    const total = await categoryProductCount(category.id);
    if (page > 1 && page > Math.ceil(total / catalogPageSize)) notFound();
    return pageMetadata({
        title: `خرید ${category.name}${page > 1 ? `، صفحه ${page.toLocaleString("fa-IR")}` : ""} | متین هوم`,
        description: `محصولات دستهٔ ${category.name} را در فروشگاه متین هوم ببینید و مقایسه کنید.`,
        path: listingPath(detailPath("category", category.slug), page),
        index: total > 0,
    });
}

export default async function CategoryPage({ params, searchParams }: Props) {
    const [{ slug }, query] = await Promise.all([params, searchParams]);
    const category = await getCategory(slug);
    if (!category) notFound();
    const path = detailPath("category", category.slug);
    const page = catalogPage(query.page);
    if ((category.slug !== slug && category.slug !== decodeRouteSlug(slug)) || (query.page !== undefined && (page === 1 || query.page !== String(page)))) {
        permanentRedirect(listingPath(path, page));
    }

    const [total, products, explore] = await Promise.all([
        categoryProductCount(category.id),
        db.product.findMany({
            where: { categoryId: category.id, isArchived: false }, select: catalogCard,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: catalogPageSize, skip: (page - 1) * catalogPageSize,
        }),
        page === 1 ? listExplorePaths({ slug: category.slug }) : [],
    ]);
    const pages = Math.ceil(total / catalogPageSize);
    if (page > 1 && page > pages) notFound();
    return (
        <main className="container mx-auto max-w-[1400px] px-4 py-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema([
                { title: "دسته‌بندی‌ها", path: "/categories" }, { title: category.name, path },
            ])) }} />
            <Link href="/categories" className="text-sm underline">دسته‌بندی‌ها</Link>
            <h1 className="mt-3 text-3xl font-black">{category.name}</h1>
            <p className="mb-6 mt-2 text-sm text-foreground/65">{total.toLocaleString("fa-IR")} محصول</p>
            {products.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div> : <p className="rounded-2xl border border-border p-5">هنوز محصولی در این دسته ثبت نشده است.</p>}
            <CatalogPagination path={path} page={page} pages={pages} />
            {explore.length > 0 && <section className="mt-8">
                <h2 className="mb-3 font-bold">خرید بر اساس سایز و جنس</h2>
                <ul className="flex flex-wrap gap-2">{explore.slice(0, 24).map(({ path, title }) => (
                    <li key={path}><Link className="inline-block rounded-xl border border-border px-3 py-2 text-sm" href={path}>{title}</Link></li>
                ))}</ul>
            </section>}
        </main>
    );
}
