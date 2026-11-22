import { BlockList, isIP } from "node:net";
import { z } from "zod";

const sources = [
    { agent: /\bGooglebot(?:-[\w-]+)?\b/i, url: "https://developers.google.com/static/crawling/ipranges/common-crawlers.json" },
    { agent: /\bOAI-SearchBot\b/i, url: "https://openai.com/searchbot.json" },
    { agent: /\bGPTBot\b/i, url: "https://openai.com/gptbot.json" },
    { agent: /\bChatGPT-User\b/i, url: "https://openai.com/chatgpt-user.json" },
    { agent: /\bPerplexityBot\b/i, url: "https://www.perplexity.ai/perplexitybot.json" },
    { agent: /\bPerplexity-User\b/i, url: "https://www.perplexity.ai/perplexity-user.json" },
];

const feed = z.object({
    prefixes: z.array(z.object({
        ipv4Prefix: z.string().optional(),
        ipv6Prefix: z.string().optional(),
    })).min(1).max(5000),
});

const cache = new Map<string, { expires: number; ranges: Promise<BlockList | null> }>();

async function loadRanges(url: string): Promise<BlockList | null> {
    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(2000),
            cache: "no-store",
            redirect: "error",
        });
        if (!response.ok) return null;
        const parsed = feed.safeParse(await response.json());
        if (!parsed.success) return null;
        const list = new BlockList();
        for (const prefix of parsed.data.prefixes) {
            const cidr = prefix.ipv4Prefix ?? prefix.ipv6Prefix;
            if (!cidr || !/^.+\/\d{1,3}$/.test(cidr)) return null;
            const [address, mask] = cidr.split("/");
            const family = isIP(address);
            const bits = Number(mask);
            if (!family || bits < 1 || bits > (family === 4 ? 32 : 128)) return null;
            list.addSubnet(address, bits, family === 4 ? "ipv4" : "ipv6");
        }
        return list;
    } catch {
        return null;
    }
}

export async function isVerifiedCrawler(agent: string, ip: string) {
    const source = sources.find(({ agent: pattern }) => pattern.test(agent));
    if (!source) return false;

    let entry = cache.get(source.url);
    if (!entry || Date.now() >= entry.expires) {
        const refresh = { expires: Date.now() + 3_600_000, ranges: loadRanges(source.url) };
        cache.set(source.url, refresh);
        entry = refresh;
        void refresh.ranges.then((list) => {
            if (!list) refresh.expires = Date.now() + 60_000;
        });
    }
    const ranges = await entry.ranges;
    return ranges?.check(ip, isIP(ip) === 4 ? "ipv4" : "ipv6") ?? false;
}
