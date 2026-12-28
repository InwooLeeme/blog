"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  createSearcher,
  resultHref,
  type SearchItem,
  type SearchMatch,
  type SearchResult,
} from "@/lib/search";
import { useT } from "./LocaleProvider";

type Index = {
  items: SearchItem[];
  search: ReturnType<typeof createSearcher>;
};

function MatchLine({ text, start, end }: SearchMatch) {
  return (
    <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
      {text.slice(0, start)}
      {end > start ? (
        <mark className="rounded-sm bg-accent-brand/20 font-medium text-foreground">
          {text.slice(start, end)}
        </mark>
      ) : null}
      {text.slice(end)}
    </div>
  );
}

type SearchDialogContentProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

export default function SearchDialogContent({
  open,
  setOpen,
}: SearchDialogContentProps) {
  const t = useT();
  const router = useRouter();
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    if (!open || index) return;
    let cancelled = false;
    (async () => {
      try {
        const [items, fuseModule] = await Promise.all([
          fetch("/search-index.json").then((r) => {
            if (!r.ok) throw new Error(`search index ${r.status}`);
            return r.json() as Promise<SearchItem[]>;
          }),
          import("fuse.js"),
        ]);
        if (cancelled) return;
        setIndex({ items, search: createSearcher(items, fuseModule.default) });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    // 실패는 남겨 두지 않아 다시 열거나 재시도하면 새로 가져온다.
    return () => {
      cancelled = true;
      setFailed(false);
    };
  }, [open, index, attempt]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery("");
    setActiveIndex(0);
  };

  const results = useMemo<SearchResult[]>(() => {
    if (!index) return [];
    if (!query.trim()) return index.items.slice(0, 10).map((item) => ({ item }));
    return index.search(query);
  }, [index, query]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합을 확정하는 Enter·방향키는 입력기에 맡긴다.
    if (e.nativeEvent.isComposing || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const result = results[activeIndex];
      if (!result) return;
      e.preventDefault();
      setOpen(false);
      router.push(resultHref(result));
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-[20%] z-50 w-[min(92vw,560px)] -translate-x-1/2 rounded-xl border bg-background p-4 shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">
            {t("search.title")}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            {t("search.desc")}
          </DialogPrimitive.Description>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden
            />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={t("search.placeholder")}
              aria-label={t("search.inputAria")}
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls="search-results-listbox"
              aria-activedescendant={
                results[activeIndex]
                  ? `search-result-${results[activeIndex].item.type}-${results[activeIndex].item.slug}`
                  : undefined
              }
              className="w-full rounded-lg border bg-background pl-9 pr-10 py-2 text-sm outline-none focus:ring-2 focus:ring-accent-brand [&::-webkit-search-cancel-button]:appearance-none"
            />
            <DialogPrimitive.Close
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition hover:text-foreground"
              aria-label={t("search.close")}
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="mt-3 max-h-[60vh] overflow-y-auto">
            {!index && failed ? (
              <div className="py-6 text-center">
                <p role="alert" className="text-sm text-muted-foreground">
                  {t("search.indexError")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  {t("search.retry")}
                </Button>
              </div>
            ) : !index ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("search.loading")}
              </p>
            ) : results.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {query.trim()
                  ? t("search.noResultsFor", { q: query.trim() })
                  : t("search.empty")}
              </p>
            ) : (
              <ul className="space-y-1" role="listbox" id="search-results-listbox">
                {results.map((result, position) => {
                  const { item, match } = result;
                  return (
                    <li key={`${item.type}-${item.slug}`} role="presentation">
                      <Link
                        id={`search-result-${item.type}-${item.slug}`}
                        ref={(el) => {
                          itemRefs.current[position] = el;
                        }}
                        href={resultHref(result)}
                        role="option"
                        aria-selected={position === activeIndex}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(position)}
                        className={`block rounded-md px-3 py-2 transition hover:bg-muted ${
                          position === activeIndex ? "bg-muted" : ""
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 shrink-0 rounded border border-border px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                            {t(item.type === "post" ? "search.post" : "search.note")}
                          </span>
                          <div className="min-w-0 font-medium line-clamp-2 sm:line-clamp-1 [overflow-wrap:anywhere]">
                            {item.title}
                          </div>
                        </div>
                        {match ? (
                          <MatchLine {...match} />
                        ) : item.summary ? (
                          <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {item.summary}
                          </div>
                        ) : null}
                        {item.tags.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.tags.slice(0, 3).map((tag) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className="rounded-full text-xs"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
