import { isOurs, type PieceBrief } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";
import { startFor } from "@arture/templates/start";
import { useRef, useState } from "react";
import { localDocs } from "@/lib/local-docs";
import { nameFor } from "../brief";
import type { Request } from "../link";
import type { Session } from "../session";
import { layStart } from "./start";

// a request for an occasion we have a finished design for begins from it
export function useStart(engine: Engine, docId: string, send: Session["send"]) {
  // the line may come up while the design is laid
  const say = useRef(send);
  say.current = send;
  const [laying, setLaying] = useState<Request | null>(null);
  return {
    // the request whose design is appearing on the page
    laying,
    // a style or a size of their own choice is drawn from nothing
    find(pageId: string, text: string, piece?: PieceBrief) {
      const page = engine.store.get(pageId);
      if (piece?.look || !page || !isOurs(page)) return undefined;
      return startFor([text, ...Object.values(piece?.facts ?? {})].join(". "));
    },
    async lay(slug: string, { text, piece }: Request, page: string) {
      setLaying({ text, piece });
      const start = await layStart(engine, page, slug).catch(() => undefined);
      if (start) localDocs.name(docId, nameFor(text));
      say.current(text, piece, start);
      setLaying(null);
    },
  };
}
