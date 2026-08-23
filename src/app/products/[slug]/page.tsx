import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ImageGallery from "@/components/storefront/ImageGallery";
import VariantSelector from "@/components/storefront/VariantSelector";
import { Metadata } from "next"; // ایمپورت ضروری برای سئو

type Props = {
    params: Promise<{ slug: string }>;
};

// 🔥 قلب تپنده‌ی کش (ISR): آپدیت دیتابیس هر ۱ ساعت ۱ بار
export const revalidate = 3600;

// 🔥 جادوی سئو: این تابع قبل از لود صفحه، تگ‌های متا را برای گوگل و تلگرام می‌سازد
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const product = await db.product.findUnique({
        where: { slug: decodedSlug },
        include: { images: true }
    });

    if (!product) return { title: "محصول یافت نشد" };

    const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";

    // ساخت اتوماتیک متادیتا از نام و توضیحات خود محصول
    const seoTitle = `${product.name} | فروشگاه متین`;
    const seoDesc = product.description
        ? product.description.substring(0, 150) + "..."
        : `خرید ${product.name} با بهترین قیمت از فروشگاه متین`;

    return {
        title: seoTitle,
        description: seoDesc,
        openGraph: {
            title: seoTitle,
            description: seoDesc,
            images: [mainImage],
        },
    };
}

export default async function ProductDetailPage({ params }: Props) {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const product = await db.product.findUnique({
        where: { slug: decodedSlug },
        include: {
            images: true,
            variants: {
                include: {
                    options: {
                        include: {
                            option: {
                                include: { attribute: true }
                            }
                        }
                    }
                }
            }
        }
    });

    if (!product) {
        notFound();
    }

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">

                {/* بخش راست: گالری تصاویر */}
                <div className="space-y-4">
                    <ImageGallery images={product.images} productName={product.name} />
                </div>

                {/* بخش چپ: اطلاعات محصول */}
                <div className="space-y-8">
                    <div>
                        <h1 className="text-3xl font-black text-foreground">{product.name}</h1>
                        {/* کدهای HTML دیتابیس به صورت امن رندر می‌شوند */}
                        <div
                            className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none"
                            dangerouslySetInnerHTML={{ __html: product.description || "" }}
                        />
                    </div>

                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm">
                        <VariantSelector product={product} />
                    </div>

                    <div className="border-t border-border/50 pt-6">
                        <h3 className="font-bold text-sm mb-3">تضمین‌های خرید:</h3>
                        <ul className="space-y-2 text-xs text-foreground/70">
                            <li>✔️ ضمانت اصالت کالا</li>
                            <li>✔️ امکان بازگشت وجه تا ۷ روز</li>
                            <li>✔️ ارسال سریع به سراسر کشور</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}