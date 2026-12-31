import { cn, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import {
  Bold,
  Check,
  ChevronDown,
  Code,
  Highlighter,
  Italic,
  type LucideIcon,
  Strikethrough,
  Underline,
} from "lucide-react";
import { keyLabel } from "@/editor/key-label";
import { BLOCKS, TURN } from "../edit/block-list";
import { blockAt, turnInto } from "../edit/blocks";
import { chip, ic, useEditorValue } from "./use-editor";

export const MARKS: readonly { id: string; label: string; keys: string; Icon: LucideIcon }[] = [
  { id: "bold", label: "Bold", keys: "Mod B", Icon: Bold },
  { id: "italic", label: "Italic", keys: "Mod I", Icon: Italic },
  { id: "underline", label: "Underline", keys: "Mod U", Icon: Underline },
  { id: "strike", label: "Strikethrough", keys: "Mod Shift X", Icon: Strikethrough },
  { id: "code", label: "Code", keys: "Mod E", Icon: Code },
  { id: "highlight", label: "Highlight", keys: "Mod Shift H", Icon: Highlighter },
];

export function MarkButtons({ editor }: { editor: Editor }) {
  const on = useEditorValue(editor, (e) => MARKS.filter((m) => e.isActive(m.id)).map((m) => m.id));
  return MARKS.map(({ id, label, keys, Icon }) => (
    <Tooltip key={id} label={label} keys={keyLabel(keys)!} side="top">
      <button
        type="button"
        aria-label={label}
        aria-pressed={on.includes(id)}
        onClick={() => editor.chain().focus().toggleMark(id).run()}
        className={cn(chip, on.includes(id) && "bg-surface-selected text-fg")}
      >
        <Icon {...ic} />
      </button>
    </Tooltip>
  ));
}

export function TurnMenu({ editor }: { editor: Editor }) {
  const now = useEditorValue(editor, blockAt);
  const label = BLOCKS.find((b) => b.id === now)!.label;
  return (
    <Menu modal={false}>
      <MenuTrigger
        aria-label={`Turn into. Now ${label}`}
        className={cn(chip, "flex w-auto gap-1 px-2 text-xs data-[state=open]:bg-surface-active")}
      >
        {label}
        <ChevronDown size={12} strokeWidth={1.5} aria-hidden />
      </MenuTrigger>
      <MenuContent
        align="start"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          editor.view.focus();
        }}
      >
        {TURN.map((b) => (
          <MenuItem key={b.id} onSelect={() => turnInto(editor, b.id)}>
            <b.Icon strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {b.label}
            {b.id === now && <Check className="ml-auto" strokeWidth={1.5} aria-label="Current" />}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
