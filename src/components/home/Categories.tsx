import { getStoreCategories, matchCategory } from "@/lib/store-categories";
import { detailPath } from "@/lib/seo";
import Link from "next/link";
import Image from "next/image";

// لیست دسته‌بندی‌های دایره‌ای (آیکون‌ها را باید در پوشه public/images/icons قرار دهی)
const circleCategories = [
    { id: 1, name: "روتختی", icon: "/images/icons/rotakhti.png", href: "/category/روتختی" },
    { id: 2, name: "بالش", icon: "/images/icons/balesh.png", href: "/category/بالش-طبی" },
    { id: 3, name: "حوله تن پوش", icon: "/images/icons/tanpoosh.png", href: "/category/حوله-تن-پوش" },
    { id: 4, name: "شال مبل و کاور کوسن", icon: "/images/icons/cushion.png", href: "/category/کاور-کوسن" },
    { id: 5, name: "پتو", icon: "/images/icons/patoo.png", href: "/category/پتو" },
    { id: 6, name: "تشک مهمان", icon: "/images/icons/toshak.png", href: "/category/تشک-مهمان" },
    { id: 7, name: "روفرشی", icon: "/images/icons/roofarshi.png", href: "/category/روفرشی" },
    { id: 8, name: "نظم دهنده", icon: "/images/icons/nazmdehandeh.png", href: "/category/نظم-دهنده" }
];

export default async function Categories() {
    const actualCategories = await getStoreCategories();
    const rendered = circleCategories.flatMap((item) => {
        const category = matchCategory(actualCategories, item.name);
        return category ? [{ ...item, href: detailPath("category", category.slug) }] : [];
    });
    return (
        <section className="py-6 md:py-10 bg-background">
            <div className="container mx-auto px-4">
                {/* اسکرول افقی با قابلیت Snap برای موبایل */}
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-6 md:gap-12 pb-4 justify-start md:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {rendered.map((cat) => (
                        <Link key={cat.id} href={cat.href} className="snap-center shrink-0 flex flex-col items-center gap-3 group w-[80px] md:w-[100px]">
                            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border border-border/60 bg-card flex items-center justify-center p-4 group-hover:border-primary transition-colors shadow-sm">
                                <div className="relative w-full h-full">
                                    {/* اگر عکس پیدا نشد موقتاً آیکون شکسته نشان ندهد */}
                                    <Image src={cat.icon} alt="" fill sizes="48px" className="object-contain group-hover:scale-110 transition-transform opacity-80 group-hover:opacity-100" />
                                </div>
                            </div>
                            <span className="text-xs md:text-sm font-bold text-foreground/80 group-hover:text-primary transition-colors text-center">
                                {cat.name}
                            </span>
                        </Link>
                    ))}
                </div>
                <Link className="text-sm underline" href="/categories">همه دسته‌بندی‌ها</Link>
            </div>
        </section>
    );
}