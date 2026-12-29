import type { Editor } from "@tiptap/core";
import dynamic from "next/dynamic";
import type { Doc } from "yjs";
import type { Block } from "../edit/blocks";
import type { Mode } from "../write/choices";
import { BlockHandle } from "./block-handle";
import { PhoneBar } from "./phone-bar";
import { PictureBar } from "./picture-bar";
import { SelectionBar } from "./selection-bar";
import { SlashMenu } from "./slash-menu";
import { TableTools } from "./table-tools";
import type { useComments } from "./use-comments";

const Comments = dynamic(() => import("../comments/comments"), { ssr: false });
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
  // Arture is asked to change what is selected, or to write something new
  writing: Mode | null;
  onWriting: (mode: Mode | null) => void;
}) {
  return (
    <div data-chrome>
      <BlockHandle editor={editor} root={root} menu={menu} onMenu={onMenu} />
      <TableTools editor={editor} root={root} />
      <PictureBar editor={editor} root={root} onReplace={onReplace} />
      <SlashMenu id={id} editor={editor} root={root} onPick={onPick} />
      {comments.used && (
        <Comments
          editor={editor}
          root={root}
          ydoc={ydoc}
          adding={comments.adding}
          listing={comments.listing}
          onAdded={comments.added}
          onListing={comments.list}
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
        <>
          <SelectionBar
            editor={editor}
            root={root}
            linking={linking}
            onLinking={onLinking}
            onWrite={() => onWriting("change")}
            onComment={comments.add}
          />
          <PhoneBar
            editor={editor}
            onLink={() => onLinking(true)}
            onWrite={() => onWriting("change")}
            onComment={comments.add}
          />
        </>
      )}
    </div>
  );
}
