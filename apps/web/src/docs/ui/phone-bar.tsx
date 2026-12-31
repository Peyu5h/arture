import { cn, Menu, MenuTrigger } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import {
  Ellipsis,
  Keyboard,
  Link as LinkIcon,
  MessageSquarePlus,
  PenLine,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { currentBlock } from "../edit/block-ops";
import { addBelow } from "../edit/slash";
import BlockActions from "./block-actions";
import { AlignMenu, InkMenu } from "./look-menus";
import { MarkButtons, TurnMenu } from "./marks";
import { chip, ic, useLift, useNear } from "./use-editor";

const tap = `${chip} size-10`;

// on a phone the tools sit on top of the keyboard, or of the names of the panels, where a hovering bar and handles cannot
export function PhoneBar({
  editor,
  onLink,
  onWrite,
  onComment,
}: {
  editor: Editor;
  onLink: () => void;
  onWrite: () => void;
  onComment: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const near = useNear();
  const lift = useLift();
  if (!near && !menu) return null;
  return (
    <div
      role="toolbar"
      aria-label="Writing tools"
      data-chrome
      onMouseDown={(e) => e.preventDefault()}
      style={lift ? { bottom: lift } : undefined}
      className="doc-tools fixed inset-x-0 z-(--z-panel) flex h-11 items-center gap-0.5 overflow-x-auto border-border border-t bg-surface px-1.5 md:hidden"
    >
      <button
        type="button"
        aria-label="Add a block"
        onClick={() => {
          const pos = currentBlock(editor.state);
          if (pos !== null) addBelow(editor, pos);
        }}
        className={tap}
      >
        <Plus {...ic} />
      </button>
      <button type="button" aria-label="Write with Arture" onClick={onWrite} className={tap}>
        <PenLine {...ic} />
      </button>
      <TurnMenu editor={editor} />
      <MarkButtons editor={editor} />
      <InkMenu editor={editor} />
      <AlignMenu editor={editor} />
      <button type="button" aria-label="Link" onClick={onLink} className={tap}>
        <LinkIcon {...ic} />
      </button>
      <button type="button" aria-label="Comment" onClick={onComment} className={tap}>
        <MessageSquarePlus {...ic} />
      </button>
      <Menu open={menu} onOpenChange={setMenu} modal={false}>
        <MenuTrigger aria-label="This block" className={tap}>
          <Ellipsis {...ic} />
        </MenuTrigger>
        {menu && <BlockActions editor={editor} align="end" side="top" />}
      </Menu>
      <button
        type="button"
        aria-label="Hide the keyboard"
        onClick={() => editor.commands.blur()}
        className={cn(tap, "ml-auto")}
      >
        <Keyboard {...ic} />
      </button>
    </div>
  );
}
