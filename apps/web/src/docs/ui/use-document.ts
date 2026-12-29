import { useEffect, useState } from "react";
import { localDocs } from "@/lib/local-docs";
import { type OpenDocument, openDocument } from "../session";

export function useDocument(id: string) {
  const [open, setOpen] = useState<OpenDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    let doc: OpenDocument | undefined;
    setError(null);
    if (!localDocs.get(id)) localDocs.createDoc({ id });
    openDocument(id, abort.signal)
      .then((d) => {
        doc = d;
        setOpen(d);
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      abort.abort();
      setOpen(null);
      doc?.close();
    };
  }, [id]);
  return { open, error };
}
