"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";

type State = {
    loading: boolean;
    signedIn: boolean;
    ids: ReadonlySet<string>;
    update: (id: string, added: boolean) => void;
};
const WishlistContext = createContext<State | null>(null);
const empty = new Set<string>();

export default function WishlistProvider({ children }: { children: ReactNode }) {
    const { data, status } = useSession();
    const userId = data?.user?.id;
    const [wishlist, setWishlist] = useState<{ userId: string; ids: Set<string> }>();
    const current = userId && wishlist?.userId === userId ? wishlist : undefined;

    useEffect(() => {
        if (!userId) return;
        const abort = new AbortController();
        fetch("/api/wishlist", { signal: abort.signal, cache: "no-store" })
            .then(async (response) => {
                if (!response.ok) return [];
                const result: { productIds: string[] } = await response.json();
                return result.productIds;
            })
            .then((ids) => { if (!abort.signal.aborted) setWishlist({ userId, ids: new Set(ids) }); })
            .catch(() => { if (!abort.signal.aborted) setWishlist({ userId, ids: new Set() }); });
        return () => abort.abort();
    }, [userId]);

    const value = useMemo<State>(() => ({
        loading: status === "loading" || Boolean(userId && !current),
        signedIn: Boolean(userId),
        ids: current?.ids ?? empty,
        update: (id, added) => {
            if (!userId) return;
            setWishlist((previous) => {
                const ids = new Set(previous?.userId === userId ? previous.ids : []);
                if (added) ids.add(id);
                else ids.delete(id);
                return { userId, ids };
            });
        },
    }), [current, status, userId]);

    return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
    const wishlist = useContext(WishlistContext);
    if (!wishlist) throw new Error("Wishlist provider is missing");
    return wishlist;
}
