"use client";

import { Tooltip, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { takeFirst } from "@/lib/first-ask";
import { docHref, type LocalDoc, localDocs } from "@/lib/local-docs";
import { handOver, isWriting, takeOver } from "@/video/handoff";
import { openFile } from "./convert/files";
import "./docs.css";
import "./text.css";
import "./blocks.css";
import "./print.css";
import { type Block, emptyTable, insertBlock, turnInto } from "./edit/blocks";
import { fill } from "./edit/fill";
import { makeEditor } from "./edit/make";
import { openPages } from "./edit/slash";
import { linkTo } from "./nodes/page-link";
import { watchPage } from "./thumbnail";
import { CommentsButton } from "./ui/comments-button";
import { AddCover, Cover } from "./ui/cover";
import { useFileWindow } from "./ui/file-window";
import { FindBar } from "./ui/find-bar";
import { Floating } from "./ui/floating";
import { followPage } from "./ui/follow";
import { Failed, Menus, Scroller, Skeleton } from "./ui/frame";
import { Header } from "./ui/header";
import { Outline } from "./ui/outline";
import { usePages } from "./ui/pages-button";
import { Starts } from "./ui/starts";
import { Title } from "./ui/title";
import { useComments } from "./ui/use-comments";
import { useDocument } from "./ui/use-document";
import type { Mode } from "./write/choices";

// read when they are asked for
const DesignPicker = dynamic(() => import("./ui/design-picker"), { ssr: false });
const Pages = dynamic(() => import("./ui/pages"), { ssr: false });

export function DocEditor({ id }: { id: string }) {
  const { open, error } = useDocument(id);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [finding, setFinding] = useState<"find" | "replace" | null>(null);
  const [linking, setLinking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [designs, setDesigns] = useState(false);
  const [writing, setWriting] = useState<Mode | null>(null);
  const [named, setNamed] = useState(false);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [pages, showPages] = usePages();
  const router = useRouter();
  const mount = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const comments = useComments(open?.ydoc);
  const { add: comment } = comments;
  const { ask, input } = useFileWindow(id, editor, open?.page ?? null);

  useEffect(() => {
    if (!open || !mount.current) return;
    const e = makeEditor(mount.current, open.ydoc, {
      link: () => setLinking(true),
      find: () => setFinding((f) => f ?? "find"),
      blockMenu: () => setMenu(true),
      write: () => setWriting("change"),
      comment,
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
    if (file) void openFile(id, e, open.page, file).then((r) => !r.ok && toast.error(r.error));
    else if (first) void fill(id, e, first);
    else if (matchMedia("(pointer: fine)").matches && e.isEmpty)
      document.querySelector<HTMLElement>(".doc-title")?.focus();
    return () => {
      setEditor(null);
      unwatch();
      e.destroy();
    };
  }, [open, id, comment]);

  useEffect(() => {
    if (!head.current || !scroller) return;
    const watch = new IntersectionObserver(([e]) => setNamed(!e!.isIntersecting), {
      root: scroller,
    });
    watch.observe(head.current);
    return () => watch.disconnect();
  }, [scroller]);

  // these keys work from the title and the bars too
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey)) return;
      // with alt held a mac types another sign
      if (e.code === "KeyF") setFinding((f) => (e.altKey ? "replace" : (f ?? "find")));
      else if (e.key === "\\") showPages(!pages);
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [pages, showPages]);

  const pick = (b: Block) => {
    if (!editor) return;
    if (b.text) turnInto(editor, b.id);
    else if (b.id === "divider") insertBlock(editor, { type: "horizontalRule" });
    else if (b.id === "table") insertBlock(editor, emptyTable());
    else if (b.id === "picture") ask("picture");
    else if (b.id === "write") setWriting("new");
    else if (b.id === "pageLink") openPages(editor);
    else if (b.id === "page") {
      const made = localDocs.createDoc({ parent: id });
      editor.commands.insertContent(linkTo(made));
      router.push(docHref(made));
    } else setDesigns(true);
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
        if (!file || !editor || !open) return;
        e.preventDefault();
        if (editor.isEmpty)
          return void openFile(id, editor, open.page, file).then(
            (r) => !r.ok && toast.error(r.error),
          );
        // what is written here stays; the file becomes a document of its own
        const made = localDocs.createDoc();
        handOver(made.id, [file]);
        router.push(docHref(made));
      }}
    >
      <Header
        id={id}
        editor={editor}
        page={open?.page ?? null}
        named={named}
        pages={pages}
        onPages={showPages}
      >
        <Tooltip label="Find" keys={keyLabel("Mod F")!}>
          <button
            type="button"
            aria-label="Find in this document"
            disabled={!editor}
            onClick={() => setFinding("find")}
            className={`${iconBtn} max-sm:hidden`}
          >
            <Search size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
          </button>
        </Tooltip>
        <CommentsButton
          count={comments.count}
          open={comments.listing}
          disabled={!editor}
          onClick={() => comments.list(!comments.listing)}
        />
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
      {input}
      <div className="flex min-h-0 flex-1">
        {pages && <Pages id={id} onClose={() => showPages(false)} />}
        <div className="doc-frame-outer relative min-w-0 flex-1">
          {editor && finding && (
            <FindBar
              editor={editor}
              replacing={finding === "replace"}
              onReplacing={(on) => setFinding(on ? "replace" : "find")}
              onClose={() => setFinding(null)}
            />
          )}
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
                  {/* biome-ignore lint/a11y/useKeyWithClickEvents: enter on a chosen link clicks it */}
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: only passes on a click on a link */}
                  <div ref={mount} onClick={(e) => followPage(e, router.push)} />
                  {editor && <Starts id={id} editor={editor} onImport={() => ask("file")} />}
                </div>
              </article>
              {editor && scroller && <Outline editor={editor} scroller={scroller} />}
              {editor && open && root && (
                <Floating
                  id={id}
                  editor={editor}
                  root={root}
                  linking={linking}
                  onLinking={setLinking}
                  menu={menu}
                  onMenu={setMenu}
                  onPick={pick}
                  onReplace={() => ask("replace")}
                  ydoc={open.ydoc}
                  comments={comments}
                  writing={writing}
                  onWriting={setWriting}
                />
              )}
            </div>
          </Scroller>
        </div>
      </div>
      {designs && <DesignPicker open={designs} onOpenChange={setDesigns} onPick={place} />}
    </div>
  );
}
