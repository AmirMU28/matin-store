import { db } from "@/lib/db";
import { MetadataRoute } from "next";

// 🔥 این خط به نکست‌جی‌اس می‌گوید در زمان بیلد سراغ دیتابیس نرود
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = process.env.NEXTAUTH_URL || "https://kalayekhabmatin1.ir";

    // ۱. استخراج تمام محصولات
    const products = await db.product.findMany({
        select: {
            slug: true,
            updatedAt: true,
        },
    });

    const productUrls = products.map((product) => ({
        url: `${baseUrl}/products/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
    }));

    // 🔥 ۲. استخراج تمام دسته‌بندی‌ها (بدون updatedAt چون در دیتابیس نیست)
    const categories = await db.category.findMany({
        select: {
            slug: true,
            // updatedAt را از اینجا حذف کردیم تا ارور تایپ‌اسکریپت برطرف شود
        },
    });

    const categoryUrls = categories.map((category) => ({
        url: `${baseUrl}/category/${category.slug}`,
        lastModified: new Date(), // به جای تاریخِ دیتابیس، تاریخِ روز را به گوگل می‌دهیم
        changeFrequency: "weekly" as const,
        priority: 0.9,
    }));
    // ۳. مسیرهای ثابت و اصلی سایت (با اولویت‌بندی دقیق)
    const staticRoutes = [
        { url: "", priority: 1.0 },           // صفحه اصلی (بالاترین اهمیت)
        { url: "/categories", priority: 0.9 }, // صفحه مادرِ دسته‌بندی‌ها (هاب اصلی)
        { url: "/products", priority: 0.8 },   // صفحه فروشگاه
        { url: "/cart", priority: 0.5 },       // سبد خرید (اهمیت سئویی کمتری دارد)
    ].map((route) => ({
        url: `${baseUrl}${route.url}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: route.priority,
    }));

    // ۴. ترکیب همه مسیرها (ثابت + دسته‌بندی‌ها + محصولات)
    return [...staticRoutes, ...categoryUrls, ...productUrls];
}