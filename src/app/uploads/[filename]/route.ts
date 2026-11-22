import { NextResponse } from "next/server";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";

const imageTypes: Readonly<Record<string, string>> = {
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
};

export async function GET(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
    const { filename } = await params;
    const type = imageTypes[path.extname(filename).toLowerCase()];
    if (!type || /[\/\\:\x00-\x1f\x7f]/.test(filename)) {
        return new NextResponse("Image not found", { status: 404 });
    }

    try {
        const directory = await realpath(path.join(process.cwd(), "public", "uploads"));
        const file = await realpath(path.join(directory, filename));
        if (path.dirname(file) !== directory || !(await stat(file)).isFile()) {
            return new NextResponse("Image not found", { status: 404 });
        }

        return new NextResponse(new Uint8Array(await readFile(file)), {
            headers: {
                "Content-Type": type,
                "X-Content-Type-Options": "nosniff",
                "Content-Security-Policy": "default-src 'none'; sandbox",
                "Cache-Control": "public, max-age=31536000, immutable",
            },
        });
    } catch {
        return new NextResponse("Image not found", { status: 404 });
    }
}
