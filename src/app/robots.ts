import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    // آدرس اصلی سایت را می‌گیریم
    const baseUrl = process.env.NEXTAUTH_URL || "https://kalayekhabmatin1.ir";

    return {
        rules: {
            userAgent: "*", // این قوانین برای تمام ربات‌ها (گوگل، بینگ و...) اعمال می‌شود
            allow: "/", // اجازه دسترسی به کل صفحات عمومی داده می‌شود
            disallow: [
                "/admin/", // ⛔️ ربات‌ها حق ورود به پنل ادمین را ندارند
                "/api/",   // ⛔️ مسیرهای بک‌اند نباید در گوگل ثبت شوند
                "/cart/",  // ⛔️ سبد خرید هر کاربر شخصیه و به درد گوگل نمی‌خوره
                "/checkout/" // ⛔️ صفحه پرداخت هم ممنوع است
            ],
        },
        sitemap: `${baseUrl}/sitemap.xml`, // آدرس نقشه سایتی که قبلاً ساختیم را اینجا به گوگل می‌دهیم
    };
}