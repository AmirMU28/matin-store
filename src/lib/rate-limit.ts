import { db } from "@/lib/db";

export async function consumeRateLimit(key: string, limit: number, windowMs: number) {
    const rows = await db.$queryRaw<{ count: number }[]>`
        INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt")
        VALUES (${key}, 1, (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + ${windowMs} * interval '1 millisecond')
        ON CONFLICT ("key") DO UPDATE SET
            "count" = CASE WHEN "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
            "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN EXCLUDED."expiresAt" ELSE "AuthRateLimit"."expiresAt" END
        WHERE "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') OR "AuthRateLimit"."count" < ${limit}
        RETURNING "count"
    `;
    return rows.length > 0;
}
