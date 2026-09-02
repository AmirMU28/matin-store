import Link from "next/link";
import Image from "next/image";

export default function Hero() {
    return (
        // حذف margin ها تا بنر به لبه‌های صفحه بچسبد
        <section className="relative w-full h-[60vh] md:h-[80vh] min-h-[400px] bg-background">

            {/* تصویر پس‌زمینه تمام عرض */}
            <Image
                src="/images/hero-banner.jpg"
                alt="کالکشن جدید کالای خواب متین"
                fill
                priority
                className="object-cover object-center"
            />

            {/* لایه تاریک‌کننده برای خوانایی متن */}
            <div className="absolute inset-0 bg-black/40"></div>

            {/* محتوای متنی روی عکس */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 z-10">
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-widest drop-shadow-lg mb-6">
                    کـالای خـواب متـیـن
                </h1>
                <p className="text-sm md:text-lg text-white/90 mb-8 max-w-xl font-medium tracking-wide drop-shadow-md">
                    مجموعه‌ای از بهترین روتختی‌ها و بالش‌های طبی، طراحی شده برای راحتی و آرامش شما در زیباترین شب‌ها.
                </p>
                <Link
                    href="/products"
                    className="border border-white text-white hover:bg-white hover:text-black transition-all duration-500 px-8 py-3 text-sm font-bold tracking-widest backdrop-blur-sm"
                >
                    مشاهده کالکشن
                </Link>
            </div>
        </section>
    );
}