import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react"; // اگر از lucide استفاده نمی‌کنی آیکون خودت را جایگزین کن

// ۱. تایپ‌اسکریپت دقیقاً منطبق بر مدل دیتابیس تو
export interface ProductCardProps {
    product: {
        id: string;
        name: string;
        slug: string;
        basePrice: number;
        discountPercent: number;
        stock: number;
        isArchived: boolean;
        // گرفتن عکس‌ها از جدول ProductImage
        images: {
            url: string;
            isMain: boolean;
        }[];
    };
}

export default function ProductCard({ product }: ProductCardProps) {
    // ۲. منطق موجودی: اگر استاک صفر بود یا آرشیو شده بود، یعنی ناموجود است
    const isOutOfStock = product.stock <= 0 || product.isArchived;

    // ۳. پیدا کردن عکس اصلی (اگر نداشت، اولین عکس، اگر کلاً عکس نداشت یک جایگزین)
    const mainImage = product.images?.find((img) => img.isMain)?.url
        || product.images?.[0]?.url
        || "/placeholder.jpg"; // یک عکس پیش‌فرض در پوشه public قرار بده

    // ۴. محاسبه قیمت نهایی با تخفیف
    const finalPrice = product.discountPercent > 0
        ? product.basePrice - (product.basePrice * (product.discountPercent / 100))
        : product.basePrice;

    // تابع کمکی برای سه‌رقم سه‌رقم کردن و فارسی‌سازی اعداد
    const formatPrice = (price: number) => new Intl.NumberFormat("fa-IR").format(price);

    return (
        <div className="group relative flex flex-col bg-card border border-border/50 rounded-2xl overflow-hidden hover:shadow-lg transition-transform duration-300">

            {/* ۵. لیبل‌ها (تخفیف و ناموجود) */}
            <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
                {isOutOfStock && (
                    <span className="bg-foreground/80 text-background text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm">
                        ناموجود
                    </span>
                )}
                {!isOutOfStock && product.discountPercent > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm animate-pulse">
                        {product.discountPercent}٪ تخفیف
                    </span>
                )}
            </div>

            {/* ۶. بخش عکس با Next Image و افکت زوم در هاور */}
            <Link href={`/products/${product.slug}`} className="relative aspect-square overflow-hidden bg-secondary/20">
                <Image
                    src={mainImage}
                    alt={`تصویر ${product.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                    className={`object-cover transition-transform duration-500 group-hover:scale-105 ${isOutOfStock ? "grayscale opacity-70" : ""}`}
                />
            </Link>

            {/* ۷. اطلاعات محصول */}
            <div className="p-4 flex flex-col flex-grow gap-3">
                <Link href={`/products/${product.slug}`}>
                    <h3 className="font-bold text-foreground text-sm sm:text-base line-clamp-2 hover:text-primary transition-colors">
                        {product.name}
                    </h3>
                </Link>

                {/* بخش قیمت */}
                <div className="mt-auto pt-2 flex flex-col gap-1">
                    {product.discountPercent > 0 && !isOutOfStock ? (
                        <div className="flex items-center justify-end gap-2">
                            <span className="text-xs text-muted-foreground line-through decoration-red-500/50">
                                {formatPrice(product.basePrice)}
                            </span>
                            <div className="flex items-center gap-1 text-primary font-black">
                                <span className="text-lg">{formatPrice(finalPrice)}</span>
                                <span className="text-xs font-normal">تومان</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-end gap-1 text-foreground font-bold">
                            <span className="text-lg">{isOutOfStock ? "---" : formatPrice(product.basePrice)}</span>
                            {!isOutOfStock && <span className="text-xs font-normal text-muted-foreground">تومان</span>}
                        </div>
                    )}
                </div>

                {/* ۸. دکمه افزودن به سبد خرید */}
                <button
                    disabled={isOutOfStock}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-transform duration-200 
                        ${isOutOfStock
                            ? "bg-secondary text-muted-foreground cursor-not-allowed"
                            : "bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground active:scale-95"
                        }`}
                >
                    <ShoppingCart className="w-4 h-4" />
                    {isOutOfStock ? "فعلاً موجود نیست" : "افزودن به سبد"}
                </button>
            </div>
        </div>
    );
}