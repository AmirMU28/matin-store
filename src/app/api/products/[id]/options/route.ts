import type { NextRequest } from "next/server";
import { catalogId } from "@/lib/catalog-validation";
import { productOptions } from "@/lib/catalog-card";
import { storefrontStock } from "@/lib/storefront-stock";
import { db } from "@/lib/db";
import { getExploreScope } from "@/lib/explore";
import { measureStorefront } from "@/lib/storefront-timing";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const id = catalogId.safeParse((await params).id);
    const explore = request.nextUrl.searchParams.get("explore");
    const scope = explore && explore.length <= 6000 ? getExploreScope(explore) : null;
    if (!id.success || (explore !== null && !scope)) return new Response(null, { status: 400 });

    const product = await measureStorefront("catalog.quickBuy", () => db.product.findUnique({
        where: {
            id: id.data,
            isArchived: false,
            ...(scope ? { category: { slug: scope.categorySlug }, variants: { some: scope.variantFilter } } : {}),
        },
        select: scope
            ? { ...productOptions, variants: { ...productOptions.variants, where: scope.variantFilter } }
            : productOptions,
    }));

    if (!product) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    return Response.json(await storefrontStock(product), { headers: { "Cache-Control": "no-store" } });
}
