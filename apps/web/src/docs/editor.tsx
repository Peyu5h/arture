"use client";

import { Tooltip, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { takeFirst } from "@/lib/first-ask";
import { type LocalDoc, localDocs } from "@/lib/local-docs";
import { UPLOAD_MIME } from "@/server/uploads-schema";
import { isWriting, takeOver } from "@/video/handoff";
import { openFile } from "./convert/files";
import "./docs.css";
import "./text.css";
import "./blocks.css";
import "./print.css";
import { type Block, emptyTable, insertBlock, turnInto } from "./edit/blocks";
import { addPictures } from "./edit/files";
import { fill } from "./edit/fill";
import { makeEditor } from "./edit/make";
import { backUp, storePicture } from "./pictures";
import { type OpenDocument, openDocument } from "./session";
import { watchPage } from "./thumbnail";
import { AddCover, Cover } from "./ui/cover";
import { DesignPicker } from "./ui/design-picker";
import { FindBar } from "./ui/find-bar";
import { Floating } from "./ui/floating";
import { Failed, Menus, Scroller, Skeleton } from "./ui/frame";
import { Header } from "./ui/header";
import { Outline } from "./ui/outline";
import { Starts } from "./ui/starts";
import { Title } from "./ui/title";

// what the file window was opened for
type Want = "picture" | "replace" | "cover" | "file";

export function DocEditor({ id }: { id: string }) {
  const [open, setOpen] = useState<OpenDocument | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [linking, setLinking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [designs, setDesigns] = useState(false);
  const [named, setNamed] = useState(false);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const mount = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const want = useRef<Want>("picture");

  useEffect(() => {
    const abort = new AbortController();
    let doc: OpenDocument | undefined;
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

  useEffect(() => {
    if (!open || !mount.current) return;
    const e = makeEditor(mount.current, open.ydoc, {
      link: () => setLinking(true),
      find: () => setFinding(true),
      blockMenu: () => setMenu(true),
      title: () => {
        const title = document.querySelector<HTMLTextAreaElement>(".doc-title");
        title?.focus();
        title?.setSelectionRange(title.value.length, title.value.length);
      },
    });
    const unwatch = watchPage(id, e, open);
    setEditor(e);
    const [file] = takeOver(id);
    const first = takeFirst(id);
    if (file) void openFile(id, e, file).then((r) => !r.ok && toast.error(r.error));
    else if (first) void fill(id, e, first);
    else if (matchMedia("(pointer: fine)").matches && e.isEmpty)
      document.querySelector<HTMLElement>(".doc-title")?.focus();
    return () => {
      setEditor(null);
      unwatch();
      e.destroy();
    };
  }, [open, id]);

  useEffect(() => {
    if (!head.current || !scroller) return;
    const watch = new IntersectionObserver(([e]) => setNamed(!e!.isIntersecting), {
      root: scroller,
    });
    watch.observe(head.current);
    return () => watch.disconnect();
  }, [scroller]);

  // the same key finds in the page from the title and the bars too
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key.toLowerCase() !== "f" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      setFinding(true);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const ask = useCallback((what: Want) => {
    want.current = what;
    const el = picker.current;
    if (!el) return;
    el.accept = what === "file" ? ".docx,.md,.markdown,.txt" : UPLOAD_MIME.join(",");
    el.multiple = what === "picture";
    el.click();
  }, []);

  const given = async (files: File[]) => {
    const [file] = files;
    if (!editor || !open || !file) return;
    if (want.current === "picture") return void addPictures(editor, files);
    if (want.current === "file") {
      const r = await openFile(id, editor, file);
      return void (r.ok || toast.error(r.error));
    }
    const made = await storePicture(file);
    if (typeof made === "string") return void toast("Could not add picture", { description: made });
    if (want.current === "cover") {
      const cover = { src: made.src, url: made.url, y: 0.5 };
      open.page.setCover(cover);
      const url = await backUp(made.src);
      if (url && open.page.cover()?.src === made.src)
        open.page.setCover({ ...open.page.cover()!, url });
      return;
    }
    const { selection, tr } = editor.state;
    if (!(selection instanceof NodeSelection)) return;
    const { width, alt } = selection.node.attrs;
    const next = tr.setNodeMarkup(selection.from, null, { ...made, width, alt: made.alt || alt });
    editor.view.dispatch(next.setSelection(NodeSelection.create(next.doc, selection.from)));
  };

  const pick = (b: Block) => {
    if (!editor) return;
    if (b.text) turnInto(editor, b.id);
    else if (b.id === "divider") insertBlock(editor, { type: "horizontalRule" });
    else if (b.id === "table") insertBlock(editor, emptyTable());
    else if (b.id === "picture") ask("picture");
    else setDesigns(true);
  };
  const place = (d: LocalDoc) => {
    setDesigns(false);
    const width = d.h > d.w ? 60 : 100;
    const attrs = { id: d.id, title: d.title, w: d.w, h: d.h, width };
    if (editor) insertBlock(editor, { type: "design", attrs });
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target; the menu is the accessible path
    <div
      className="doc-app flex h-dvh flex-col bg-bg text-fg"
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDrop={(e) => {
        const file = [...e.dataTransfer.files].find(isWriting);
        if (!file || !editor) return;
        e.preventDefault();
        void openFile(id, editor, file).then((r) => !r.ok && toast.error(r.error));
      }}
    >
      <Header id={id} editor={editor} page={open?.page ?? null} named={named}>
        <Tooltip label="Find" keys={keyLabel("Mod F")!}>
          <button
            type="button"
            aria-label="Find in this document"
            disabled={!editor}
            onClick={() => setFinding(true)}
            className={`${iconBtn} max-sm:hidden`}
          >
            <Search size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
          </button>
        </Tooltip>
        {editor && open && (
          <Menus
            id={id}
            editor={editor}
            page={open.page}
            onCover={() => ask("cover")}
            onImport={() => ask("file")}
          />
        )}
      </Header>
      <input
        ref={picker}
        type="file"
        className="hidden"
        aria-label="Choose a file"
        onChange={(e) => {
          void given([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <div className="doc-frame-outer relative min-h-0 flex-1">
        {editor && finding && <FindBar editor={editor} onClose={() => setFinding(false)} />}
        <Scroller page={open?.page ?? null} onRef={setScroller}>
          {open && <Cover page={open.page} onChange={() => ask("cover")} />}
          <div ref={setRoot} className="doc-sheet relative min-h-full">
            <article className="doc-column">
              <div ref={head} className="doc-head">
                {open && <AddCover page={open.page} onAdd={() => ask("cover")} />}
                <Title key={id} id={id} editor={editor} />
              </div>
              {error ? <Failed error={error} /> : !open && <Skeleton />}
              <div className="relative">
                <div ref={mount} />
                {editor && <Starts id={id} editor={editor} onImport={() => ask("file")} />}
              </div>
            </article>
            {editor && scroller && <Outline editor={editor} scroller={scroller} />}
            {editor && root && (
              <Floating
                editor={editor}
                root={root}
                linking={linking}
                onLinking={setLinking}
                menu={menu}
                onMenu={setMenu}
                onPick={pick}
                onReplace={() => ask("replace")}
              />
            )}
          </div>
        </Scroller>
      </div>
      <DesignPicker open={designs} onOpenChange={setDesigns} onPick={place} />
    </div>
  );
}
