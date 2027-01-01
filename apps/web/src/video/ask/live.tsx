"use client";

import { check, outline } from "@arture/ai-client/video";
import { memo, useRef } from "react";
import { useWorkTalk } from "@/components/ask/talk";
import { useHandUp } from "@/editor/ask/hand-up";
import type { LineProps } from "@/editor/ask/link";
import { runNamed } from "@/lib/command";
import { COMMANDS, type Ctx } from "../commands";
import { hostOf, listen } from "./host";
import { perform } from "./perform";
import { VIDEO } from "./words";

export const Live = memo(function Live({ ctx, ...line }: LineProps & { ctx: Ctx }) {
  const { session } = ctx;
  const now = useRef(ctx);
  now.current = ctx;
  const known = useRef<ReadonlySet<string>>(new Set());
  const talk = useWorkTalk(line.host, session.id, {
    words: VIDEO,
    perform: (tool, input) =>
      tool === "do_action"
        ? runNamed(now.current, COMMANDS, input, (on) => {
            if (!session.tl.store.clip(on)) return `there is no clip "${on}"`;
            session.tl.select([on]);
          })
        : perform(session, tool, input, known.current),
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
