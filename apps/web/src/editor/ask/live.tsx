"use client";

import { memo } from "react";
import type { Ctx } from "../commands";
import { useHandUp } from "./hand-up";
import type { LineProps } from "./link";
import { useSession } from "./session";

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
