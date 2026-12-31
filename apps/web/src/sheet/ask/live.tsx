"use client";

import { memo, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useWorkTalk } from "@/components/ask/talk";
import { useHandUp } from "@/editor/ask/hand-up";
import type { LineProps } from "@/editor/ask/link";
import type { Session } from "../session";
import { perform, told } from "./perform";
import { SHEET } from "./words";

const Health = z.object({ kinds: z.array(z.string()).default([]) });
// the agent is deployed apart from this page, and an older one would take a sheet for a design
async function knowsSheets(host: string) {
  const scheme = host.startsWith("localhost") ? "http" : "https";
  const r = await fetch(`${scheme}://${host}/health`);
  return Health.parse(await r.json()).kinds.includes("sheet");
}

type Props = LineProps & { session: Session; onBarred: () => void };
export const Live = memo(function Live({ onBarred, ...line }: Props) {
  const [able, setAble] = useState(false);
  useEffect(() => {
    let gone = false;
    knowsSheets(line.host)
      .catch(() => false)
      .then((yes) => {
        if (gone) return;
        if (yes) setAble(true);
        else onBarred();
      });
    return () => {
      gone = true;
    };
  }, [line.host, onBarred]);
  return able ? <Line {...line} /> : null;
});

function Line({ session, ...line }: LineProps & { session: Session }) {
  const home = useRef(session.sheet.id);
  const talk = useWorkTalk(line.host, session.id, {
    words: SHEET,
    perform: (tool, input) => perform(session, tool, input, home.current),
    async body() {
      home.current = session.sheet.id;
      return { kind: "sheet", doc: told(session) };
    },
  });
  useHandUp(talk, line);
  return null;
}
