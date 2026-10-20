import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// تبدیل اعداد فارسی به انگلیسی برای جلوگیری از خطای شماره موبایل
function toEnglishDigits(str: string): string {
    if (!str) return "";
    return str
        .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString())
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
        .replace(/\s+/g, "")
        .trim();
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const phoneNumber = toEnglishDigits(body.phoneNumber || "");

        if (!/^09\d{9}$/.test(phoneNumber)) {
            return NextResponse.json({ error: "شماره موبایل نامعتبر است (مثال: 09123456789)" }, { status: 400 });
        }

        const apiKey = process.env.SMS_IR_API_KEY?.trim();
        const templateId = Number(process.env.SMS_IR_TEMPLATE_ID);
        const paramName = process.env.SMS_IR_PARAM_NAME?.trim() || "Code";

        if (!apiKey || !templateId) {
            console.error("❌ SMS ENV MISSING:", { hasApiKey: !!apiKey, templateId });
            return NextResponse.json({ error: "تنظیمات پنل پیامک در سرور یافت نشد" }, { status: 500 });
        }

        const existingUser = await db.user.findUnique({
            where: { phoneNumber }
        });

        const otpCode = Math.floor(10000 + Math.random() * 90000).toString();
        const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

        await db.otpCode.deleteMany({
            where: { phoneNumber }
        });

        await db.otpCode.create({
            data: { phoneNumber, code: otpCode, expiresAt }
        });

        // 🚀 شلیک درخواست دقیقاً مشابه ساختار تایید شده‌ی خودت با fetch
        fetch("https://api.sms.ir/v1/send/verify", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "text/plain",
                "x-api-key": apiKey
            },
            body: JSON.stringify({
                mobile: phoneNumber,
                templateId: templateId,
                parameters: [
                    { name: paramName, value: otpCode }
                ]
            })
        })
            .then(async (res) => {
                const responseText = await res.text();
                console.log("📩 SMS.ir Response Status:", res.status);
                console.log("📩 SMS.ir Response Body:", responseText);
            })
            .catch(err => {
                console.error("❌ SMS Network Fetch Error:", err);
            });

        // پاسخ آنی و فوق‌سریع به کاربر برای رفتن به مرحله دوم
        return NextResponse.json({
            success: true,
            isNewUser: !existingUser
        });

    } catch (error: any) {
        console.error("SEND_OTP_ERROR:", error);
        return NextResponse.json({ error: error.message || "خطا در پردازش درخواست" }, { status: 500 });
    }
}