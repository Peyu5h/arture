import type { ChainedCommands } from "@tiptap/core";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  type LucideIcon,
  PanelTop,
  Table,
  Trash2,
} from "lucide-react";

export type TableAction = {
  label: string;
  Icon: LucideIcon;
  run: (c: ChainedCommands) => ChainedCommands;
  danger?: true;
};

export const COLUMN: TableAction[] = [
  { label: "Insert column left", Icon: ArrowLeft, run: (c) => c.addColumnBefore() },
  { label: "Insert column right", Icon: ArrowRight, run: (c) => c.addColumnAfter() },
  { label: "Delete column", Icon: Trash2, run: (c) => c.deleteColumn(), danger: true },
];
export const ROW: TableAction[] = [
  { label: "Insert row above", Icon: ArrowUp, run: (c) => c.addRowBefore() },
  { label: "Insert row below", Icon: ArrowDown, run: (c) => c.addRowAfter() },
  { label: "Header row", Icon: PanelTop, run: (c) => c.toggleHeaderRow() },
  { label: "Delete row", Icon: Trash2, run: (c) => c.deleteRow(), danger: true },
];
export const WHOLE: TableAction = {
  label: "Delete table",
  Icon: Table,
  run: (c) => c.deleteTable(),
  danger: true,
};
