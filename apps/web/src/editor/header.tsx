"use client";

import type { Engine } from "@arture/engine";
import { Button, cn, Tooltip } from "@arture/ui";
import {
  ChevronLeft,
  Command as CommandIcon,
  Download,
  PanelRight,
  Redo2,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { InlineScript } from "@/components/inline-script";
import { ModeSwitch } from "@/components/theme-switch";
import { localDocs, UNTITLED } from "@/lib/local-docs";
import { ExportMenu } from "./export/panel";
import { FileMenu, TITLE_ID } from "./file-menu";
import { PresentButton } from "./present/button";
import { titleScript } from "./start";
import { iconBtn, Tools, Zoom } from "./toolbar";
import type { UiState, Viewport } from "./viewport";

const icon = { size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true };

export function EditorHeader({
  docId,
  ready,
  vp,
  ui,
  engine,
  pageId,
  canExport,
  settings,
  onSettings,
  onPalette,
  exporting,
  onExporting,
}: {
  docId: string;
  ready: boolean;
  vp: Viewport | null;
  ui: UiState;
  engine: Engine | undefined;
  pageId: string;
  canExport: boolean;
  settings: boolean;
  onSettings: () => void;
  onPalette: () => void;
  exporting: boolean;
  onExporting: (open: boolean) => void;
}) {
  return (
    <header className="grid h-12 shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-border border-b bg-surface px-2 md:grid-cols-[1fr_auto_1fr]">
      <div className="flex min-w-0 items-center gap-1">
        <Tooltip label="All designs">
          <Button asChild variant="ghost" size="icon" aria-label="All designs">
            <Link href="/app">
              <ChevronLeft {...icon} />
            </Link>
          </Button>
        </Tooltip>
        <FileMenu
          docId={docId}
          canExport={canExport}
          onExport={() => onExporting(true)}
          onPalette={onPalette}
        />
        <TitleField docId={docId} />
        <span
          title={ready ? "Saved on this device" : "Opening"}
          className="flex shrink-0 items-center gap-1.5 text-fg-subtle text-xs"
        >
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", ready ? "bg-success" : "bg-fg-subtle")}
          />
          <span className="max-xl:sr-only">{ready ? "Saved on this device" : "Opening"}</span>
        </span>
      </div>
      <div className="max-md:hidden">{vp && <Tools vp={vp} ui={ui} />}</div>
      <div className="flex items-center justify-end gap-1">
        {vp && (
          <div className="max-lg:hidden">
            <Zoom vp={vp} ui={ui} />
          </div>
        )}
        <span className="mx-1 h-5 w-px bg-border max-lg:hidden" />
        <Tooltip label="Actions" keys="Mod K">
          <button
            type="button"
            aria-label="Search actions"
            onClick={onPalette}
            className={cn(iconBtn, "max-lg:hidden")}
          >
            <CommandIcon {...icon} />
          </button>
        </Tooltip>
        <Tooltip label="Undo" keys="Mod Z">
          <button
            type="button"
            aria-label="Undo"
            data-anim="undo"
            disabled={!engine?.history.canUndo}
            onClick={() => engine?.history.undo()}
            className={cn(iconBtn, "anim")}
          >
            <Undo2 {...icon} />
          </button>
        </Tooltip>
        <Tooltip label="Redo" keys="Mod Shift Z">
          <button
            type="button"
            aria-label="Redo"
            data-anim="redo"
            disabled={!engine?.history.canRedo}
            onClick={() => engine?.history.redo()}
            className={cn(iconBtn, "anim max-sm:hidden")}
          >
            <Redo2 {...icon} />
          </button>
        </Tooltip>
        <Tooltip label="Settings and layers" keys="Mod .">
          <button
            type="button"
            aria-label="Settings and layers"
            aria-pressed={settings}
            onClick={onSettings}
            className={cn(iconBtn, settings && "bg-surface-active text-fg")}
          >
            <PanelRight {...icon} />
          </button>
        </Tooltip>
        <div className="mx-1 max-xl:hidden">
          <ModeSwitch />
        </div>
        <PresentButton vp={vp} page={pageId} docId={docId} />
        <ExportMenu
          engine={engine}
          pageId={pageId}
          title={() => localDocs.get(docId)?.title ?? "design"}
          open={exporting}
          onOpenChange={onExporting}
        >
          <Button size="sm" data-anim="export" className="anim ml-1" disabled={!canExport}>
            <Download {...icon} />
            Export
          </Button>
        </ExportMenu>
      </div>
    </header>
  );
}

function TitleField({ docId }: { docId: string }) {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const title = docs.find((d) => d.id === docId)?.title ?? UNTITLED;
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <input
        id={TITLE_ID}
        aria-label="Design title"
        defaultValue={title}
        key={title}
        onBlur={(e) => {
          const next = e.target.value.trim();
          if (next && next !== title) localDocs.update(docId, { title: next });
          else e.target.value = title;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            e.currentTarget.value = title;
            e.currentTarget.blur();
          }
        }}
        className="h-7 w-48 min-w-0 shrink truncate rounded-sm bg-transparent px-1.5 font-medium text-sm outline-none hover:bg-surface-hover focus:bg-surface focus:ring-1 focus:ring-ring"
      />
      <InlineScript html={titleScript(TITLE_ID)} />
    </>
  );
}
