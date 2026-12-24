import type { Related } from "@arture/assets";
import { useEffect, useState } from "react";
import { relatedTo } from "@/lib/library-search";

// the semantic answer for what is typed. pending until it is known for exactly this query
export function useRelated(q: string) {
  const [answer, setAnswer] = useState<{ q: string; related: Related | undefined }>();
  const asks = q.length > 2;
  useEffect(() => {
    if (!asks) return;
    let live = true;
    const t = setTimeout(async () => {
      const related = await relatedTo(q);
      if (live) setAnswer({ q, related });
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, asks]);
  const known = asks && answer?.q === q;
  return { related: known ? answer.related : undefined, pending: asks && !known };
}
