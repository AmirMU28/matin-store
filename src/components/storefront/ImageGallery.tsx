"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { fallbackImage, imageUrl } from "@/lib/seo";
import { ChevronRight, ChevronLeft } from "lucide-react";

interface ImageGalleryProps {
    images: { id: string; url: string; isMain?: boolean }[];
    productName: string;
}

export default function ImageGallery({ images, productName }: ImageGalleryProps) {
    // لیست تصاویر با مقدار پیش‌فرض در صورت خالی بودن
    const galleryImages = images && images.length > 0
        ? images
        : [{ id: "placeholder", url: fallbackImage }];

    // تعیین تصویر پیش‌فرض (عکس اصلی یا اولین عکس)
    const defaultIndex = Math.max(0, galleryImages.findIndex((i) => i.isMain));
    const [currentIndex, setCurrentIndex] = useState(defaultIndex);

    // مدیریت تاچ و Swipe در گوشی موبایل
    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);
    const minSwipeDistance = 40;

    const handleNext = () => {
        setCurrentIndex((prev) => (prev + 1) % galleryImages.length);
    };

    const handlePrev = () => {
        setCurrentIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
    };

    const onTouchStart = (e: React.TouchEvent) => {
        touchEndX.current = null;
        touchStartX.current = e.targetTouches[0].clientX;
    };

    const onTouchMove = (e: React.TouchEvent) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const onTouchEnd = () => {
        if (touchStartX.current === null || touchEndX.current === null) return;
        const distance = touchStartX.current - touchEndX.current;

        // کشیدن به چپ: رفتن به اسلاید بعد / کشیدن به راست: رفتن به اسلاید قبل
        if (distance > minSwipeDistance) {
            handlePrev();
        } else if (distance < -minSwipeDistance) {
            handleNext();
        }
    };

    const currentImage = galleryImages[currentIndex];

    return (
        <div className="space-y-4 select-none">
            {/* کادر اسلایدر تصویر اصلی */}
            <div
                className="w-full aspect-square bg-secondary/5 rounded-3xl overflow-hidden border border-border/50 relative group"
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
            >
                {/* تصویر فعال */}
                <Image
                    key={currentImage.url}
                    src={imageUrl(currentImage.url)} unoptimized={!imageUrl(currentImage.url).startsWith("/")}
                    alt={`${productName} - تصویر ${currentIndex + 1}`}
                    fill
                    preload={currentIndex === defaultIndex}
                    sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 767px) calc(100vw - 48px), (max-width: 1151px) calc(50vw - 48px), 528px"
                    className="object-cover transition-opacity duration-300"
                />

                {/* دکمه‌های ناوبری اسلایدر (فقط در صورت وجود چند عکس) */}
                {galleryImages.length > 1 && (
                    <>
                        {/* دکمه قبلی */}
                        <button
                            type="button"
                            onClick={handlePrev}
                            aria-label="تصویر قبلی"
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-2xl bg-background/80 backdrop-blur-md border border-border/50 text-foreground flex items-center justify-center opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 z-10 shadow-sm"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>

                        {/* دکمه بعدی */}
                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label="تصویر بعدی"
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-2xl bg-background/80 backdrop-blur-md border border-border/50 text-foreground flex items-center justify-center opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 z-10 shadow-sm"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>

                        {/* شمارنده شماره اسلاید */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur-md border border-border/50 px-3.5 py-1 rounded-full text-xs font-mono font-bold text-foreground flex items-center gap-1.5 z-10 shadow-sm pointer-events-none">
                            <span>{(currentIndex + 1).toLocaleString("fa-IR")}</span>
                            <span className="text-foreground/40">/</span>
                            <span>{galleryImages.length.toLocaleString("fa-IR")}</span>
                        </div>
                    </>
                )}
            </div>

            {/* بندانگشتی‌ها (Thumbnails) */}
            {galleryImages.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {galleryImages.map((img, index) => {
                        const isSelected = currentIndex === index;
                        return (
                            <button
                                type="button"
                                key={img.id || img.url || index}
                                onClick={() => setCurrentIndex(index)}
                                aria-label={`مشاهده تصویر شماره ${index + 1}`}
                                className={`relative w-20 h-20 shrink-0 rounded-2xl overflow-hidden border-2 transition-all duration-300 bg-secondary/5 ${isSelected
                                        ? "border-primary opacity-100 shadow-md shadow-primary/20 scale-105"
                                        : "border-border/50 opacity-60 hover:opacity-100 hover:border-primary/50"
                                    }`}
                            >
                                <Image
                                    src={imageUrl(img.url)} unoptimized={!imageUrl(img.url).startsWith("/")}
                                    alt={`${productName} thumbnail ${index + 1}`}
                                    fill
                                    sizes="80px"
                                    className="object-cover"
                                />
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
