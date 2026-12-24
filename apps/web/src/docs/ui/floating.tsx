import type { Editor } from "@tiptap/core";
import type { Block } from "../edit/blocks";
import { BlockHandle } from "./block-handle";
import { PhoneBar } from "./phone-bar";
import { PictureBar } from "./picture-bar";
import { SelectionBar } from "./selection-bar";
import { SlashMenu } from "./slash-menu";
import { TableTools } from "./table-tools";

// everything that hovers over the page, placed in its coordinates
export function Floating({
  editor,
  root,
  linking,
  onLinking,
  menu,
  onMenu,
  onPick,
  onReplace,
}: {
  editor: Editor;
  root: HTMLElement;
  linking: boolean;
  onLinking: (on: boolean) => void;
  menu: boolean;
  onMenu: (open: boolean) => void;
  onPick: (b: Block) => void;
  onReplace: () => void;
}) {
  return (
    <div data-chrome>
      <BlockHandle editor={editor} root={root} menu={menu} onMenu={onMenu} />
      <TableTools editor={editor} root={root} />
      <PictureBar editor={editor} root={root} onReplace={onReplace} />
      <SelectionBar editor={editor} root={root} linking={linking} onLinking={onLinking} />
      <SlashMenu editor={editor} root={root} onPick={onPick} />
      <PhoneBar editor={editor} onLink={() => onLinking(true)} />
    </div>
  );
}
