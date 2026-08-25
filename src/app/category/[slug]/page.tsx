import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { Metadata } from "next";

export const revalidate = 3600;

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
    const category = await db.category.findFirst({
        where: {
            isArchived: false,
            OR: [
                { slug: decodedSlug }, { name: decodedSlug },
                { slug: decodedSlug.replace(/-/g, ' ') }, { slug: decodedSlug.replace(/\s+/g, '-') },
            ]
        },
        include: { products: { include: { images: true } } },
    });

    if (!category) notFound();

    return (
        <main className="container mx-auto px-4 py-6 md:py-12">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 md:mb-8 pb-4 md:pb-6 border-b border-border/50">
                <div>
                    <div className="flex items-center gap-2 text-xs md:text-sm text-foreground/60 mb-1">
                        <Link href="/" className="hover:text-primary transition-colors">خانه</Link>
                        <span>/</span>
                        <span>دسته‌بندی</span>
                    </div>
                    <h1 className="text-xl md:text-4xl font-black text-foreground">{category.name}</h1>
                </div>
                <span className="text-[10px] md:text-sm bg-primary/10 text-primary px-3 py-1 md:py-1.5 rounded-full font-medium">
                    {category.products.length} محصول موجود
                </span>
            </div>

            {category.products.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-3xl border border-border/50">
                    <p className="text-foreground/60 text-sm mb-4">هنوز محصولی در این دسته‌بندی ثبت نشده است.</p>
                    <Link href="/products" className="inline-flex items-center gap-2 text-primary font-medium text-sm hover:underline">
                        <ArrowRight className="w-4 h-4" /> مشاهده همه محصولات
                    </Link>
                </div>
            ) : (
                // 🔥 گرید دو ستونه برای موبایل و چهار ستونه برای دسکتاپ
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                    {category.products.map((product) => {
                        const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";
                        const originalPrice = product.basePrice;
                        const discount = product.discountPercent || 0;
                        const finalPrice = discount > 0 ? originalPrice - Math.floor((originalPrice * discount) / 100) : originalPrice;

                        return (
                            <Link href={`/products/${product.slug}`} key={product.id} className="group bg-card border border-border/50 rounded-2xl p-2.5 md:p-4 shadow-sm flex flex-col hover:shadow-md hover:border-primary/30 transition-all duration-300 relative">
                                {discount > 0 && (
                                    <div className="absolute top-2 right-2 md:top-4 md:right-4 z-10 bg-red-500 text-white text-[10px] md:text-xs font-black px-2 py-0.5 md:px-2.5 md:py-1 rounded-full shadow-sm">
                                        {discount}٪
                                    </div>
                                )}
                                <div className="relative aspect-square w-full mb-2 md:mb-3 bg-secondary/5 rounded-xl overflow-hidden">
                                    <Image
                                        src={mainImage}
                                        alt={product.name}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 25vw"
                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                </div>
                                <h2 className="font-bold text-xs md:text-base text-foreground mb-1 line-clamp-2 md:line-clamp-1">{product.name}</h2>
                                {/* کدهای HTML دیتابیس به صورت امن رندر می‌شوند */}
                                <div
                                    className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none line-clamp-3"
                                    dangerouslySetInnerHTML={{ __html: product.description || "" }}
                                />
                                <div className="mt-auto pt-2 md:pt-3 border-t border-border/50 flex flex-col items-start gap-1">
                                    <div className="flex items-center gap-1.5 md:gap-2">
                                        {discount > 0 && (
                                            <span className="text-[10px] md:text-xs text-foreground/40 line-through font-normal">
                                                {originalPrice.toLocaleString()}
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-black text-sm md:text-base text-foreground">
                                        {finalPrice.toLocaleString()} <span className="text-[10px] md:text-xs font-normal text-foreground/60">تومان</span>
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </main>
    );
}