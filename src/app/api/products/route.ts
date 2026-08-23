import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/services/product.service";
import { db } from "@/lib/db";

// دریافت تمام محصولات
export async function GET() {
    try {
        const products = await getAllProducts();
        return NextResponse.json(products);
    } catch (error) {
        return NextResponse.json({ error: "خطا در دریافت محصولات" }, { status: 500 });
    }
}

// ساخت محصول جدید (برای آینده ادمین)
export async function POST(req: Request) {
    try {
        const body = await req.json();

        const generatedSlug = body.name
            ? body.name.toLowerCase().replace(/\s+/g, "-").replace(/[^\w\-]+/g, "")
            : "product";

        const product = await db.product.create({
            data: {
                name: body.name,
                slug: body.slug || `${generatedSlug}-${Date.now()}`,
                basePrice: Number(body.basePrice),
                description: body.description,
                stock: body.stock || 0,
                categoryId: body.categoryId,
                // اضافه کردن بخش تصاویر در زمان ساخت
                images: {
                    create: body.images?.map((img: { url: string; isMain?: boolean }) => ({
                        url: img.url,
                        isMain: img.isMain || false,
                    })) || [],
                },
            },
            include: { images: true }, // برای اینکه عکس‌ها را در خروجی پاسخ برگرداند
        });
        return NextResponse.json(product);
    } catch (error: any) {
        console.error("CREATE_PRODUCT_ERROR:", error);
        return NextResponse.json({ error: "خطا در ساخت محصول", details: error.message }, { status: 500 });
    }
}
