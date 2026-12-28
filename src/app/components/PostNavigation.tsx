"use client";
import { useT } from "./LocaleProvider";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Tr from "./Tr";

/** 클라이언트 컴포넌트라 넘긴 값이 HTML에 실린다. 화면에 쓰는 것만 받는다. */
type NavPost = { slug: string; title: string } | null;

interface IPostNavigationProps {
    prev: NavPost;
    next: NavPost;
}

export default function PostNavigation({ prev, next }: IPostNavigationProps) {
    const t = useT();
    if (!prev && !next) return null;

    return (
        <nav
            aria-label={t("detail.dateNavigation")}
            className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
            {prev ? (
                <Link
                    href={`/blog/${prev.slug}`}
                    className={cn("group flex min-h-11 flex-col gap-2 border-t py-4 focus-visible:outline-2 focus-visible:outline-ring")}
                >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Tr id="detail.older" />
                    </span>
                    <span className="font-bold leading-snug line-clamp-2 group-hover:underline group-hover:underline-offset-4">
                        {prev.title}
                    </span>
                </Link>
            ) : (
                <div aria-hidden className="hidden sm:block" />
            )}
            {next ? (
                <Link
                    href={`/blog/${next.slug}`}
                    className={cn("group flex min-h-11 flex-col gap-2 border-t py-4 focus-visible:outline-2 focus-visible:outline-ring sm:items-end sm:text-right")}
                >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Tr id="detail.newer" />
                    </span>
                    <span className="font-bold leading-snug line-clamp-2 group-hover:underline group-hover:underline-offset-4">
                        {next.title}
                    </span>
                </Link>
            ) : (
                <div aria-hidden className="hidden sm:block" />
            )}
        </nav>
    );
}
