import type { Metadata } from "next";

export const siteOrigin = "https://matinhomee.ir";
export const siteName = "متین هوم";
export const fallbackImage = "/images/icon.png";

export function siteUrl(path: string) {
    return new URL(path, siteOrigin).href;
}

export function detailPath(section: string, slug: string) {
    return `/${section}/${encodeURIComponent(slug)}`;
}

export function decodeRouteSlug(slug: string) {
    try {
        return decodeURIComponent(slug);
    } catch {
        return slug;
    }
}

export function imageUrl(src: string | null | undefined) {
    if (!src) return fallbackImage;
    if (src.startsWith("/") && !src.startsWith("//") && !src.includes("\\")) return src;
    try {
        return new URL(src).protocol === "https:" ? src : fallbackImage;
    } catch {
        return fallbackImage;
    }
}

export function pageMetadata({ title, description, path, image, index = true, article }: {
    title: string;
    description: string;
    path: string;
    image?: string | null;
    index?: boolean;
    article?: { publishedTime: string; modifiedTime: string };
}): Metadata {
    const url = siteUrl(path);
    const common = { title, description, url, siteName, locale: "fa_IR", images: [{ url: imageUrl(image), alt: title }] };
    return {
        title,
        description,
        alternates: { canonical: url },
        robots: { index, follow: true },
        openGraph: article ? { ...common, type: "article", ...article } : { ...common, type: "website" },
    };
}

export function breadcrumbSchema(items: { title: string; path: string }[]) {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [{ title: siteName, path: "/" }, ...items].map(({ title, path }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: title,
            item: siteUrl(path),
        })),
    };
}

export function serializeJsonLd(value: object) {
    return JSON.stringify(value).replace(/</g, "\\u003c");
}
