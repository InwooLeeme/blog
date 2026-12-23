import Link from "next/link";
import { noteHref, type NoteItem } from "@/lib/notes";
import Tr from "./Tr";

export default function RelatedNotes({ notes }: { notes: NoteItem[] }) {
    if (notes.length === 0) return null;

    return (
        <section className="mt-12" aria-labelledby="related-notes-title">
            <h2 id="related-notes-title" className="mb-2 text-sm font-bold tracking-tight"><Tr id="post.relatedNotes" /></h2>
            <ul className="divide-y border-y">
                {notes.map((note) => (
                    <li key={note.slug.join("/")}>
                        <Link
                            href={noteHref(note.slug)}
                            className="group flex min-h-11 items-center gap-2 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <span className="shrink-0 font-semibold group-hover:underline group-hover:underline-offset-4">
                                {note.meta.title ?? note.slug.at(-1)}
                            </span>
                            {note.meta.description ? (
                                <span className="min-w-0 truncate text-xs text-muted-foreground">{note.meta.description}</span>
                            ) : null}
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
