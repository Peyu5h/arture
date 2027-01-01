"use client";

import type { Kind } from "@arture/templates/starters";
import { Starters } from "@arture/ui/agent";
import type { LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { MessageBox, type MessageBoxProps } from "@/editor/ask/message-box";
import { phraseBook } from "@/editor/ask/phrases";
import type { Words } from "@/editor/ask/run";
import { AskChat, type Instant } from "./chat";
import type { FileSteps } from "./history";

const Live = dynamic(() => import("./live").then((m) => m.Live), { ssr: false });
const phrases = phraseBook(
  [
    { id: "undo", label: "Undo" },
    { id: "redo", label: "Redo" },
  ],
  { "undo that": "undo", "go back": "undo" },
);

export type Idea = { title: string; note: string; Icon: LucideIcon; prompt: string };
// a file somebody talks to the agent about, whatever editor it is open in
export interface FileWork {
  id: string;
  // as the agent knows it, and as people call it
  kind: Kind;
  what: string;
  words: Words;
  // while it is being changed
  working: string;
  steps: FileSteps;
  // what is in it now, in plain text
  told: () => string | Promise<string>;
  // runs a tool of the agent on it. said is what the person wrote so far
  perform: (tool: string, input: unknown, said: string) => unknown;
  // does what one of its buttons does
  act: (input: unknown) => unknown;
  // puts a file of the library into this one while it is empty, by its id
  fill: (id: string) => Promise<boolean>;
  // before the first request
  greeting: string;
  sub: string;
  starters: readonly Idea[];
  // and after one, most useful first
  ideas: () => { label: string; prompt: string }[];
  placeholder: string;
  chip: MessageBoxProps["chip"];
}

export function AskFile({
  work,
  focus,
  onClose,
}: {
  work: FileWork;
  focus: number;
  onClose: () => void;
}) {
  const { steps, what } = work;
  const [barred, setBarred] = useState(false);
  const onBarred = useCallback(() => setBarred(true), []);
  const instant = (text: string): Instant | null => {
    const cmd = phrases(text);
    if (!cmd) return null;
    const [can, run] =
      cmd.id === "undo" ? [steps.canUndo, steps.undo] : [steps.canRedo, steps.redo];
    return can() ? { reply: cmd.label, run } : { reply: `Nothing to ${cmd.id}` };
  };
  return (
    <AskChat
      focus={focus}
      onClose={onClose}
      work={{
        ...work,
        instant,
        live: (line) => <Live {...line} work={work} onBarred={onBarred} />,
        empty: (send) => (
          <Starters
            greeting={work.greeting}
            sub={work.sub}
            starters={work.starters.map(({ title, note, Icon, prompt }) => ({
              title,
              note,
              icon: <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />,
              onPick: () => send(prompt),
            }))}
          />
        ),
        box: (box) => <MessageBox {...box} placeholder={work.placeholder} chip={work.chip} />,
        barred: barred
          ? {
              title: `Arture cannot work on a ${what} here yet`,
              text: "The assistant on this server is older than this page. Everything else works.",
            }
          : undefined,
      }}
    />
  );
}
