import sanitizeHtml from "sanitize-html";

export function sanitizeRichText(html: string) {
    return sanitizeHtml(html, {
        allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "s", "u"],
        allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "title", "width", "height"] },
        allowedSchemes: ["https", "mailto", "tel"],
        allowProtocolRelative: false,
    });
}
