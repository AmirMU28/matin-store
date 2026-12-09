import { setTimeout } from "node:timers/promises";

const secret = process.env.CRON_SECRET;
if (!secret) {
    console.error("Set CRON_SECRET to run payment maintenance.");
    process.exit(1);
}

while (true) {
    try {
        const response = await fetch("http://app:3000/api/cron/cancel-orders", {
            method: "POST", headers: { Authorization: "Bearer " + secret },
            signal: AbortSignal.timeout(55_000), redirect: "error",
        });
        if (!response.ok) {
            console.error("Payment maintenance returned HTTP", response.status);
        } else {
            const result = await response.json();
            if (result.expired || result.confirmed || result.errors) {
                console.info("Payment maintenance", { expired: result.expired, confirmed: result.confirmed, errors: result.errors });
            }
        }
    } catch {
        console.error("Payment maintenance could not reach the application.");
    }
    await setTimeout(30_000);
}
