import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import fs from "fs";

export async function GET(req: Request, { params }: { params: Promise<{ filename: string }> }) {
    try {
        const resolvedParams = await params;
        const filename = resolvedParams.filename;

        // پیدا کردن مسیر دقیق عکس روی هارد داکر
        const filePath = path.join(process.cwd(), "public", "uploads", filename);

        // اگر عکس وجود نداشت
        if (!fs.existsSync(filePath)) {
            return new NextResponse("Image not found", { status: 404 });
        }

        // خواندن عکس به صورت بایت
        const buffer = await readFile(filePath);

        // تشخیص فرمت برای مرورگر
        const ext = path.extname(filename).toLowerCase();
        let mimeType = "image/jpeg";
        if (ext === ".png") mimeType = "image/png";
        else if (ext === ".webp") mimeType = "image/webp";
        else if (ext === ".gif") mimeType = "image/gif";
        else if (ext === ".svg") mimeType = "image/svg+xml";

        // تحویل مستقیم عکس به مرورگر و کامپوننت Image
        return new NextResponse(buffer, {
            headers: {
                "Content-Type": mimeType,
                "Cache-Control": "public, max-age=31536000, immutable",
            },
        });
    } catch (error) {
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}