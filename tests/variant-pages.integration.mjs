// Run against the disposable fixture described in docs/codebase/VARIANTS.md.
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
assert.equal(connectionString, "postgresql://postgres@127.0.0.1:55439/matin_variants");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const host = "http://127.0.0.1:43138";
const origin = "https://matinhomee.ir";

async function seed() {
    if (await db.product.count()) {
        assert.equal((await db.variant.findUnique({ where: { id: "b" } }))?.sku, "TEST-b");
        return;
    }
    await db.category.create({ data: { id: "qa", slug: "qa", name: "آزمایش" } });
    for (const [id, name, values] of [
        ["color", "رنگ", { red: "قرمز", blue: "آبی" }],
        ["size", "سایز", { small: "کوچک", large: "بزرگ" }],
    ]) {
        await db.attribute.create({ data: { id, name, options: {
            create: Object.entries(values).map(([id, value]) => ({ id, value })),
        } } });
    }
    for (const [slug, availability, items] of [
        ["simple", "AVAILABLE", []], ["single", "AVAILABLE", [["only", "small"]]],
        ["bundle", "AVAILABLE", [["a", "red", "small"], ["b", "blue", "small"],
            ["c", "blue", "large"], ["d", "red", "large"], ["inactive"]]],
        ["sourced", "SOURCED", [["market"]]], ["blocked", "UNAVAILABLE", [["blocked"]]],
        ["archived", "AVAILABLE", [["archived"]]], ["same", "AVAILABLE", [["dup1", "red"], ["dup2", "red"]]],
        ["inactive", "AVAILABLE", [["off"]]],
    ]) {
        await db.product.create({ data: {
            id: slug, name: "روتختی " + slug, categoryId: "qa", description: "توضیحات مشترک", slug,
            availability, isArchived: slug === "archived", basePrice: 100000, discountPercent: 10, stock: 10,
            images: { create: [{ url: "/images/hero-1.jpg", isMain: true }, { url: "/images/hero-2.jpg", isMain: false }] },
            variants: { create: items.map(([id, ...options], i) => ({
                id, sku: "TEST-" + id, price: 200000 + i * 10000, discountPercent: id === "b" ? 20 : 0,
                stockCount: ["market", "d"].includes(id) ? 0 : 4, isActive: !["inactive", "off"].includes(id),
                options: { create: options.map(optionId => ({ optionId })) },
            })) },
        } });
    }
}

async function get(path, status = 200) {
    const response = await fetch(host + path, { redirect: "manual" });
    assert.equal(response.status, status, path);
    return response.text();
}

async function detail(path) {
    const html = await get("/products/" + path);
    const parent = path.split("/")[0];
    assert.ok(html.includes('rel="canonical" href="' + origin + '/products/' + parent + '"'));
    assert.ok(html.includes('name="robots" content="index, follow"'));
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(match => JSON.parse(match[1]));
    assert.ok(scripts.some(s => s["@type"] === "BreadcrumbList"));
    const schema = scripts.find(s => ["ProductGroup", "Product"].includes(s["@type"]));
    assert.deepEqual(schema.image, [origin + "/images/hero-1.jpg", origin + "/images/hero-2.jpg"]);
    if (schema.hasVariant) assert.equal(schema.productGroupID, parent);
    return { html, schema };
}

try {
    await seed();
    assert.equal((await detail("simple")).schema.offers.price, 900000);
    assert.equal((await detail("single/v/only")).schema.hasVariant[0].sku, "TEST-only");
    assert.equal((await detail("inactive")).schema.offers, undefined);
    for (const path of ["bundle/v/only", "bundle/v/invalid", "bundle/v/inactive", "archived/v/archived", "archived"]) {
        await get("/products/" + path, 404);
    }
    const parent = await detail("bundle");
    assert.equal(parent.schema.hasVariant.length, 4);
    assert.ok(parent.html.includes('href="/products/bundle/v/b"'));
    assert.deepEqual(parent.schema.variesBy.sort(), ["https://schema.org/color", "https://schema.org/size"]);
    const child = await detail("bundle/v/b?ref=test");
    assert.match(child.html, /<h1[^>]*>[^<]*آبی[^<]*کوچک/);
    const choice = child.schema.hasVariant.find(row => row.sku);
    assert.equal(choice.sku, "TEST-b");
    assert.equal(choice.offers.priceCurrency, "IRR");
    assert.equal(choice.offers.price, 1680000);
    assert.equal(choice.offers.url, origin + "/products/bundle/v/b");
    assert.deepEqual(choice.offers, parent.schema.hasVariant.find(v => v.sku === choice.sku).offers);
    assert.equal((await detail("same/v/dup2")).schema.hasVariant.find(v => v.sku).sku, "TEST-dup2");
    for (const [path, status] of [["bundle/v/d", "OutOfStock"], ["blocked/v/blocked", "OutOfStock"],
        ["sourced/v/market", "BackOrder"], ["bundle/v/c", "InStock"]]) {
        const { schema } = await detail(path);
        assert.equal(schema.hasVariant.find(v => v.sku).offers.availability, "https://schema.org/" + status);
    }
    const sitemap = await get("/sitemap.xml");
    assert.ok(sitemap.includes("/products/bundle</loc>"));
    assert.doesNotMatch(sitemap, /\/v\/|\/products\/archived/);
    const where = { id: "b", sku: "TEST-b" };
    const original = await db.variant.findUniqueOrThrow({ where, select: { price: true, stockCount: true } });
    try {
        await db.variant.update({ where, data: { price: 250000, stockCount: 0 } });
        for (const path of ["bundle", "bundle/v/b"]) {
            const { schema } = await detail(path);
            const offer = schema.hasVariant.find(v => v.sku === "TEST-b").offers;
            assert.equal(offer.price, 2000000);
            assert.equal(offer.availability, "https://schema.org/OutOfStock");
        }
    } finally {
        await db.variant.update({ where, data: original });
    }
    assert.equal(await db.productImage.count(), 16);
    console.log("Variant page integration checks passed");
} finally {
    await db.$disconnect();
}
