import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { listExplorePaths } from "@/lib/explore";
import { detailPath, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date();
    const [products, categories, articles, explore] = await Promise.all([
        db.product.findMany({ where: { isArchived: false }, select: { slug: true, updatedAt: true } }),
        db.category.findMany({ where: { products: { some: { isArchived: false } } }, select: { slug: true } }),
        db.article.findMany({ where: { isPublished: true, createdAt: { lte: now } }, select: { slug: true, updatedAt: true } }),
        listExplorePaths(),
    ]);

    return [
        ...["/", "/products", "/categories", "/articles", "/about"].map((path) => ({ url: siteUrl(path) })),
        ...products.map(({ slug, updatedAt }) => ({ url: siteUrl(detailPath("products", slug)), lastModified: updatedAt })),
        ...categories.map(({ slug }) => ({ url: siteUrl(detailPath("category", slug)) })),
        ...articles.map(({ slug, updatedAt }) => ({ url: siteUrl(detailPath("articles", slug)), lastModified: updatedAt })),
        ...explore.map(({ path }) => ({ url: siteUrl(path) })),
    ];
}
