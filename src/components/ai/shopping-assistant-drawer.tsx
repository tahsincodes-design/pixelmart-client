"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
      className="rounded-sm border border-default bg-surface p-4"
    >
      <div className="flex items-center gap-2 text-body-sm text-secondary">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin text-info motion-reduce:animate-none"
          strokeWidth={1.75}
        />
        <span>Finding products…</span>
      </div>
      <div
        aria-hidden="true"
        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {[0, 1].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-sm border border-default bg-surface"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-1/2" />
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
        <div className="max-w-[88%] rounded-sm border border-default bg-raised px-3.5 py-2.5">
          <p className="sr-only">You asked:</p>
          <p className="whitespace-pre-line break-words text-body-sm text-foreground">
            {exchange.query}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-default bg-inset text-secondary"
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
        className="sm:max-w-[480px]"
      >
        <SheetHeader className="pb-4">
          <div className="flex items-start gap-3 pr-8">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-sm border border-info-border bg-info-bg text-info"
            >
              <Sparkles className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-h4">Shopping assistant</SheetTitle>
              <SheetDescription className="mt-1 text-body-sm">
                Describe what you’re looking for in plain language. Results
                come from the PixelMart catalog.
              </SheetDescription>
            </div>
          </div>
          {exchanges.length > 0 && (
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-meta text-secondary">
                This conversation stays on this device.
              </span>
              <button
                type="button"
                onClick={handleClear}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-meta text-secondary transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-raised hover:text-foreground ${focusRing}`}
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

        <SheetBody ref={bodyRef} className="space-y-5">
          {exchanges.length === 0 ? (
            <div className="space-y-5">
              <div className="rounded-sm border border-default bg-surface p-5">
                <div className="flex size-11 items-center justify-center rounded-sm bg-inset text-secondary">
                  <MessagesSquare
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.75}
                  />
                </div>
                <h2 className="mt-4 font-heading text-h4 font-semibold text-foreground">
                  What are you shopping for?
                </h2>
                <p className="mt-2 text-body-sm text-secondary">
                  Ask for a kind of product, a budget, or a use case. You’ll get
                  matching products from the marketplace — and if AI search
                  isn’t available, standard keyword results instead.
                </p>
              </div>

              <AssistantSuggestedPrompts
                onSelect={handlePrompt}
                label="Try asking"
              />

              <p className="flex items-start gap-2 rounded-sm border border-default bg-inset px-3 py-2.5 text-meta text-secondary">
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

        <div className="border-t border-default bg-surface px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label htmlFor="shopping-assistant-input" className="sr-only">
              Ask the shopping assistant
            </label>
            <div className="flex items-center gap-2">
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
                className="h-12 rounded-sm border-strong bg-surface text-base text-foreground md:text-base"
              />
              <Button
                type="submit"
                disabled={!canSubmit}
                className="h-12 shrink-0 gap-2 rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active"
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
              className="text-meta text-secondary"
            >
              Press Enter to ask. Up to {AI_QUERY_MAX_LENGTH} characters; chat
              history isn’t saved.
            </p>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
