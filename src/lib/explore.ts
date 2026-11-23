import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { catalogCard } from "@/lib/catalog-card";
import { db } from "@/lib/db";
import { decodeRouteSlug, detailPath } from "@/lib/seo";

const sizeName = "سایز";
const materialName = "جنس";

export const availableExploreVariant = {
    isActive: true,
    product: { isArchived: false, availability: { not: "UNAVAILABLE" } },
    OR: [{ stockCount: { gt: 0 } }, { product: { availability: "SOURCED" } }],
} satisfies Prisma.VariantWhereInput;

function optionFilter(name: string, value?: string): Prisma.VariantWhereInput {
    return { options: { some: { option: { value, attribute: { name } } } } };
}

export function explorePath(category: string, size: string, material: string) {
    const parts = [category, size, material];
    if (parts.some((part) => !part.trim() || part.includes("~") || part.length > 160)) return null;
    return detailPath("explore", parts.join("~"));
}

export function getExploreScope(slug: string) {
    const parts = decodeRouteSlug(slug).split("~");
    if (parts.length !== 3) return null;
    const [categorySlug, size, material] = parts;
    const path = explorePath(categorySlug, size, material);
    if (!path) return null;

    const variantFilter = {
        ...availableExploreVariant,
        AND: [optionFilter(sizeName, size), optionFilter(materialName, material)],
    } satisfies Prisma.VariantWhereInput;
    return { categorySlug, size, material, path, variantFilter };
}

export const findExplore = cache(async (slug: string) => {
    const scope = getExploreScope(slug);
    if (!scope) return null;
    const { categorySlug, size, material, path, variantFilter } = scope;
    const category = await db.category.findUnique({ where: { slug: categorySlug }, select: { id: true, name: true, slug: true } });
    if (!category) return null;

    const products = await db.product.findMany({
        where: { categoryId: category.id, variants: { some: variantFilter } },
        select: catalogCard,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 24,
    });
    return products.length ? { category, size, material, path, products } : null;
});

export async function listExplorePaths(category?: Prisma.CategoryWhereInput) {
    const variants = await db.variant.findMany({
        where: { ...availableExploreVariant, product: { ...availableExploreVariant.product, category }, AND: [optionFilter(sizeName), optionFilter(materialName)] },
        select: {
            product: { select: { category: { select: { slug: true, name: true } } } },
            options: {
                where: { option: { attribute: { name: { in: [sizeName, materialName] } } } },
                select: { option: { select: { value: true, attribute: { select: { name: true } } } } },
            },
        },
    });

    const entries = new Map<string, { path: string; title: string; legacySlug: string }>();
    for (const { product: { category }, options } of variants) {
        const sizes = options.filter(({ option }) => option.attribute.name === sizeName);
        const materials = options.filter(({ option }) => option.attribute.name === materialName);
        for (const { option: { value: size } } of sizes) {
            for (const { option: { value: material } } of materials) {
                const path = explorePath(category.slug, size, material);
                if (path) entries.set(path, {
                    path,
                    title: `${category.name} ${size} ${material}`,
                    legacySlug: `${category.name}-${size}-${material}`,
                });
            }
        }
    }
    return [...entries.values()];
}

export const findLegacyExplorePath = cache(async (routeSlug: string) => {
    const slug = decodeRouteSlug(routeSlug);
    if (slug.length > 482 || slug.includes("~")) return null;
    const parts = slug.split("-");
    if (parts.length < 3) return null;
    const categoryNames = parts.slice(0, -2).map((_, index) => parts.slice(0, index + 1).join("-"));
    const candidates = await listExplorePaths({ name: { in: categoryNames } });
    const matches = candidates.filter(({ legacySlug }) => legacySlug === slug);
    return matches.length === 1 ? matches[0].path : null;
});
