import { Button } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { type ReactNode, useCallback, useSyncExternalStore } from "react";
import type { Page } from "../session";
import { PageMenu } from "./page-menu";
import { useWords } from "./words";

export function Scroller({
  page,
  onRef,
  children,
}: {
  page: Page | null;
  onRef: (el: HTMLElement | null) => void;
  children: ReactNode;
}) {
  const none = useCallback(() => () => {}, []);
  const wide = useSyncExternalStore(
    page?.subscribe ?? none,
    page?.wide ?? (() => false),
    () => false,
  );
  return (
    <main ref={onRef} data-wide={wide || undefined} className="doc-scroll h-full overflow-y-auto">
      {children}
    </main>
  );
}

export function Menus(props: {
  id: string;
  editor: Editor;
  page: Page;
  onFind: () => void;
  onCover: () => void;
  onImport: () => void;
}) {
  const words = useWords(props.editor);
  return (
    <>
      <span className="px-1 text-fg-subtle text-xs tabular-nums max-md:hidden">{words}</span>
      <PageMenu {...props} words={words} />
    </>
  );
}

export function Failed({ error }: { error: string }) {
  return (
    <div role="alert" className="rounded-md border border-border p-4">
      <p className="text-sm">This document could not be opened.</p>
      <p className="mt-1 text-fg-muted text-xs">{error}</p>
      <Button className="mt-3" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  );
}

export const Skeleton = () => (
  <div aria-busy className="space-y-3">
    {[92, 100, 64].map((w) => (
      <div
        key={w}
        className="h-4 animate-pulse rounded-xs bg-surface-hover"
        style={{ width: `${w}%` }}
      />
    ))}
  </div>
);
