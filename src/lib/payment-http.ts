import { NextResponse } from "next/server";

export const resultCookie = "matin_payment_order";
export const paymentHeaders = { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer" };

export function paymentJson(data: unknown, status = 200, retryAfter?: number) {
    const headers = new Headers(paymentHeaders);
    if (retryAfter !== undefined) headers.set("Retry-After", String(retryAfter));
    return NextResponse.json(data, { status, headers });
}

export function paymentOrigin() {
    const value = process.env.NEXTAUTH_URL?.trim();
    const url = value && URL.parse(value);
    if (!url || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return url.protocol === "https:" || (local && url.protocol === "http:") ? url.origin : null;
}

export function allowsPaymentMutation(request: Request, origin: string) {
    return request.headers.get("origin") === origin && request.headers.get("sec-fetch-site") !== "cross-site";
}

export async function readPaymentJson(request: Request, limit: number) {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return null;
    const length = request.headers.get("content-length");
    if ((length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) || !request.body) return null;
    const reader = request.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let value = "";
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            bytes += chunk.value.byteLength;
            if (bytes > limit) {
                await reader.cancel();
                return null;
            }
            value += decoder.decode(chunk.value, { stream: true });
        }
        return JSON.parse(value + decoder.decode()) as unknown;
    } catch {
        return null;
    } finally {
        reader.releaseLock();
    }
}
