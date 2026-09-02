import { db } from "@/lib/db";
import { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = process.env.NEXTAUTH_URL || "https://kalayekhabmatin1.ir";

    // ۱. استخراج تمام محصولات
    const products = await db.product.findMany({
        select: { slug: true, updatedAt: true },
    });

    const productUrls = products.map((product) => ({
        url: `${baseUrl}/products/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
    }));

    // ۲. استخراج تمام دسته‌بندی‌ها
    const categories = await db.category.findMany({
        select: { slug: true },
    });

    const categoryUrls = categories.map((category) => ({
        url: `${baseUrl}/category/${category.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.9,
    }));

    // ۳. مسیرهای ثابت و اصلی سایت
    const staticRoutes = [
        { url: "", priority: 1.0 },
        { url: "/categories", priority: 0.9 },
        { url: "/products", priority: 0.8 },
        { url: "/cart", priority: 0.5 },
    ].map((route) => ({
        url: `${baseUrl}${route.url}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: route.priority,
    }));

    // 🔥 ۵. تولید لینک‌های اتوماتیک برای Programmatic SEO
    // این کلمات را بسته به موجودیِ واقعی انبارت تغییر بده
    const baseKeywords = ["روتختی", "ملحفه", "بالش"];
    const sizes = ["دونفره", "یکنفره"];
    const materials = ["نخی", "ساتن", "مخمل"];

    const programmaticUrls: MetadataRoute.Sitemap = [];

    // ترکیب ضربدری کلمات برای ساخت صفحات هدفمند
    baseKeywords.forEach((keyword) => {
        sizes.forEach((size) => {
            materials.forEach((material) => {
                // خروجی مثلاً: روتختی-دونفره-نخی
                const slug = `${keyword}-${size}-${material}`;

                programmaticUrls.push({
                    url: `${baseUrl}/explore/${slug}`,
                    lastModified: new Date(),
                    changeFrequency: "weekly" as const,
                    priority: 0.7, // اولویت متوسط برای صفحات فیلتر
                });
            });
        });
    });

    // ۴. ترکیب همه مسیرها و ارسال به گوگل
    return [...staticRoutes, ...categoryUrls, ...productUrls, ...programmaticUrls];
}