import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
assert.equal(connectionString, "postgresql://postgres@127.0.0.1:55439/matin_pilot_qa");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const id = "cmth73c5x002901mrwaj0vfrn";
const single = "cmtk09gm7001r01pb1nt2r8fs";
const double = "cmtk3lk1k002c01pb1o8sz3y7";
const grey = "/uploads/1788217508628-892483678-1000139511.jpg";
const red = "/uploads/1788217503664-689970038-1000139510.jpg";
const origin = "https://matinhomee.ir";
const path = "/products/pilot-test";
const child = key => path + "/v/" + key;
const fetchHtml = async (route, status = 200) => {
    const response = await fetch("http://127.0.0.1:43139" + route, { redirect: "manual" });
    assert.equal(response.status, status);
    return response.text();
};

async function seed() {
    if (await db.product.count()) {
        assert.equal((await db.product.findUniqueOrThrow({ where: { id } })).slug, "pilot-test");
        return;
    }
    for (const [name, values] of [
        ["ابعاد", { small: "تک نفره ۱۶۰×۲۲۰", large: "دو نفره ۲۲۰×۲۴۰" }],
        ["رنگ", { grey: "طوسی روشن", red: "قرمز", green: "سبز" }],
    ]) {
        await db.attribute.create({ data: { name, options: {
            create: Object.entries(values).map(([id, value]) => ({ id, value })),
        } } });
    }
    await db.product.create({ data: {
        id, slug: "pilot-test", name: "پتو گلبافت", basePrice: 100000,
        category: { create: { name: "تست", slug: "test" } },
        images: { create: [{ id: "red", url: red }, { id: "grey", url: grey, isMain: true }] },
        variants: { create: [
            [single, "SKU-SJLRP", "small", "grey"], [double, "SKU-ZG1R7", "large", "red"],
            ["other", "TEST-OTHER", "large", "green"],
        ].map(([id, sku, size, color]) => ({
            id, sku, price: 100000, stockCount: id === single ? 0 : 1,
            options: { create: [size, color].map(optionId => ({ optionId })) },
        })) },
    } });
}

async function sitemap(expected) {
    const xml = await fetchHtml("/sitemap.xml");
    const urls = [...xml.matchAll(/<loc>([^<]+\/v\/[^<]+)<\/loc>/g)].map(m => m[1]);
    assert.deepEqual(urls.sort(), expected.map(key => origin + child(key)).sort());
}

async function canonical(key, expected) {
    const html = await fetchHtml(child(key));
    assert.ok(html.includes('rel="canonical" href="' + origin + expected + '"'), key);
    return html;
}

try {
    await seed();
    await sitemap([single, double]);
    for (const [key, image] of [[single, grey], [double, red]]) {
        const html = await canonical(key, child(key));
        assert.ok(html.includes('property="og:image" content="' + origin + image + '"'));
        const group = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
        const selected = group.hasVariant.find(row => row.sku);
        assert.equal(selected.image, origin + image);
        assert.equal(selected.offers.url, origin + child(key));
        assert.ok(html.includes("<p class=\"mt-4 leading-relaxed\">" + selected.description + "</p>"));
    }
    await canonical("other", child(double));
    try {
        await db.productImage.update({ where: { id: "red" }, data: { url: "/images/test.jpg" } });
        await sitemap([single]);
        await canonical(double, path);
        await canonical("other", path);
    } finally {
        await db.productImage.update({ where: { id: "red" }, data: { url: red } });
    }
    try {
        await db.variant.update({ where: { id: double }, data: { isActive: false } });
        await sitemap([single]);
        await canonical("other", path);
        await fetchHtml(child(double), 404);
    } finally {
        await db.variant.update({ where: { id: double }, data: { isActive: true } });
    }
    await sitemap([single, double]);
    console.log("Variant pilot checks passed");
} finally {
    await db.$disconnect();
}
