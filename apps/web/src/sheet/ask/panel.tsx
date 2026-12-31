"use client";

import { rectName } from "@arture/sheet";
import { Grid2x2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { AskChat, type Instant } from "@/components/ask/chat";
import type { Steps } from "@/components/ask/rewind";
import { MessageBox } from "@/editor/ask/message-box";
import { phraseBook } from "@/editor/ask/phrases";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { AskEmpty, nextIdeas } from "./ideas";
import { SHEET } from "./words";

const Live = dynamic(() => import("./live").then((m) => m.Live), { ssr: false });
const phrases = phraseBook(
  [
    { id: "undo", label: "Undo" },
    { id: "redo", label: "Redo" },
  ],
  { "undo that": "undo", "go back": "undo" },
);

function stepsOf(s: Session): Steps {
  const { history } = s.book;
  const top = () => history.undoStack.at(-1) ?? null;
  const canRestore = (mark: unknown) =>
    top() !== mark && (mark === null || (history.undoStack as unknown[]).includes(mark));
  return {
    mark: top,
    canRestore,
    restore(mark) {
      while (canRestore(mark)) s.undo();
    },
  };
}

export function AskPanel({
  s,
  focus,
  onClose,
}: {
  s: Session;
  focus: number;
  onClose: () => void;
}) {
  useSteps(s);
  const steps = useMemo(() => stepsOf(s), [s]);
  const [barred, setBarred] = useState(false);
  const onBarred = useCallback(() => setBarred(true), []);
  const instant = (text: string): Instant | null => {
    const cmd = phrases(text);
    if (!cmd) return null;
    const { history } = s.book;
    const [can, run] =
      cmd.id === "undo" ? [history.canUndo(), s.undo] : [history.canRedo(), s.redo];
    return can ? { reply: cmd.label, run: run.bind(s) } : { reply: `Nothing to ${cmd.id}` };
  };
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
      <AskChat
        focus={focus}
        onClose={onClose}
        work={{
          id: s.id,
          what: "sheet",
          words: SHEET,
          working: "Writing in the sheet",
          steps,
          live: (line) => <Live {...line} session={s} onBarred={onBarred} />,
          instant,
          empty: (send) => <AskEmpty s={s} onPick={send} />,
          ideas: () => nextIdeas(s),
          barred: barred
            ? {
                title: "Arture cannot work on sheets here yet",
                text: "The assistant on this server is older than this page. Everything else works.",
              }
            : undefined,
          box: (box) => (
            <MessageBox
              {...box}
              placeholder={chosen ? "Ask about the chosen cells" : "Describe a table or a change"}
              chip={{
                icon: <Grid2x2 size={13} strokeWidth={1.5} className="shrink-0" />,
                label: chosen ?? "Whole sheet",
                title: chosen ? `Arture works on ${chosen}` : "Arture works on the whole sheet",
                onClear: chosen ? () => s.go(s.sel.at) : undefined,
              }}
            />
          ),
        }}
      />
    </aside>
  );
}
