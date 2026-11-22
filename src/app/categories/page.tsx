import { getStoreCategories } from "@/lib/store-categories";
import { readdir } from "node:fs/promises";
import path from "node:path";
import Image from "next/image";
import { detailPath, pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Box } from "lucide-react";

// این خط باعث می‌شود صفحه کش نشود و همیشه دسته‌بندی‌های جدید را فوری نشان دهد
export const dynamic = "force-dynamic";

export const metadata = pageMetadata({ title: "دسته‌بندی‌های کالای خواب | متین هوم", description: "انواع روتختی، بالش، پتو و حوله را بر اساس دسته‌بندی فروشگاه متین هوم پیدا کنید.", path: "/categories" });

export default async function CategoriesPage() {
    // خواندن تمام دسته‌بندی‌ها از دیتابیس (بدون مرتب‌سازی بر اساس تاریخ)
    const [categories, files] = await Promise.all([
        getStoreCategories(),
        readdir(path.join(process.cwd(), "public", "images", "categories")).catch(() => []),
    ]);
    const images = new Set(files);

    return (
        <div className="container mx-auto px-4 py-12 min-h-screen">
            <h1 className="text-3xl font-black text-primary mb-8 flex items-center gap-3">
                <Box className="w-8 h-8" />
                همه دسته‌بندی‌ها
            </h1>

            {categories.length === 0 ? (
                <p className="text-muted-foreground text-lg">هنوز هیچ دسته‌بندی‌ای ثبت نشده است.</p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            href={detailPath("category", category.slug)}
                            className="relative group h-48 md:h-64 rounded-3xl overflow-hidden flex items-end justify-center pb-6 shadow-sm hover:shadow-xl transition-transform duration-300 bg-secondary/10"
                        >
                            <Image src={images.has(`${category.slug}.jpg`) ? detailPath("images/categories", `${category.slug}.jpg`) : "/images/categories/banner-1.jpg"}
                                alt="" fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw" className="object-cover" />

                            {/* ۲. گرادیانت تیره از پایین به بالا برای خوانایی قطعی متن روی هر عکسی */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                            {/* ۳. متن دسته‌بندی */}
                            <div className="relative z-10 flex flex-col items-center">
                                {/* اگر خواستی آیکون مکعب را هم نگه داری، کامنت خط زیر را بردار */}
                                {/* <Box className="w-6 h-6 text-white/70 mb-2 drop-shadow-md" /> */}
                                <h2 className="text-xl md:text-2xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight">
                                    {category.name}
                                </h2>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}