"use client";

import { toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Actions } from "@/components/actions";
import { EditorHeader } from "@/components/editor-header";
import { Side } from "@/components/frame/side";
import { useKeep } from "@/components/history/use-versions";
import { takeFirst } from "@/lib/first-ask";
import { docHref, localDocs } from "@/lib/local-docs";
import { handOver, isWriting, takeOver } from "@/video/handoff";
import { openFile } from "./convert/files";
import "./docs.css";
import "./text.css";
import "./blocks.css";
import "./print.css";
import "./looks.css";
import { COMMANDS, GROUPS, MORE_KEYS } from "./commands";
import { fill, restore } from "./edit/fill";
import { makeEditor } from "./edit/make";
import { BlocksPanel } from "./side/blocks";
import { panels } from "./side/list";
import { OutlinePanel } from "./side/outline";
import { PagesPanel } from "./side/pages";
import { usePanels } from "./side/use-panels";
import { watchPage } from "./thumbnail";
import { AddCover, Cover } from "./ui/cover";
import { ExportButton, ExportMenu } from "./ui/export-menu";
import { useFileWindow } from "./ui/file-window";
import { FindBar } from "./ui/find-bar";
import { Floating } from "./ui/floating";
import { followPage } from "./ui/follow";
import { Failed, Menus, Scroller, Skeleton } from "./ui/frame";
import { Outline } from "./ui/outline";
import { Path } from "./ui/path";
import { Starts } from "./ui/starts";
import { stepsOf } from "./ui/steps";
import { Title } from "./ui/title";
import { useBlocks } from "./ui/use-blocks";
import { useComments } from "./ui/use-comments";
import { useDocument } from "./ui/use-document";
import type { Mode } from "./write/choices";

// read when they are asked for
const AskPanel = dynamic(() => import("./ask/panel"), { ssr: false });
const HistoryPanel = dynamic(() => import("@/components/history/panel"), { ssr: false });
const DesignPicker = dynamic(() => import("./ui/design-picker"), { ssr: false });

export function DocEditor({ id }: { id: string }) {
  const { open, error } = useDocument(id);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [finding, setFinding] = useState<"find" | "replace" | null>(null);
  const [linking, setLinking] = useState(false);
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const [writing, setWriting] = useState<Mode | null>(null);
  const [named, setNamed] = useState(false);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const router = useRouter();
  const mount = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const side = usePanels(id);
  // where the panel of comments wants them listed
  const [list, setList] = useState<HTMLElement | null>(null);
  const comments = useComments(open?.ydoc, side.panel === "comments");
  const { add: comment } = comments;
  const { ask, input } = useFileWindow(id, editor, open?.page ?? null);

  useKeep(id, open?.ydoc);

  const steps = useMemo(() => editor && stepsOf(editor), [editor]);

  useEffect(() => {
    if (!open || !mount.current) return;
    const e = makeEditor(mount.current, open.ydoc, {
      link: () =>
        (e.state.selection.empty && !e.isActive("link") ? setSearching : setLinking)(true),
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
    else if (first) void fill(id, e, open.page, first);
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

  // these keys work from the title and the panels too
  const { show } = side;
  const opened = side.panel;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey)) return;
      // with alt held a mac types another sign
      if (e.code === "KeyF") setFinding((f) => (e.altKey ? "replace" : (f ?? "find")));
      else if (e.key === "k") setSearching(true);
      else if (e.key === "\\") show(opened === "pages" ? null : "pages");
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [opened, show]);

  const { pick, add, designs } = useBlocks(id, editor, {
    picture: () => ask("picture"),
    write: setWriting,
  });
  const doc = editor &&
    open && {
      editor,
      page: open.page,
      pick,
      link: () => setLinking(true),
      comment,
      find: setFinding,
      cover: () => ask("cover"),
      file: () => ask("file"),
      search: () => setSearching(true),
    };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target; the menu is the accessible path
    <div
      className="doc-app flex h-editor flex-col bg-bg text-fg"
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
      <EditorHeader
        id={id}
        what="document"
        steps={steps}
        title={<Path id={id} named={named} />}
        tools={
          editor &&
          open && (
            <Menus
              id={id}
              editor={editor}
              page={open.page}
              onFind={() => setFinding("replace")}
              onCover={() => ask("cover")}
              onImport={() => ask("file")}
            />
          )
        }
        onSearch={() => setSearching(true)}
      >
        {editor && open ? (
          <ExportMenu id={id} editor={editor} page={open.page} />
        ) : (
          <ExportButton disabled />
        )}
      </EditorHeader>
      {input}
      <div className="flex min-h-0 flex-1 max-md:flex-col">
        <Side
          side={side}
          items={panels(comments.count)}
          ask={
            doc &&
            open && (
              <AskPanel
                id={id}
                doc={doc}
                ydoc={open.ydoc}
                focus={side.asks}
                onClose={() => side.show(null)}
              />
            )
          }
        >
          {(panel) =>
            panel === "pages" ? (
              <PagesPanel id={id} onClose={() => side.show(null)} />
            ) : panel === "comments" ? (
              <div ref={setList} className="space-y-2 p-3" />
            ) : !editor || !open ? null : panel === "history" ? (
              <HistoryPanel id={id} ydoc={open.ydoc} onRestore={(was) => restore(editor, was)} />
            ) : panel === "blocks" ? (
              <BlocksPanel onPick={add} />
            ) : (
              scroller && <OutlinePanel editor={editor} scroller={scroller} />
            )
          }
        </Side>
        <div className="doc-frame-outer relative min-h-0 min-w-0 flex-1">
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
                  {editor && open && (
                    <Starts id={id} editor={editor} page={open.page} onImport={() => ask("file")} />
                  )}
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
                  list={list}
                  writing={writing}
                  onWriting={setWriting}
                />
              )}
            </div>
          </Scroller>
        </div>
      </div>
      <Actions
        ctx={doc}
        commands={COMMANDS}
        groups={GROUPS}
        more={MORE_KEYS}
        open={searching}
        onOpenChange={setSearching}
      />
      {designs.open && <DesignPicker {...designs} />}
    </div>
  );
}
