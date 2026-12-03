import { pageMetadata } from "@/lib/seo";
import { ShieldCheck, Truck, Sparkles, HeartHandshake, PhoneCall, Mail, MapPin } from "lucide-react";

export const metadata = pageMetadata({ title: "دربارهٔ متین هوم | کالای خواب متین", description: "درباره فروشگاه کالای خواب متین، راه‌های ارتباطی و محصولات متین هوم.", path: "/about" });

export default function AboutPage() {
    return (
        <main className="container mx-auto px-4 py-8 md:py-16 min-h-screen">

            {/* بخش هدر و معرفی برند */}
            <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
                <span className="inline-block px-4 py-1.5 rounded-full bg-secondary/10 text-secondary text-sm font-bold tracking-wide">
                    داستان متین
                </span>
                <h1 className="text-3xl md:text-5xl font-black text-foreground leading-tight">
                    ما در «متین» کیفیتِ خواب شما را تضمین می‌کنیم
                </h1>
                <p className="text-base md:text-lg text-foreground/70 leading-relaxed">
                    فروشگاه متین با سال‌ها تجربه در زمینه تولید و عرضه لوکس‌ترین کالای خواب، روتختی و بالش‌های طبی، همواره تلاش کرده است تا آرامش و لطافت را به خانه‌های شما هدیه دهد.
                </p>
            </div>

            {/* بخش ویژگی‌ها و ارزش‌ها */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
                <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-3 text-center md:text-right">
                    <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto md:mx-0">
                        <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">الیاف ۱۰۰٪ طبیعی</h3>
                    <p className="text-sm text-foreground/60 leading-relaxed">
                        استفاده از مرغوب‌ترین الیاف ضد حساسیت و سازگار با پوست برای تجربه‌ی خوابی راحت.
                    </p>
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-3 text-center md:text-right">
                    <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center text-accent mx-auto md:mx-0">
                        <ShieldCheck className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">تضمین اصالت کالا</h3>
                    <p className="text-sm text-foreground/60 leading-relaxed">
                        تمامی محصولات دارای ضمانت کیفیت و ثبات رنگ پس از شستشو هستند.
                    </p>
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-3 text-center md:text-right">
                    <div className="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center text-secondary mx-auto md:mx-0">
                        <Truck className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">ارسال سریع</h3>
                    <p className="text-sm text-foreground/60 leading-relaxed">
                        بسته‌بندی ایمن و ارسال سریع سفارشات به سراسر کشور در کوتاه‌ترین زمان.
                    </p>
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-3 text-center md:text-right">
                    <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto md:mx-0">
                        <HeartHandshake className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">پشتیبانیDedicated</h3>
                    <p className="text-sm text-foreground/60 leading-relaxed">
                        تیم پشتیبانی ما در تمامی مراحل خرید و پس از آن در کنار شماست.
                    </p>
                </div>
            </div>

            {/* بخش اطلاعات تماس و ارتباط با ما */}
            <div className="bg-card rounded-[2.5rem] border border-border/50 p-8 md:p-12 shadow-sm max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest">ارتباط مستقیم</span>
                    <h2 className="text-2xl md:text-3xl font-black text-foreground">سوالی دارید؟ با ما در تماس باشید</h2>
                    <p className="text-sm text-foreground/70 leading-relaxed">
                        تیم کارشناسان متین همواره آماده پاسخگویی به سوالات شما درباره انتخاب سایز، جنس پارچه و ثبت سفارشات عمده یا تکی هستند.
                    </p>
                </div>

                <div className="space-y-4 bg-background/50 p-6 rounded-2xl border border-border/50">
                    <div className="flex items-center gap-3 text-foreground/80">
                        <PhoneCall className="w-5 h-5 text-primary shrink-0" />
                        <span className="text-sm font-bold dir-ltr">09217002464</span>
                    </div>
                    <div className="flex items-center gap-3 text-foreground/80">
                        <Mail className="w-5 h-5 text-primary shrink-0" />
                        <a href="https://rubika.ir/@kalayekhab_matin1" className="text-sm font-medium">کالای خواب متین</a>
                    </div>
                    <div className="flex items-start gap-3 text-foreground/80">
                        <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <span className="text-sm leading-relaxed">تهران ، تهرانسر خیابان چهاردهم ( گیتی نما ) مرکز خرید پاویلیون ،همکف پلاک 52</span>
                    </div>
                    <div className="flex items-start gap-3 text-foreground/80">
                        <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <span>شعبه 2: تهران ، یافت آیاد ،شهرک امام خمینی ، خیابان مظفری ،کوچه بحری پلاک 12</span>
                    </div>
                </div>
            </div>

        </main>
    );
}