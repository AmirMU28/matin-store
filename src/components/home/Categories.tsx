import Link from "next/link";
import { Bed, BedDouble, Wind, Moon } from "lucide-react";

const categories = [
    { id: 1, name: "روتختی و کاور", icon: BedDouble, href: "/category/روتختی-و-کاور" },
    { id: 2, name: "بالش طبی", icon: Moon, href: "/category/بالش-طبی" },
    { id: 3, name: "پتو و ملحفه", icon: Bed, href: "/category/پتو-و-ملحفه" },
    { id: 4, name: "حوله و تن‌پوش", icon: Wind, href: "/category/حوله-و-تن-پوشcategory/towels" },
];

export default function Categories() {
    return (
        <section className="py-8 md:py-16">
            <div className="container mx-auto px-4">

                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl md:text-3xl font-black text-foreground">
                        دسته‌بندی محصولات
                    </h2>
                    <Link href="/categories" className="text-sm font-bold text-secondary hover:text-secondary/80 flex items-center gap-1">
                        مشاهده همه
                    </Link>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            href={category.href}
                            className="group flex flex-col items-center justify-center p-6 md:p-8 bg-card border border-border/50 rounded-2xl hover:border-primary/50 hover:shadow-md transition-all duration-300"
                        >
                            <div className="w-16 h-16 md:w-20 md:h-20 mb-4 rounded-full bg-secondary/5 group-hover:bg-primary/10 flex items-center justify-center text-secondary group-hover:text-primary transition-colors duration-300">
                                <category.icon className="w-8 h-8 md:w-10 md:h-10" />
                            </div>
                            <h3 className="text-base md:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                                {category.name}
                            </h3>
                        </Link>
                    ))}
                </div>

            </div>
        </section>
    );
}