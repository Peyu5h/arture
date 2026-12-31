import { LOCAL } from "@arture/sheet";
import dynamic from "next/dynamic";
import { bringBack } from "@/components/history/restore";
import type { Session } from "../session";
import { ChartsPanel } from "./charts";
import { ChoicesPanel } from "./choices";
import { FunctionsPanel } from "./functions";
import { HighlightPanel } from "./highlight";
import type { Panel } from "./list";
import { SummaryPanel } from "./summary";

const HistoryPanel = dynamic(() => import("@/components/history/panel"), { ssr: false });
const Past = ({ s }: { s: Session }) => (
  <HistoryPanel
    id={s.id}
    ydoc={s.ydoc}
    onRestore={(was) => {
      s.editing.drop();
      s.book.edit(() => bringBack(s.ydoc, was, LOCAL));
    }}
  />
);

const PARTS = {
  functions: FunctionsPanel,
  charts: ChartsPanel,
  summary: SummaryPanel,
  highlight: HighlightPanel,
  choices: ChoicesPanel,
  history: Past,
};
export function PanelBody({ panel, s }: { panel: Panel; s: Session }) {
  const Part = PARTS[panel];
  return <Part s={s} />;
}
