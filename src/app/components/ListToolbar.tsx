"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "./LocaleProvider";
import { postRowFocus as focus } from "./PostRow";

export type ToolbarOption = { value: string | null; label: string; count: number };

type Props = {
  /** 화면 낭독기에 읽어 줄 이름과 입력칸 id */
  search: { id: string; label: string; placeholder: string; value: string; maxLength?: number; onChange: (value: string) => void };
  tabs: { label: string; options: ToolbarOption[]; selected: string | null; onSelect: (value: string | null) => void };
  tags: { label: string; options: ToolbarOption[]; selected: string | null; onSelect: (value: string | null) => void };
  /** 결과 개수 문장 */
  status: ReactNode;
  /** 조건을 걸었을 때만 넘긴다 */
  onReset?: () => void;
  resultsId: string;
};

const option = (selected: boolean) =>
  `min-h-11 shrink-0 whitespace-nowrap rounded-sm px-3 text-sm ${focus} ${selected ? "bg-muted font-semibold text-foreground" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`;

/** 블로그 목록과 문제 모아보기가 함께 쓰는 검색·분류 줄. 목록이 바로 보이도록 태그는 접어 둔다. */
export default function ListToolbar({ search, tabs, tags, status, onReset, resultsId }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panel = `${resultsId}-tags`;

  return (
    <>
      <div className="flex flex-col gap-2 pt-4 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-6">
        <input
          id={search.id}
          type="search"
          aria-label={search.label}
          value={search.value}
          maxLength={search.maxLength}
          onChange={(e) => search.onChange(e.target.value)}
          placeholder={search.placeholder}
          aria-controls={resultsId}
          className={`min-h-11 w-full rounded-sm border border-border bg-background px-3 text-base placeholder:text-muted-foreground sm:max-w-72 ${focus}`}
        />
        <fieldset className="min-w-0">
          <legend className="sr-only">{tabs.label}</legend>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
            {tabs.options.map((item) => (
              <button key={item.label} type="button" aria-pressed={tabs.selected === item.value} onClick={() => tabs.onSelect(item.value)} className={option(tabs.selected === item.value)}>
                {item.label} <span className="ml-0.5 font-normal tabular-nums text-muted-foreground">{item.count}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-2 flex min-h-12 items-center justify-between gap-x-4 border-b text-sm text-muted-foreground">
        {status}
        <div className="flex shrink-0 items-center gap-1">
          {onReset ? (
            <button type="button" onClick={onReset} className={`min-h-11 rounded-sm px-2 text-foreground underline underline-offset-4 ${focus}`}>{t("blog.reset")}</button>
          ) : null}
          <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} className={`inline-flex min-h-11 items-center gap-1 rounded-sm px-2 hover:text-foreground ${open || tags.selected ? "text-foreground" : ""} ${focus}`}>
            {t("blog.tags")}
            <ChevronDown aria-hidden className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      <fieldset id={panel} hidden={!open} className="border-b py-3">
        <legend className="sr-only">{tags.label}</legend>
        <div className="flex flex-wrap gap-1">
          {tags.options.map((item) => (
            <button key={item.label} type="button" aria-pressed={tags.selected === item.value} onClick={() => tags.onSelect(tags.selected === item.value ? null : item.value)} className={option(tags.selected === item.value)}>
              {item.label} <span className="ml-0.5 font-normal tabular-nums text-muted-foreground">{item.count}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
