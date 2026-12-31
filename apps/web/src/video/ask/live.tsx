"use client";

import { check, outline } from "@arture/ai-client/video";
import { memo, useRef } from "react";
import { useWorkTalk } from "@/components/ask/talk";
import { useHandUp } from "@/editor/ask/hand-up";
import type { LineProps } from "@/editor/ask/link";
import type { Session } from "../session";
import { hostOf, listen } from "./host";
import { perform } from "./perform";
import { VIDEO } from "./words";

export const Live = memo(function Live({ session, ...line }: LineProps & { session: Session }) {
  const known = useRef<ReadonlySet<string>>(new Set());
  const talk = useWorkTalk(line.host, session.id, {
    words: VIDEO,
    perform: (tool, input) => perform(session, tool, input, known.current),
    // the pauses are in it
    async body() {
      await listen(session, 4000);
      const here = hostOf(session);
      known.current = new Set(check(session.tl, here).map((i) => i.key));
      return { kind: "video", doc: outline(session.tl, here) };
    },
  });
  useHandUp(talk, line);
  return null;
});
