import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// تغییر طلایی اینجاست: نام تابع دقیقاً به proxy تغییر کرد
export async function proxy(request: NextRequest) {
    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET
    });

    const { pathname } = request.nextUrl;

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
        // اگر لاگین کرده ولی رول (Role) او ادمین نیست!
        if (token.role !== 'ADMIN') {
            return NextResponse.redirect(new URL('/', request.url)); // شوت می‌شود به صفحه اصلی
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
    matcher: [
        /*
         * مسیرهایی که پروکسی باید روی آن‌ها نظارت کند
         */
        '/dashboard/:path*',
        '/checkout/:path*',
        '/login/:path*',
        '/register/:path*',
        '/admin/:path*' // دژ امنیتی ادمین
    ],
};
