import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { db } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limit";
import { normalizeOtpDigits, otpDigest } from "@/lib/otp";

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
                const phoneNumber = normalizeOtpDigits(credentials?.phoneNumber || "");
                const code = normalizeOtpDigits(credentials?.code || "");
                const name = credentials?.name?.trim() || "";
                if (!/^09\d{9}$/.test(phoneNumber) || !/^\d{5}$/.test(code)) return null;

                const allowed = await consumeRateLimit(`otp-verify:${phoneNumber}`, 5, 900_000)
                    && await consumeRateLimit("otp-verify-global", 300, 60_000);
                if (!allowed) throw new Error("تعداد تلاش‌ها زیاد است. بعداً دوباره تلاش کنید.");

                const user = await db.$transaction(async (tx) => {
                    const record = await tx.otpCode.findFirst({
                        where: { phoneNumber, code: otpDigest(phoneNumber, code), isUsed: false, expiresAt: { gt: new Date() } },
                        orderBy: { createdAt: "desc" },
                        select: { id: true },
                    });
                    if (!record) return null;

                    const claimed = await tx.otpCode.updateMany({
                        where: { id: record.id, isUsed: false, expiresAt: { gt: new Date() } },
                        data: { isUsed: true },
                    });
                    if (!claimed.count) return null;

                    const existing = await tx.user.findUnique({ where: { phoneNumber } });
                    if (existing) return existing;
                    if (name.length < 2 || name.length > 120 || name === "undefined") {
                        throw new Error("لطفاً نام و نام خانوادگی خود را وارد کنید");
                    }
                    return tx.user.upsert({ where: { phoneNumber }, update: {}, create: { phoneNumber, name } });
                });
                if (!user) return null;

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
            if (user) token.id = user.id;
            return token;
        },
        async session({ session, token }) {
            if (session.user && typeof token.id === "string") {
                const user = await db.user.findUnique({
                    where: { id: token.id },
                    select: { id: true, role: true, phoneNumber: true },
                });
                if (!user) throw new Error("Session user no longer exists");
                Object.assign(session.user, user);
            }
            return session;
        }
    }
};
