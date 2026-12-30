import { Prisma } from "@prisma/client";

export function searchTerm(value: unknown) {
    return typeof value === "string"
        ? value.replace(/[\s\u200c\u200d]+/gu, " ").trim().slice(0, 100).trimEnd()
        : "";
}

// translate drops the trailing whitespace characters (no corresponding replacement).
const source = "يك۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩ \t\n\r\f\v\u00a0\u200c\u200d\u202f\u2009";
const target = "یک01234567890123456789";

function compact(column: Prisma.Sql) {
    return Prisma.sql`lower(translate(${column}, ${source}, ${target}))`;
}

export function productSearchQuery(term: string, take: number, skip: number) {
    const normalized = term.toLowerCase().replace(/[يك۰-۹٠-٩]/gu, char => target[source.indexOf(char)]);
    const words = [...new Set(normalized.split(" "))];

    // Keep normalization outside the per-word loop. Count and rank the same rows
    // before fetching just one page of cards. strpos treats % and _ literally.
    return Prisma.sql`
        SELECT id, count(*) OVER ()::int AS total
        FROM (
            SELECT id, "createdAt", ${compact(Prisma.sql`name`)} AS title,
                   ${compact(Prisma.sql`coalesce(description, '')`)} AS details
            FROM "Product"
            WHERE NOT "isArchived"
            OFFSET 0
        ) AS visible
        WHERE NOT EXISTS (
            SELECT 1 FROM unnest(ARRAY[${Prisma.join(words)}]::text[]) AS terms(word)
            WHERE strpos(title, word) = 0 AND strpos(details, word) = 0
        )
        ORDER BY (title = ${normalized.replaceAll(" ", "")}) DESC, "createdAt" DESC, id DESC
        LIMIT ${take} OFFSET ${skip}
    `;
}
