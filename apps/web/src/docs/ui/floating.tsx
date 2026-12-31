import type { Editor } from "@tiptap/core";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Doc } from "yjs";
import type { Block } from "../edit/block-list";
import type { Mode } from "../write/choices";
import { BlockHandle } from "./block-handle";
import { SlashMenu } from "./slash-menu";
import type { useComments } from "./use-comments";
import { useEditorValue } from "./use-editor";

const Comments = dynamic(() => import("../comments/comments"), { ssr: false });
const TextTools = dynamic(() => import("./text-tools"), { ssr: false });
const Writing = dynamic(() => import("../write/writing"), { ssr: false });

// everything that hovers over the page, placed in its coordinates
export function Floating({
  id,
  editor,
  root,
  linking,
  onLinking,
  menu,
  onMenu,
  onPick,
  onReplace,
  ydoc,
  comments,
  list,
  writing,
  onWriting,
}: {
  id: string;
  editor: Editor;
  root: HTMLElement;
  linking: boolean;
  onLinking: (on: boolean) => void;
  menu: boolean;
  onMenu: (open: boolean) => void;
  onPick: (b: Block) => void;
  onReplace: () => void;
  ydoc: Doc;
  comments: ReturnType<typeof useComments>;
  // the open panel that lists all comments
  list: HTMLElement | null;
  // Arture is asked to change what is selected, or to write something new
  writing: Mode | null;
  onWriting: (mode: Mode | null) => void;
}) {
  const focused = useEditorValue(editor, (e) => e.isFocused);
  const [used, setUsed] = useState(false);
  if (focused && !used) setUsed(true);
  return (
    <div data-chrome>
      <BlockHandle editor={editor} root={root} menu={menu} onMenu={onMenu} />
      <SlashMenu id={id} editor={editor} root={root} onPick={onPick} />
      {comments.used && (
        <Comments
          editor={editor}
          root={root}
          ydoc={ydoc}
          adding={comments.adding}
          list={list}
          onAdded={comments.added}
        />
      )}
      {writing ? (
        <Writing
          editor={editor}
          root={root}
          id={id}
          mode={writing}
          onDone={() => onWriting(null)}
        />
      ) : (
        used && (
          <TextTools
            editor={editor}
            root={root}
            linking={linking}
            onLinking={onLinking}
            onReplace={onReplace}
            onWrite={() => onWriting("change")}
            onComment={comments.add}
          />
        )
      )}
    </div>
  );
}
