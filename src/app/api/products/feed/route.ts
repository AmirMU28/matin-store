import type { NextRequest } from "next/server";
import { catalogId } from "@/lib/catalog-validation";
import { getProductFeedPage } from "@/lib/product-feed";

export async function GET(request: NextRequest) {
    const after = catalogId.safeParse(request.nextUrl.searchParams.get("after"));
    if (!after.success) return Response.json({ error: "نشانگر محصولات نامعتبر است." }, { status: 400 });

    return Response.json(await getProductFeedPage(4, after.data), {
        headers: { "Cache-Control": "no-store" },
    });
}
