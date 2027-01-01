import type { Editor } from "@tiptap/core";
import {
  Bold,
  Code,
  FileUp,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  MessageSquarePlus,
  MoveHorizontal,
  Printer,
  Redo2,
  Replace,
  Search,
  Strikethrough,
  TextSearch,
  Type,
  Underline,
  Undo2,
} from "lucide-react";
import type { Command } from "@/lib/command";
import { print } from "./convert/files";
import { BLOCKS, type Block, type BlockId, TURN } from "./edit/block-list";
import { turnInto } from "./edit/blocks";
import { LOOK_IDS, LOOKS } from "./looks";
import type { Page } from "./session";
import { stepsOf } from "./ui/steps";

// an open document, and what can be opened over it
export type Doc = {
  editor: Editor;
  page: Page;
  pick: (b: Block) => void;
  link: () => void;
  comment: () => void;
  find: (how: "find" | "replace") => void;
  cover: () => void;
  file: () => void;
  search: () => void;
};
export const GROUPS = ["Page", "Add", "Turn into", "Text"] as const;
type Cmd = Command<Doc, (typeof GROUPS)[number]>;

const KEYS: Partial<Record<BlockId, string>> = {
  text: "Mod Alt 0",
  h1: "Mod Alt 1",
  h2: "Mod Alt 2",
  h3: "Mod Alt 3",
  todo: "Mod Alt 4",
  bullet: "Mod Alt 5",
  numbered: "Mod Alt 6",
  callout: "Mod Alt 7",
  code: "Mod Alt 8",
};
const picked = ({ editor }: Doc) => !editor.state.selection.empty;
const mark = (id: string, label: string, keys: string, icon: Cmd["icon"], name = id): Cmd => ({
  id,
  label,
  group: "Text",
  keys,
  ...(icon && { icon }),
  when: picked,
  run: ({ editor }) => editor.chain().focus().toggleMark(name).run(),
});

export const COMMANDS: readonly Cmd[] = [
  {
    id: "search",
    label: "Find an action",
    group: "Page",
    keys: "Mod K",
    icon: Search,
    asks: true,
    run: (d) => d.search(),
  },
  {
    id: "undo",
    label: "Undo",
    group: "Page",
    keys: "Mod Z",
    icon: Undo2,
    when: ({ editor }) => stepsOf(editor).canUndo(),
    run: ({ editor }) => stepsOf(editor).undo(),
  },
  {
    id: "redo",
    label: "Redo",
    group: "Page",
    keys: "Mod Shift Z",
    icon: Redo2,
    when: ({ editor }) => stepsOf(editor).canRedo(),
    run: ({ editor }) => stepsOf(editor).redo(),
  },
  {
    id: "find",
    label: "Find",
    group: "Page",
    keys: "Mod F",
    icon: TextSearch,
    asks: true,
    run: (d) => d.find("find"),
  },
  {
    id: "replace",
    label: "Find and replace",
    group: "Page",
    keys: "Mod Alt F",
    icon: Replace,
    asks: true,
    run: (d) => d.find("replace"),
  },
  {
    id: "comment",
    label: "Comment on the selected words",
    group: "Page",
    keys: "Mod Alt M",
    icon: MessageSquarePlus,
    when: picked,
    asks: true,
    run: (d) => d.comment(),
  },
  {
    id: "wide",
    label: "Full width",
    group: "Page",
    icon: MoveHorizontal,
    name: ({ page }) => (page.wide() ? "Narrow page" : "Full width"),
    run: ({ page }) => page.setWide(!page.wide()),
  },
  ...LOOK_IDS.map(
    (look): Cmd => ({
      id: `look-${look}`,
      label: `Page style: ${LOOKS[look].label}`,
      group: "Page",
      icon: Type,
      run: ({ page }) => page.setLook(look),
    }),
  ),
  {
    id: "cover",
    label: "Set a cover",
    group: "Page",
    icon: ImagePlus,
    asks: true,
    run: (d) => d.cover(),
  },
  {
    id: "file",
    label: "Open a file here",
    group: "Page",
    icon: FileUp,
    asks: true,
    run: (d) => d.file(),
  },
  {
    id: "print",
    label: "Print or save as PDF",
    group: "Page",
    icon: Printer,
    asks: true,
    // the window has to be gone before the page is printed
    run: () => void setTimeout(() => void print(), 200),
  },
  ...BLOCKS.map(
    (b): Cmd => ({
      id: `add-${b.id}`,
      label: b.label,
      group: "Add",
      icon: b.Icon,
      ...(b.id === "write" && { keys: "Mod J" }),
      // a model writes them with edit_doc
      asks: true,
      run: (d) => d.pick(b),
    }),
  ),
  ...TURN.map(
    (b): Cmd => ({
      id: `turn-${b.id}`,
      label: `Turn into ${b.label.toLowerCase()}`,
      group: "Turn into",
      icon: b.Icon,
      ...(KEYS[b.id] && { keys: KEYS[b.id]! }),
      run: ({ editor }) => turnInto(editor, b.id),
    }),
  ),
  mark("bold", "Bold", "Mod B", Bold),
  mark("italic", "Italic", "Mod I", Italic),
  mark("underline", "Underline", "Mod U", Underline),
  mark("strike", "Strikethrough", "Mod Shift X", Strikethrough),
  mark("code", "Code in a line", "Mod E", Code),
  mark("highlight", "Highlight", "Mod Shift H", Highlighter),
  {
    id: "link",
    label: "Link the selected words",
    group: "Text",
    keys: "Mod K",
    icon: Link2,
    when: picked,
    asks: true,
    run: (d) => d.link(),
  },
];

export const MORE_KEYS = [
  [
    "Blocks",
    [
      ["Add a block", "/"],
      ["Select the block", "Esc"],
      ["Block menu", "Mod /"],
      ["Move up or down", "Mod Shift ↑"],
      ["Duplicate", "Mod D"],
      ["Tick a task", "Mod Enter"],
      ["Centre the line", "Mod Shift E"],
      ["Pages", "Mod \\"],
    ],
  ],
  [
    "While typing",
    [
      ["Heading 1", "#"],
      ["Heading 2", "##"],
      ["Heading 3", "###"],
      ["Bulleted list", "-"],
      ["Numbered list", "1."],
      ["Task", "[]"],
      ["Quote", ">"],
      ["Toggle", ">>"],
      ["Link to a page", "@"],
      ["Code", "```"],
      ["Divider", "---"],
    ],
  ],
] as const;
