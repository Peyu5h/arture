import type { Editor, JSONContent } from "@tiptap/core";
import type { ResolvedPos } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  Code2,
  FilePlus2,
  FileSymlink,
  Frame,
  Heading1,
  Heading2,
  Heading3,
  Image,
  Info,
  List,
  ListCollapse,
  ListOrdered,
  ListTodo,
  type LucideIcon,
  Minus,
  PenLine,
  Quote,
  Table,
  Type,
} from "lucide-react";
import { isItem, isList } from "./block-ops";
import { undoStep } from "./replace";

export type BlockId =
  | "text"
  | "h1"
  | "h2"
  | "h3"
  | "bullet"
  | "numbered"
  | "todo"
  | "quote"
  | "callout"
  | "toggle"
  | "code"
  | "divider"
  | "table"
  | "picture"
  | "design"
  | "page"
  | "pageLink"
  | "write";

export type Block = {
  id: BlockId;
  label: string;
  // what to type to get it without the menu
  hint?: string;
  words: string;
  Icon: LucideIcon;
  // a block that existing text can become
  text: boolean;
};

export const BLOCKS: readonly Block[] = [
  {
    id: "write",
    label: "Write with Arture",
    words: "ai ask draft continue summarise outline",
    Icon: PenLine,
    text: false,
  },
  { id: "text", label: "Text", words: "paragraph plain body", Icon: Type, text: true },
  { id: "h1", label: "Heading 1", hint: "#", words: "title h1 big", Icon: Heading1, text: true },
  { id: "h2", label: "Heading 2", hint: "##", words: "h2 section", Icon: Heading2, text: true },
  { id: "h3", label: "Heading 3", hint: "###", words: "h3 small", Icon: Heading3, text: true },
  {
    id: "bullet",
    label: "Bulleted list",
    hint: "-",
    words: "unordered points ul",
    Icon: List,
    text: true,
  },
  {
    id: "numbered",
    label: "Numbered list",
    hint: "1.",
    words: "ordered steps ol",
    Icon: ListOrdered,
    text: true,
  },
  {
    id: "todo",
    label: "Task list",
    hint: "[]",
    words: "to-do todo checkbox check",
    Icon: ListTodo,
    text: true,
  },
  { id: "quote", label: "Quote", hint: ">", words: "blockquote cite", Icon: Quote, text: true },
  {
    id: "callout",
    label: "Callout",
    words: "note tip warning info box",
    Icon: Info,
    text: true,
  },
  {
    id: "toggle",
    label: "Toggle",
    hint: ">>",
    words: "collapse fold hide details accordion",
    Icon: ListCollapse,
    text: true,
  },
  { id: "code", label: "Code", hint: "```", words: "snippet pre", Icon: Code2, text: true },
  {
    id: "divider",
    label: "Divider",
    hint: "---",
    words: "line rule separator hr",
    Icon: Minus,
    text: false,
  },
  { id: "table", label: "Table", words: "grid rows columns", Icon: Table, text: false },
  { id: "picture", label: "Picture", words: "image photo upload", Icon: Image, text: false },
  {
    id: "design",
    label: "Arture design",
    words: "poster canvas embed live",
    Icon: Frame,
    text: false,
  },
  {
    id: "page",
    label: "Page",
    words: "subpage nested child new",
    Icon: FilePlus2,
    text: false,
  },
  {
    id: "pageLink",
    label: "Link to a page",
    hint: "@",
    words: "mention reference wiki",
    Icon: FileSymlink,
    text: false,
  },
];

export const TURN = BLOCKS.filter((b) => b.text);

export function findBlocks(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return BLOCKS;
  const starts = (b: Block) => b.label.toLowerCase().startsWith(q);
  const hits = BLOCKS.filter(
    (b) => b.label.toLowerCase().includes(q) || b.words.split(" ").some((w) => w.startsWith(q)),
  );
  return [...hits.filter(starts), ...hits.filter((b) => !starts(b))];
}

// what the block at the caret is
export function blockAt(e: Editor): BlockId {
  for (const l of [1, 2, 3] as const) if (e.isActive("heading", { level: l })) return `h${l}`;
  if (e.isActive("codeBlock")) return "code";
  if (e.isActive("taskList")) return "todo";
  if (e.isActive("orderedList")) return "numbered";
  if (e.isActive("bulletList")) return "bullet";
  if (e.isActive("callout")) return "callout";
  if (e.isActive("toggle")) return "toggle";
  if (e.isActive("blockquote")) return "quote";
  return "text";
}

export function turnInto(editor: Editor, id: BlockId) {
  if (editor.state.selection.empty && blockAt(editor) === id) return true;
  // out of whatever it was first, so any block can become any other
  let c = editor.chain().focus();
  // an item climbs out of its lists step by step, so the ones around it stay nested as they were
  for (let i = 0; i < 4; i++)
    c = c.command(({ tr, commands }) => {
      const { $from } = tr.selection;
      let d = $from.depth;
      while (d && !isItem($from.node(d))) d--;
      return !d || commands.liftListItem($from.node(d).type.name);
    });
  for (let i = 0; i < 4; i++) c = c.clearNodes();
  const kinds: Partial<Record<BlockId, () => typeof c>> = {
    h1: () => c.setNode("heading", { level: 1 }),
    h2: () => c.setNode("heading", { level: 2 }),
    h3: () => c.setNode("heading", { level: 3 }),
    bullet: () => c.toggleBulletList(),
    numbered: () => c.toggleOrderedList(),
    todo: () => c.toggleTaskList(),
    quote: () => c.setBlockquote(),
    callout: () => c.setCallout(),
    toggle: () => c.setToggle(),
    code: () => c.setCodeBlock(),
  };
  undoStep(editor.state);
  const done = (kinds[id]?.() ?? c).run();
  undoStep(editor.state);
  return done;
}

const blankLine = ($p: ResolvedPos) =>
  $p.parent.type.name === "paragraph" && !$p.parent.content.size;

// an empty line to go on with, under the block with the caret unless that is one
export function newLine(editor: Editor) {
  editor.commands.command(({ tr, state }) => {
    const { $from, $to } = state.selection;
    if (blankLine($from) && $from.depth === 1) return true;
    const at = $to.depth ? $to.after(1) : state.selection.to;
    tr.insert(at, state.schema.nodes.paragraph!.create());
    tr.setSelection(TextSelection.create(tr.doc, at + 1)).scrollIntoView();
    return true;
  });
}

// takes the place of an empty line, or goes in after the block with the caret. a list holds only
// its items, so there the new block goes in below the list
export function insertBlock(editor: Editor, block: JSONContent) {
  if (blankLine(editor.state.selection.$from) && blockAt(editor) !== "text")
    turnInto(editor, "text");
  editor.commands.command(({ tr, state }) => {
    const { $from } = state.selection;
    const node = state.schema.nodeFromJSON(block);
    const empty = blankLine($from);
    let depth = $from.depth;
    for (let d = 1; d <= $from.depth; d++) if (isList($from.node(d))) depth = Math.min(depth, d);
    const after = depth ? $from.after(depth) : state.selection.to;
    if (empty) tr.replaceWith($from.before(), $from.after(), node);
    else tr.insert(after, node);
    const at = empty ? $from.before() : after;
    const end = at + node.nodeSize;
    // there is always a line to go on writing
    const $end = tr.doc.resolve(end);
    if (!$end.nodeAfter) tr.insert(end, state.schema.nodes.paragraph!.create());
    if (node.type.name === "table") tr.setSelection(TextSelection.near(tr.doc.resolve(at + 1)));
    else if (node.isAtom && node.type.name !== "design")
      tr.setSelection(TextSelection.near(tr.doc.resolve(end)));
    else tr.setSelection(NodeSelection.create(tr.doc, at));
    tr.scrollIntoView();
    return true;
  });
  editor.view.focus();
}

const cell = (type: string): JSONContent => ({ type, content: [{ type: "paragraph" }] });
const row = (type: string) => ({ type: "tableRow", content: [cell(type), cell(type), cell(type)] });
export const emptyTable = (): JSONContent => ({
  type: "table",
  content: [row("tableHeader"), row("tableCell"), row("tableCell")],
});
