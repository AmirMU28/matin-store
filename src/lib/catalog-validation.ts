import { z } from "zod";

export const catalogId = z.string().trim().min(1).max(128);
export const catalogSlug = z.string().trim().min(1).max(160).regex(/^[\p{L}\p{N}\p{M}_-]+$/u);

export const catalogImage = z.object({
    url: z.string().trim().min(1).max(2048).refine((value) => {
        if (/^\/(?![\/\\])/.test(value) && !value.includes("\\")) return true;
        try {
            const url = new URL(value);
            return url.protocol === "https:" && !url.username && !url.password;
        } catch {
            return false;
        }
    }),
    isMain: z.boolean().default(false),
});
