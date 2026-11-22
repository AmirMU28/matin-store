import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const uploadDirectory = path.join(process.cwd(), "public", "uploads");

export class InvalidImage extends Error {}

export async function saveUploadedImage(file: File) {
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
        throw new InvalidImage("فایل تصویر باید حداکثر ۵ مگابایت باشد.");
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    let image: Buffer;
    try {
        const source = sharp(bytes, { limitInputPixels: 16_000_000 });
        const { format } = await source.metadata();
        if (format !== "jpeg" && format !== "png" && format !== "webp" && format !== "gif") {
            throw new InvalidImage("فرمت تصویر مجاز نیست.");
        }
        image = await source.rotate().webp().toBuffer();
    } catch {
        throw new InvalidImage("تصویر قابل پردازش نیست.");
    }

    const filename = `${randomUUID()}.webp`;
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, filename), image, { flag: "wx" });
    return `/uploads/${filename}`;
}
