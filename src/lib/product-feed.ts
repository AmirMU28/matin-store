import { catalogCard } from "@/lib/catalog-card";
import { db } from "@/lib/db";
import { measureStorefront } from "@/lib/storefront-timing";

export async function getProductFeedPage(count: number, after?: string) {
    const rows = await measureStorefront(after === undefined ? "home.feed.initial" : "catalog.feed.next", () => db.product.findMany({
        where: { isArchived: false, id: after === undefined ? undefined : { gt: after } },
        orderBy: { id: "asc" },
        take: count + 1,
        select: catalogCard,
    }));
    const products = rows.slice(0, count);

    return {
        products,
        nextCursor: rows.length > count ? products[count - 1].id : null,
    };
}

export type ProductFeedPage = Awaited<ReturnType<typeof getProductFeedPage>>;
