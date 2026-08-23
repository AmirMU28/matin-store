import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

// ۱. تعریف اسکیمای اعتبارسنجی با Zod
// ۱. تعریف اسکیمای اعتبارسنجی با Zod
const registerSchema = z.object({
    name: z.string().min(2, "نام و نام خانوادگی باید حداقل ۲ حرف باشد"),
    phoneNumber: z.string().regex(/^09\d{9}$/, "شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود"),
    password: z.string()
        .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
        .regex(/[a-zA-Z]/, "رمز عبور باید حداقل شامل یک حرف انگلیسی باشد")
        .regex(/[0-9]/, "رمز عبور باید حداقل شامل یک عدد باشد"),
});

export async function POST(req: Request) {
    try {
        const body = await req.json();

        // ۲. اعتبارسنجی اطلاعات ورودی با Zod
        const validationResult = registerSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: validationResult.error.issues[0].message },
                { status: 400 }
            );
        }

        const { name, phoneNumber, password } = validationResult.data;

        // ۳. بررسی اینکه آیا کاربری با این شماره از قبل وجود دارد؟
        const existingUser = await db.user.findUnique({
            where: { phoneNumber },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: "این شماره موبایل قبلاً ثبت شده است" },
                { status: 409 }
            );
        }

        // ۴. هش کردن رمز عبور (امنیت)
        const hashedPassword = await bcrypt.hash(password, 10);

        // ۵. ذخیره کاربر جدید در دیتابیس (Prisma)
        const newUser = await db.user.create({
            data: {
                name,
                phoneNumber,
                passwordHash: hashedPassword,
                // نقش کاربر به صورت پیش‌فرض USER قرار می‌گیرد (همان‌طور که در اسکیما تعریف کردیم)
            },
        });

        // ۶. ارسال پاسخ موفقیت‌آمیز (بدون ارسال رمز عبور!)
        return NextResponse.json(
            {
                message: "ثبت‌نام با موفقیت انجام شد",
                user: { id: newUser.id, name: newUser.name, phoneNumber: newUser.phoneNumber }
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("REGISTER_ERROR", error);
        return NextResponse.json(
            { error: "خطایی در سرور رخ داده است. لطفاً دوباره تلاش کنید." },
            { status: 500 }
        );
    }
}