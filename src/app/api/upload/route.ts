import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route"; // آدرس دقیق فایل authOptions خودت را چک کن

export async function POST(req: Request) {
    try {
        // 🔥 امنیت سطح بالا: فقط و فقط کسی که Role آن ADMIN است حق عبور دارد
        const session = await getServerSession(authOptions);

        console.log("🔥 SESSION DATA IN API:", JSON.stringify(session, null, 2));
        if (!session?.user || session.user.role !== "ADMIN") {
            console.warn("⚠️ تلاش برای آپلود غیرمجاز! آی‌پی بلاک نشد اما درخواست رد شد.");
            return NextResponse.json({ error: "دسترسی غیرمجاز! این عملیات فقط برای مدیران مجاز است." }, { status: 403 });
        }

        const data = await req.formData();
        const file: File | null = data.get("file") as unknown as File;

        if (!file) {
            return NextResponse.json({ error: "فایلی ارسال نشده است" }, { status: 400 });
        }

        // محدودیت حجم فایل (مثلاً مکس ۵ مگابایت) برای جلوگیری از پر شدن هارد سرور
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json({ error: "حجم فایل نباید بیشتر از ۵ مگابایت باشد." }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
        const safeFilename = file.name.replace(/\s+/g, '-');
        const finalFilename = `${uniqueSuffix}-${safeFilename}`;

        const uploadDir = path.join(process.cwd(), "public/uploads");
        await mkdir(uploadDir, { recursive: true });

        const filepath = path.join(uploadDir, finalFilename);
        await writeFile(filepath, buffer);

        const fileUrl = `/uploads/${finalFilename}`;

        return NextResponse.json({ url: fileUrl }, { status: 200 });

    } catch (error) {
        console.error("UPLOAD_ERROR:", error);
        return NextResponse.json({ error: "خطا در آپلود فایل" }, { status: 500 });
    }
}