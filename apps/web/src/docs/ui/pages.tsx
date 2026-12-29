import { cn } from "@arture/ui";
import { ChevronRight, FileText, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type DragEvent, useEffect, useState, useSyncExternalStore } from "react";
import { type Branch, canHold, pathTo, treeOf } from "@/lib/doc-tree";
import { docHref, localDocs } from "@/lib/local-docs";
import { chip, ic } from "./use-editor";

const TYPE = "application/x-arture-page";
const quiet =
  "opacity-0 focus-visible:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100";

// every document on this device, each under the one it is kept in
export default function Pages({ id, onClose }: { id: string; onClose: () => void }) {
  const router = useRouter();
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [over, setOver] = useState<string | null>(null);
  const path = pathTo(docs, id).map((d) => d.id);
  // on a phone it lies over the page
  const leave = () => window.innerWidth < 768 && onClose();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && window.innerWidth < 768 && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [onClose]);

  const add = (parent?: string) => {
    if (parent) setOpen({ ...open, [parent]: true });
    router.push(docHref(localDocs.createDoc({ parent })));
    leave();
  };
  // dropped on a page it goes in under that one, dropped on the heading it stands on its own
  const drop = (parent: string) => ({
    "data-over": over === parent || undefined,
    onDragOver: (e: DragEvent) => {
      if (!e.dataTransfer.types.includes(TYPE)) return;
      e.preventDefault();
      setOver(parent);
    },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => {
      const moved = e.dataTransfer.getData(TYPE);
      setOver(null);
      if (!moved || (parent && !canHold(docs, parent, moved))) return;
      e.preventDefault();
      localDocs.move(moved, parent || undefined);
      if (parent) setOpen({ ...open, [parent]: true });
    },
  });

  const branch = ({ doc, pages }: Branch, depth: number) => {
    const shown = open[doc.id] ?? (doc.id === id || path.includes(doc.id));
    return (
      <li key={doc.id}>
        <div
          {...drop(doc.id)}
          style={{ paddingLeft: depth * 12 }}
          className={cn(
            "group/row flex h-8 items-center rounded-sm pr-0.5 hover:bg-surface-hover data-over:bg-surface-selected",
            doc.id === id && "bg-surface-active",
          )}
        >
          <button
            type="button"
            aria-label={`${shown ? "Hide" : "Show"} the pages in ${doc.title}`}
            aria-expanded={shown}
            disabled={!pages.length}
            onClick={() => setOpen({ ...open, [doc.id]: !shown })}
            className={cn(chip, "size-6 disabled:invisible")}
          >
            <ChevronRight
              {...ic}
              className={cn("transition-[rotate] duration-(--duration-fast)", shown && "rotate-90")}
            />
          </button>
          <Link
            href={docHref(doc)}
            aria-current={doc.id === id ? "page" : undefined}
            draggable
            onDragStart={(e) => e.dataTransfer.setData(TYPE, doc.id)}
            onClick={leave}
            className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <FileText {...ic} className="shrink-0 text-fg-muted" />
            <span className="truncate">{doc.title}</span>
          </Link>
          <button
            type="button"
            aria-label={`Add a page in ${doc.title}`}
            onClick={() => add(doc.id)}
            className={cn(chip, "size-6", quiet)}
          >
            <Plus {...ic} />
          </button>
        </div>
        {shown && pages.length > 0 && <ul>{pages.map((p) => branch(p, depth + 1))}</ul>}
      </li>
    );
  };
  return (
    <>
      <button
        type="button"
        aria-label="Close pages"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-(--z-dialog) bg-overlay md:hidden"
      />
      <nav
        aria-label="Pages"
        data-chrome
        className="doc-pages flex shrink-0 flex-col border-border border-r bg-bg-subtle max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-(--z-dialog)"
      >
        <div
          {...drop("")}
          className="flex h-10 shrink-0 items-center gap-0.5 pr-1.5 pl-3 data-over:bg-surface-selected"
        >
          <h2 className="mr-auto text-fg-muted text-xs">Pages</h2>
          <button type="button" aria-label="New page" onClick={() => add()} className={chip}>
            <Plus {...ic} />
          </button>
          <button
            type="button"
            aria-label="Close pages"
            onClick={onClose}
            className={`${chip} md:hidden`}
          >
            <X {...ic} />
          </button>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-4">
          {treeOf(docs).map((b) => branch(b, 0))}
        </ul>
      </nav>
    </>
  );
}
