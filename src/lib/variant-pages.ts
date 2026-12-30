import type { ProductOptions } from "./catalog-card";
import { detailPath } from "./seo";

export type Choice = ProductOptions["variants"][number];

export function variantPath(slug: string, id: string) {
    return `${detailPath("products", slug)}/v/${encodeURIComponent(id)}`;
}

export function attributes(variant: Choice) {
    return variant.options.map(({ option }) => [option.attribute.name, option.value] as const)
        .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
}

export function optionLabel(variant: Choice) {
    return attributes(variant).map(([name, value]) => `${name}: ${value}`).join("، ");
}

// Only choose real rows. Prefer retaining other selections, then stock, then stable ID order.
export function optionTargets(variants: Choice[], current: Choice) {
    const selected = new Map(attributes(current));
    const groups = new Map<string, Map<string, Choice>>();
    const scores = new Map<Choice, number>();
    for (const variant of variants) {
        const pairs = attributes(variant);
        const matches = pairs.filter(([k, v]) => selected.get(k) === v).length;
        const score = variant.id === current.id ? Infinity : 2 * matches + Number(variant.stockCount > 0);
        scores.set(variant, score);
        for (const [key, value] of pairs) {
            const group = groups.get(key) ?? new Map<string, Choice>();
            const previous = group.get(value);
            if (!previous || score > scores.get(previous)!) group.set(value, variant);
            groups.set(key, group);
        }
    }
    return groups;
}
