import { cn } from "@arture/ui";
import { useEffect, useRef, useState } from "react";
import { onScreen } from "@/editor/stack";
import type { PageNode, PdfSession } from "../session";
import { useSession } from "../use-session";
import { Entry } from "./entry";
import type { Field } from "./fields";
import { PageLinks } from "./links";

// the fields of the pages in view, as real inputs over them
export function FormLayer({ s }: { s: PdfSession }) {
  useSession(s);
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState("");
  const { vp } = s;

  useEffect(() => {
    if (!vp) return;
    const { canvas } = vp;
    return vp.onPaint(() => {
      const { x, y, zoom } = vp.view;
      const { slots } = vp.stack();
      const seen = slots.filter((slot) =>
        onScreen(slot, vp.view, canvas.clientWidth, canvas.clientHeight),
      );
      setNear(seen.map((slot) => slot.id).join(" "));
      for (const el of host.current?.children ?? []) {
        const at = seen.find((slot) => slot.id === (el as HTMLElement).dataset.page);
        if (at)
          (el as HTMLElement).style.transform =
            `translate(${(at.x - x) * zoom}px, ${(at.y - y) * zoom}px) scale(${zoom})`;
      }
    });
  }, [vp]);

  // the canvas moves the pages, also with the pointer over a field
  useEffect(() => {
    if (!vp || !host.current) return;
    return vp.scrollFrom(host.current);
  }, [vp]);

  const pages = near.split(" ").flatMap((id) => s.pages.find((p) => p.id === id && p.source) ?? []);
  return (
    <div
      ref={host}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        s.tool === "select" && "[&_[data-field]]:pointer-events-auto",
      )}
    >
      {pages.map((p) => (
        <PageFields key={p.id} s={s} page={p} />
      ))}
    </div>
  );
}

function PageFields({ s, page }: { s: PdfSession; page: PageNode }) {
  const [fields, setFields] = useState<Field[]>([]);
  const { file, page: n, turn } = page.source!;
  useEffect(() => {
    let off = false;
    s.forms.on({ file, page: n, turn, gone: [], strings: 0 }).then(
      (all) => {
        if (off) return;
        setFields(all);
        s.vp?.invalidate();
      },
      // the page itself says when it cannot be read
      () => undefined,
    );
    return () => {
      off = true;
    };
  }, [s, file, n, turn]);
  return (
    <div data-page={page.id} className="absolute top-0 left-0 origin-top-left">
      <PageLinks s={s} page={page} />
      {fields.map((f) => (
        <Entry key={f.id} s={s} page={page} field={f} />
      ))}
    </div>
  );
}
