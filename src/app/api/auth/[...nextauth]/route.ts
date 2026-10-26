import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { db } from "@/lib/db";
import { checkLoginAttempts, registerFailedLogin, resetLoginAttempts } from "@/lib/rate-limit";

function toEnglishDigits(str: string): string {
    if (!str) return "";
    return str
        .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString())
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
        .replace(/\s+/g, "")
        .trim();
}

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(db),
    session: {
        strategy: "jwt",
        maxAge: 60 * 24 * 60 * 60,
    },
    pages: {
        signIn: "/login",
    },
    providers: [
        CredentialsProvider({
            name: "OTP",
            credentials: {
                phoneNumber: { type: "text" },
                code: { type: "text" },
                name: { type: "text" }
            },
            async authorize(credentials) {
                const phoneNumber = toEnglishDigits(credentials?.phoneNumber || "");
                const code = toEnglishDigits(credentials?.code || "");
                const rawName = credentials?.name?.trim();
                const cleanName = rawName && rawName !== "undefined" ? rawName : "";

                if (!phoneNumber || !code) {
                    throw new Error("شماره موبایل و کد تایید الزامی است");
                }

                const rateLimitStatus = checkLoginAttempts(phoneNumber);
                if (!rateLimitStatus.allowed) {
                    throw new Error(`حساب موقتاً قفل شده است. ${rateLimitStatus.remainingMinutes} دقیقه دیگر تلاش کنید.`);
                }

                const otpRecord = await db.otpCode.findFirst({
                    where: {
                        phoneNumber,
                        code,
                        isUsed: false,
                        expiresAt: { gt: new Date() }
                    },
                    orderBy: { createdAt: "desc" }
                });

                if (!otpRecord) {
                    registerFailedLogin(phoneNumber);
                    throw new Error("کد وارد شده اشتباه یا منقضی شده است");
                }

                let user = await db.user.findUnique({
                    where: { phoneNumber }
                });

                if (!user) {
                    if (!cleanName || cleanName.length < 2) {
                        throw new Error("لطفاً نام و نام خانوادگی خود را وارد کنید");
                    }

                    user = await db.user.create({
                        data: {
                            phoneNumber,
                            name: cleanName || "کاربر جدید", // 🔥 جلوگیری از ارسال مقدار خالی
                            role: "USER" // 🔥 رفع قطعی ارور Null Constraint
                        }as any // 🔥 خنثی‌سازی خطای تایپِ Enum در پریسما
                    });
                }

                await db.otpCode.update({
                    where: { id: otpRecord.id },
                    data: { isUsed: true }
                });

                resetLoginAttempts(phoneNumber);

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
                token.phoneNumber = (user as any).phoneNumber;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id as string;
                session.user.role = token.role as string;
                (session.user as any).phoneNumber = token.phoneNumber as string;
            }
            return session;
        }
    }
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };