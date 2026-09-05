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

    // 🔥 ۵. تولید لینک‌های اتوماتیک و هوشمند برای Programmatic SEO

    // الف) خواندنِ نام دسته‌بندی‌ها به عنوان کلمات کلیدی پایه
    const categoryData = await db.category.findMany({ select: { name: true } });
    const baseKeywords = categoryData.map(c => c.name);

    // ب) خواندن مقادیر سایز و جنس دقیقاً از جدول AttributeOption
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

    // ج) حلقه تودرتو برای ساخت لینک‌ها با سپر امنیتی ضد ۴۰۴
    for (const keyword of baseKeywords) {
        for (const size of sizes) {
            for (const material of materials) {

                // بررسی هوشمند: آیا چنین محصولی واقعاً در دیتابیس وجود دارد؟
                const productExists = await db.product.count({
                    where: {
                        isArchived: false,
                        // چک می‌کنیم که این کلمات یا در اسم محصول باشند یا در دسته‌بندی و ویژگی‌هایش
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

                // فقط اگر محصولی با این مشخصات پیدا شد، لینک را تولید کن
                if (productExists > 0) {
                    const slug = `${keyword}-${size}-${material}`;

                    programmaticUrls.push({
                        url: `${baseUrl}/explore/${encodeURIComponent(slug)}`,
                        lastModified: new Date(),
                        changeFrequency: "weekly" as const,
                        priority: 0.7,
                    });
                }
            }
        }
    }
    // ۴. ترکیب همه مسیرها و ارسال به گوگل
    return [...staticRoutes, ...categoryUrls, ...productUrls, ...programmaticUrls];
}