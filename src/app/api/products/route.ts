import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllProducts } from "@/lib/services/product.service";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { catalogId, catalogImage, catalogSlug } from "@/lib/catalog-validation";
import { db } from "@/lib/db";
import { storefrontCategoryTag } from "@/lib/storefront-cache-tags";

const productSchema = z.object({
    name: z.string().trim().min(1).max(160),
    slug: catalogSlug.optional(),
    description: z.string().max(50000).nullish(),
    basePrice: z.union([z.number(), z.string().trim().regex(/^\d+$/).transform(Number)])
        .pipe(z.number().int().positive().max(2147483647)),
    stock: z.number().int().min(0).max(2147483647).default(0),
    categoryId: catalogId,
    images: z.array(catalogImage).max(30).default([]),
});

// دریافت تمام محصولات
export async function GET() {
    try {
        const products = await getAllProducts();
        return NextResponse.json(products);
    } catch {
        return NextResponse.json({ error: "خطا در دریافت محصولات" }, { status: 500 });
    }
}

// ساخت محصول جدید (برای آینده ادمین)
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
        }

        const parsed = productSchema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "اطلاعات محصول نامعتبر است." }, { status: 400 });
        }

        const { slug, images, ...product } = parsed.data;
        const base = product.name.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_-]+/gu, "-").slice(0, 100);
        const created = await db.product.create({
            data: {
                ...product,
                slug: slug ?? `${base || "product"}-${randomUUID()}`,
                images: { create: images },
            },
            include: { images: true },
        });
        revalidateTag(storefrontCategoryTag, { expire: 0 });
        return NextResponse.json(created);
    } catch {
        console.error("Product creation failed");
        return NextResponse.json({ error: "خطا در ساخت محصول" }, { status: 500 });
    }
}
