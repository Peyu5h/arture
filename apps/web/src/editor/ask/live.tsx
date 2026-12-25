"use client";

import { memo, useEffect, useLayoutEffect } from "react";
import type { Ctx } from "../commands";
import type { LineProps } from "./link";
import { type Session, useSession } from "./session";

export function useHandUp(s: Session, { take, onChange }: LineProps) {
  useLayoutEffect(() => onChange(s));
  // what was typed before the line was up goes out as soon as it is
  // biome-ignore lint/correctness/useExhaustiveDependencies: send is made anew on every render
  useEffect(() => {
    const text = s.up && take();
    if (text) s.send(text);
  }, [s.up, take]);
}

// holds the connection and hands its state up. it draws nothing, so the panel around it stays as
// it is while this loads; memo, or handing up a change would start it all over
export const Live = memo(function Live({
  ctx,
  docId,
  ...line
}: LineProps & { ctx: Ctx; docId: string }) {
  useHandUp(useSession(line.host, ctx, docId), line);
  return null;
});
