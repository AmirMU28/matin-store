import { db } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, PackageX, SearchX, ChevronRight, ChevronLeft } from "lucide-react";

type Props = { searchParams: Promise<{ search?: string; page?: string }> };

export default async function ProductsPage({ searchParams }: Props) {
    const resolvedSearchParams = await searchParams;

    // ۱. استخراج پارامترهای سرچ و صفحه
    const rawSearchQuery = resolvedSearchParams?.search || "";
    const searchQuery = decodeURIComponent(rawSearchQuery).trim();
    const currentPage = Math.max(1, parseInt(resolvedSearchParams?.page || "1", 10));

    // ۲. تنظیمات صفحه‌بندی (هر صفحه ۱۲ محصول)
    const LIMIT = 12;
    const skip = (currentPage - 1) * LIMIT;

    let products = [];
    let totalCount = 0; // برای محاسبه تعداد کل صفحات

    if (searchQuery) {
        const normalizedQuery = searchQuery.replace(/ي/g, "ی").replace(/ك/g, "ک");
        const noSpaceQuery = normalizedQuery.replace(/\s+/g, "");

        // ساخت شرط جستجو برای استفاده همزمان در شمارش و دریافت اطلاعات
        const whereClause = {
            OR: [
                { name: { contains: normalizedQuery, mode: 'insensitive' as const } },
                { name: { contains: noSpaceQuery, mode: 'insensitive' as const } },
                { description: { contains: normalizedQuery, mode: 'insensitive' as const } }
            ]
        };

        totalCount = await db.product.count({ where: whereClause });
        products = await db.product.findMany({
            where: whereClause,
            include: { images: true },
            orderBy: { createdAt: "desc" },
            take: LIMIT,
            skip: skip
        });
    } else {
        // 🔥 جایگزین تابع قدیمی شد تا صفحه‌بندی مستقیماً توسط دیتابیس هندل شود
        totalCount = await db.product.count();
        products = await db.product.findMany({
            where: { isArchived: false },
            include: { images: true },
            orderBy: { createdAt: "desc" },
            take: LIMIT,
            skip: skip
        });
    }

    // محاسبه تعداد کل صفحات
    const totalPages = Math.ceil(totalCount / LIMIT);

    return (
        <main className="container mx-auto px-4 py-6 md:py-12 max-w-7xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6 md:mb-8">
                <div>
                    <h1 className="text-xl md:text-3xl font-black text-foreground">
                        {searchQuery ? `نتیجه جستجو: "${searchQuery}"` : "محصولات فروشگاه"}
                    </h1>
                    <p className="text-[10px] md:text-sm text-foreground/50 mt-1">
                        {searchQuery ? "محصولات منطبق با جستجوی شما" : "جدیدترین کالاهای خواب"}
                    </p>
                </div>
                <span className="bg-primary/10 text-primary px-3 py-1.5 md:px-4 md:py-2 rounded-xl text-xs md:text-sm font-bold w-fit">
                    {totalCount} محصول پیدا شد
                </span>
            </div>

            {searchQuery && (
                <div className="mb-4 md:mb-6">
                    <Link href="/products" className="text-xs font-bold text-primary hover:underline">
                        ← نمایش همه محصولات
                    </Link>
                </div>
            )}

            {products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-card rounded-3xl border border-dashed border-border/80">
                    <div className="w-12 h-12 md:w-16 md:h-16 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mb-4">
                        {searchQuery ? <SearchX className="w-6 h-6 md:w-8 md:h-8" /> : <PackageX className="w-6 h-6 md:w-8 md:h-8" />}
                    </div>
                    <p className="font-bold text-sm md:text-base text-foreground">
                        {searchQuery ? "موردی با این مشخصات پیدا نشد." : "هنوز محصولی ثبت نشده است."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                    {products.map((product: any) => {
                        const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";
                        const originalPrice = product.basePrice;
                        const discount = product.discountPercent || 0;
                        const finalPrice = discount > 0 ? originalPrice - Math.floor((originalPrice * discount) / 100) : originalPrice;

                        return (
                            <Link href={`/products/${product.slug}`} key={product.id} className="group bg-card rounded-2xl md:rounded-3xl border border-border/50 overflow-hidden hover:shadow-lg hover:border-primary/30 transition-all duration-500 flex flex-col relative p-2.5 md:p-0">
                                {discount > 0 && (
                                    <div className="absolute top-2 right-2 md:top-4 md:right-4 z-10 bg-red-500 text-white text-[10px] md:text-xs font-black px-2 py-0.5 md:px-2.5 md:py-1 rounded-full shadow-sm">
                                        {discount}٪
                                    </div>
                                )}

                                <div className="relative aspect-square w-full bg-secondary/5 overflow-hidden md:rounded-t-3xl rounded-xl">
                                    <Image
                                        src={mainImage}
                                        alt={product.name}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 25vw"
                                        className="object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                                    />
                                </div>

                                <div className="pt-2 md:p-5 flex flex-col flex-1">
                                    <h2 className="font-black text-xs md:text-base text-foreground mb-1 md:mb-2 line-clamp-2 md:line-clamp-1 group-hover:text-primary transition-colors">
                                        {product.name}
                                    </h2>

                                    <div
                                        className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none line-clamp-3"
                                        dangerouslySetInnerHTML={{ __html: product.description || "" }}
                                    />

                                    <div className="mt-auto md:pt-4 md:border-t md:border-border/40 flex flex-col md:flex-row md:items-center justify-between gap-1 md:gap-0">
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-1.5">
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
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}

            {/* 🔥 هسته اصلی صفحه‌بندی (Pagination) */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12 border-t border-border/50 pt-8">

                    {/* دکمه صفحه قبل */}
                    {currentPage > 1 ? (
                        <Link
                            href={`/products?${searchQuery ? `search=${searchQuery}&` : ""}page=${currentPage - 1}`}
                            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/50 bg-card hover:bg-primary/10 hover:text-primary transition-colors"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </Link>
                    ) : (
                        <div className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/30 bg-secondary/5 text-foreground/30 cursor-not-allowed">
                            <ChevronRight className="w-5 h-5" />
                        </div>
                    )}

                    {/* شماره صفحات */}
                    <div className="flex items-center gap-1 mx-2">
                        {Array.from({ length: totalPages }).map((_, i) => {
                            const page = i + 1;
                            const isActive = page === currentPage;
                            return (
                                <Link
                                    key={page}
                                    href={`/products?${searchQuery ? `search=${searchQuery}&` : ""}page=${page}`}
                                    className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-all ${isActive
                                        ? "bg-primary text-white shadow-md shadow-primary/30"
                                        : "bg-card border border-border/50 hover:border-primary/50 text-foreground/70"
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
                            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border/50 bg-card hover:bg-primary/10 hover:text-primary transition-colors"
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