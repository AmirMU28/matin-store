import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer"; // ایمپورت فوتر جدید

const vazirmatn = Vazirmatn({
  subsets: ["arabic"], // ساب‌ست لاتین را حذف کردیم چون فونت پیش‌فرض سیستم برای انگلیسی کافیست
  variable: "--font-vazirmatn",
  display: "swap",
  preload: true, // پیش‌بارگذاری اجباری را غیرفعال کردیم تا مرورگر هشدار ندهد
});

export const metadata: Metadata = {
  // این خط را اضافه کن (اگر دامنه اصلی را خریدی، آدرس آن را جایگزین کن)
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://kalayekhabmatin1.ir"),
  title: "کالای خواب متین",
  description: "خرید بهترین روتختی، بالش و لوازم خواب با بالاترین کیفیت",
  // اگر در .env نوشته باشیم INDEX_SITE=false گوگل سایت را نمی‌بیند
  robots: process.env.INDEX_SITE === "true"
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        {/* لینک CDN فونت‌آوسام */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      </head>
      <body className={`${vazirmatn.variable} font-sans flex flex-col min-h-screen`}>
        {/* هدر سایت که در تمام صفحات ثابت است */}
        <Header />

        {/* محتوای متغیر هر صفحه */}
        <div className="flex-1">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}