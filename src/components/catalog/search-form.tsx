"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Sparkles, X } from "lucide-react";
import { PreviewImage } from "@/components/catalog/preview-image";
import { useShoppingAssistant } from "@/components/providers/shopping-assistant-provider";
import { useAuthSession } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, getPublicProducts } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { PublicProductCard } from "@/types/catalog";

type SearchFormProps = {
  initialQuery: string;
  onSearch: (query: string) => void;
};

function HighlightedTitle({ title, query }: { title: string; query: string }) {
  const index = title.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (index < 0 || query === "") return <>{title}</>;
  return <>{title.slice(0, index)}<mark className="rounded-xs bg-action-primary/15 text-foreground">{title.slice(index, index + query.length)}</mark>{title.slice(index + query.length)}</>;
}

/** Debounced, backend powered catalog autocomplete and URL search form. */
export function SearchForm({ initialQuery, onSearch }: SearchFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const { openAssistant } = useShoppingAssistant();
  const { user } = useAuthSession();
  const [matches, setMatches] = useState<PublicProductCard[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const lastRequested = useRef("");
  const normalized = value.trim().slice(0, 100);
  const requestKey = `${user?.id ?? "anonymous"}:${user?.role ?? "guest"}:${normalized}`;

  useEffect(() => {
    if (normalized.length === 0) {
      lastRequested.current = "";
      return;
    }
    if (requestKey === lastRequested.current) return;
    const controller = new AbortController();
    let current = true;
    const timer = window.setTimeout(() => {
      lastRequested.current = requestKey;
      setLoading(true); setFailed(false);
      getPublicProducts({ q: normalized, page: 1, limit: 6 }, { signal: controller.signal, authenticated: user?.role === "seller" })
        .then(({ data }) => { if (current) { setMatches(data); setOpen(true); setActive(-1); } })
        .catch((error: unknown) => {
          if (current && !(error instanceof ApiError && error.code === "REQUEST_ABORTED")) {
            setMatches([]); setFailed(true); setOpen(true);
          }
        })
        .finally(() => { if (current) setLoading(false); });
    }, 300);
    return () => { current = false; window.clearTimeout(timer); controller.abort(); };
  }, [normalized, requestKey, user?.role]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active >= 0 && matches[active]) {
      router.push(`/products/${matches[active].slug}`);
      return;
    }
    setOpen(false);
    onSearch(normalized);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); setActive(-1); }
    if (event.key === "ArrowDown" && matches.length > 0) {
      event.preventDefault(); setOpen(true); setActive((index) => (index + 1) % matches.length);
    }
    if (event.key === "ArrowUp" && matches.length > 0) {
      event.preventDefault(); setActive((index) => (index <= 0 ? matches.length - 1 : index - 1));
    }
  }

  function handleClear() {
    setValue(""); setMatches([]); setOpen(false); setActive(-1);
    if (initialQuery !== "") onSearch("");
  }

  function handleAskAi() {
    setOpen(false); setActive(-1);
    const query = value.trim();
    openAssistant(query === "" ? undefined : { query });
  }

  return (
    <form role="search" aria-label="Search products" onSubmit={handleSubmit} className="catalog-command-search relative z-40 flex h-11 min-w-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[#102235]/90 p-1.5 sm:h-12 sm:gap-2">
      <div className="relative z-10 min-w-0 flex-1">
        <label htmlFor="catalog-search" className="sr-only">Search products</label>
        <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-4 -translate-y-1/2 text-[var(--muted-foreground)]" strokeWidth={1.75} />
        <Input id="catalog-search" type="search" name="q" value={value} onChange={(event) => { setValue(event.target.value); setOpen(event.target.value.trim() !== ""); setActive(-1); }} onKeyDown={handleKeyDown} onFocus={() => { if (normalized) setOpen(true); }} maxLength={100} placeholder="Search products, creators or categories" autoComplete="off" enterKeyHint="search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="catalog-search-suggestions" aria-activedescendant={active >= 0 ? `catalog-suggestion-${active}` : undefined} className="h-8 min-w-0 rounded-lg border-0 bg-transparent pl-8 pr-8 text-sm text-[var(--foreground)] shadow-none placeholder:text-[var(--muted-foreground)] focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden" />
        {value !== "" && <button type="button" onClick={handleClear} aria-label="Clear search" className="absolute right-0.5 top-1/2 z-10 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--accent-blush)] transition-colors duration-(--pm-motion-fast) hover:bg-[var(--card-elevated)] hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"><X aria-hidden="true" className="size-4" strokeWidth={2} /></button>}
        {open && normalized !== "" && (
          <div id="catalog-search-suggestions" role="listbox" aria-label="Matching products" className="absolute inset-x-0 top-full z-[60] mt-2 overflow-hidden rounded-xl border border-[#F5E6C8]/30 bg-[#0D1C2E]/[0.98] text-[#F5E6C8] shadow-2xl backdrop-blur-xl [html[data-theme=light]_&]:border-[#163021]/[0.16] [html[data-theme=light]_&]:bg-white [html[data-theme=light]_&]:text-[#163021]">
            {loading ? <p role="status" className="px-4 py-3 text-body-sm text-secondary">Searching products…</p> : failed ? <p role="status" className="px-4 py-3 text-body-sm text-secondary">Suggestions are unavailable. Press Enter to view results.</p> : matches.length === 0 ? <p role="status" className="px-4 py-3 text-body-sm text-secondary">No matching products.</p> : matches.map((product, index) => (
              <Link id={`catalog-suggestion-${index}`} role="option" aria-selected={active === index} key={product.id} href={`/products/${product.slug}`} onMouseDown={(event) => event.preventDefault()} onClick={() => setOpen(false)} className={`flex min-h-16 items-center gap-3 border-b border-[#D7A89C]/[0.12] px-3.5 py-2.5 transition-colors last:border-b-0 hover:bg-[#5C1E22]/75 focus-visible:bg-[#5C1E22]/75 focus-visible:outline-none ${active === index ? "bg-[#162E47]" : ""}`}>
                <span className="size-12 shrink-0 overflow-hidden rounded-xs bg-inset"><PreviewImage media={product.cover} alt="" fit="cover" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-body-sm font-semibold text-[#F5E6C8] [html[data-theme=light]_&]:text-[#163021]"><HighlightedTitle title={product.title} query={normalized} /></span><span className="block truncate text-meta text-[#D4B4A7] [html[data-theme=light]_&]:text-[#4E3D37]">{product.category.name}</span></span>
                <span className="shrink-0 font-mono text-body-sm font-semibold tabular-nums text-[#F7E8CC] [html[data-theme=light]_&]:text-[#163021]">{formatMoney(product.priceMinor, product.currency)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Button type="submit" className="relative z-10 h-9 shrink-0 gap-1.5 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-3 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B] sm:px-4"><Search aria-hidden="true" className="size-3.5" strokeWidth={2} />Search</Button>
      <Button type="button" variant="outline" onClick={handleAskAi} title="Search in natural language with the shopping assistant" className="relative z-10 h-9 shrink-0 gap-1.5 rounded-lg border border-transparent bg-[#102235] px-2.5 text-xs font-medium text-[var(--accent-blush)] hover:border-[var(--border-gold)] hover:bg-[var(--card-elevated)] sm:px-3"><Sparkles aria-hidden="true" className="size-3.5 text-[var(--accent-blush)]" strokeWidth={1.75} />Ask AI</Button>
    </form>
  );
}
