import { PropsPanel } from "../panel";
import type { PdfSession } from "../session";
import { ContentsPanel } from "./contents";
import { FindPanel } from "./find";
import type { Panel } from "./list";
import { PagesPanel } from "./pages";

export function SidePanel({ s, panel }: { s: PdfSession; panel: Panel }) {
  if (s.empty)
    return <p className="p-3 text-fg-subtle text-xs">Begin with a file or a blank page.</p>;
  if (panel === "pages") return <PagesPanel s={s} />;
  if (panel === "contents") return <ContentsPanel s={s} />;
  if (panel === "find") return <FindPanel s={s} />;
  return <PropsPanel s={s} head={false} />;
}
