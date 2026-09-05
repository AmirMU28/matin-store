"use client";

import { useState, useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";

interface ImageProps {
    id: string;
    url: string;
    isMain: boolean;
}

export default function ProductGallery({ images, productName }: { images: ImageProps[]; productName: string }) {
    const defaultImage = images.find((img) => img.isMain)?.url || images[0]?.url || "/images/matin-logo.png";
    const [activeImage, setActiveImage] = useState(defaultImage);

    // ریفرِنس برای کنترل اسکرول افقی با دکمه‌ها
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const scrollGallery = (direction: "left" | "right") => {
        if (scrollContainerRef.current) {
            const scrollAmount = 250; // میزان جابه‌جایی با هر بار کلیک روی دکمه
            scrollContainerRef.current.scrollBy({
                left: direction === "right" ? scrollAmount : -scrollAmount,
                behavior: "smooth",
            });
        }
    };

    return (
        <div className="space-y-4 w-full">
            {/* عکس اصلی بزرگ */}
            <div className="relative aspect-square w-full rounded-2xl bg-secondary/5 overflow-hidden border border-border/50 shadow-inner">
                <img
                    src={activeImage}
                    alt={productName}
                    className="object-cover w-full h-full transition-opacity duration-300"
                />
            </div>

            {/* بخش تامنیل‌ها به همراه دکمه‌های کنترلی افقی */}
            <div className="relative flex items-center">
                {/* دکمه اسکرول به سمت راست */}
                <button
                    onClick={() => scrollGallery("right")}
                    className="absolute -right-3 z-10 bg-white/80 hover:bg-white border border-border shadow-md rounded-full p-1.5 text-foreground transition-transform backdrop-blur-sm"
                    aria-label="بعدی"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>

                {/* کانتینر اسکرول افقی عکس‌ها */}
                <div
                    ref={scrollContainerRef}
                    className="flex items-center gap-3 overflow-x-auto pb-2 w-full scroll-smooth scrollbar-hide"
                >
                    {images.map((img, index) => {
                        const isSelected = activeImage === img.url;
                        return (
                            <button
                                key={img.id}
                                onClick={() => setActiveImage(img.url)}
                                className={`relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-xl overflow-hidden border-2 transition-transform duration-200 ${isSelected
                                    ? "border-blue-600 ring-4 ring-blue-500/30 scale-95 shadow-md"
                                    : "border-border/60 opacity-70 hover:opacity-100"
                                    }`}
                            >
                                <img
                                    src={img.url}
                                    alt={`${productName} ${index + 1}`}
                                    className="object-cover w-full h-full"
                                />
                            </button>
                        );
                    })}
                </div>

                {/* دکمه اسکرول به سمت چپ */}
                <button
                    onClick={() => scrollGallery("left")}
                    className="absolute -left-3 z-10 bg-white/80 hover:bg-white border border-border shadow-md rounded-full p-1.5 text-foreground transition-transform backdrop-blur-sm"
                    aria-label="قبلی"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
}