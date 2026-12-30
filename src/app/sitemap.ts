import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { listExplorePaths } from "@/lib/explore";
import { detailPath, siteUrl } from "@/lib/seo";
import { approvals, approvedVariant } from "@/lib/variant-index";
import { variantPath } from "@/lib/variant-pages";
import { productOptions } from "@/lib/catalog-card";

async function independentVariants() {
    if (!approvals.length) return [];
    const parents = await db.product.findMany({
        where: { id: { in: approvals.map(a => a.productId) }, isArchived: false },
        select: { ...productOptions, images: { select: { url: true } } },
    });
    // Variant has no updatedAt. A parent timestamp cannot date a variant price change.
    return parents.flatMap(product => product.variants
        .filter(variant => approvedVariant(product, variant))
        .map(variant => ({ url: siteUrl(variantPath(product.slug, variant.id)) })));
}

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date();
    const [products, categories, articles, explore, variants] = await Promise.all([
        // Keep the existing public catalog and collections independent of SKU eligibility.
        db.product.findMany({ where: { isArchived: false }, select: { slug: true, updatedAt: true } }),
        db.category.findMany({ where: { products: { some: { isArchived: false } } }, select: { slug: true } }),
        db.article.findMany({ where: { isPublished: true, createdAt: { lte: now } }, select: { slug: true, updatedAt: true } }),
        listExplorePaths(),
        independentVariants(),
    ]);

    return [
        ...["/", "/products", "/categories", "/articles", "/about"].map((path) => ({ url: siteUrl(path) })),
        ...products.map(({ slug, updatedAt }) => ({ url: siteUrl(detailPath("products", slug)), lastModified: updatedAt })),
        ...variants,
        ...categories.map(({ slug }) => ({ url: siteUrl(detailPath("category", slug)) })),
        ...articles.map(({ slug, updatedAt }) => ({ url: siteUrl(detailPath("articles", slug)), lastModified: updatedAt })),
        ...explore.map(({ path }) => ({ url: siteUrl(path) })),
    ];
}
