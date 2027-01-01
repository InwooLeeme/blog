"use client";

import {
  Component,
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "./LocaleProvider";
import { createRetryableLoader } from "./retryable-loader";

const searchDialogLoader = createRetryableLoader(() =>
  import("./SearchDialogContent"),
);

type DialogContentProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

function createLazySearchDialogContent() {
  return lazy(searchDialogLoader.load);
}

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback: ReactNode;
  resetKey: number;
};

class SearchDialogErrorBoundary extends Component<
  ErrorBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type SearchContextValue = { open: boolean; setOpen: (open: boolean) => void };
const SearchContext = createContext<SearchContextValue | null>(null);

function useSearchDialog() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error("useSearchDialog must be used within SearchProvider");
  return ctx;
}

// 검색 다이얼로그는 헤더 안에서 데스크톱/모바일 두 곳에 트리거 버튼이 필요하지만
// 실제 다이얼로그(Root/Portal)는 한 번만 마운트해야 Ctrl/Cmd+K로 두 개가 동시에 열리지 않는다.
// Provider는 가벼운 상태와 단축키만 초기 로드하고, 실제 콘텐츠는 첫 사용 시 가져온다.
export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState(false);
  const [activated, setActivated] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [LazySearchDialogContent, setLazySearchDialogContent] = useState<
    ComponentType<DialogContentProps>
  >(() => createLazySearchDialogContent());

  const setOpen = useCallback((next: boolean) => {
    if (next) setActivated(true);
    setOpenState(next);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActivated(true);
        setOpenState((previous) => !previous);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const value = useMemo(() => ({ open, setOpen }), [open, setOpen]);
  const retryLoad = useCallback(() => {
    setLazySearchDialogContent(() => createLazySearchDialogContent());
    setRetryKey((key) => key + 1);
  }, []);

  return (
    <SearchContext.Provider value={value}>
      {children}
      {activated ? (
        <SearchDialogErrorBoundary
          resetKey={retryKey}
          fallback={
            <SearchDialogFallback
              open={open}
              setOpen={setOpen}
              failed
              onRetry={retryLoad}
            />
          }
        >
          <Suspense
            fallback={<SearchDialogFallback open={open} setOpen={setOpen} />}
          >
            <LazySearchDialogContent open={open} setOpen={setOpen} />
          </Suspense>
        </SearchDialogErrorBoundary>
      ) : null}
    </SearchContext.Provider>
  );
}

export function SearchTrigger({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const { setOpen } = useSearchDialog();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={compact ? t("search.open") : undefined}
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      onPointerEnter={() => void searchDialogLoader.warm()}
      onFocus={() => void searchDialogLoader.warm()}
      onClick={() => setOpen(true)}
      className={cn(
        "h-11 rounded-lg text-muted-foreground hover:text-foreground",
        compact ? "w-11" : "w-40 justify-start gap-2 border border-border/70 bg-muted/40 px-3",
      )}
    >
      <Search className={compact ? "size-5" : "size-4"} />
      {!compact && (
        <>
          <span className="text-sm">{t("search.trigger")}</span>
          <kbd aria-hidden className="ml-auto whitespace-nowrap rounded border border-border/70 bg-background px-1 py-0.5 text-[10px] font-medium text-muted-foreground">
            ⌘/Ctrl K
          </kbd>
        </>
      )}
    </Button>
  );
}

// 받는 동안의 화면은 첫 로드에 들어가므로 라이브러리 없이 <dialog>로 만든다
function SearchDialogFallback({
  open,
  setOpen,
  failed = false,
  onRetry,
}: DialogContentProps & { failed?: boolean; onRetry?: () => void }) {
  const t = useT();
  const titleId = useId();
  const messageId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    dialog.showModal();
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
      // 문서에서 빠지기 전에 닫아야 포커스가 연 곳으로 돌아간다
      dialog.close();
    };
  }, [open]);

  // 닫을 때도 요소를 남겨 둔다. 먼저 지우면 close()가 포커스를 돌려주지 못한다.
  return (
    <dialog
      ref={dialogRef}
      id="search-dialog-loading"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault();
        setOpen(false);
      }}
      onKeyDown={(event) => {
        // <dialog>는 Tab이 주소창으로 빠지므로 안의 버튼끼리 돌게 한다
        if (event.key !== "Tab") return;
        event.preventDefault();
        const buttons = [...event.currentTarget.querySelectorAll("button")];
        const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + (event.shiftKey ? -1 : 1);
        buttons[(next + buttons.length) % buttons.length]?.focus();
      }}
      onClick={(event) => {
        // 대화상자 바깥(배경)을 누르면 닫는다
        if (event.target === event.currentTarget) setOpen(false);
      }}
      className="fixed left-1/2 top-[20%] m-0 w-[min(92vw,560px)] max-w-none -translate-x-1/2 rounded-xl border bg-background p-0 text-foreground shadow-2xl outline-none backdrop:bg-black/50"
    >
      <div className="p-4">
        <h2 id={titleId} className="sr-only">
          {t("search.title")}
        </h2>
        <p
          id={messageId}
          role={failed ? "alert" : "status"}
          aria-live={failed ? "assertive" : "polite"}
          className="py-6 text-center text-sm text-muted-foreground"
        >
          {t(failed ? "search.loadError" : "search.loading")}
        </p>
        <div className="flex justify-center gap-2">
          {failed && onRetry ? (
            <Button type="button" variant="outline" onClick={onRetry}>
              {t("search.retry")}
            </Button>
          ) : null}
          <Button id="search-dialog-fallback-close" type="button" variant="ghost" onClick={() => setOpen(false)}>
            {t("search.close")}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
