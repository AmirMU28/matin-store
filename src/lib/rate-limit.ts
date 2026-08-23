// src/lib/rate-limit.ts

// یک حافظه موقت در رم سرور برای نگه داشتن تعداد خطاهای هر شماره موبایل
const loginAttempts = new Map<string, { count: number; lockUntil: number | null }>();

export const MAX_ATTEMPTS = 5; // حداکثر تلاش ناموفق
export const LOCK_TIME_MS = 15 * 60 * 1000; // 15 دقیقه قفل شدن (به میلی‌ثانیه)

export function checkLoginAttempts(phoneNumber: string): { allowed: boolean; remainingMinutes?: number } {
    const attempt = loginAttempts.get(phoneNumber);

    if (!attempt) return { allowed: true };

    if (attempt.lockUntil && Date.now() < attempt.lockUntil) {
        const remainingMinutes = Math.ceil((attempt.lockUntil - Date.now()) / 60000);
        return { allowed: false, remainingMinutes };
    }

    // اگر زمان قفل تمام شده بود، پاکش کن
    if (attempt.lockUntil && Date.now() > attempt.lockUntil) {
        loginAttempts.delete(phoneNumber);
        return { allowed: true };
    }

    return { allowed: true };
}

export function registerFailedLogin(phoneNumber: string) {
    const attempt = loginAttempts.get(phoneNumber) || { count: 0, lockUntil: null };
    attempt.count += 1;

    if (attempt.count >= MAX_ATTEMPTS) {
        attempt.lockUntil = Date.now() + LOCK_TIME_MS;
    }

    loginAttempts.set(phoneNumber, attempt);
}

export function resetLoginAttempts(phoneNumber: string) {
    loginAttempts.delete(phoneNumber);
}