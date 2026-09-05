import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Metadata } from "next";
import ProductCard from "@/components/storefront/ProductCard"; // 🔥 کامپوننت کارت محصول ایمپورت شد

export const revalidate = 3600; // کش یک ساعته برای سرعت بالا

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const decodedSlug = decodeURIComponent(slug);
    const category = await db.category.findFirst({
        where: { OR: [{ slug: decodedSlug }, { name: decodedSlug }] }
    });
    if (!category) return { title: "دسته‌بندی یافت نشد" };
    return {
        title: `خرید محصولات دسته ${category.name} | فروشگاه متین`,
        description: `جدیدترین و باکیفیت‌ترین محصولات دسته ${category.name} را در فروشگاه متین ببینید و بخرید.`,
    };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const decodedSlug = decodeURIComponent(slug);

    // 🔥 کوئری دیتابیس آپدیت شد تا اطلاعات متغیرها (variants) را برای پاپ‌آپ سبد خرید بیاورد
    const category = await db.category.findFirst({
        where: {
            OR: [
                { slug: decodedSlug }, { name: decodedSlug },
                { slug: decodedSlug.replace(/-/g, ' ') }, { slug: decodedSlug.replace(/\s+/g, '-') },
            ]
        },
        include: {
            products: {
                where: { isArchived: false },
                orderBy: { createdAt: "desc" }, // مرتب‌سازی محصولات از جدید به قدیم
                include: {
                    images: true,
                    variants: {
                        include: {
                            options: { include: { option: { include: { attribute: true } } } }
                        }
                    }
                }
            }
        },
    });

    if (!category) notFound();

    return (
        <main className="container mx-auto px-4 py-6 md:py-12 max-w-[1400px]">
            {/* هدر دسته‌بندی */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 md:mb-10 pb-4 md:pb-6 border-b border-border/50">
                <div>
                    <div className="flex items-center gap-2 text-xs md:text-sm text-foreground/60 mb-2">
                        <Link href="/" className="hover:text-primary transition-colors">خانه</Link>
                        <span>/</span>
                        <span>دسته‌بندی</span>
                    </div>
                    <h1 className="text-2xl md:text-4xl font-black text-foreground">{category.name}</h1>
                </div>
                <span className="text-xs md:text-sm bg-primary/10 text-primary px-4 py-2 rounded-full font-bold">
                    {category.products.length} محصول موجود
                </span>
            </div>

            {/* لیست محصولات */}
            {category.products.length === 0 ? (
                <div className="text-center py-20 bg-secondary/5 rounded-3xl border border-border/50">
                    <p className="text-foreground/60 text-base mb-6 font-medium">هنوز محصولی در این دسته‌بندی ثبت نشده است.</p>
                    <Link href="/products" className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-primary/90 transition-transform">
                        مشاهده همه محصولات <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {/* 🔥 جادوی تمیزی کد: فقط کامپوننت ProductCard را صدا زدیم */}
                    {category.products.map((product) => (
                        <ProductCard key={product.id} product={product as any} />
                    ))}
                </div>
            )}
        </main>
    );
}