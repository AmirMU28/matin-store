import { db } from "@/lib/db";
import { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = process.env.NEXTAUTH_URL || "https://matinhomee.ir";

    // ۱. استخراج تمام محصولات
    const products = await db.product.findMany({
        where: { isArchived: false },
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

    // ۳. 🔥 استخراج تمام مقالات منتشر شده (اضافه شده از بخش جدید وبلاگ)
    const articles = await db.article.findMany({
        where: {
            isPublished: true,
            createdAt: { lte: new Date() },
        },
        select: { slug: true, updatedAt: true },
    });

    const articleUrls = articles.map((article) => ({
        url: `${baseUrl}/articles/${article.slug}`,
        lastModified: article.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
    }));

    // ۴. مسیرهای ثابت و اصلی سایت
    const staticRoutes = [
        { url: "", priority: 1.0 },
        { url: "/categories", priority: 0.9 },
        { url: "/products", priority: 0.8 },
        { url: "/articles", priority: 0.8 }, // اولویت بالا برای صفحه اصلی مقالات
    ].map((route) => ({
        url: `${baseUrl}${route.url}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: route.priority,
    }));

    // ۵. تولید لینک‌های اتوماتیک و هوشمند برای Programmatic SEO
    const categoryData = await db.category.findMany({ select: { name: true } });
    const baseKeywords = categoryData.map(c => c.name);

    const sizeOptions = await db.attributeOption.findMany({
        where: { attribute: { name: "سایز" } },
        select: { value: true },
        distinct: ['value']
    });
    const sizes = sizeOptions.map(s => s.value);

    const materialOptions = await db.attributeOption.findMany({
        where: { attribute: { name: "جنس" } },
        select: { value: true },
        distinct: ['value']
    });
    const materials = materialOptions.map(m => m.value);

    const programmaticUrls: MetadataRoute.Sitemap = [];

    // حلقه بررسی و تولید لینک‌های برنامه‌نویسی‌شده با بهینه‌سازی پرفورمنس
    for (const keyword of baseKeywords) {
        for (const size of sizes) {
            for (const material of materials) {
                const productExists = await db.product.count({
                    where: {
                        isArchived: false,
                        category: { name: keyword },
                        variants: {
                            some: {
                                options: {
                                    some: {
                                        option: {
                                            value: { in: [size, material] }
                                        }
                                    }
                                }
                            }
                        }
                    }
                });

                if (productExists > 0) {
                    const slug = `${keyword}-${size}-${material}`;
                    programmaticUrls.push({
                        url: `${baseUrl}/explore/${encodeURIComponent(slug)}`,
                        lastModified: new Date(),
                        changeFrequency: "weekly" as const,
                        priority: 0.6,
                    });
                }
            }
        }
    }

    // ۶. ترکیب همه مسیرها (ثابت، دسته‌بندی‌ها، محصولات، مقالات و سئوی برنامه‌نویسی‌شده)
    return [
        ...staticRoutes,
        ...categoryUrls,
        ...productUrls,
        ...articleUrls,
        ...programmaticUrls
    ];
}