import { X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { chip, ic, useLift } from "../ui/use-editor";

// the same cards where there is no margin: from below on a phone, in the corner on a tablet
export function Sheet({
  title,
  head,
  onClose,
  children,
}: {
  title: string;
  head?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLElement>(null);
  const lift = useLift();
  useEffect(() => {
    const before = document.activeElement;
    const el = box.current;
    if (!el?.contains(before)) el?.focus({ preventScroll: true });
    return () => {
      // back to where the person was, unless they have gone on somewhere else
      if (document.activeElement === document.body && before instanceof HTMLElement)
        before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
      style={{ "--lift": `${lift}px` } as React.CSSProperties}
      className="doc-notes fixed z-(--z-panel) flex flex-col rounded-lg border border-border bg-surface shadow-md outline-none"
    >
      <header className="flex h-10 shrink-0 items-center gap-2 border-border border-b pr-1.5 pl-3">
        <h2 className="flex-1 font-medium text-sm">{title}</h2>
        {head}
        <button type="button" aria-label="Close comments" onClick={onClose} className={chip}>
          <X {...ic} />
        </button>
      </header>
      <div className="space-y-2 overflow-y-auto overscroll-contain p-2">{children}</div>
    </section>
  );
}
