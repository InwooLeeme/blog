import Link from "next/link";
import { ExternalLink, Tag as TagIcon } from "lucide-react";
import { normalizeProblemTag, problemAnchor } from "@/lib/problems";
import { formatProblemTag, problemTagHref } from "@/lib/problem-index";

type Platform = "BOJ" | "AtCoder" | "Codeforces" | "LeetCode" | "Programmers";

// 배경색 대비 4.5:1 이상인 글자색. LeetCode 주황은 흰 글자가 2.0:1이라 검정 글자를 쓴다.
const PLATFORM_STYLES: Record<string, { badge: string; label: string }> = {
  BOJ: { badge: "bg-[#0076c0] text-white", label: "BOJ" },
  AtCoder: { badge: "bg-zinc-700 text-white", label: "AtCoder" },
  Codeforces: { badge: "bg-[#1e6dd3] text-white", label: "Codeforces" },
  LeetCode: { badge: "bg-[#ffa116] text-zinc-950", label: "LeetCode" },
  Programmers: { badge: "bg-[#3e4ee3] text-white", label: "Programmers" },
};

interface ProblemMetaProps {
  platform: Platform | string;
  id?: string | number;
  title?: string;
  tags?: string;
  link: string;
}


export function ProblemMeta({ platform, id, title, tags, link }: ProblemMetaProps) {
  const tagList = [...new Set((tags ?? "").split(",").map(normalizeProblemTag).filter(Boolean))];
  const tagClass = "rounded bg-muted px-2 text-xs font-medium text-muted-foreground";
  const style = PLATFORM_STYLES[platform] ?? { badge: "bg-zinc-600 text-white", label: platform };

  return (
    <div className="not-prose my-6 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`${style.badge} rounded px-2 py-1 text-xs font-bold uppercase tracking-wider`}
        >
          {style.label}
        </span>
        {id != null ? (
          <span className="font-mono text-sm text-muted-foreground">#{id}</span>
        ) : null}
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-accent-brand hover:underline"
        >
          문제 보기 <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {title ? (
        <h3
          id={problemAnchor(title)}
          className="mt-2 text-lg font-semibold leading-snug text-foreground"
        >
          {title}
        </h3>
      ) : null}

      {tagList.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <TagIcon className="h-3.5 w-3.5 text-muted-foreground" />
          {tagList.map((t) =>
            // 제목이 없는 카드는 문제 모아보기에 실리지 않아 태그로 찾아갈 곳이 없을 수 있다.
            title ? (
              <Link
                key={t}
                href={problemTagHref(t)}
                className={`${tagClass} inline-flex min-h-6 items-center no-underline underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
              >
                {formatProblemTag(t)}
              </Link>
            ) : (
              <span key={t} className={`${tagClass} py-0.5`}>
                {formatProblemTag(t)}
              </span>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}
