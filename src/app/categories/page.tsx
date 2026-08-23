import Link from "next/link";
import { db } from "@/lib/db";
import { Box } from "lucide-react";

// این خط باعث می‌شود صفحه کش نشود و همیشه دسته‌بندی‌های جدید را فوری نشان دهد
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
    // خواندن تمام دسته‌بندی‌ها از دیتابیس (بدون مرتب‌سازی بر اساس تاریخ)
    const categories = await db.category.findMany();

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
                            href={`/category/${category.slug}`}
                            className="bg-card border border-border/50 rounded-2xl p-8 flex flex-col items-center justify-center gap-4 hover:border-primary hover:shadow-xl transition-all duration-300 group"
                        >
                            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Box className="w-8 h-8 text-primary" />
                            </div>
                            <h2 className="text-xl font-bold text-foreground text-center">
                                {category.name}
                            </h2>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}