"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Info,
  LoaderCircle,
  MessagesSquare,
  SendHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AssistantResult } from "@/components/ai/assistant-result";
import { AssistantSuggestedPrompts } from "@/components/ai/assistant-suggested-prompts";
import { ErrorPanel } from "@/components/feedback/error-panel";
import {
  useShoppingAssistant,
  type AiExchange,
} from "@/components/providers/shopping-assistant-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AI_QUERY_MAX_LENGTH,
  normalizeAiQuery,
} from "@/features/ai/ai-search";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

function AssistantLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="rounded-2xl border border-[var(--border)] bg-[#102235]/90 p-3"
    >
      <div className="flex items-center gap-2 text-xs text-[var(--accent-blush)]">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin text-[var(--accent-gold)] motion-reduce:animate-none"
          strokeWidth={1.75}
        />
        <span>Finding products…</span>
      </div>
      <div
        aria-hidden="true"
        className="mt-3 grid grid-cols-1 gap-2"
      >
        {[0, 1].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl border border-[var(--border)] bg-[#102235]/90"
          >
            <Skeleton className="assistant-skeleton aspect-[16/10] w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="assistant-skeleton h-3 w-1/3" />
              <Skeleton className="assistant-skeleton h-4 w-5/6" />
              <Skeleton className="assistant-skeleton h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type ExchangeItemProps = {
  exchange: AiExchange;
  onRetry: (id: string) => void;
  onNavigate: () => void;
};

function ExchangeItem({ exchange, onRetry, onNavigate }: ExchangeItemProps) {
  return (
    <li data-exchange-id={exchange.id} className="space-y-3">
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-xl border border-[var(--border)] bg-[#162E47]/75 px-3 py-2">
          <p className="sr-only">You asked:</p>
          <p className="whitespace-pre-line break-words text-sm text-[var(--foreground-bright)]">
            {exchange.query}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] text-[var(--accent-blush)]"
        >
          <Sparkles className="size-4" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          {exchange.status === "loading" ? (
            <AssistantLoading />
          ) : exchange.status === "error" ? (
            <ErrorPanel
              title="We couldn’t complete that search"
              error={exchange.error}
              onRetry={() => onRetry(exchange.id)}
            />
          ) : (
            <AssistantResult
              query={exchange.query}
              result={exchange.result}
              onNavigate={onNavigate}
            />
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Right-side shopping assistant drawer. Chat history lives in the provider's
 * client memory only; closing the drawer keeps the current conversation until
 * the page session ends or the shopper clears it.
 */
export function ShoppingAssistantDrawer() {
  const {
    open,
    setOpen,
    closeAssistant,
    exchanges,
    isSearching,
    submitQuery,
    retryExchange,
    clearConversation,
  } = useShoppingAssistant();
  const [input, setInput] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const normalizedInput = normalizeAiQuery(input);
  const canSubmit = normalizedInput !== "";

  // While a query is loading, follow the newest exchange at the bottom. Once
  // its result or error arrives, align the top of that exchange so the label,
  // fallback notice / plan summary and hand-off actions are visible first.
  useEffect(() => {
    if (!open) return;
    const node = bodyRef.current;
    if (node === null) return;
    const latest = exchanges[exchanges.length - 1];
    if (latest === undefined) {
      node.scrollTop = 0;
      return;
    }
    if (latest.status === "loading") {
      node.scrollTop = node.scrollHeight;
      return;
    }
    const target = node.querySelector<HTMLElement>(
      `[data-exchange-id="${latest.id}"]`,
    );
    if (target === null) return;
    const top =
      target.getBoundingClientRect().top -
      node.getBoundingClientRect().top +
      node.scrollTop -
      16;
    node.scrollTop = Math.max(0, top);
  }, [open, exchanges]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    submitQuery(normalizedInput);
    setInput("");
  }

  function handlePrompt(prompt: string) {
    submitQuery(prompt);
    setInput("");
  }

  function handleClear() {
    clearConversation();
    setInput("");
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        closeLabel="Close shopping assistant"
        overlayClassName="assistant-overlay"
        className="assistant-panel pm-dark-chrome max-w-[min(100vw,400px)] border-l border-[var(--border-gold)] bg-[#0E1E2F]/92 text-[var(--foreground)] shadow-2xl backdrop-blur-2xl sm:max-w-[400px]"
      >
        <AnimatePresence initial={false}>
          {open && (
        <motion.div
          key="shopping-assistant-content"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 12 }}
          transition={{ type: "spring", stiffness: 360, damping: 34, mass: 0.7 }}
          className="flex min-h-0 flex-1 flex-col"
        >
        <SheetHeader className="border-b border-[var(--border)] bg-[#0E1E2F]/80 pb-3 pt-4">
          <div className="flex items-start gap-3 pr-8">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-gold)] bg-[#5C1E22] text-[var(--accent-blush)] shadow-[0_0_16px_rgba(212,182,123,0.1)]"
            >
              <Sparkles className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-lg text-[var(--foreground)]">Shopping assistant</SheetTitle>
              <SheetDescription className="mt-1 text-xs leading-relaxed text-[#BA8F84]">
                Describe what you’re looking for in plain language. Results
                come from the PixelMart catalog.
              </SheetDescription>
            </div>
          </div>
          {exchanges.length > 0 && (
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-[10px] text-[#BA8F84]">
                This conversation stays on this device.
              </span>
              <button
                type="button"
                onClick={handleClear}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[11px] text-[#BA8F84] transition-colors hover:bg-[#162E47] hover:text-[var(--foreground)] ${focusRing}`}
              >
                <Trash2
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
                Clear chat
              </button>
            </div>
          )}
        </SheetHeader>

        <SheetBody ref={bodyRef} className="space-y-4 bg-[linear-gradient(160deg,rgba(14,30,47,0.96),rgba(15,33,23,0.94))] px-4 py-4 sm:px-5">
          {exchanges.length === 0 ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[var(--border)] bg-[#102235]/85 p-4">
                <div className="flex size-9 items-center justify-center rounded-xl border border-[var(--border-gold)] bg-[#5C1E22] text-[var(--accent-blush)]">
                  <MessagesSquare
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.75}
                  />
                </div>
                <h2 className="mt-3 font-heading text-lg font-semibold text-[var(--foreground)]">
                  What are you shopping for?
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#BA8F84]">
                  Ask for a kind of product, a budget, or a use case. You’ll get
                  matching products from the marketplace — and if AI search
                  isn’t available, standard keyword results instead.
                </p>
              </div>

              <AssistantSuggestedPrompts
                onSelect={handlePrompt}
                label="Try asking"
              />

              <p className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[#102235]/65 px-3 py-2.5 text-[11px] leading-relaxed text-[#BA8F84]">
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>
                  Results always come from the live PixelMart catalog. The
                  assistant doesn’t create products or prices.
                </span>
              </p>
            </div>
          ) : (
            <>
              <ol
                aria-label="Conversation"
                aria-busy={isSearching}
                className="space-y-6"
              >
                {exchanges.map((exchange) => (
                  <ExchangeItem
                    key={exchange.id}
                    exchange={exchange}
                    onRetry={retryExchange}
                    onNavigate={closeAssistant}
                  />
                ))}
              </ol>
              {!isSearching && input === "" && (
                <AssistantSuggestedPrompts
                  onSelect={handlePrompt}
                  label="Try another search"
                />
              )}
            </>
          )}
        </SheetBody>

        <div className="border-t border-[var(--border-gold)]/45 bg-[#0E1E2F]/95 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label htmlFor="shopping-assistant-input" className="sr-only">
              Ask the shopping assistant
            </label>
            <div className="assistant-composer flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[#0A1622] p-1.5 transition-colors focus-within:border-[#D4B67B]">
              <Input
                id="shopping-assistant-input"
                name="q"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={AI_QUERY_MAX_LENGTH}
                placeholder="e.g. UI kits under $20 for a mobile app"
                autoComplete="off"
                enterKeyHint="search"
                aria-describedby="shopping-assistant-input-hint"
                className="h-9 min-w-0 rounded-xl border-0 bg-transparent text-sm text-[var(--foreground)] shadow-none placeholder:text-[#BA8F84]/75 focus-visible:ring-0 md:text-sm"
              />
              <Button
                type="submit"
                disabled={!canSubmit}
                className="h-9 shrink-0 gap-1.5 rounded-xl border border-[var(--border-gold)] bg-[#5C1E22] px-3 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B] active:bg-[#48171B]"
              >
                <SendHorizontal
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
                Ask
              </Button>
            </div>
            <p
              id="shopping-assistant-input-hint"
              className="pl-1 font-mono text-[10px] text-[#D7A89C]"
            >
              Press Enter to ask. Up to {AI_QUERY_MAX_LENGTH} characters; chat
              history isn’t saved.
            </p>
          </form>
        </div>
        </motion.div>
          )}
        </AnimatePresence>
      </SheetContent>
    </Sheet>
  );
}
