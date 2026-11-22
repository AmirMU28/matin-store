import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { catalogId, catalogImage } from "@/lib/catalog-validation";
import { db } from "@/lib/db";

const productImage = catalogImage.extend({ productId: catalogId.optional() });
const imageInput = z.union([productImage, z.array(productImage).min(1).max(30)]);

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
        }

        const parsed = imageInput.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "اطلاعات تصویر نامعتبر است." }, { status: 400 });
        }

        const images = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
        const productId = images[0].productId;
        if (!productId || images.some((image) => image.productId && image.productId !== productId)) {
            return NextResponse.json({ error: "آیدی محصول نامعتبر است." }, { status: 400 });
        }
        const result = await db.productImage.createMany({
            data: images.map(({ url, isMain }) => ({ url, isMain, productId })),
        });
        return NextResponse.json({ message: "تصاویر اضافه شدند.", count: result.count });
    } catch {
        console.error("Product image creation failed");
        return NextResponse.json({ error: "خطا در افزودن تصاویر" }, { status: 500 });
    }
}
