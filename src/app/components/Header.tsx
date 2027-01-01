"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ModeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import { useT } from "./LocaleProvider";
import type MobileMenuComponent from "./MobileMenu";
import { createRetryableLoader } from "./retryable-loader";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import ReadingProgressBar from "./ReadingProgressBar";
import { SearchProvider, SearchTrigger } from "./SearchDialog";
import { cn } from "@/lib/utils";
import { navLinks, isActivePath, resolveNavLabel } from "@/lib/site";
import { subscribeToScroll } from "./scroll-subscriber";
import { nextHeaderScrolled } from "./scroll-visibility";
import { isPostDetailPath } from "./reading-progress";

type MobileMenuProps = React.ComponentProps<typeof MobileMenuComponent>;

interface IHeader {
  title: string | undefined;
}

function useScrolled(onPx = 40, offPx = 16) {
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const read = () =>
      setScrolled((previous) =>
        nextHeaderScrolled(previous, window.scrollY, onPx, offPx),
      );
    read();
    return subscribeToScroll(read);
  }, [onPx, offPx]);
  return scrolled;
}

function Wordmark({ title }: { title: string | undefined }) {
  const hasDevSuffix = title?.endsWith(".dev");
  return (
    <Link
      href="/"
      title={title}
      className="inline-flex min-h-11 shrink-0 items-center rounded-md font-display font-bold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background max-[360px]:text-sm"
    >
      <span>
        {hasDevSuffix ? title?.slice(0, -4) : title}
        {hasDevSuffix && <span className="text-muted-foreground">.dev</span>}
      </span>
    </Link>
  );
}

// 데스크톱 헤더 컨트롤
function Controls() {
  return (
    <div className="hidden shrink-0 items-center gap-3 lg:flex">
      <SearchTrigger />
      <div className="flex items-center border-l border-border/70 pl-2">
        <LanguageToggle />
        <ModeToggle />
      </div>
    </div>
  );
}

function DesktopNav({ pathname }: { pathname: string }) {
  const t = useT();
  return (
    <nav
      aria-label={t("header.navigation")}
      className="hidden shrink-0 items-center gap-1 text-sm lg:flex"
    >
      {navLinks.map((link) => {
        const active = isActivePath(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 font-medium transition-colors hover:bg-muted/70 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              active
                ? "text-accent-brand after:absolute after:inset-x-2.5 after:bottom-1 after:h-0.5 after:rounded-full after:bg-accent-brand"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {resolveNavLabel(link, t)}
          </Link>
        );
      })}
    </nav>
  );
}

const mobileMenuLoader = createRetryableLoader(() => import("./MobileMenu"));
const warm = () => void mobileMenuLoader.warm();

function MobileNav({ pathname }: { pathname: string }) {
  const t = useT();
  const menuId = React.useId();
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  const [MobileMenu, setMobileMenu] = React.useState<React.ComponentType<MobileMenuProps> | null>(null);

  // 첫 탭에서 바로 열리도록, 메뉴를 쓰는 너비에서는 첫 로드가 끝나고 한가할 때 받아 둔다
  React.useEffect(() => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    let handle: number | ReturnType<typeof setTimeout> | undefined;
    const idle = "requestIdleCallback" in window;
    const schedule = () => {
      handle = idle ? window.requestIdleCallback(warm) : setTimeout(warm, 2000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (handle === undefined) return;
      if (idle) window.cancelIdleCallback(handle as number);
      else clearTimeout(handle);
    };
  }, []);

  const openMenu = () => {
    mobileMenuLoader
      .load()
      .then((module) => {
        setMobileMenu(() => module.default);
        setOpen(true);
      })
      // 못 받으면 닫힌 채로 두고, 다시 누르면 다시 받는다
      .catch(() => {});
  };

  return (
    <div className="flex shrink-0 items-center gap-1 lg:hidden">
      <SearchTrigger compact />
      <Button
        ref={buttonRef}
        variant="ghost"
        size="icon"
        aria-label={t("header.openMenu")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onPointerEnter={warm}
        onPointerDown={warm}
        onFocus={warm}
        onClick={openMenu}
        className="size-11 rounded-lg text-muted-foreground hover:text-foreground"
      >
        <Menu className="size-5" />
      </Button>
      {MobileMenu ? (
        <MobileMenu
          id={menuId}
          pathname={pathname}
          open={open}
          setOpen={setOpen}
          returnFocus={() => buttonRef.current?.focus()}
        />
      ) : null}
    </div>
  );
}

export default function Header({ title }: IHeader) {
  const pathname = usePathname() ?? "";
  const scrolled = useScrolled();

  return (
    <SearchProvider>
      {/* 헤더 안 요소에 포커스할 때 scroll-padding 때문에 본문이 따라 스크롤되지 않게 여백을 상쇄한다. */}
      <header className="sticky top-0 z-50 **:-scroll-mt-(--scroll-offset)">
        {isPostDetailPath(pathname) && <ReadingProgressBar key={pathname} />}
        <div
          className={cn(
            "border-b backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-200 motion-reduce:transition-none",
            scrolled
              ? "border-border bg-background/95 shadow-sm"
              : "border-border/50 bg-background/80",
          )}
        >
          <div className="mx-auto flex h-(--header-height) max-w-6xl items-center gap-3 px-4 sm:px-6 lg:gap-5 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center">
              <Wordmark title={title} />
            </div>
            <DesktopNav pathname={pathname} />
            <Controls />
            <MobileNav pathname={pathname} />
          </div>
        </div>
      </header>
    </SearchProvider>
  );
}
