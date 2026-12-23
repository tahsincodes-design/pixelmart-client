"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ApiErrorInfo } from "@/features/catalog/error-message";
import { normalizeAiQuery } from "@/features/ai/ai-search";
import {
  runAiSearchFlow,
  type AiSearchOutcome,
} from "@/features/ai/ai-search-flow";
import {
  CATALOG_PAGE_SIZE,
  getPublicProducts,
  searchCatalogWithAi,
} from "@/lib/api";

export type AiExchangeResult = AiSearchOutcome;

export type AiExchange =
  | { id: string; query: string; status: "loading" }
  | { id: string; query: string; status: "success"; result: AiExchangeResult }
  | { id: string; query: string; status: "error"; error: ApiErrorInfo };

export interface ShoppingAssistantContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  /**
   * Opens the drawer and optionally starts a search immediately. Empty or
   * whitespace-only queries only open the drawer.
   */
  openAssistant: (options?: { query?: string }) => void;
  closeAssistant: () => void;
  exchanges: AiExchange[];
  isSearching: boolean;
  submitQuery: (rawQuery: string) => void;
  retryExchange: (id: string) => void;
  clearConversation: () => void;
}

const ShoppingAssistantContext =
  createContext<ShoppingAssistantContextValue | null>(null);

export function useShoppingAssistant(): ShoppingAssistantContextValue {
  const value = useContext(ShoppingAssistantContext);
  if (value === null) {
    throw new Error(
      "useShoppingAssistant must be used within ShoppingAssistantProvider.",
    );
  }
  return value;
}

/**
 * Client-side session state for the CAP-1 shopping assistant. Chat history is
 * kept in memory only and is never persisted. Each search aborts the previous
 * in-flight request; availability failures retry the phrase as a standard
 * public keyword search and are labelled honestly as keyword results.
 */
export function ShoppingAssistantProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [exchanges, setExchanges] = useState<AiExchange[]>([]);
  const exchangesRef = useRef<AiExchange[]>(exchanges);
  const nextIdRef = useRef(0);
  const pendingRef = useRef<{ id: string; controller: AbortController } | null>(
    null,
  );

  useEffect(() => {
    exchangesRef.current = exchanges;
  }, [exchanges]);

  useEffect(
    () => () => {
      pendingRef.current?.controller.abort();
      pendingRef.current = null;
    },
    [],
  );

  const executeSearch = useCallback(async (id: string, query: string) => {
    const controller = new AbortController();
    pendingRef.current = { id, controller };

    const outcome = await runAiSearchFlow(query, {
      signal: controller.signal,
      searchCatalog: searchCatalogWithAi,
      searchKeyword: getPublicProducts,
      keywordLimit: CATALOG_PAGE_SIZE,
    });

    if (
      outcome.status === "aborted" ||
      controller.signal.aborted ||
      pendingRef.current?.id !== id
    ) {
      return;
    }

    pendingRef.current = null;
    const next: AiExchange =
      outcome.status === "success"
        ? { id, query, status: "success", result: outcome.result }
        : { id, query, status: "error", error: outcome.error };

    setExchanges((previous) =>
      previous.map((exchange) => (exchange.id === id ? next : exchange)),
    );
  }, []);

  const submitQuery = useCallback(
    (rawQuery: string) => {
      const query = normalizeAiQuery(rawQuery);
      if (query === "") return;

      const previous = pendingRef.current;
      if (previous !== null) {
        previous.controller.abort();
        pendingRef.current = null;
      }

      nextIdRef.current += 1;
      const id = `exchange-${nextIdRef.current}`;

      setExchanges((previousExchanges) => [
        ...previousExchanges.filter(
          (exchange) => exchange.status !== "loading",
        ),
        { id, query, status: "loading" },
      ]);

      void executeSearch(id, query);
    },
    [executeSearch],
  );

  const retryExchange = useCallback(
    (id: string) => {
      const target = exchangesRef.current.find(
        (exchange) => exchange.id === id,
      );
      if (target === undefined || target.status === "loading") return;

      const previous = pendingRef.current;
      if (previous !== null) {
        previous.controller.abort();
        pendingRef.current = null;
      }

      setExchanges((previousExchanges) =>
        previousExchanges
          .filter(
            (exchange) =>
              exchange.id === id || exchange.status !== "loading",
          )
          .map((exchange) =>
            exchange.id === id
              ? { id, query: target.query, status: "loading" }
              : exchange,
          ),
      );

      void executeSearch(id, target.query);
    },
    [executeSearch],
  );

  const clearConversation = useCallback(() => {
    pendingRef.current?.controller.abort();
    pendingRef.current = null;
    setExchanges([]);
  }, []);

  const openAssistant = useCallback(
    (options?: { query?: string }) => {
      setOpen(true);
      const query = options?.query === undefined ? "" : normalizeAiQuery(options.query);
      if (query !== "") submitQuery(query);
    },
    [submitQuery],
  );

  const closeAssistant = useCallback(() => {
    setOpen(false);
  }, []);

  const isSearching = exchanges.some(
    (exchange) => exchange.status === "loading",
  );

  const value = useMemo<ShoppingAssistantContextValue>(
    () => ({
      open,
      setOpen,
      openAssistant,
      closeAssistant,
      exchanges,
      isSearching,
      submitQuery,
      retryExchange,
      clearConversation,
    }),
    [
      open,
      openAssistant,
      closeAssistant,
      exchanges,
      isSearching,
      submitQuery,
      retryExchange,
      clearConversation,
    ],
  );

  return (
    <ShoppingAssistantContext.Provider value={value}>
      {children}
    </ShoppingAssistantContext.Provider>
  );
}
