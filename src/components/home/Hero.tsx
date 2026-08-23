import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Hero() {
    return (
        <section className="relative bg-card overflow-hidden rounded-3xl mx-4 sm:mx-8 my-6 shadow-sm border border-border/50">
            <div className="container mx-auto px-6 py-12 md:py-20 lg:py-24">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">

                    {/* بخش متن */}
                    <div className="space-y-8 text-center md:text-start z-10">
                        <div className="inline-block px-4 py-1.5 rounded-full bg-secondary/10 text-secondary text-sm font-bold tracking-wide">
                            کالکشن جدید پاییزه
                        </div>

                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground leading-[1.6] md:leading-[1.6]">
                            خوابی آرام، <br />
                            <span className="text-primary">با کیفیتی که لمس می‌کنید.</span>
                        </h1>

                        <p className="text-lg text-foreground/70 leading-loose max-w-md mx-auto md:mx-0">
                            مجموعه‌ای از بهترین روتختی‌ها و بالش‌های طبی با الیاف طبیعی و ضد حساسیت، طراحی شده برای راحتی و آرامش شما.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4 pt-4">
                            <Link href="/products">
                                <Button size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground rounded-full h-12 px-8 text-base">
                                    مشاهده محصولات
                                    <ArrowLeft className="mr-2 h-5 w-5" />
                                </Button>
                            </Link>
                            <Link href="/about">
                                <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-full h-12 px-8 text-base border-border hover:bg-secondary/5">
                                    درباره ما
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* بخش تصویر با کامپوننت بهینه‌شده Next.js */}
                    <div className="relative h-[350px] md:h-[500px] w-full rounded-2xl overflow-hidden shadow-inner border border-border/50">
                        {/* 
                توجه: نام عکست را دقیقاً hero-banner.jpg بگذار و در فولدر public/images ذخیره کن.
                در غیر این صورت، نام فایل زیر را با نام عکس خودت هماهنگ کن.
             */}
                        <Image
                            src="/images/hero-banner.jpg"
                            alt="کالای خواب لوکس متین"
                            fill
                            priority
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-card/40 to-transparent pointer-events-none"></div>
                    </div>

                </div>
            </div>
        </section>
    );
}