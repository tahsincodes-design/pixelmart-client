"use client";

import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

/**
 * False during server rendering and the hydration render, true after the client
 * has committed. Gate UI that depends on browser-only state (such as the
 * session cache) on this value so server and first client markup always match.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
