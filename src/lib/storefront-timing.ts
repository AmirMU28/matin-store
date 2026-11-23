export async function measureStorefront<T>(operation: string, run: () => PromiseLike<T>): Promise<T> {
    if (process.env.STOREFRONT_TIMING !== "1") return run();

    const start = performance.now();
    try {
        return await run();
    } finally {
        console.info("[storefront-timing]", JSON.stringify({
            operation,
            durationMs: Number((performance.now() - start).toFixed(2)),
        }));
    }
}
