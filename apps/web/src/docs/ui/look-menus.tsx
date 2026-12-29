import { cn, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Baseline,
  Check,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { keyLabel } from "@/editor/key-label";
import { type Align, INKS, type Ink } from "../nodes/look";
import { chip, ic, useEditorValue } from "./use-editor";

const SIDES: [Align, string, LucideIcon, string?][] = [
  ["left", "Left", AlignLeft, "Mod Shift L"],
  ["center", "Centre", AlignCenter, "Mod Shift E"],
  ["right", "Right", AlignRight, "Mod Shift R"],
  ["justify", "Both edges", AlignJustify],
];

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function Drop({
  editor,
  label,
  icon,
  children,
}: {
  editor: Editor;
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Menu modal={false}>
      <Tooltip label={label} side="top">
        <MenuTrigger aria-label={label} className={cn(chip, "data-[state=open]:bg-surface-active")}>
          {icon}
        </MenuTrigger>
      </Tooltip>
      <MenuContent
        className="w-48"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          editor.view.focus();
        }}
      >
        {children}
      </MenuContent>
    </Menu>
  );
}

export function InkMenu({ editor }: { editor: Editor }) {
  const now = useEditorValue(
    editor,
    (e) => (e.getAttributes("ink").ink as Ink | undefined) ?? null,
  );
  return (
    <Drop
      editor={editor}
      label="Text colour"
      icon={
        <span data-ink={now ?? undefined} className="doc-ink">
          <Baseline {...ic} />
        </span>
      }
    >
      {[null, ...INKS].map((ink) => (
        <MenuItem key={ink} onSelect={() => editor.chain().setInk(ink).run()}>
          <span data-ink={ink ?? undefined} aria-hidden className="doc-ink w-4 font-semibold">
            A
          </span>
          {ink ? cap(ink) : "Default"}
          {ink === now && <Check className="ml-auto" strokeWidth={1.5} aria-label="Current" />}
        </MenuItem>
      ))}
    </Drop>
  );
}

export function AlignMenu({ editor }: { editor: Editor }) {
  const now = useEditorValue(editor, (e) => {
    const { align } = e.state.selection.$from.parent.attrs;
    return (align as Align | null) ?? "left";
  });
  const Icon = SIDES.find(([id]) => id === now)![2];
  // no keys to press on a phone
  const fine = matchMedia("(pointer: fine)").matches;
  return (
    <Drop editor={editor} label="Alignment" icon={<Icon {...ic} />}>
      {SIDES.map(([id, label, Icon, keys]) => (
        <MenuItem
          key={id}
          shortcut={fine ? keyLabel(keys) : undefined}
          onSelect={() => editor.chain().setAlign(id).run()}
        >
          <Icon {...ic} /> {label}
          {id === now && <Check strokeWidth={1.5} aria-label="Current" />}
        </MenuItem>
      ))}
    </Drop>
  );
}
