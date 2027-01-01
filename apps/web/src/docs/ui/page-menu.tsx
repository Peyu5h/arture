import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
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
  type LucideIcon,
  Moon,
  MoveHorizontal,
  Sun,
  TextSearch,
  Trash2,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { iconBtn } from "@/editor/toolbar";
import { duplicateDoc } from "@/lib/duplicate";
import { docHref, localDocs } from "@/lib/local-docs";
import { isLook, LOOK_IDS, LOOKS, loadLook } from "../looks";
import type { Page } from "../session";
import { useCover } from "./cover";

const i = { strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// read when they are asked for
const MovePage = dynamic(() => import("./move-page"), { ssr: false });

type Row = [string, LucideIcon, () => void, boolean?];

export function PageMenu({
  id,
  page,
  words,
  onFind,
  onCover,
  onImport,
}: {
  id: string;
  page: Page;
  words: string;
  onFind: () => void;
  onCover: () => void;
  onImport: () => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [dialog, setDialog] = useState<"move" | "delete" | null>(null);
  const wide = useSyncExternalStore(page.subscribe, page.wide, page.wide);
  const look = useSyncExternalStore(page.subscribe, page.look, page.look);
  const cover = useCover(page);
  const held = localDocs.list().some((d) => d.parent === id);
  const dark = resolvedTheme === "dark";
  const rows: (Row | null)[] = [
    ["Find and replace", TextSearch, onFind],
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
    null,
  ];
  return (
    <>
      <Menu onOpenChange={(open) => open && void Promise.all(LOOK_IDS.map(loadLook))}>
        <MenuTrigger
          aria-label="Page menu"
          className={`${iconBtn} data-[state=open]:bg-surface-active`}
        >
          <Ellipsis size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
        </MenuTrigger>
        <MenuContent align="end" className="w-60">
          <MenuRadioGroup
            aria-label="Page style"
            value={look}
            onValueChange={(v) => isLook(v) && page.setLook(v)}
            className="grid grid-cols-4"
          >
            {LOOK_IDS.map((id) => (
              <MenuRadioItem
                key={id}
                value={id}
                onSelect={(e) => e.preventDefault()}
                className="h-13 flex-col justify-center gap-0.5 p-0 text-fg-muted text-xs aria-checked:bg-surface-active aria-checked:text-fg [&>span:last-child:not(:nth-child(2))]:hidden"
              >
                <span
                  aria-hidden
                  className="text-fg text-xl leading-6"
                  style={{ fontFamily: LOOKS[id].head || undefined }}
                >
                  Ag
                </span>
                <span>{LOOKS[id].label}</span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
          <MenuSeparator />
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
