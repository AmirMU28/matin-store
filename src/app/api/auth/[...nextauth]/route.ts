import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { checkLoginAttempts, registerFailedLogin, resetLoginAttempts } from "@/lib/rate-limit";

// =========================================================================
// بازنویسی تایپ‌های NextAuth برای شناساندن فیلدهای id و role به تایپ‌اسکریپت
// =========================================================================
declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            role: string;
            phoneNumber?: string;
            name?: string | null;
        };
    }
    interface User {
        id: string;
        role: string;
        phoneNumber?: string;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string;
        role: string;
    }
}
// =========================================================================

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(db),

    session: {
        strategy: "jwt",
    },

    pages: {
        signIn: "/login",
    },

    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                phoneNumber: { label: "Phone Number", type: "text" }, // اصلاح شد
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.phoneNumber || !credentials?.password) {
                    throw new Error("شماره موبایل و رمز عبور الزامی است");
                }

                // 🔥 ۱. بررسی ریت‌لیمیت قبل از اتصال به دیتابیس (جلوگیری از درگیری دیتابیس)
                const rateLimitStatus = checkLoginAttempts(credentials.phoneNumber);
                if (!rateLimitStatus.allowed) {
                    throw new Error(`حساب شما به دلیل تلاش‌های ناموفق قفل شده است. لطفاً ${rateLimitStatus.remainingMinutes} دقیقه دیگر تلاش کنید.`);
                }

                const user = await db.user.findUnique({
                    where: { phoneNumber: credentials.phoneNumber }
                });

                if (!user || !user.passwordHash) {
                    // 🔥 ۲. ثبت تلاش ناموفق برای شماره‌های نامعتبر هم انجام شود
                    registerFailedLogin(credentials.phoneNumber);
                    throw new Error("کاربری با این مشخصات یافت نشد");
                }

                const isPasswordValid = await bcrypt.compare(credentials.password, user.passwordHash);

                if (!isPasswordValid) {
                    // 🔥 ۳. ثبت خطا وقتی رمز اشتباه است
                    registerFailedLogin(credentials.phoneNumber);
                    throw new Error("رمز عبور اشتباه است");
                }

                // 🔥 ۴. اگر با موفقیت لاگین کرد، حافظه خطاها را پاک کن
                resetLoginAttempts(credentials.phoneNumber);

                return {
                    id: user.id,
                    phoneNumber: user.phoneNumber,
                    name: user.name,
                    role: user.role,
                };
            }
        })
    ],

    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = user.role;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id;
                session.user.role = token.role;
            }
            return session;
        }
    },

    debug: process.env.NODE_ENV === "development",
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };