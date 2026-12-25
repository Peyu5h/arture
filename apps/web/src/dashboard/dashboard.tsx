"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Kbd,
  NumberField,
  toast,
} from "@arture/ui";
import { Menu, Plus, Search, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Card } from "@/components/cards";
import { LogoMark } from "@/components/logo";
import { leaveAsk } from "@/lib/first-ask";
import { docHref, localDocs, UNTITLED } from "@/lib/local-docs";
import type { Format } from "@/lib/presets";
import { handOver, isFootage, isWriting } from "@/video/handoff";
import { AccountMenu } from "./account-menu";
import { ComingRow, StartRow } from "./create-grid";
import { Hero } from "./hero";
import { NewMenu } from "./new-menu";
import { Palette } from "./palette";
import { Recent } from "./recent";
import { Sidebar } from "./sidebar";
import { type Filters, TemplatesRow } from "./templates";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Dashboard({
  cards,
  filters,
  featured,
}: {
  cards: Card[];
  filters: Filters;
  featured: Card;
}) {
  const router = useRouter();
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<"all" | "starred">("all");
  const [palette, setPalette] = useState(false);
  const [custom, setCustom] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [nav, setNav] = useState(false);
  const closeNav = useCallback(() => setNav(false), []);
  useEffect(() => setReady(true), []);

  // links to a template open it straight away; the param is dropped first so it runs once.
  // a link from outside does so before the page is drawn (open-template.ts)
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("template");
    if (slug === null) return;
    history.replaceState(null, "", location.pathname);
    const t = cards.find((c) => c.slug === slug);
    if (t) router.replace(`/app/d/${localDocs.create(t.w, t.h, t.title, t.slug).id}`);
  }, [router, cards]);

  useEffect(() => {
    const files = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const over = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    const leave = (e: DragEvent) => e.relatedTarget === null && setDragging(false);
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      setDragging(false);
      importRef.current(e.dataTransfer?.files ?? null);
    };
    addEventListener("dragover", over);
    addEventListener("dragleave", leave);
    addEventListener("drop", drop);
    return () => {
      removeEventListener("dragover", over);
      removeEventListener("dragleave", leave);
      removeEventListener("drop", drop);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const create = (f: Format) => {
    if (f.id === "video") return router.push(docHref(localDocs.createVideo()));
    if (f.id === "doc") return router.push(docHref(localDocs.createDoc()));
    if (!f.w || !f.h) return setCustom(true);
    open(f.w, f.h, `Untitled ${f.label.toLowerCase()}`);
  };
  // arture names it once it knows what it made
  const ask = (w: number, h: number, text: string) => {
    const doc = localDocs.create(w, h);
    leaveAsk(doc.id, text);
    router.push(docHref(doc));
  };
  const open = (w: number, h: number, title: string, template?: string) =>
    router.push(`/app/d/${localDocs.create(w, h, title, template).id}`);
  const use = (t: Card) => open(t.w, t.h, t.title, t.slug);
  // images become a design with one page per image, with footage they become a video, and a word
  // or markdown file becomes a document; other kinds are named honestly
  const importFiles = async (list: FileList | null) => {
    const files = [...(list ?? [])];
    if (!files.length) return;
    const { isImageFile, storeFile } = await import("@/lib/store-file");
    if (files.some(isFootage)) {
      const doc = localDocs.createVideo({
        title: files.find(isFootage)!.name.replace(/\.\w+$/, "") || "Untitled video",
      });
      handOver(
        doc.id,
        files.filter((f) => isFootage(f) || isImageFile(f)),
      );
      return router.push(docHref(doc));
    }
    const writing = files.find(isWriting);
    if (writing) {
      const doc = localDocs.createDoc({ title: writing.name.replace(/\.\w+$/, "") });
      handOver(doc.id, [writing]);
      return router.push(docHref(doc));
    }
    const pictures = files.filter(isImageFile);
    const rest = files.filter((f) => !isImageFile(f));
    if (rest.length)
      toast(`${kindOf(rest[0]!)} import is coming later`, {
        description: "For now you can import PNG, JPG, WebP, GIF and AVIF images.",
      });
    const stored = (await Promise.all(pictures.map(storeFile))).flatMap((r) => {
      if (typeof r !== "string") return [r];
      toast("Could not import file", { description: r });
      return [];
    });
    const first = stored[0];
    if (!first) return;
    const title = pictures[0]!.name.replace(/\.\w+$/, "") || "Imported image";
    const images = stored.map((f) => ({ sha: f.sha, w: f.width, h: f.height }));
    const doc = localDocs.create(first.width, first.height, title, undefined, images);
    router.push(`/app/d/${doc.id}`);
  };

  const importRef = useRef((files: FileList | null) => void importFiles(files));
  importRef.current = (files) => void importFiles(files);

  return (
    <div className="relative grid min-h-dvh grid-cols-1 bg-bg text-fg md:grid-cols-[240px_1fr]">
      <Sidebar
        count={docs.length}
        filter={filter}
        onFilter={setFilter}
        open={nav}
        onClose={closeNav}
      />

      <div className="min-w-0">
        <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-3 border-border border-b bg-bg px-4 lg:px-6">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={nav}
            aria-controls="workspace-nav"
            onClick={() => setNav(true)}
            className="-ml-1.5 grid size-8 shrink-0 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring md:hidden"
          >
            <Menu {...icon} />
          </button>
          <LogoMark className="h-4 shrink-0 max-sm:hidden md:hidden" />
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="flex h-8 w-full max-w-md items-center gap-2 rounded-md border border-border bg-bg-subtle px-2.5 text-fg-subtle text-sm transition-colors duration-(--duration-fast) hover:border-border-strong hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring md:mx-auto"
          >
            <Search {...icon} />
            <span className="truncate">Search designs and actions</span>
            <Kbd className="ml-auto hidden sm:inline-flex">⌘K</Kbd>
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            <Button variant="ghost" asChild className="hidden sm:inline-flex">
              <label>
                <Upload {...icon} /> Import
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    void importFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </Button>
            <NewMenu onCreate={create}>
              <Button variant="primary">
                <Plus {...icon} /> New
              </Button>
            </NewMenu>
            <AccountMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-360 px-6 pt-8 pb-16 lg:px-8">
          <Hero
            last={docs[0]}
            ready={ready}
            featured={featured}
            onCreate={create}
            onAsk={ask}
            onUse={use}
          />
          {docs.length > 0 && (
            <Recent
              docs={docs}
              ready={ready}
              filter={filter}
              onFilter={setFilter}
              onCreate={create}
            />
          )}
          <StartRow onCreate={create} />
          <TemplatesRow cards={cards} filters={filters} onUse={use} />
          <ComingRow />
        </main>
      </div>

      <Palette open={palette} onOpenChange={setPalette} docs={docs} onCreate={create} />
      <CustomSize
        open={custom}
        onOpenChange={setCustom}
        onCreate={(w, h) => open(w, h, UNTITLED)}
      />

      {dragging && (
        <div className="pointer-events-none fixed inset-2 z-(--z-dialog) grid place-items-center rounded-lg border-2 border-ring border-dashed bg-bg/80">
          <p className="font-medium text-sm">Drop files to import</p>
        </div>
      )}
    </div>
  );
}

function CustomSize({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreate: (w: number, h: number) => void;
}) {
  const [w, setW] = useState(1200);
  const [h, setH] = useState(800);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Custom size" description="Width and height in pixels, from 16 to 8000.">
        <div className="grid grid-cols-2 gap-2 rounded-md border border-border p-1">
          <NumberField label="W" value={w} min={16} onCommit={(v) => setW(Math.min(8000, v))} />
          <NumberField label="H" value={h} min={16} onCommit={(v) => setH(Math.min(8000, v))} />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Cancel</Button>
          </DialogClose>
          <Button variant="primary" onClick={() => onCreate(w, h)}>
            Create design
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const KINDS: [RegExp, string][] = [
  [/\.pdf$/i, "PDF"],
  [/\.pptx?$/i, "PowerPoint"],
  [/\.doc$/i, "Old Word (.doc)"],
  [/\.xlsx?$|\.csv$/i, "Spreadsheet"],
  [/\.svg$/i, "SVG"],
];
const kindOf = (f: File) => KINDS.find(([re]) => re.test(f.name))?.[1] ?? "This file type's";
