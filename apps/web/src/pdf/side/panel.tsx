import { LOCAL } from "@arture/engine";
import dynamic from "next/dynamic";
import { bringBack } from "@/components/history/restore";
import { PropsPanel } from "../panel";
import type { PdfSession } from "../session";
import { ContentsPanel } from "./contents";
import { FindPanel } from "./find";
import type { Panel } from "./list";
import { NotesPanel } from "./notes";
import { PagesPanel } from "./pages";

const HistoryPanel = dynamic(() => import("@/components/history/panel"), { ssr: false });

export function SidePanel({ s, panel }: { s: PdfSession; panel: Panel }) {
  if (s.empty)
    return <p className="p-3 text-fg-subtle text-xs">Begin with a file or a blank page.</p>;
  if (panel === "pages") return <PagesPanel s={s} />;
  if (panel === "contents") return <ContentsPanel s={s} />;
  if (panel === "notes") return <NotesPanel s={s} />;
  if (panel === "history")
    return (
      <HistoryPanel
        id={s.id}
        ydoc={s.engine.ydoc}
        onRestore={(was) => bringBack(s.engine.ydoc, was, LOCAL)}
      />
    );
  if (panel === "find") return <FindPanel s={s} />;
  return <PropsPanel s={s} head={false} />;
}
