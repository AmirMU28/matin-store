"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, Phone, MapPin, Share2, Mail } from "lucide-react";

export default function Footer() {
    const pathname = usePathname();
    if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/checkout")) {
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
                            <li><Link href="/products" className="hover:text-primary transition-colors">همه محصولات</Link></li>
                            <li><Link href="/category/bedspreads" className="hover:text-primary transition-colors">روتختی و کاور</Link></li>
                            <li><Link href="/category/pillows" className="hover:text-primary transition-colors">بالش طبی</Link></li>
                            <li><Link href="/about" className="hover:text-primary transition-colors">درباره ما</Link></li>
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
                                <span>تهران ، تهرانسر خیابان چهاردهم ( گیتی نما ) مرکز خرید پاویلیون ، منفی ۱ پلاک ۱۶</span>
                            </li>
                        </ul>
                    </div>

                    {/* ستون چهارم: شبکه‌های اجتماعی و خبرنامه */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground text-base">ما را دنبال کنید</h3>
                        <p className="text-xs text-foreground/60 leading-relaxed">
                            برای اطلاع از تخفیف‌های جدید، ما را در شبکه‌های اجتماعی دنبال کنید.
                        </p>
                        <div className="flex items-center gap-3">
                            {/* اینستاگرام */}
                            <a
                                href="https://www.instagram.com/kalayekhab_matin1/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-300"
                            >
                                <i className="fa-brands fa-instagram text-xl"></i>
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
                            >
                                <img
                                    src="/images/icons/rubika.png"
                                    alt="روبیکا"
                                    className="w-full h-full object-contain"
                                />
                            </a>
                        </div>
                    </div>
                    <a
                        referrerPolicy="origin"
                        target="_blank"
                        href="https://trustseal.enamad.ir/?id=7399656&Code=egnrkrmhLezb808snJL85DLlzm4UZDLm"
                        rel="noreferrer"
                    >
                        <img
                            referrerPolicy="origin"
                            src="https://trustseal.enamad.ir/logo.aspx?id=7399656&Code=egnrkrmhLezb808snJL85DLlzm4UZDLm"
                            alt="نماد اعتماد الکترونیکی"
                            style={{ cursor: 'pointer' }}
                            id="egnrkrmhLezb808snJL85DLlzm4UZDLm"
                        />
                    </a>
                </div>

                {/* خط پایین و کپی‌رایت */}
                <div className="pt-6 border-t border-border/40 text-center text-xs text-foreground/50">
                    تمامی حقوق این وب‌سایت برای فروشگاه کالای خواب متین محفوظ است.
                </div>
            </div>
        </footer>
    );
}