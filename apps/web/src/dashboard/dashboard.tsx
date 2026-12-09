"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NumberField,
  toast,
} from "@arture/ui";
import { Plus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { localDocs } from "@/lib/local-docs";
import { FORMATS, type Format } from "@/lib/presets";
import { AccountMenu } from "./account-menu";
import { ComingRow, StartRow } from "./create-grid";
import { Hero } from "./hero";
import { Palette } from "./palette";
import { Recent } from "./recent";
import { Sidebar } from "./sidebar";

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
  const open = (w: number, h: number, title: string) =>
    router.push(`/app/d/${localDocs.create(w, h, title).id}`);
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
      <Sidebar
        count={docs.length}
        filter={filter}
        onFilter={setFilter}
        onSearch={() => setPalette(true)}
      />

      <div className="min-w-0">
        <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-2 border-border border-b bg-bg px-6">
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-sm bg-accent font-bold text-accent-fg text-xs md:hidden"
          >
            A
          </span>
          <p className="font-medium text-sm">Home</p>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" asChild>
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
            <Menu>
              <MenuTrigger asChild>
                <Button variant="primary">
                  <Plus {...icon} /> New
                </Button>
              </MenuTrigger>
              <MenuContent align="end" className="w-56">
                {FORMATS.filter((f) => f.ready).map((f) => (
                  <MenuItem key={f.id} onSelect={() => create(f)}>
                    {f.label}
                    <span className="ml-auto text-fg-subtle text-xs tabular-nums">
                      {f.w ? `${f.w}×${f.h}` : "…"}
                    </span>
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
            <AccountMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-360 px-6 py-6 lg:px-8">
          <Hero last={docs[0]} ready={ready} onCreate={create} />
          {docs.length > 0 && (
            <Recent docs={docs} ready={ready} filter={filter} onFilter={setFilter} />
          )}
          <StartRow onCreate={create} />
          {docs.length === 0 && (
            <Recent docs={docs} ready={ready} filter={filter} onFilter={setFilter} />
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
