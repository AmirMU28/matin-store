// src/lib/zarinpal.ts

// فعلاً روی true می‌گذاریم تا به درگاه تستی وصل شویم. 
// موقع لانچ اصلی فقط کافیست این را false کنی!
const IS_SANDBOX = false;

const ZARINPAL_MERCHANT_ID = process.env.ZARINPAL_MERCHANT_ID; // ۳۶ کاراکتر تستی

const urls = {
    request: IS_SANDBOX
        ? "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
        : "https://api.zarinpal.com/pg/v4/payment/request.json",
    verify: IS_SANDBOX
        ? "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
        : "https://api.zarinpal.com/pg/v4/payment/verify.json",
    startPay: IS_SANDBOX
        ? "https://sandbox.zarinpal.com/pg/StartPay/"
        : "https://www.zarinpal.com/pg/StartPay/"
};

export function paymentUrl(authority: string) {
    return `${urls.startPay}${encodeURIComponent(authority)}`;
}

export const zarinpal = {
    // ۱. درخواست شروع پرداخت
    request: async ({ amount, description, callbackUrl, mobile }: { amount: number, description: string, callbackUrl: string, mobile?: string }) => {
        try {
            // زرین‌پال مبالغ را به ریال می‌گیرد، پس تومان را ضرب‌در ۱۰ می‌کنیم
            const amountInRial = amount * 10;

            const response = await fetch(urls.request, {
                method: 'POST',
                signal: AbortSignal.timeout(10000),
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    merchant_id: ZARINPAL_MERCHANT_ID,
                    amount: amountInRial,
                    description,
                    callback_url: callbackUrl,
                    metadata: { mobile }
                })
            });

            const data = await response.json();

            if (response.ok && data.data?.code === 100 && typeof data.data.authority === "string" && data.data.authority) {
                return {
                    success: true,
                    authority: data.data.authority,
                };
            }
            return { success: false, error: data.errors };
        } catch {
            return { success: false, error: "خطای ارتباط با درگاه" };
        }
    },

    // ۲. تایید پرداخت بعد از بازگشت کاربر
    verify: async ({ amount, authority }: { amount: number, authority: string }) => {
        try {
            const amountInRial = amount * 10;

            const response = await fetch(urls.verify, {
                method: 'POST',
                signal: AbortSignal.timeout(10000),
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    merchant_id: ZARINPAL_MERCHANT_ID,
                    amount: amountInRial,
                    authority
                })
            });

            const data = await response.json();

            // کد 100 یعنی پرداخت موفق، 101 یعنی پرداخت قبلاً تایید شده
            if (response.ok && (data.data?.code === 100 || data.data?.code === 101) && /^\d+$/.test(String(data.data.ref_id))) {
                return { success: true, refId: String(data.data.ref_id) };
            }
            return { success: false, error: data.errors };
        } catch {
            return { success: false, error: "خطای ارتباط با درگاه در مرحله تایید" };
        }
    }
};