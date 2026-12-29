import type { Editor } from "@tiptap/core";
import { PhoneBar } from "./phone-bar";
import { PictureBar } from "./picture-bar";
import { SelectionBar } from "./selection-bar";
import { TableTools } from "./table-tools";

// what there is to press once the caret is in the text
export default function TextTools({
  editor,
  root,
  linking,
  onLinking,
  onReplace,
  onWrite,
  onComment,
}: {
  editor: Editor;
  root: HTMLElement;
  linking: boolean;
  onLinking: (on: boolean) => void;
  onReplace: () => void;
  onWrite: () => void;
  onComment: () => void;
}) {
  const act = { editor, onWrite, onComment };
  return (
    <>
      <TableTools editor={editor} root={root} />
      <PictureBar editor={editor} root={root} onReplace={onReplace} />
      <SelectionBar {...act} root={root} linking={linking} onLinking={onLinking} />
      <PhoneBar {...act} onLink={() => onLinking(true)} />
    </>
  );
}
