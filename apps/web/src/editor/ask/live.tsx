"use client";

import { memo, useEffect, useLayoutEffect } from "react";
import type { Ctx } from "../commands";
import { type Session, useSession } from "./session";

// holds the connection and hands its state up. it draws nothing, so the panel around it stays as
// it is while this loads; memo, or handing up a change would start it all over
export const Live = memo(function Live({
  host,
  ctx,
  docId,
  take,
  onChange,
}: {
  host: string;
  ctx: Ctx;
  docId: string;
  take: () => string | null;
  onChange: (s: Session) => void;
}) {
  const s = useSession(host, ctx, docId);
  useLayoutEffect(() => onChange(s));
  // what was typed before the line was up goes out as soon as it is
  // biome-ignore lint/correctness/useExhaustiveDependencies: send is made anew on every render
  useEffect(() => {
    const text = s.up && take();
    if (text) s.send(text);
  }, [s.up, take]);
  return null;
});
