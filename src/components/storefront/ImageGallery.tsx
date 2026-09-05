"use client";

import { useState } from "react";
import Image from "next/image"; // ایمپورت کامپوننت هوشمند تصاویر

export default function ImageGallery({ images, productName }: { images: any[], productName: string }) {
    const mainImg = images.find((i) => i.isMain)?.url || images[0]?.url || "/images/matin-logo.png";
    const [selectedImage, setSelectedImage] = useState(mainImg);

    return (
        <div className="space-y-4">
            {/* عکس اصلی */}
            <div className="w-full aspect-square bg-secondary/10 rounded-3xl overflow-hidden border border-border/50 relative">
                <Image
                    src={selectedImage}
                    alt={productName}
                    fill
                    priority // به مرورگر می‌گوید این عکس حیاتی است، زودتر لود کن
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                />
            </div>

            {/* تصاویر بندانگشتی (Thumbnails) */}
            {images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                    {images.map((img) => (
                        <button
                            key={img.id}
                            onClick={() => setSelectedImage(img.url)}
                            className={`relative w-20 h-20 shrink-0 rounded-2xl overflow-hidden border-2 transition-transform ${selectedImage === img.url ? "border-primary opacity-100" : "border-transparent opacity-50 hover:opacity-100"}`}
                        >
                            <Image
                                src={img.url}
                                alt={`${productName} thumbnail`}
                                fill
                                priority
                                sizes="80px"
                                className="object-cover"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}