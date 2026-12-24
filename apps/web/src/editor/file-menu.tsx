"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  toast,
} from "@arture/ui";
import {
  ChevronDown,
  Command as CommandIcon,
  Copy,
  Download,
  Pencil,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { duplicateDoc } from "@/lib/duplicate";
import { localDocs, UNTITLED } from "@/lib/local-docs";
import { keyLabel } from "./key-label";

const ic = { strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
export const TITLE_ID = "design-title";

export function FileMenu({
  docId,
  canExport,
  onExport,
  onPalette,
}: {
  docId: string;
  canExport: boolean;
  onExport: () => void;
  onPalette: () => void;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const renaming = useRef(false);
  const title = () => localDocs.get(docId)?.title ?? UNTITLED;
  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label="Main menu"
          className="flex h-8 shrink-0 items-center gap-1 rounded-sm px-2 text-fg-muted outline-none transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active data-[state=open]:bg-surface-active data-[state=open]:text-fg"
        >
          <LogoMark className="h-3.5" />
          <ChevronDown size={12} {...ic} />
        </MenuTrigger>
        <MenuContent
          align="start"
          className="min-w-56"
          onCloseAutoFocus={(e) => {
            // rename moves on to the title instead of back to the menu button
            if (!renaming.current) return;
            renaming.current = false;
            e.preventDefault();
            (document.getElementById(TITLE_ID) as HTMLInputElement | null)?.select();
          }}
        >
          <MenuItem
            onSelect={() => {
              const d = localDocs.get(docId);
              router.push(`/app/d/${localDocs.create(d?.w ?? 1080, d?.h ?? 1080).id}`);
            }}
          >
            <Plus {...ic} />
            New design
          </MenuItem>
          <MenuSeparator />
          <MenuItem
            onSelect={() => {
              renaming.current = true;
            }}
          >
            <Pencil {...ic} />
            Rename
          </MenuItem>
          <MenuItem
            onSelect={async () => {
              const r = await duplicateDoc(docId);
              if (!r.ok) return void toast.error(r.error);
              toast.success(`Made a copy of "${title()}"`);
              router.push(`/app/d/${r.doc.id}`);
            }}
          >
            <Copy {...ic} />
            Make a copy
          </MenuItem>
          <MenuItem disabled={!canExport} shortcut={keyLabel("Mod Shift E")} onSelect={onExport}>
            <Download {...ic} />
            Export…
          </MenuItem>
          <MenuSeparator />
          <MenuItem shortcut={keyLabel("Mod K")} onSelect={onPalette}>
            <CommandIcon {...ic} />
            Search actions
          </MenuItem>
          <MenuItem onSelect={() => router.push("/app/settings")}>
            <Settings {...ic} />
            Settings
          </MenuItem>
          <MenuSeparator />
          <MenuItem variant="danger" onSelect={() => setConfirm(true)}>
            <Trash2 {...ic} />
            Delete design
          </MenuItem>
        </MenuContent>
      </Menu>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent
          title={`Delete "${title()}"?`}
          description="It is removed from this device. This cannot be undone."
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                const t = title();
                // the open connection closes on navigation, then the database delete runs
                localDocs.remove(docId);
                setConfirm(false);
                toast.success(`Deleted "${t}"`);
                router.push("/app");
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
