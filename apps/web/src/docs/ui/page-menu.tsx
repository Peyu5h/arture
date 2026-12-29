import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Kbd,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  toast,
} from "@arture/ui";
import {
  Check,
  Copy,
  Ellipsis,
  FileUp,
  FolderInput,
  ImageOff,
  ImagePlus,
  Keyboard,
  type LucideIcon,
  Moon,
  MoveHorizontal,
  Sun,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { duplicateDoc } from "@/lib/duplicate";
import { docHref, localDocs } from "@/lib/local-docs";
import type { Page } from "../session";
import { useCover } from "./cover";
import { MovePage } from "./move-page";

const i = { strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

type Row = [string, LucideIcon, () => void, boolean?];

export function PageMenu({
  id,
  page,
  words,
  onCover,
  onImport,
}: {
  id: string;
  page: Page;
  words: string;
  onCover: () => void;
  onImport: () => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [dialog, setDialog] = useState<"keys" | "move" | "delete" | null>(null);
  const wide = useSyncExternalStore(page.subscribe, page.wide, page.wide);
  const cover = useCover(page);
  const held = localDocs.list().some((d) => d.parent === id);
  const dark = resolvedTheme === "dark";
  const rows: (Row | null)[] = [
    ["Full width", MoveHorizontal, () => page.setWide(!wide), wide],
    [cover ? "Change cover" : "Add cover", ImagePlus, onCover],
    ...(cover ? [["Remove cover", ImageOff, () => page.setCover(null)] as Row] : []),
    [dark ? "Light mode" : "Dark mode", dark ? Sun : Moon, () => setTheme(dark ? "light" : "dark")],
    null,
    ["Open a file here", FileUp, onImport],
    [
      "Make a copy",
      Copy,
      async () => {
        const r = await duplicateDoc(id);
        if (r.ok) router.push(docHref(r.doc));
        else toast.error(r.error);
      },
    ],
    ["Move to", FolderInput, () => setDialog("move")],
    ["Keyboard shortcuts", Keyboard, () => setDialog("keys")],
    null,
  ];
  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label="Page menu"
          className={`${iconBtn} data-[state=open]:bg-surface-active`}
        >
          <Ellipsis size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
        </MenuTrigger>
        <MenuContent align="end" className="w-56">
          {rows.map((r, n) =>
            r ? (
              <MenuItem key={r[0]} onSelect={r[2]}>
                {(([, Icon]) => (
                  <Icon {...i} />
                ))(r)}
                {r[0]}
                {r[3] && <Check className="ml-auto" strokeWidth={1.5} aria-label="On" />}
              </MenuItem>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: two fixed lines
              <MenuSeparator key={n} />
            ),
          )}
          <MenuItem variant="danger" onSelect={() => setDialog("delete")}>
            <Trash2 {...i} /> Delete
          </MenuItem>
          <MenuSeparator />
          <p className="px-2 py-1 text-fg-subtle text-xs tabular-nums">{words}</p>
        </MenuContent>
      </Menu>
      <Dialog open={dialog === "keys"} onOpenChange={() => setDialog(null)}>
        <Shortcuts />
      </Dialog>
      <Dialog open={dialog === "move"} onOpenChange={() => setDialog(null)}>
        <MovePage id={id} onDone={() => setDialog(null)} />
      </Dialog>
      <Dialog open={dialog === "delete"} onOpenChange={() => setDialog(null)}>
        <DialogContent
          title={`Delete "${localDocs.get(id)?.title}"?`}
          description={`It is removed from this device. This cannot be undone.${held ? " The pages in it are kept." : ""}`}
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                const up = localDocs.get(id)?.parent;
                const next = up && localDocs.get(up);
                localDocs.remove(id);
                router.push(next ? docHref(next) : "/app");
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const KEYS: Record<string, [string, string][]> = {
  Blocks: [
    ["Add a block", "/"],
    ["Text", "Mod Alt 0"],
    ["Heading 1, 2, 3", "Mod Alt 1"],
    ["Task list", "Mod Alt 4"],
    ["Bulleted list", "Mod Alt 5"],
    ["Numbered list", "Mod Alt 6"],
    ["Callout", "Mod Alt 7"],
    ["Code", "Mod Alt 8"],
    ["Select the block", "Esc"],
    ["Block menu", "Mod /"],
    ["Move up or down", "Mod Shift ↑"],
    ["Duplicate", "Mod D"],
    ["Tick a task", "Mod Enter"],
  ],
  Text: [
    ["Bold", "Mod B"],
    ["Italic", "Mod I"],
    ["Underline", "Mod U"],
    ["Strikethrough", "Mod Shift X"],
    ["Code", "Mod E"],
    ["Highlight", "Mod Shift H"],
    ["Centre the line", "Mod Shift E"],
    ["Link", "Mod K"],
  ],
  "While typing": [
    ["Heading", "# ## ###"],
    ["Bulleted list", "-"],
    ["Numbered list", "1."],
    ["Task", "[]"],
    ["Quote", ">"],
    ["Toggle", ">>"],
    ["Link to a page", "@"],
    ["Code", "```"],
    ["Divider", "---"],
  ],
  Page: [
    ["Write with Arture", "Mod J"],
    ["Comment", "Mod Alt M"],
    ["Find", "Mod F"],
    ["Replace", "Mod Alt F"],
    ["Undo", "Mod Z"],
    ["Redo", "Mod Shift Z"],
  ],
};

const Shortcuts = () => (
  <DialogContent title="Keyboard shortcuts" size="lg" className="doc-keys overflow-y-auto">
    <div className="columns-2 gap-8 max-sm:columns-1">
      {Object.entries(KEYS).map(([name, rows]) => (
        <section key={name} className="mb-4 break-inside-avoid">
          <h3 className="mb-1 text-fg-muted text-xs">{name}</h3>
          <dl>
            {rows.map(([label, keys]) => (
              <div key={label} className="flex h-7 items-center justify-between gap-4">
                <dt>{label}</dt>
                <dd>
                  <Kbd>{name === "While typing" ? keys : keyLabel(keys)}</Kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </DialogContent>
);
