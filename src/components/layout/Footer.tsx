"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, Phone, MapPin, Share2, Mail } from "lucide-react";

// کامپوننت اختصاصی اینستاگرام بدون نیاز به هیچ CDN خارجی
export const InstagramIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
    <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
);
export default function Footer() {
    const pathname = usePathname();
    if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/checkout") || /^\/admin(?:\/|$)/.test(pathname)) {
        return null;
    }
    return (
        <footer className="bg-card border-t border-border/54 mt-16 pt-12 pb-8">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">

                    {/* ستون اول: درباره فروشگاه */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <span className="text-xl font-black text-primary">کالای خواب متین</span>
                        </div>
                        <p className="text-sm text-foreground/70 leading-relaxed">
                            مرجع تخصصی تامین انواع کالای خواب، روتختی، بالش‌های طبی و حوله با بالاترین کیفیت و الیاف ضد حساسیت.
                        </p>
                    </div>

                    {/* ستون دوم: دسترسی سریع */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground text-base">دسترسی سریع</h3>
                        <ul className="space-y-2 text-sm text-foreground/70">
                            <li><Link href="/products" aria-label="باز کردن صفحه همه محصولات" title="باز کردن صفحه همه محصولات" className="hover:text-primary transition-colors">همه محصولات</Link></li>
                            <li><Link href="/products?search=روتختی" aria-label="باز کردن صفحه روتختی و کاور" title="باز کردن صفحه روتختی و کاور" className="hover:text-primary transition-colors">روتختی و کاور</Link></li>
                            <li><Link href="/products?search=بالش" aria-label="باز کردن صفحه بالش طبی" title="باز کردن صفحه بالش طبی" className="hover:text-primary transition-colors">بالش طبی</Link></li>
                            <li><Link href="/about" aria-label="باز کردن صفحه درباره ما" title="باز کردن صفحه درباره ما" className="hover:text-primary transition-colors">درباره ما</Link></li>
                        </ul>
                    </div>

                    {/* ستون سوم: اطلاعات تماس */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground text-base">تماس با ما</h3>
                        <ul className="space-y-3 text-sm text-foreground/70">
                            <li className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                                <span>09217002464</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                                <span>09308505580</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-1" />
                                <span>شعبه 1: تهران ، تهرانسر خیابان چهاردهم ( گیتی نما ) مرکز خرید پاویلیون ، همکف پلاک 52</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-1" />
                                <span>شعبه 2: تهران ، یافت آیاد ،شهرک امام خمینی ، خیابان مظفری ،کوچه بحری پلاک 12</span>
                            </li>
                        </ul>
                    </div>

                    {/* ستون چهارم: شبکه‌های اجتماعی و خبرنامه */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground text-base"> برای اطلاع از تخفیف‌های جدید، ما را در شبکه‌های اجتماعی دنبال کنید.</h3>

                        <div className="flex items-center gap-3">
                            {/* اینستاگرام */}
                            <a
                                href="https://www.instagram.com/kalayekhab_matin1/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center hover:bg-primary hover:text-white transition-transform duration-300"
                                aria-label="باز کردن صفحه اینستاگرام"
                                title="باز کردن صفحه اینستاگرام"
                            >
                                <i className="text-xl">
                                    <InstagramIcon />
                                </i>
                            </a>

                            {/*
                                 تلگرام 
                                <a
                                    href="https://t.me"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-300"
                                >
                                    <i className="fa-brands fa-telegram text-xl"></i>
                                </a>
                            */}
                            {/* لینک روبیکا */}
                            <a
                                href="https://rubika.ir/@kalayekhab_matin"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center hover:bg-primary transition-colors overflow-hidden p-2"
                                aria-label="باز کردن صفحه روبیکا"
                                title="باز کردن صفحه روبیکا"
                            >
                                <img
                                    src="/images/icons/rubika.png"
                                    alt="روبیکا"
                                    className="w-full h-full object-contain"
                                />
                            </a>
                        </div>
                        {/* ای‌نماد */}
                        <div
                            dangerouslySetInnerHTML={{
                                __html: `<a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=8119640&Code=C1Vw3SZrlF0Y0A32vNYfnfcBx8f9AYiP'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=8119640&Code=C1Vw3SZrlF0Y0A32vNYfnfcBx8f9AYiP' alt='logo enamad'  style='cursor:pointer' code='C1Vw3SZrlF0Y0A32vNYfnfcBx8f9AYiP' loading="lazy" decoding="async" aria-label='ای‌نماد'></a>`,
                            }}
                        />
                    </div>

                </div>

                {/* خط پایین و کپی‌رایت */}
                <div className="pt-6 border-t border-border/40 text-center text-xs text-foreground/90">
                    تمامی حقوق این وب‌سایت برای فروشگاه کالای خواب متین محفوظ است.
                </div>
            </div>
        </footer>
    );
}
