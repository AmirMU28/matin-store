import { db } from "@/lib/db";
import Link from "next/link";
import { PackageX, SearchX, ChevronRight, ChevronLeft } from "lucide-react";
import ProductCard from "@/components/storefront/ProductCard"; // 🔥 کامپوننت فوق‌العاده‌مان اضافه شد

type Props = { searchParams: Promise<{ search?: string; page?: string }> };

export default async function ProductsPage({ searchParams }: Props) {
    const resolvedSearchParams = await searchParams;

    // ۱. استخراج پارامترهای سرچ و صفحه
    const rawSearchQuery = resolvedSearchParams?.search || "";
    const searchQuery = decodeURIComponent(rawSearchQuery).trim();
    const currentPage = Math.max(1, parseInt(resolvedSearchParams?.page || "1", 10));

    // ۲. تنظیمات صفحه‌بندی (هر صفحه ۱۵ محصول تا توی گرید ۵تایی دسکتاپ کامل پر بشه)
    const LIMIT = 15;
    const skip = (currentPage - 1) * LIMIT;

    let products = [];
    let totalCount = 0;

    // 🔥 این آبجکت رو ساختم تا کدِ دیتابیس تکراری نشه و اطلاعات variants برای پاپ‌آپ لود بشه
    const productInclude = {
        images: true,
        variants: {
            include: {
                options: { include: { option: { include: { attribute: true } } } }
            }
        }
    };

    if (searchQuery) {
        const normalizedQuery = searchQuery.replace(/ي/g, "ی").replace(/ك/g, "ک");
        const noSpaceQuery = normalizedQuery.replace(/\s+/g, "");

        const whereClause = {
            OR: [
                { name: { contains: normalizedQuery, mode: 'insensitive' as const } },
                { name: { contains: noSpaceQuery, mode: 'insensitive' as const } },
                { description: { contains: normalizedQuery, mode: 'insensitive' as const } }
            ],
            isArchived: false // 🔥 امنیت: محصولات بایگانی شده در سرچ نیان
        };

        totalCount = await db.product.count({ where: whereClause });
        products = await db.product.findMany({
            where: whereClause,
            include: productInclude, // 🔥 تزریق دیتای سبد خرید
            orderBy: { createdAt: "desc" },
            take: LIMIT,
            skip: skip
        });
    } else {
        totalCount = await db.product.count({ where: { isArchived: false } });
        products = await db.product.findMany({
            where: { isArchived: false },
            include: productInclude, // 🔥 تزریق دیتای سبد خرید
            orderBy: { createdAt: "desc" },
            take: LIMIT,
            skip: skip
        });
    }

    const totalPages = Math.ceil(totalCount / LIMIT);

    return (
        <main className="container mx-auto px-4 py-6 md:py-12 max-w-[1400px]">
            {/* هدر صفحه */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 md:mb-10 pb-4 md:pb-6 border-b border-border/50">
                <div>
                    <h1 className="text-2xl md:text-4xl font-black text-foreground mb-2">
                        {searchQuery ? `نتیجه جستجو: "${searchQuery}"` : "تمام محصولات فروشگاه"}
                    </h1>
                    <p className="text-xs md:text-sm text-foreground/60">
                        {searchQuery ? "محصولات منطبق با کلمه کلیدی شما" : "جدیدترین کالاهای خواب متین را کشف کنید"}
                    </p>
                </div>
                <span className="bg-primary/10 text-primary px-4 py-2 rounded-full text-xs md:text-sm font-bold w-fit">
                    {totalCount} محصول پیدا شد
                </span>
            </div>

            {searchQuery && (
                <div className="mb-6 md:mb-8">
                    <Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-primary bg-primary/5 px-4 py-2 rounded-lg hover:bg-primary/10 transition-colors">
                        ← بازگشت به همه محصولات
                    </Link>
                </div>
            )}

            {/* لیست محصولات */}
            {products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-secondary/5 rounded-3xl border border-border/50">
                    <div className="w-16 h-16 bg-card text-foreground/40 rounded-full flex items-center justify-center mb-4 shadow-sm">
                        {searchQuery ? <SearchX className="w-8 h-8" /> : <PackageX className="w-8 h-8" />}
                    </div>
                    <p className="font-bold text-base text-foreground/70">
                        {searchQuery ? "هیچ محصولی با این نام پیدا نکردیم." : "هنوز محصولی در فروشگاه ثبت نشده است."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {/* 🔥 جادوی تمیزی کد: فقط کامپوننت ProductCard را صدا زدیم */}
                    {products.map((product: any) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}

            {/* صفحه‌بندی (Pagination) */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12 border-t border-border/50 pt-8">
                    {/* دکمه صفحه قبل */}
                    {currentPage > 1 ? (
                        <Link
                            href={`/products?${searchQuery ? `search=${searchQuery}&` : ""}page=${currentPage - 1}`}
                            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/50 bg-card hover:bg-primary/10 hover:border-primary/30 text-foreground transition-transform shadow-sm hover:shadow"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </Link>
                    ) : (
                        <div className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/30 bg-secondary/5 text-foreground/30 cursor-not-allowed">
                            <ChevronRight className="w-5 h-5" />
                        </div>
                    )}

                    {/* شماره صفحات */}
                    <div className="flex items-center gap-1 mx-2 md:mx-4">
                        {Array.from({ length: totalPages }).map((_, i) => {
                            const page = i + 1;
                            const isActive = page === currentPage;
                            return (
                                <Link
                                    key={page}
                                    href={`/products?${searchQuery ? `search=${searchQuery}&` : ""}page=${page}`}
                                    className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-transform ${isActive
                                        ? "bg-primary text-white shadow-md shadow-primary/30 scale-110"
                                        : "bg-card border border-border/50 hover:border-primary/50 text-foreground/70 hover:bg-secondary/5"
                                        }`}
                                >
                                    {page}
                                </Link>
                            );
                        })}
                    </div>

                    {/* دکمه صفحه بعد */}
                    {currentPage < totalPages ? (
                        <Link
                            href={`/products?${searchQuery ? `search=${searchQuery}&` : ""}page=${currentPage + 1}`}
                            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/50 bg-card hover:bg-primary/10 hover:border-primary/30 text-foreground transition-transform shadow-sm hover:shadow"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </Link>
                    ) : (
                        <div className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/30 bg-secondary/5 text-foreground/30 cursor-not-allowed">
                            <ChevronLeft className="w-5 h-5" />
                        </div>
                    )}
                </div>
            )}
        </main>
    );
}