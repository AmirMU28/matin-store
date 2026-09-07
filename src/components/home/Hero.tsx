"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, ChevronLeft } from "lucide-react";

const slides = [
    {
        id: 1,
        image: "/images/hero-1.jpg",
        title: "کـالای خـواب متـیـن",
        subtitle: "مجموعه‌ای از بهترین روتختی‌ها، طراحی شده برای راحتی و آرامش شما در زیباترین شب‌ها.",
        buttonText: "مشاهده کالکشن",
        link: "/products"
    },
    {
        id: 2,
        image: "/images/hero-2.jpg",
        title: "لطافتِ بی‌نهایت",
        subtitle: "حوله‌های تن‌پوش با الیاف ۱۰۰٪ طبیعی، برای لمسِ حسِ تازگی بعد از هر حمام.",
        buttonText: "خرید حوله تن‌پوش",
        link: "/category/حوله-تن-پوش"
    },
    {
        id: 3,
        image: "/images/hero-3.jpg",
        title: "خوابی عمیق و طبی",
        subtitle: "بالش‌های ارگونومیک متین، محافظ مهره‌های گردن شما برای بیدار شدنِ بدون درد.",
        buttonText: "کالکشن بالش",
        link: "/category/بالش"
    },
    {
        id: 4,
        image: "/images/hero-4.jpg",
        title: "آغوشِ گرمِ زمستان",
        subtitle: "پتوهای دولایه و سبک، ترکیبی از گرمای بی‌نظیر و طراحی مینیمال برای اتاق شما.",
        buttonText: "مشاهده پتوها",
        link: "/category/پتو"
    }
];

export default function Hero() {
    const [current, setCurrent] = useState(0);

    const nextSlide = () => {
        setCurrent((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    };

    const prevSlide = () => {
        setCurrent((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
    };

    useEffect(() => {
        const timer = setInterval(() => {
            nextSlide();
        }, 5000);
        return () => clearInterval(timer);
    }, [current]);

    return (
        <section className="relative w-full h-[65vh] md:h-[85vh] min-h-[450px] bg-background overflow-hidden group">

            {slides.map((slide, index) => (
                <div
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === current ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                        }`}
                >
                    <Image
                        src={slide.image}
                        alt={slide.title}
                        fill
                        priority={index === 0}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover object-center saturate-[0.85] contrast-[1.1] brightness-[0.9]"
                    />
                    <div className="absolute inset-0 bg-black/30"></div>

                    <div className="absolute inset-0 flex flex-col items-center px-4 z-20 pb-12 md:pb-16">
                        {/* 🔥 ترفند طلایی: اضافه کردن px-10 در موبایل برای جلوگیری از رفتن متن زیر دکمه‌ها */}
                        <div className="flex-1 flex flex-col items-center justify-center text-center mt-10 md:mt-20 px-10 md:px-0 translate-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-widest drop-shadow-lg mb-6">
                                {slide.title}
                            </h1>
                            <p className="text-sm md:text-lg text-white/90 max-w-xl font-medium tracking-wide drop-shadow-md leading-relaxed">
                                {slide.subtitle}
                            </p>
                        </div>
                        <Link
                            href={slide.link}
                            className="border border-white text-white hover:bg-white hover:text-black transition-transform duration-500 px-8 py-3 text-sm font-bold tracking-widest backdrop-blur-sm shadow-[0_0_15px_rgba(0,0,0,0.1)]"
                        >
                            {slide.buttonText}
                        </Link>
                    </div>
                </div>
            ))}

            {/* 🔥 دکمه سمت راست: در موبایل بدون بک‌گراند و چسبیده به لبه، در دسکتاپ شیشه‌ای */}
            <button
                onClick={prevSlide}
                aria-label="رفتن به اسلاید بعدی"
                title="اسلاید بعدی"
                className="absolute right-0 md:right-4 top-1/2 -translate-y-1/2 z-30 w-12 h-16 md:w-12 md:h-12 flex items-center justify-center md:rounded-full md:bg-white/10 text-white md:backdrop-blur-md md:border border-white/20 hover:bg-white/10 md:hover:bg-white/30 transition-transform opacity-80 md:opacity-0 md:group-hover:opacity-100"

            >
                <ChevronRight className="w-8 h-8 md:w-8 md:h-8 drop-shadow-md md:mr-1" />
            </button>

            {/* 🔥 دکمه سمت چپ: در موبایل بدون بک‌گراند و چسبیده به لبه، در دسکتاپ شیشه‌ای */}
            <button
                onClick={nextSlide}
                className="absolute left-0 md:left-4 top-1/2 -translate-y-1/2 z-30 w-12 h-16 md:w-12 md:h-12 flex items-center justify-center md:rounded-full md:bg-white/10 text-white md:backdrop-blur-md md:border border-white/20 hover:bg-white/10 md:hover:bg-white/30 transition-transform opacity-80 md:opacity-0 md:group-hover:opacity-100"
                aria-label="اسلاید قبلی"
                title="اسلاید قبلی"
            >
                <ChevronLeft className="w-8 h-8 md:w-8 md:h-8 drop-shadow-md md:ml-1" />
            </button>

            {/* نقطه‌های راهنما */}
            <div className="absolute bottom-6 left-0 right-0 z-30 flex justify-center gap-3">
                {slides.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrent(index)}
                        // 🔥 دکمه نامرئی اما بزرگ برای حل ارور Touch Target (h-10 w-10)
                        className="w-10 h-10 flex items-center justify-center group focus:outline-none"
                        aria-label={`برو به اسلاید ${index + 1}`}
                        title={`اسلاید ${index + 1}`}
                    >
                        {/* 🔥 این تگ span فقط کارش نمایشِ نقطه‌ی رنگی است */}
                        <span
                            className={`transition-all duration-500 rounded-full ${index === current
                                    ? "w-8 h-2 bg-white shadow-md"
                                    // استفاده از group-hover تا وقتی کاربر روی دکمه نامرئی رفت، این نقطه روشن شود
                                    : "w-2 h-2 bg-white/50 group-hover:bg-white/80"
                                }`}
                        />
                    </button>
                ))}
            </div>

        </section>
    );
}