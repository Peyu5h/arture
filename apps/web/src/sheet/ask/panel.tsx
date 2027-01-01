import { rectName } from "@arture/sheet";
import { Grid2x2 } from "lucide-react";
import { useMemo, useRef } from "react";
import { AskFile } from "@/components/ask/file";
import { stepsOf } from "@/components/ask/history";
import { runNamed } from "@/lib/command";
import { addReady, goTo } from "../actions";
import { COMMANDS, type Desk } from "../commands";
import { useSteps } from "../use-session";
import { nextIdeas, opening } from "./ideas";
import { perform, told } from "./perform";
import { SHEET } from "./words";

export default function AskPanel({
  desk,
  focus,
  onClose,
}: {
  desk: Desk;
  focus: number;
  onClose: () => void;
}) {
  const { s } = desk;
  useSteps(s);
  // a step of the session, which also drops what is being typed
  const steps = useMemo(
    () => ({ ...stepsOf(s.book.history), undo: () => s.undo(), redo: () => s.redo() }),
    [s],
  );
  // the sheet that was open when something was asked is the one that is meant
  const home = useRef(s.sheet.id);
  const { area } = s;
  const chosen = area.r0 !== area.r1 || area.c0 !== area.c1 ? rectName(area) : null;
  return (
    <aside
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") s.focus();
      }}
    >
      <AskFile
        focus={focus}
        onClose={onClose}
        work={{
          id: s.id,
          kind: "sheet",
          what: "sheet",
          words: SHEET,
          working: "Writing in the sheet",
          steps,
          told() {
            home.current = s.sheet.id;
            return told(s);
          },
          perform: (tool, input) => perform(s, tool, input, home.current),
          fill: (what) => addReady(s, what),
          act: (q) =>
            runNamed(desk, COMMANDS, q, (on) =>
              goTo(s, on) ? undefined : `"${on}" names no cells of this file`,
            ),
          ...opening(s),
          ideas: () => nextIdeas(s),
          placeholder: chosen ? "Ask about the chosen cells" : "Describe a table or a change",
          chip: {
            icon: <Grid2x2 size={13} strokeWidth={1.5} className="shrink-0" />,
            label: chosen ?? "Whole sheet",
            title: chosen ? `Arture works on ${chosen}` : "Arture works on the whole sheet",
            onClear: chosen ? () => s.go(s.sel.at) : undefined,
          },
        }}
      />
    </aside>
  );
}
