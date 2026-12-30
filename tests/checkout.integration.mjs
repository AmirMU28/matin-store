import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";
import { createRequire } from "node:module";
import pg from "pg";

const require = createRequire(import.meta.url);
const { encode } = require("next-auth/jwt");
const database = new URL(process.env.DATABASE_URL ?? "http://invalid.local");
assert.equal(database.protocol, "postgresql:");
assert.equal(database.hostname, "127.0.0.1");
assert.equal(database.pathname, "/matin_payment_fixture");
const db = new pg.Pool({ connectionString: database.href });
const origin = "http://127.0.0.1:3118";
const sessionSecret = randomBytes(32).toString("hex");
const cronSecret = randomBytes(32).toString("hex");
const merchant = "00000000-0000-0000-0000-000000000000";
const attempts = new Map();
const fixtureErrors = [];
// A maintenance run can revisit unpaid attempts from preceding fixture runs.
// Recognize only those already present before this gateway started.
const previousAuthorities = new Set((await db.query(`
    SELECT authority FROM "Order"
    WHERE "paymentSandbox" = true AND authority IS NOT NULL AND "refId" IS NULL
      AND "paymentCheckAfter" IS NOT NULL
`)).rows.map(row => row.authority));
let attemptsRequested = 0;
const referencePrefix = Date.now().toString();
let rejectNext = false;
const fixture = createServer(async (request, response) => {
    try {
        let body = "";
        for await (const chunk of request) body += chunk;
        const data = JSON.parse(body);
        assert.equal(data.merchant_id, merchant);
        if (request.url === "/pg/v4/payment/request.json") {
            attemptsRequested++;
            assert.equal(data.callback_url, origin + "/payment/verify");
            assert.equal(data.amount % 1_250_000, 0);
            if (rejectNext) {
                rejectNext = false;
                response.writeHead(503).end();
                return;
            }
            const authority = randomUUID();
            attempts.set(authority, { amount: data.amount, reference: referencePrefix + attemptsRequested, paid: false, verifications: 0 });
            response.end(JSON.stringify({ data: { code: 100, authority } }));
        } else if (request.url === "/pg/v4/payment/verify.json") {
            if (previousAuthorities.has(data.authority)) {
                response.end(JSON.stringify({ errors: { code: -51 } }));
                return;
            }
            const payment = attempts.get(data.authority);
            assert.equal(data.amount, payment?.amount, "Verify uses the original amount in rials");
            if (payment.paid) {
                payment.verifications++;
                response.end(JSON.stringify({ data: { code: payment.verifications === 1 ? 100 : 101, ref_id: payment.reference } }));
            } else {
                response.end(JSON.stringify({ errors: { code: -51 } }));
            }
        } else {
            response.writeHead(404).end();
        }
    } catch (error) {
        fixtureErrors.push(error);
        console.error("Gateway fixture assertion failed", error.message);
        response.writeHead(500).end();
    }
});
fixture.listen(0, "127.0.0.1");
await once(fixture, "listening");
const gatewayOrigin = "http://127.0.0.1:" + fixture.address().port;
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3118"], {
    env: { ...process.env, NODE_ENV: "development", NEXTAUTH_URL: origin, NEXTAUTH_SECRET: sessionSecret, CRON_SECRET: cronSecret,
        RATE_LIMIT_INGRESS_SECRET: "", ZARINPAL_MERCHANT_ID: "", ZARINPAL_SANDBOX: "true",
        ZARINPAL_SANDBOX_MERCHANT_ID: merchant, ZARINPAL_LOCAL_FIXTURE: gatewayOrigin, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
for (const stream of [app.stdout, app.stderr]) stream.on("data", (chunk) => { serverLog = (serverLog + chunk).slice(-5000); });

const nonce = randomBytes(6).toString("hex");
const users = ["one", "two", "admin"].map((name) => nonce + name);
const products = ["finite", "late", "sourced", "empty", "race"].map((name) => nonce + name);
const [finite, late, sourced, empty, race] = products;
const numbers = users.map((_, index) => "099" + String(parseInt(nonce.slice(0, 7), 16) + index).slice(-8).padStart(8, "0"));
const sku = (id) => "fixture-" + id;
const cookie = async (user) => "next-auth.session-token=" + await encode({ secret: sessionSecret, token: { sub: user, id: user, name: "Fixture" } });

function post(path, body, identity, headers = {}) {
    return fetch(origin + path, { method: "POST", redirect: "manual",
        headers: { "content-type": "application/json", origin, cookie: identity, ...headers }, body: JSON.stringify(body) });
}
function input(id, quantity = 1, expectedTotal = 125_000 * quantity) {
    return { requestId: randomUUID(), items: [{ id, quantity }], expectedTotal, receiver: "Fixture", phone: numbers[0],
        province: "تهران", city: "تهران", address: "نشانی نمونه", postalCode: "1234567890" };
}
async function start(body, identity) {
    const response = await post("/api/checkout", body, identity);
    return { status: response.status, ...await response.json() };
}
async function openPayment(body, identity) {
    const paid = await start(body, identity);
    assert.equal(paid.status, 200, paid.error);
    const url = new URL(paid.paymentUrl);
    assert.equal(url.origin, gatewayOrigin);
    return { id: paid.orderId, authority: url.pathname.split("/").at(-1) };
}
async function callback(payment, identity = "", status = "OK") {
    const response = await fetch(origin + "/payment/verify?" + new URLSearchParams({ Authority: payment.authority, Status: status }), {
        headers: { cookie: identity }, redirect: "manual",
    });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), origin + "/payment/result");
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    return response.headers.getSetCookie().find((value) => value.startsWith("matin_payment_order="))?.split(";")[0] ?? "";
}
async function get(path, identity) {
    const response = await fetch(origin + path, { headers: { cookie: identity }, redirect: "manual" });
    assert.equal(response.status, 200);
    return response.text();
}
async function order(id) {
    return (await db.query('SELECT * FROM "Order" WHERE id = $1', [id])).rows[0];
}
// Prisma stores UTC in timestamp(3) columns. A direct cast of now() uses the session zone.
async function expireReservation(id) {
    const result = await db.query(`
        UPDATE "Order" SET "paymentExpiresAt" = (now() AT TIME ZONE 'UTC') - INTERVAL '1 minute'
        WHERE id = $1 AND status = 'PENDING' AND "paymentSandbox" = true
        RETURNING "paymentExpiresAt" < (now() AT TIME ZONE 'UTC') AS expired
    `, [id]);
    assert.equal(result.rows[0]?.expired, true);
}
async function stock(id) {
    return (await db.query('SELECT "stockCount" FROM "Variant" WHERE id = $1', [sku(id)])).rows[0].stockCount;
}
function maintain(secret) {
    return post("/api/cron/cancel-orders", {}, "", { authorization: "Bearer " + secret });
}

try {
    await db.query('INSERT INTO "Category" (id, slug, name) VALUES ($1, $1, $1)', [nonce]);
    for (let i = 0; i < users.length; i++) {
        await db.query('INSERT INTO "User" (id, "phoneNumber", name, role, "updatedAt") VALUES ($1, $2, $1, $3, now())',
            [users[i], numbers[i], i === 2 ? "ADMIN" : "USER"]);
    }
    for (const product of products) {
        await db.query('INSERT INTO "Product" (id, slug, name, "basePrice", stock, "categoryId", "updatedAt", availability) VALUES ($1, $1, $1, 125000, 0, $2, now(), $3)',
            [product, nonce, product === sourced ? "SOURCED" : "AVAILABLE"]);
        if (product !== empty) {
            await db.query('INSERT INTO "Variant" (id, sku, "productId", price, "stockCount") VALUES ($1, $1, $2, 125000, $3)',
                [sku(product), product, product === sourced ? 0 : product === finite ? 2 : 1]);
        }
    }
    for (let i = 0; ; i++) {
        if (app.exitCode !== null || i >= 80) throw new Error("Local test application did not become ready");
        try {
            if ((await fetch(origin + "/payment/verify", { method: "HEAD", signal: AbortSignal.timeout(5_000) })).status === 204) break;
        } catch { /* Local Next development server is still compiling. */ }
        await setTimeout(500);
    }
    const [owner, other, admin] = await Promise.all(users.map(cookie));
    const initial = input(sku(finite), 2);
    assert.equal((await post("/api/checkout", initial, owner, { origin: "https://example.invalid" })).status, 403);
    assert.equal((await post("/api/checkout", { ...initial, address: "x".repeat(25000) }, owner)).status, 400);
    assert.equal((await start(input(empty), owner)).status, 409);
    const revised = await start({ ...initial, expectedTotal: 1 }, owner);
    assert.equal(revised.status, 409);
    assert.equal(revised.revisedTotal, 250_000);
    assert.equal((await db.query('SELECT id FROM "Order" WHERE "userId" = ANY($1)', [users])).rowCount, 0);
    console.log("✓ Origin, body size, zero stock, and changed amount");

    rejectNext = true;
    assert.equal((await start(initial, owner)).status, 502);
    const held = await start(input(sku(finite), 2), other);
    assert.equal(held.status, 409);
    assert.match(held.error, /رزرو/);
    assert.equal(attemptsRequested, 1);
    const simultaneous = await Promise.all([start(initial, owner), start({ ...initial, requestId: randomUUID() }, owner)]);
    const existing = simultaneous.find((result) => result.status === 200);
    assert.ok(existing, JSON.stringify(simultaneous));
    assert.equal(attemptsRequested, 2, "A timeout retry and duplicate submit only add one usable payment");
    const first = { id: existing.orderId, authority: new URL(existing.paymentUrl).pathname.split("/").at(-1) };
    const matched = await openPayment(initial, owner);
    assert.deepEqual(matched, first);
    assert.equal(attempts.get(first.authority).amount, 2_500_000);
    assert.equal(await stock(finite), 2);
    console.log("✓ One stored gateway attempt and no oversell while reserved");

    attempts.get(first.authority).paid = true;
    await Promise.all([callback(first, "", "NOK"), callback(first)]);
    assert.equal((await order(first.id)).status, "PAID");
    assert.equal(await stock(finite), 0);
    assert.equal(attempts.get(first.authority).verifications, 1);
    const orderCookie = await callback(first, owner);
    assert.ok(orderCookie.endsWith(first.id));
    assert.equal(await callback(first, other), "matin_payment_order=");
    const receipt = attempts.get(first.authority).reference;
    assert.match(await get("/payment/result", owner + "; " + orderCookie), new RegExp(receipt));
    assert.doesNotMatch(await get("/payment/result", other + "; " + orderCookie), new RegExp(receipt));
    assert.equal((await post("/api/payment/verify", { authority: first.authority, status: "OK" }, other)).status, 404);
    console.log("✓ Server return, one settlement, receipt privacy, and clean result URL");

    const expired = await openPayment(input(sku(late)), owner);
    const options = async id => (await fetch(origin + "/api/products/" + id + "/options")).json();
    const reserved = (await options(late)).variants[0];
    assert.equal(reserved.stockCount, 0);
    assert.equal(reserved.temporarilyReserved, true);
    assert.match(await get("/products/" + late + "/v/" + sku(late), other), /رزرو موقت/);
    assert.equal(await stock(late), 1);
    const deadline = await db.query(`
        SELECT EXTRACT(EPOCH FROM ("paymentExpiresAt" - "paymentRequestedAt"))::int AS seconds
        FROM "Order" WHERE id = $1
    `, [expired.id]);
    assert.equal(deadline.rows[0].seconds, 900);
    await expireReservation(expired.id);
    assert.equal((await options(late)).variants[0].stockCount, 1);
    assert.doesNotMatch(await get("/products/" + late + "/v/" + sku(late), other), /رزرو موقت/);
    assert.match(await get("/dashboard/orders/" + expired.id, owner), /مهلت پرداخت پایان یافته/);
    const newer = await openPayment(input(sku(late)), other);
    attempts.get(newer.authority).paid = true;
    await callback(newer, other);
    attempts.get(expired.authority).paid = true;
    await callback(expired, owner);
    const review = await order(expired.id);
    assert.equal(review.status, "PAID");
    assert.equal(review.inventoryReviewRequired, true);
    assert.equal(await stock(late), 0);
    const sold = await start(input(sku(late)), other);
    assert.equal(sold.status, 409);
    assert.doesNotMatch(sold.error, /رزرو/);
    assert.doesNotMatch(await get("/admin/orders?queue=ready", admin), new RegExp(review.orderNumber));
    assert.match(await get("/admin/orders/" + expired.id, admin), /تخصیص موجودی/);
    console.log("✓ Late payment saves the receipt without allowing shipment of missing stock");

    const noReturn = await openPayment(input(sku(sourced), 3), owner);
    assert.match(await get("/products/" + sourced, other), /قابل تهیه از بازار/);
    attempts.get(noReturn.authority).paid = true;
    await db.query(`UPDATE "Order" SET "paymentCheckAfter" = (now() AT TIME ZONE 'UTC') - INTERVAL '1 second'
        WHERE id = $1 AND "paymentSandbox" = true`, [noReturn.id]);
    assert.equal((await maintain("invalid")).status, 401);
    const cron = await maintain(cronSecret);
    assert.equal(cron.status, 200);
    assert.equal((await cron.json()).confirmed, 1);
    assert.equal((await order(noReturn.id)).status, "PAID");
    assert.equal(await stock(sourced), 0);
    assert.equal((await order(noReturn.id)).inventoryReviewRequired, false);
    console.log("✓ Scheduled payment recovery and sourced inventory at zero");

    const simultaneousBuyers = await Promise.all([start(input(sku(race)), owner), start(input(sku(race)), other)]);
    assert.deepEqual(simultaneousBuyers.map((result) => result.status).sort(), [200, 409]);
    const raceWinner = simultaneousBuyers.find((result) => result.status === 200);
    await expireReservation(raceWinner.orderId);
    assert.equal((await maintain(cronSecret)).status, 200);
    assert.equal((await order(raceWinner.orderId)).status, "CANCELLED");
    assert.equal(await stock(race), 1);
    assert.equal((await start(input(sku(race)), owner)).status, 200);
    assert.deepEqual(fixtureErrors, []);
    console.log("✓ Two simultaneous buyers compete for one unit and expiry releases the hold");
} catch (error) {
    console.error(serverLog);
    throw error;
} finally {
    app.kill();
    fixture.close();
    await db.end();
}
