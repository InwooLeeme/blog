"use client";

import Link from "next/link";
import ModeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import { useT } from "./LocaleProvider";
import IconGithub from "./icon/IconGithub";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { navLinks, siteConfig, isActivePath, resolveNavLabel } from "@/lib/site";

type MobileMenuProps = {
  id: string;
  pathname: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** 닫은 뒤 포커스를 돌려줄 곳 */
  returnFocus: () => void;
};

/** 모바일 메뉴의 내용. 첫 로드에 넣지 않고 메뉴를 처음 쓸 때 받는다. */
export default function MobileMenu({ id, pathname, open, setOpen, returnFocus }: MobileMenuProps) {
  const t = useT();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        id={id}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
        side="right"
        className="w-[min(22rem,100vw)] gap-0 overflow-y-auto p-5 [&>button]:top-3 [&>button]:right-3 [&>button]:flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-lg"
        aria-describedby={undefined}
      >
        <SheetTitle className="flex min-h-11 items-center pr-10">
          {t("header.menu")}
        </SheetTitle>
        <nav
          aria-label={t("header.navigation")}
          className="mt-4 flex flex-col gap-1"
        >
          {navLinks.map((n) => {
            const active = isActivePath(pathname, n.href);
            return (
              <SheetClose asChild key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-lg px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-accent-brand/10 font-semibold text-accent-brand"
                      : "text-foreground hover:bg-muted/70",
                  )}
                >
                  {resolveNavLabel(n, t)}
                </Link>
              </SheetClose>
            );
          })}
        </nav>
        <div className="mt-5 border-t border-border/70 pt-5">
          <h3 className="px-3 text-xs font-medium text-muted-foreground">
            {t("header.explore")}
          </h3>
          <a
            href={siteConfig.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <IconGithub width={17} height={17} />
            GitHub
            <ArrowUpRight className="ml-auto size-4" aria-hidden />
          </a>
        </div>
        <div className="mt-auto pt-6">
          <h3 className="border-t border-border/70 px-3 pt-5 text-xs font-medium text-muted-foreground">
            {t("header.preferences")}
          </h3>
          <div className="mt-2 space-y-1 px-3">
            <div className="flex min-h-11 items-center justify-between gap-4">
              <span className="text-sm">{t("header.language")}</span>
              <LanguageToggle />
            </div>
            <div className="flex min-h-11 items-center justify-between gap-4">
              <span className="text-sm">{t("header.theme")}</span>
              <ModeToggle />
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
