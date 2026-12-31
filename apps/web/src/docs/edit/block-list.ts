import type { JSONContent } from "@tiptap/core";
import {
  Code2,
  Columns2,
  Columns3,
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
  Sigma,
  Table,
  TableOfContents,
  Type,
} from "lucide-react";
import { emptyColumns } from "../nodes/columns";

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
  | "columns2"
  | "columns3"
  | "contents"
  | "equation"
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
    id: "columns2",
    label: "2 columns",
    words: "columns side by side two layout",
    Icon: Columns2,
    text: false,
  },
  {
    id: "columns3",
    label: "3 columns",
    words: "columns side by side three layout",
    Icon: Columns3,
    text: false,
  },
  {
    id: "contents",
    label: "Table of contents",
    words: "contents toc index overview",
    Icon: TableOfContents,
    text: false,
  },
  {
    id: "equation",
    label: "Equation",
    hint: "$$",
    words: "math formula latex katex",
    Icon: Sigma,
    text: false,
  },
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

const cell = (type: string): JSONContent => ({ type, content: [{ type: "paragraph" }] });
const row = (type: string) => ({ type: "tableRow", content: [cell(type), cell(type), cell(type)] });
const emptyTable = (): JSONContent => ({
  type: "table",
  content: [row("tableHeader"), row("tableCell"), row("tableCell")],
});

// the blocks that are there as soon as they are picked
export const READY: Partial<Record<BlockId, () => JSONContent>> = {
  divider: () => ({ type: "horizontalRule" }),
  table: emptyTable,
  columns2: () => emptyColumns(2),
  columns3: () => emptyColumns(3),
  contents: () => ({ type: "contents" }),
  equation: () => ({ type: "equation" }),
};
