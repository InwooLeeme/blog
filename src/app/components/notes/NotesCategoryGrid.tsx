import Link from "next/link";
import { getNoteBySlug, noteHref, type NotesTreeNode } from "@/lib/notes";
import Tr from "../Tr";

/** 분류마다 바로 보여 줄 노트 수. 넘으면 나머지는 접어 둬서 노트가 늘어도 첫 화면이 길어지지 않는다. */
const PREVIEW_COUNT = 6;

type NoteFile = Extract<NotesTreeNode, { type: "file" }>;

const flatten = (nodes: NotesTreeNode[]): NoteFile[] =>
  nodes.flatMap((node) => (node.type === "file" ? [node] : flatten(node.children)));

/** 노트 첫 화면 — 분류별 노트를 한 번에 고를 수 있게 이름과 설명을 함께 보여 준다. */
export default function NotesCategoryGrid({ tree }: { tree: NotesTreeNode[] }) {
  const groups = [
    ...tree.flatMap((node) => (node.type === "folder" ? [{ name: node.name, notes: flatten(node.children) }] : [])),
    { name: "", notes: tree.filter((node) => node.type === "file") },
  ].filter((group) => group.notes.length > 0);

  return (
    <div className="mt-8 space-y-10">
      {groups.map(({ name, notes }) => (
        <section key={name} aria-labelledby={name ? `notes-${name}` : undefined}>
          {name ? (
            <h2 id={`notes-${name}`} className="border-b pb-2 text-lg font-semibold tracking-tight">
              {name} <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">{notes.length}</span>
            </h2>
          ) : null}
          <NoteLinks notes={notes.slice(0, PREVIEW_COUNT)} />
          {notes.length > PREVIEW_COUNT ? (
            <details className="group/more">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground group-open/more:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <Tr id="notes.more" params={{ n: notes.length - PREVIEW_COUNT }} />
              </summary>
              <NoteLinks notes={notes.slice(PREVIEW_COUNT)} />
            </details>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function NoteLinks({ notes }: { notes: NoteFile[] }) {
  return (
    <ul className="grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
      {notes.map((note) => {
        const description = getNoteBySlug(note.slug)?.meta.description;
        return (
          <li key={note.slug.join("/")} className="border-b border-border/60">
            <Link
              href={noteHref(note.slug)}
              className="group/note block min-h-16 rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block font-medium underline-offset-4 group-hover/note:text-accent-brand group-hover/note:underline">{note.name}</span>
              {description ? <span className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{description}</span> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
