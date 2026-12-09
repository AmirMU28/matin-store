const sandboxOrigin = "https://sandbox.zarinpal.com";
const liveApiOrigin = "https://api.zarinpal.com";
const livePaymentOrigin = "https://www.zarinpal.com";
export const gatewayTimeout = 10_000;

export function isPaymentAuthority(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9-]{1,128}$/.test(value);
}

export function paymentsInSandbox() {
    return process.env.ZARINPAL_SANDBOX === "true";
}

export function gatewayConfig(sandbox: boolean) {
    if (!sandbox && process.env.NODE_ENV !== "production") return null;
    const merchantId = (sandbox ? process.env.ZARINPAL_SANDBOX_MERCHANT_ID : process.env.ZARINPAL_MERCHANT_ID)?.trim();
    if (!merchantId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(merchantId)) return null;
    const fixture = process.env.ZARINPAL_LOCAL_FIXTURE;
    if (fixture && (process.env.NODE_ENV === "production" || !sandbox || !/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(fixture) || !URL.parse(fixture))) return null;
    return { merchantId, apiOrigin: fixture || (sandbox ? sandboxOrigin : liveApiOrigin),
        paymentOrigin: fixture || (sandbox ? sandboxOrigin : livePaymentOrigin) };
}

type GatewayConfig = NonNullable<ReturnType<typeof gatewayConfig>>;

export function paymentUrl(config: GatewayConfig, authority: string) {
    return new URL("/pg/StartPay/" + encodeURIComponent(authority), config.paymentOrigin).href;
}

async function callGateway(config: GatewayConfig, action: "request" | "verify", amountToman: number, values: object) {
    const amount = amountToman * 10;
    if (!Number.isSafeInteger(amount) || amount < 1000) return null;
    try {
        const response = await fetch(config.apiOrigin + "/pg/v4/payment/" + action + ".json", {
            method: "POST",
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.timeout(gatewayTimeout),
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ merchant_id: config.merchantId, amount, ...values }),
        });
        if (!response.ok) return null;
        const result = await response.json() as { data?: { code?: number; authority?: unknown; ref_id?: unknown } };
        return result.data ?? null;
    } catch {
        return null;
    }
}

export async function requestPayment(config: GatewayConfig, amount: number, description: string, callbackUrl: string) {
    const data = await callGateway(config, "request", amount, { description, callback_url: callbackUrl });
    return data?.code === 100 && isPaymentAuthority(data.authority) ? data.authority : null;
}

export async function verifyPayment(config: GatewayConfig, amount: number, authority: string) {
    const data = await callGateway(config, "verify", amount, { authority });
    if (data?.code !== 100 && data?.code !== 101) return null;
    const reference = data.ref_id;
    if (typeof reference === "string" && /^[0-9]{1,64}$/.test(reference) && /[1-9]/.test(reference)) return reference;
    return typeof reference === "number" && Number.isSafeInteger(reference) && reference > 0 ? String(reference) : null;
}
