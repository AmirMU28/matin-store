import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { homeMagazineTag } from "@/lib/storefront-cache-tags";
import { measureStorefront } from "@/lib/storefront-timing";

export const getHomeArticles = unstable_cache(
    () => measureStorefront("home.articles.query", () => db.article.findMany({
        where: { isPublished: true, createdAt: { lte: new Date() } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 3,
        select: { id: true, slug: true, title: true, image: true },
    })),
    ["home-articles"],
    { revalidate: 300, tags: [homeMagazineTag] },
);

export const getBestSellerVariantIds = unstable_cache(
    async () => {
        const ranked = await measureStorefront("home.bestSellers.rank", () => db.orderItem.groupBy({
            by: ["variantId"],
            where: {
                order: { refId: { not: null }, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
                variant: { product: { isArchived: false } },
            },
            _sum: { quantity: true },
            orderBy: [{ _sum: { quantity: "desc" } }, { variantId: "asc" }],
            take: 10,
        }));
        return ranked.map(({ variantId }) => variantId);
    },
    ["home-best-seller-variant-ids"],
    { revalidate: 60 },
);
