import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { InvalidImage, saveUploadedImage } from "@/lib/upload-image";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
        }

        const file = (await req.formData()).get("file");
        if (!(file instanceof File)) {
            return NextResponse.json({ error: "فایلی ارسال نشده است." }, { status: 400 });
        }
        return NextResponse.json({ url: await saveUploadedImage(file) });
    } catch (error) {
        if (error instanceof InvalidImage) return NextResponse.json({ error: error.message }, { status: 400 });
        console.error("Image upload failed");
        return NextResponse.json({ error: "خطا در آپلود فایل" }, { status: 500 });
    }
}
