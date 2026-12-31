"use client";

import dynamic from "next/dynamic";
import { AskChat, type Instant } from "@/components/ask/chat";
import { phraseBook } from "@/editor/ask/phrases";
import { COMMANDS, type Ctx } from "../commands";
import { useSession } from "../use-session";
import { Box } from "./box";
import { AskEmpty, nextIdeas } from "./ideas";
import { VIDEO } from "./words";

const Live = dynamic(() => import("./live").then((m) => m.Live), { ssr: false });
// "cut" alone may mean the scissors or the clipboard
const phrases = phraseBook(
  COMMANDS.filter((c) => c.id !== "cut"),
  {
    remove: "delete",
    "undo that": "undo",
    "go back": "undo",
    "split here": "split",
    "cut here": "split",
    pause: "play",
    "fit to screen": "zoom-fit",
  },
);

export function Chat({ ctx, ...rest }: { ctx: Ctx; focus: number; onClose: () => void }) {
  const { session } = ctx;
  const { tl } = session;
  useSession(session);
  const instant = (text: string): Instant | null => {
    const cmd = phrases(text);
    if (!cmd) return null;
    if (!(cmd.when?.(ctx) ?? true)) return { reply: "Select a clip first" };
    return { reply: cmd.label.replace("…", ""), run: () => cmd.run(ctx) };
  };
  return (
    <AskChat
      {...rest}
      work={{
        id: session.id,
        what: "video",
        words: VIDEO,
        working: "Editing the timeline",
        steps: tl.history,
        live: (line) => <Live {...line} session={session} />,
        instant,
        empty: (send) => <AskEmpty tl={tl} onPick={send} />,
        ideas: () => nextIdeas(tl),
        box: (box) => <Box session={session} {...box} />,
      }}
    />
  );
}
