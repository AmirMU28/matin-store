// DATABASE_URL must point to a local matin_search test database.
// node --experimental-strip-types tests/product-search.integration.mjs
import assert from "node:assert/strict";
import pg from "pg";
import { productSearchQuery, searchTerm } from "../src/lib/product-search.ts";

const database = new URL(process.env.DATABASE_URL);
assert.equal(database.hostname, "127.0.0.1");
assert.equal(database.pathname, "/matin_search");
const client = new pg.Client({ connectionString: database.href });
await client.connect();

async function find(input, skip = 0) {
    const query = productSearchQuery(searchTerm(input), 15, skip);
    const { rows } = await client.query(query.text, query.values);
    return rows;
}

try {
    // Session-local table shadows the real catalog and disappears on disconnect.
    await client.query(`
        CREATE TEMP TABLE "Product" (
            id text, name text, description text, "isArchived" boolean DEFAULT false,
            "createdAt" timestamp DEFAULT now()
        );
        INSERT INTO pg_temp."Product" (id, name)
        SELECT 'kid-' || n, 'روتختی سه بعدی کودک مدل ' || n FROM generate_series(1,8) n;
        INSERT INTO pg_temp."Product" (id, name, "createdAt")
        VALUES ('exact', 'روتختی سه بعدی کودک', '2020-01-01');
        INSERT INTO pg_temp."Product" (id, name, description, "isArchived") VALUES
            ('teddy', 'رو‌تختي تدي', 'رنگ موكا', false),
            ('pillow', 'بالش‌طبی ۱۲', null, false),
            ('adult', 'روتختی تدی', null, false),
            ('other', 'بالش کودک', null, false),
            ('hidden', 'روتختی کودک', null, true);
    `);
    const kids = await find("روتختی کودک");
    assert.equal(kids.length, 9);
    assert.deepEqual(await find("کودک روتختی"), kids);
    assert.deepEqual(await find("  روتختي‌  كودك "), kids);
    const exact = await find("روتختی سه بعدی کودک");
    assert.equal(exact.length, 9);
    assert.equal(exact[0].id, "exact");
    assert.deepEqual(await find("روتختی تدی موکا"), [{ id: "teddy", total: 1 }]);
    for (const term of ["بالش طبی", "بالشطبي 12", "بالش ١٢", "بالش ۱۲"]) {
        assert.deepEqual(await find(term), [{ id: "pillow", total: 1 }]);
    }
    assert.equal(searchTerm("  ‌ \t "), "");
    assert.equal(searchTerm(undefined), "");
    for (const term of ["نام نامرتبط", "%", "_", "روتختی طبی"]) {
        assert.deepEqual(await find(term), []);
    }
    await client.query(`
        INSERT INTO pg_temp."Product" (id, name)
        SELECT 'kid-extra-' || n, 'روتختی کودک سری ' || n FROM generate_series(1,8) n
    `);
    const first = await find("روتختی کودک");
    const second = await find("روتختی کودک", 15);
    assert.equal(first.length, 15);
    assert.equal(second.length, 2);
    assert.equal(second[0].total, 17);
    assert.equal(new Set([...first, ...second].map(row => row.id)).size, 17);
    console.log("Product search integration checks passed");
} finally {
    await client.end();
}
