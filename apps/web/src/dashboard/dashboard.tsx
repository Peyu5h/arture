"use client";

import { getTemplate, type Template } from "@arture/templates";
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
import { Plus, Search, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/logo";
import { localDocs } from "@/lib/local-docs";
import type { Format } from "@/lib/presets";
import { AccountMenu } from "./account-menu";
import { ComingRow, StartRow } from "./create-grid";
import { Hero } from "./hero";
import { NewMenu } from "./new-menu";
import { Palette } from "./palette";
import { Recent } from "./recent";
import { Sidebar } from "./sidebar";
import { TemplatesRow } from "./templates";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Dashboard() {
  const router = useRouter();
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<"all" | "starred">("all");
  const [palette, setPalette] = useState(false);
  const [custom, setCustom] = useState(false);
  const [dragging, setDragging] = useState(false);
  useEffect(() => setReady(true), []);

  // landing links open a template straight away; the param is dropped first so it runs once
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("template");
    if (slug === null) return;
    history.replaceState(null, "", location.pathname);
    const t = getTemplate(slug);
    if (t) router.replace(`/app/d/${localDocs.create(t.w, t.h, t.title, t.slug).id}`);
  }, [router]);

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

  const create = (f: Format, title?: string) => {
    if (!f.w || !f.h) return setCustom(true);
    open(f.w, f.h, title ?? `Untitled ${f.label.toLowerCase()}`);
  };
  const open = (w: number, h: number, title: string, template?: string) =>
    router.push(`/app/d/${localDocs.create(w, h, title, template).id}`);
  const use = (t: Template) => open(t.w, t.h, t.title, t.slug);
  const importFiles = (files: FileList | null) => {
    if (!files?.length) return;
    toast("Import is not available yet", {
      description: `${files[0]!.name}${files.length > 1 ? ` and ${files.length - 1} more` : ""}. File import lands with the asset library; start from a format for now.`,
    });
  };

  const importRef = useRef(importFiles);
  importRef.current = importFiles;

  return (
    <div className="relative grid min-h-dvh grid-cols-1 bg-bg text-fg md:grid-cols-[240px_1fr]">
      <Sidebar count={docs.length} filter={filter} onFilter={setFilter} />

      <div className="min-w-0">
        <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-3 border-border border-b bg-bg px-4 lg:px-6">
          <LogoMark className="h-4 shrink-0 md:hidden" />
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
                    importFiles(e.target.files);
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
          <Hero last={docs[0]} ready={ready} onCreate={create} onUse={use} />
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
          <TemplatesRow onUse={use} />
          {docs.length === 0 && (
            <Recent
              docs={docs}
              ready={ready}
              filter={filter}
              onFilter={setFilter}
              onCreate={create}
            />
          )}
          <ComingRow />
        </main>
      </div>

      <Palette open={palette} onOpenChange={setPalette} docs={docs} onCreate={create} />
      <CustomSize
        open={custom}
        onOpenChange={setCustom}
        onCreate={(w, h) => open(w, h, "Untitled design")}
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
