import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { isIP, SocketAddress } from "node:net";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isVerifiedCrawler } from "@/lib/verified-crawlers";

const burstWindows = new Map<string, { expires: number; count: number }>();
const burstLimit = 10;

function limitLocalBurst(key: string) {
    const now = Date.now();
    const active = burstWindows.get(key);
    if (active && active.expires > now) {
        if (active.count >= burstLimit) return false;
        active.count++;
        return true;
    }
    // Entries are in expiration order because every local window lasts one second.
    burstWindows.delete(key);
    for (const [oldKey, window] of burstWindows) {
        if (window.expires > now) break;
        burstWindows.delete(oldKey);
    }
    if (burstWindows.size >= 10_000) return false;
    burstWindows.set(key, { expires: now + 1000, count: 1 });
    return true;
}

function limited(seconds: number) {
    return new NextResponse("تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.", {
        status: 429,
        headers: {
            "Retry-After": String(seconds),
            "Cache-Control": "no-store",
            "Content-Type": "text/plain; charset=utf-8",
        },
    });
}

function networkKey(ip: string) {
    if (isIP(ip) === 4) return ip;
    const [left, right] = ip.split("::");
    const start = left ? left.split(":") : [];
    const end = right ? right.split(":") : [];
    const groups = right === undefined ? start : [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];
    return groups.slice(0, 4).join(":");
}

export async function guardRequestRate(request: NextRequest) {
    const secret = process.env.RATE_LIMIT_INGRESS_SECRET;
    if (!secret) return null;

    const provided = request.headers.get("x-matin-ingress") ?? "";
    const rawIp = request.headers.get("x-matin-client-ip") ?? "";
    const hash = (value: string) => createHash("sha256").update(value).digest();
    const family = isIP(rawIp);
    if (!family || rawIp.includes("%") || !timingSafeEqual(hash(secret), hash(provided))) {
        return new NextResponse(null, { status: 403 });
    }

    const ip = new SocketAddress({ address: rawIp, family: family === 4 ? "ipv4" : "ipv6" }).address.replace(/^::ffff:(?=\d+\.)/, "");
    const path = request.nextUrl.pathname;
    const isApi = path === "/api" || path.startsWith("/api/");
    const read = request.method === "GET" || request.method === "HEAD";
    const privatePath = /^\/(admin|dashboard|cart|checkout|login|register|payment)(\/|$)/.test(path);
    if (read && !isApi && !privatePath && await isVerifiedCrawler(request.headers.get("user-agent") ?? "", ip)) {
        return null;
    }

    const key = createHmac("sha256", secret).update(networkKey(ip)).digest("hex");
    if (!limitLocalBurst(key)) return limited(1);

    try {
        if (!await consumeRateLimit(`http-burst:${key}`, burstLimit, 1000)) return limited(1);
        if (read && !isApi && !await consumeRateLimit(`http-page:${key}`, 30, 60_000)) return limited(60);
        if (request.method === "POST" && /^\/api\/auth(?:\/|$)/.test(path)
            && !await consumeRateLimit(`http-auth:${key}`, 10, 60_000)) return limited(60);
        return null;
    } catch {
        console.error("Request rate limiter unavailable");
        return new NextResponse(null, { status: 503, headers: { "Retry-After": "5", "Cache-Control": "no-store" } });
    }
}
