"use client";

import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  cn,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  toast,
} from "@arture/ui";
import { Copy, Ellipsis, ExternalLink, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentProps, type ReactNode, useState } from "react";
import { duplicateDoc } from "@/lib/duplicate";
import { docHref, type LocalDoc, localDocs } from "@/lib/local-docs";
import { ago } from "./ago";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

type Action = { label: string; icon: ReactNode; run: () => void; danger?: boolean; sep?: boolean };

export function DocCard({ doc, view }: { doc: LocalDoc; view: "grid" | "list" }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const actions: Action[] = [
    { label: "Open", icon: <ExternalLink {...icon} />, run: () => router.push(docHref(doc)) },
    { label: "Rename", icon: <Pencil {...icon} />, run: () => setDialog("rename") },
    {
      label: "Duplicate",
      icon: <Copy {...icon} />,
      run: async () => {
        const r = await duplicateDoc(doc.id);
        if (r.ok) toast.success(`Duplicated "${doc.title}"`);
        else toast.error(r.error);
      },
    },
    {
      label: doc.starred ? "Remove star" : "Star",
      icon: <Star {...icon} />,
      run: () => localDocs.star(doc.id, !doc.starred),
    },
    {
      label: "Delete",
      icon: <Trash2 {...icon} />,
      run: () => setDialog("delete"),
      danger: true,
      sep: true,
    },
  ];

  const more = (
    <Menu>
      <MenuTrigger asChild>
        <Button
          variant={view === "grid" ? "secondary" : "ghost"}
          size="icon"
          aria-label={`Actions for ${doc.title}`}
          className={cn(
            view === "grid" &&
              "absolute top-2 right-2 opacity-0 transition-opacity duration-(--duration-fast) focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100",
          )}
        >
          <Ellipsis {...icon} />
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        {actions.map((a) => (
          <span key={a.label} className="contents">
            {a.sep && <MenuSeparator />}
            <MenuItem variant={a.danger ? "danger" : "default"} onSelect={a.run}>
              {a.icon} {a.label}
            </MenuItem>
          </span>
        ))}
      </MenuContent>
    </Menu>
  );

  return (
    <li className="group relative">
      <ContextMenu>
        <ContextMenuTrigger asChild>
          {view === "grid" ? <GridBody doc={doc} /> : <RowBody doc={doc} />}
        </ContextMenuTrigger>
        <ContextMenuContent>
          {actions.map((a) => (
            <span key={a.label} className="contents">
              {a.sep && <ContextMenuSeparator />}
              <ContextMenuItem variant={a.danger ? "danger" : "default"} onSelect={a.run}>
                {a.icon} {a.label}
              </ContextMenuItem>
            </span>
          ))}
        </ContextMenuContent>
      </ContextMenu>
      {view === "grid" ? (
        more
      ) : (
        <div className="absolute top-1/2 right-2 -translate-y-1/2">{more}</div>
      )}
      {doc.starred && view === "grid" && (
        <Star
          aria-label="Starred"
          size={14}
          strokeWidth={1.5}
          className="absolute top-3 left-3 fill-fg text-fg"
        />
      )}
      <Dialog open={dialog === "rename"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent title="Rename design">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = String(new FormData(e.currentTarget).get("title") ?? "").trim();
              if (t) localDocs.update(doc.id, { title: t });
              setDialog(null);
            }}
            className="flex flex-col gap-4"
          >
            <Input name="title" aria-label="Name" defaultValue={doc.title} autoFocus />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="primary">
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === "delete"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent
          title={`Delete "${doc.title}"?`}
          description="It is removed from this device. This cannot be undone."
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                localDocs.remove(doc.id);
                setDialog(null);
                toast.success(`Deleted "${doc.title}"`);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function Thumb({ doc, pad }: { doc: LocalDoc; pad: string }) {
  const thumb = localDocs.thumb(doc.id);
  return (
    <div className={cn("absolute flex items-center justify-center", pad)}>
      {thumb ? (
        // biome-ignore lint/performance/noImgElement: local data url thumbnail
        <img
          src={thumb}
          alt=""
          width={doc.w}
          height={doc.h}
          className="h-auto max-h-full w-auto max-w-full object-contain ring-1 ring-a-5"
        />
      ) : (
        <div
          className="max-h-full max-w-full bg-canvas-page ring-1 ring-a-5"
          style={{
            aspectRatio: `${doc.w} / ${doc.h}`,
            [doc.w >= doc.h ? "width" : "height"]: "100%",
          }}
        />
      )}
    </div>
  );
}

type BodyProps = { doc: LocalDoc } & Omit<ComponentProps<typeof Link>, "href">;

function GridBody({ doc, ...rest }: BodyProps) {
  return (
    <Link
      {...rest}
      href={docHref(doc)}
      className="block rounded-md focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
    >
      <div className="relative aspect-4/3 overflow-hidden rounded-md border border-border bg-canvas transition-colors duration-(--duration-fast) group-hover:border-border-control">
        <Thumb doc={doc} pad="inset-4" />
      </div>
      <p className="mt-2.5 truncate pr-2 font-medium text-sm">{doc.title}</p>
      <p className="text-fg-muted text-xs tabular-nums">
        {doc.kind === "video" ? "Video" : `${doc.w} × ${doc.h}`} · {ago(doc.updatedAt)}
      </p>
    </Link>
  );
}

function RowBody({ doc, ...rest }: BodyProps) {
  return (
    <Link
      {...rest}
      href={docHref(doc)}
      className="flex h-12 items-center gap-3 rounded-md px-2 pr-12 transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-sm border border-border bg-canvas">
        <Thumb doc={doc} pad="inset-1" />
      </div>
      <span className="min-w-0 flex-1 truncate font-medium text-sm">
        {doc.title}
        {doc.starred && (
          <Star
            aria-label="Starred"
            size={12}
            strokeWidth={1.5}
            className="ml-1.5 inline fill-fg align-baseline"
          />
        )}
      </span>
      <span className="hidden w-28 text-fg-muted text-xs tabular-nums sm:block">
        {doc.w} × {doc.h}
      </span>
      <span className="w-28 text-right text-fg-muted text-xs">{ago(doc.updatedAt)}</span>
    </Link>
  );
}
