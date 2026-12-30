"use client";

import { useSyncExternalStore } from "react";

// Keep server HTML and the first browser render identical for persisted stores.
const subscribe = () => () => {};
const browserSnapshot = () => true;
const serverSnapshot = () => false;

export function useHydrated() {
    return useSyncExternalStore(subscribe, browserSnapshot, serverSnapshot);
}
