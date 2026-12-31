import type { Extensions } from "@tiptap/core";
import { Bold } from "@tiptap/extension-bold";
import { Code } from "@tiptap/extension-code";
import { Document } from "@tiptap/extension-document";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Heading } from "@tiptap/extension-heading";
import { Highlight } from "@tiptap/extension-highlight";
import { HorizontalRule } from "@tiptap/extension-horizontal-rule";
import { Italic } from "@tiptap/extension-italic";
import { Link } from "@tiptap/extension-link";
import { BulletList, ListItem, OrderedList, TaskItem, TaskList } from "@tiptap/extension-list";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Strike } from "@tiptap/extension-strike";
import {
  renderTableToMarkdown,
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import { Text } from "@tiptap/extension-text";
import { Underline } from "@tiptap/extension-underline";
import { Callout, Quote } from "./nodes/callout";
import { CodeBlock } from "./nodes/code";
import { Column, Columns } from "./nodes/columns";
import { Contents } from "./nodes/contents";
import { Design } from "./nodes/design";
import { Equation, Formula } from "./nodes/formula";
import { Aligned, InkMark } from "./nodes/look";
import { PageLink } from "./nodes/page-link";
import { Picture } from "./nodes/picture";
import { Toggle } from "./nodes/toggle";

// everything a document can hold: the editor, the converters and the tests share it
export const content: Extensions = [
  Document,
  Paragraph,
  Text,
  HardBreak,
  Heading.configure({ levels: [1, 2, 3] }),
  Bold,
  Italic,
  // other apps know the tag, not our own sign for it
  Underline.extend({ renderMarkdown: (node, h) => `<u>${h.renderChildren(node)}</u>` }),
  Strike,
  Code,
  Highlight,
  InkMark,
  Aligned,
  Link.configure({ openOnClick: false, HTMLAttributes: { target: null, rel: "noopener" } }),
  BulletList,
  OrderedList,
  ListItem,
  TaskList,
  TaskItem.configure({ nested: true }),
  Quote,
  Callout,
  Toggle,
  HorizontalRule,
  CodeBlock,
  Table.extend({
    renderMarkdown: (node, h) => renderTableToMarkdown(node, h).trim(),
  }).configure({ resizable: true, cellMinWidth: 80, lastColumnResizable: false }),
  TableRow,
  TableHeader,
  TableCell,
  Picture,
  Design,
  PageLink,
  Columns,
  Column,
  Contents,
  Equation,
  Formula,
];
