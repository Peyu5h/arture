"use client";

import { memo, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useHandUp } from "@/editor/ask/hand-up";
import type { LineProps } from "@/editor/ask/link";
import { templateFor } from "../library/for-model";
import type { FileWork } from "./file";
import { useWorkTalk } from "./talk";

const Health = z.object({ kinds: z.array(z.string()).default([]) });
// the agent is deployed apart from this page, and an older one would take the file for a design
async function knows(host: string, kind: string) {
  const scheme = host.startsWith("localhost") ? "http" : "https";
  const r = await fetch(`${scheme}://${host}/health`);
  return Health.parse(await r.json()).kinds.includes(kind);
}

type Props = LineProps & { work: FileWork; onBarred: () => void };
export const Live = memo(function Live({ onBarred, ...line }: Props) {
  const { host, work } = line;
  const [able, setAble] = useState(false);
  useEffect(() => {
    let gone = false;
    knows(host, work.kind)
      .catch(() => false)
      .then((yes) => {
        if (gone) return;
        if (yes) setAble(true);
        else onBarred();
      });
    return () => {
      gone = true;
    };
  }, [host, work.kind, onBarred]);
  return able ? <Line {...line} /> : null;
});

function Line({ work, ...line }: LineProps & { work: FileWork }) {
  const now = useRef(work);
  now.current = work;
  const talk = useWorkTalk(line.host, work.id, {
    words: work.words,
    perform(tool, input, said) {
      const { kind, act, fill, perform } = now.current;
      if (tool === "do_action") return act(input);
      return tool === "template" ? templateFor(kind, input, fill) : perform(tool, input, said);
    },
    body: async () => ({ kind: now.current.kind, doc: await now.current.told() }),
  });
  useHandUp(talk, line);
  return null;
}
