import type { Session } from "../session";
import { ChartsPanel } from "./charts";
import { FunctionsPanel } from "./functions";
import type { Panel } from "./list";

const PARTS = { functions: FunctionsPanel, charts: ChartsPanel };
export function PanelBody({ panel, s }: { panel: Panel; s: Session }) {
  const Part = PARTS[panel];
  return <Part s={s} />;
}
