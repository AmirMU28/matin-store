import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

// یک تابع سازنده می‌سازیم تا استخر و پریزما با هم یکپارچه ساخته شوند
const prismaClientSingleton = () => {
    // 🔥 پیکربندی پیشرفته استخر (Connection Pool) برای مقاومت در برابر ترافیک سنگین
    const pool = new Pool({
        connectionString,
        max: 20, // حداکثر ۲۰ لوله همزمان (برای هندل کردن هزاران کاربر با ISR کافیست)
        idleTimeoutMillis: 30000, // اگر لوله‌ای ۳۰ ثانیه بیکار بود، ببندش تا جا باز شود
        connectionTimeoutMillis: 5000, // نهایتا ۵ ثانیه برای اتصال صبر کن (جلوگیری از هنگ کردن سرور)
    });

    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
};

// استفاده از سینگلتون پترن واقعی برای جلوگیری از نشت حافظه (Memory Leak) در نکست‌جی‌اس
declare global {
    var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const db = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== "production") {
    globalThis.prismaGlobal = db;
}