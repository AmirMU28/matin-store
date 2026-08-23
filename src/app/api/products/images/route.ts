import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        // ۱. بررسی اینکه آیا کاربر یک عکس فرستاده یا آرایه‌ای از چند عکس
        const imagesInput = Array.isArray(body) ? body : [body];

        // ۲. استخراج آیدی محصول (یا فرانت‌اند آن را مستقیم فرستاده، یا داخل آبجکت عکس است)
        const productId = body.productId || imagesInput[0]?.productId;

        // گارد امنیتی: اگر آیدی محصول پیدا نشد ارور بده
        if (!productId) {
            return NextResponse.json(
                { error: "آیدی محصول (productId) برای ثبت عکس الزامی است." },
                { status: 400 }
            );
        }

        // فیلتر کردن ورودی‌هایی که واقعاً URL دارند تا دیتابیس ارور ندهد
        const validImages = imagesInput.filter((img: any) => img.url);

        if (validImages.length === 0) {
            return NextResponse.json(
                { error: "هیچ تصویر معتبری برای آپلود یافت نشد." },
                { status: 400 }
            );
        }

        // ۳. ثبت دسته‌جمعی عکس‌ها در دیتابیس با کمک createMany
        const createdImages = await db.productImage.createMany({
            data: validImages.map((img: any) => ({
                url: img.url,
                isMain: img.isMain || false,
                productId: productId,
            })),
        });

        return NextResponse.json({
            message: "تصاویر با موفقیت اضافه شدند",
            count: createdImages.count,
        });
    } catch (error: any) {
        return NextResponse.json(
            { error: "خطا در افزودن تصاویر", details: error.message },
            { status: 500 }
        );
    }
}