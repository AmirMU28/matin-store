import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { normalizeOtpDigits, otpDigest } from "@/lib/otp";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => null);
        const phoneNumber = typeof body?.phoneNumber === "string" ? normalizeOtpDigits(body.phoneNumber) : "";
        if (!/^09\d{9}$/.test(phoneNumber)) {
            return NextResponse.json({ error: "شماره موبایل نامعتبر است." }, { status: 400 });
        }

        const apiKey = process.env.SMS_IR_API_KEY?.trim();
        const templateId = Number(process.env.SMS_IR_TEMPLATE_ID);
        const paramName = process.env.SMS_IR_PARAM_NAME?.trim() || "Code";
        if (!apiKey || !Number.isSafeInteger(templateId) || templateId <= 0 || !process.env.NEXTAUTH_SECRET) {
            console.error("OTP configuration is incomplete");
            return NextResponse.json({ error: "سرویس ارسال کد در دسترس نیست." }, { status: 503 });
        }

        const allowed = await consumeRateLimit(`otp-send:${phoneNumber}`, 1, 60_000)
            && await consumeRateLimit(`otp-send-hour:${phoneNumber}`, 5, 3_600_000)
            && await consumeRateLimit("otp-send-global", 30, 60_000);
        if (!allowed) {
            return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است. بعداً دوباره تلاش کنید." }, { status: 429 });
        }

        const code = String(randomInt(10000, 100000));
        const existingUser = await db.user.findUnique({ where: { phoneNumber }, select: { id: true } });
        const otp = await db.$transaction(async (tx) => {
            await tx.otpCode.deleteMany({ where: { phoneNumber } });
            return tx.otpCode.create({
                data: { phoneNumber, code: otpDigest(phoneNumber, code), expiresAt: new Date(Date.now() + 120_000) },
                select: { id: true },
            });
        });

        const response = await fetch("https://api.sms.ir/v1/send/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "text/plain", "x-api-key": apiKey },
            signal: AbortSignal.timeout(10_000),
            body: JSON.stringify({ mobile: phoneNumber, templateId, parameters: [{ name: paramName, value: code }] }),
        }).catch(() => null);
        const result = await response?.json().catch(() => null);
        if (!response?.ok || result?.status !== 1) {
            await db.otpCode.deleteMany({ where: { id: otp.id } });
            console.error("OTP provider rejected the send", { status: response?.status });
            return NextResponse.json({ error: "ارسال کد ناموفق بود." }, { status: 502 });
        }

        return NextResponse.json({ success: true, isNewUser: !existingUser });
    } catch {
        console.error("OTP issuance failed");
        return NextResponse.json({ error: "خطا در پردازش درخواست" }, { status: 500 });
    }
}
