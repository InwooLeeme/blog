import type { Metadata } from "next";
import { countNotes, getNotesTree } from "@/lib/notes";
import Tr from "../components/Tr";
import NotesCategoryGrid from "../components/notes/NotesCategoryGrid";

export const metadata: Metadata = {
  title: "알고리즘 노트",
  description: "자주 쓰는 알고리즘 구현 코드 모음",
  alternates: { canonical: "/notes" },
};

export default function NotesIndexPage() {
  const tree = getNotesTree();
  const noteCount = countNotes(tree);

  return (
    <div>
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl"><Tr id="nav.notes" /></h1>
        <p className="mt-2 text-sm text-muted-foreground"><Tr id="notes.intro" params={{ n: noteCount }} /></p>
      </header>
      <NotesCategoryGrid tree={tree} />
    </div>
  );
}
