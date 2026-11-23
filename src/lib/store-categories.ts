import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { detailPath } from "@/lib/seo";
import { storefrontCategoryTag } from "@/lib/storefront-cache-tags";
import { measureStorefront } from "@/lib/storefront-timing";

const readStoreCategories = unstable_cache(() => measureStorefront("storefront.categories.query", () => db.category.findMany({
    where: { products: { some: { isArchived: false } } },
    orderBy: { slug: "asc" },
    select: { id: true, name: true, slug: true },
})), ["storefront-categories"], { revalidate: 300, tags: [storefrontCategoryTag] });

export const getStoreCategories = cache(readStoreCategories);

type StoreCategory = Awaited<ReturnType<typeof getStoreCategories>>[number];

function normalize(value: string) {
    return value.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s\-\u200c]+/g, "");
}

export function matchCategory(categories: StoreCategory[], label: string) {
    const target = normalize(label);
    return categories.find(({ slug }) => normalize(slug) === target)
        ?? categories.find(({ name, slug }) => [name, slug].some((value) => normalize(value).includes(target)));
}

export function matchingCategoryPath(categories: StoreCategory[], label: string) {
    const match = matchCategory(categories, label);
    return match ? detailPath("category", match.slug) : "/categories";
}
