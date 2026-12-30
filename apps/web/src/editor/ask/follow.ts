import type { UIMessage } from "ai";
import { useEffect } from "react";
import { localDocs } from "@/lib/local-docs";
import type { Ctx } from "../commands";
import { nameFor } from "./brief";
import { made } from "./focus";

// the selection, the design's name and the view go with what the agent makes
export function useFollow(
  { engine, vp, pageId }: Ctx,
  docId: string,
  { messages, busy, layers }: { messages: UIMessage[]; busy: boolean; layers: string[] },
) {
  // new work is easier to judge without handles on it
  const request = messages
    .findLast((m) => m.role === "user")
    ?.parts.find((p) => p.type === "text")?.text;
  const added = busy ? [...made(messages)].join() : "";
  useEffect(() => {
    const ids = added.split(",").filter((id) => (engine.store.get(id)?.type ?? "page") !== "page");
    const all = engine.store.childIds(pageId).every((id) => ids.includes(id));
    if (ids.length) engine.select([]);
    if (request && all && ids.length > 3) localDocs.name(docId, nameFor(request));
  }, [added, request, engine, pageId, docId]);

  const at = engine.store.absolute(layers.at(-1) ?? "").page?.id;
  useEffect(() => {
    if (at && at !== vp.getState().page) vp.setPage(at);
  }, [at, vp]);
}
