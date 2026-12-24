import { getNotesTree } from "@/lib/notes";
import NotesTreeSidebar from "@/app/components/notes/NotesTreeSidebar";

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  const tree = getNotesTree();
  return (
    <div className="w-full max-w-6xl mx-auto mt-6 px-4 md:px-6 lg:px-8">
      <div className="lg:flex lg:gap-8">
        <NotesTreeSidebar tree={tree} />
        {/* 제목이 세그먼트 맨 위에 붙어 있으면, 전환 애니메이션의 12px 때문에 Next가 헤더에 가린 제목을 보인다고 판단한다. 보이는 위치는 그대로다. */}
        <div className="-mt-3 min-w-0 flex-1 *:pt-3">{children}</div>
      </div>
    </div>
  );
}
