import { createHmac } from "node:crypto";

export function normalizeOtpDigits(value: string) {
    return value
        .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
        .replace(/\s+/g, "");
}

export function otpDigest(phoneNumber: string, code: string) {
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) throw new Error("OTP secret is not configured");
    return createHmac("sha256", secret).update(`matin-otp:${phoneNumber}:${code}`).digest("hex");
}
