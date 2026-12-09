import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { guardRequestRate } from '@/lib/request-rate-limit';
import { measureStorefront } from '@/lib/storefront-timing';

// تغییر طلایی اینجاست: نام تابع دقیقاً به proxy تغییر کرد
export async function proxy(request: NextRequest) {
    // The scheduler uses an internal connection and is authenticated in its handler.
    if (request.nextUrl.pathname === "/api/cron/cancel-orders" && request.method === "POST") return NextResponse.next();
    const limited = await measureStorefront('proxy.rateLimit', () => guardRequestRate(request));
    if (limited) return limited;

    const { pathname } = request.nextUrl;
    if (!/^\/(dashboard|checkout|login|register|admin)(\/|$)/.test(pathname)) {
        return NextResponse.next();
    }

    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET
    });

    // ۱. بررسی صفحات ورود و ثبت‌نام
    const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/register');

    if (token && isAuthPage) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // ۲. دژ امنیتی پنل ادمین (فقط برای مدیران)
    const isAdminPage = pathname.startsWith('/admin');

    if (isAdminPage) {
        // اگر اصلاً لاگین نکرده
        if (!token) {
            return NextResponse.redirect(new URL('/login', request.url));
        }

    }

    // ۳. مسیرهای محافظت‌شده کاربری عادی
    const isUserProtectedPath = pathname.startsWith('/dashboard') || pathname.startsWith('/checkout');

    if (!token && isUserProtectedPath) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static/|_next/image$|images/|uploads/|favicon\\.ico$).*)'],
};
