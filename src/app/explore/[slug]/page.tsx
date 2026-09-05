import { db } from "@/lib/db"; // اتصال به دیتابیس پستگرس تو
import { Metadata } from "next";
import { notFound } from "next/navigation";
//import ProductCard from "@/components/ProductCard";  کامپوننت نمایش محصولت
import ProductCard from "@/components/storefront/ProductCard";

// ۱. تولید اتوماتیک تایتل و توضیحات سئو برای ربات گوگل
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
    // تبدیل اسلاگ URL به کلمات فارسی (مثلاً تبدیل خط‌تیره به فاصله)
    // فرض کنیم URL این است: explore/روتختی-دونفره-نخی
    const decodedSlug = decodeURIComponent(params.slug);
    const readableTitle = decodedSlug.replace(/-/g, " ");

    return {
        title: `خرید ${readableTitle} | قیمت عالی و ارسال فوری`,
        description: `جدیدترین مدل‌های ${readableTitle} با بهترین کیفیت. برای مشاهده قیمت و خرید آنلاین ${readableTitle} وارد سایت شوید.`,
    };
}

// ۲. رندر صفحه و واکشی اتوماتیک دیتا
export default async function ExplorePage({ params }: { params: { slug: string } }) {
    const decodedSlug = decodeURIComponent(params.slug);
    const keywords = decodedSlug.split("-"); // کلمات را جدا می‌کنیم ["روتختی", "دونفره", "نخی"]

    // جستجوی هوشمند در دیتابیس: 
    // محصولاتی را بیاور که اسم، توضیحات یا تگ‌هایشان شامل این کلمات است
    const products = await db.product.findMany({
        where: {
            AND: keywords.map((keyword) => ({
                OR: [
                    { name: { contains: keyword } },
                    { description: { contains: keyword } },
                    // اگر جدول Tags یا Category هم داری می‌توانی اینجا اضافه کنی
                ]
            }))
        },
        include: {
            images: {
                select: { url: true, isMain: true }
            }
        },
        take: 20, // نمایش ۲۰ محصول مرتبط
    });

    // اگر هیچ محصولی برای این ترکیب عجیب پیدا نشد، ارور ۴۰۴ بده
    if (products.length === 0) {
        notFound();
    }

    const pageTitle = decodedSlug.replace(/-/g, " ");

    return (
        <main className="container mx-auto px-4 py-8">
            {/* تگ H1 که برای سئو به شدت حیاتی است */}
            <h1 className="text-3xl font-bold mb-2">خرید {pageTitle}</h1>
            <p className="text-muted-foreground mb-8 text-sm">
                نمایش {products.length} محصول مرتبط با جستجوی شما
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </main>
    );
}