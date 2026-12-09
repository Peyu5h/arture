"use client";

import {
  Button,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@arture/ui";
import { Copy, FilePlus, Layers, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Overlays() {
  const [palette, setPalette] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Menu>
          <MenuTrigger asChild>
            <Button>Menu</Button>
          </MenuTrigger>
          <MenuContent align="start">
            <MenuLabel>Selection</MenuLabel>
            <MenuItem shortcut="⌘D">
              <Copy {...icon} /> Duplicate
            </MenuItem>
            <MenuItem shortcut="⌘G">
              <Layers {...icon} /> Group
            </MenuItem>
            <MenuItem disabled>Ungroup</MenuItem>
            <MenuSeparator />
            <MenuItem variant="danger" shortcut="Del">
              <Trash2 {...icon} /> Delete
            </MenuItem>
          </MenuContent>
        </Menu>

        <div className="w-40">
          <Select defaultValue="1080">
            <SelectTrigger aria-label="Size">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1080">1080 × 1080</SelectItem>
              <SelectItem value="1920">1920 × 1080</SelectItem>
              <SelectItem value="a4">A4</SelectItem>
              <SelectItem value="x" disabled>
                Custom
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button>Dialog</Button>
          </DialogTrigger>
          <DialogContent
            title="Rename document"
            description="Names show in the dashboard and the tab title."
          >
            <Input defaultValue="Untitled" aria-label="Name" />
            <DialogFooter>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="primary">Save</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button onClick={() => toast("Exported PNG", { description: "1080 × 1080, 2x" })}>
          Toast
        </Button>
        <Button onClick={() => toast.success("Saved")}>Success</Button>
        <Button
          onClick={() =>
            toast.error("Upload failed", { action: { label: "Retry", onClick: () => {} } })
          }
        >
          Error
        </Button>
        <Button onClick={() => setPalette(true)}>
          <Search {...icon} /> Command <span className="font-mono text-2xs text-fg-subtle">⌘K</span>
        </Button>
      </div>

      <ContextMenu>
        <ContextMenuTrigger className="flex h-16 items-center justify-center rounded-md border border-border border-dashed text-fg-muted text-xs">
          Right-click here
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem shortcut="⌘C">Copy</ContextMenuItem>
          <ContextMenuItem shortcut="⌘V">Paste</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="danger">Delete</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <Tabs defaultValue="design" className="rounded-md border border-border">
        <TabsList>
          <TabsTrigger value="design">Design</TabsTrigger>
          <TabsTrigger value="prototype">Prototype</TabsTrigger>
          <TabsTrigger value="export" disabled>
            Export
          </TabsTrigger>
        </TabsList>
        <TabsContent value="design" className="p-3 text-fg-muted text-xs">
          Design properties
        </TabsContent>
        <TabsContent value="prototype" className="p-3 text-fg-muted text-xs">
          Prototype links
        </TabsContent>
      </Tabs>

      <div className="h-40 overflow-hidden rounded-md border border-border">
        <ResizableGroup>
          <ResizablePanel
            defaultSize="30"
            minSize="20"
            className="bg-surface p-3 text-fg-muted text-xs"
          >
            Layers
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel className="bg-canvas p-3 text-fg-muted text-xs">Canvas</ResizablePanel>
        </ResizableGroup>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette}>
        <CommandInput placeholder="Search or run a command" />
        <CommandList>
          <CommandEmpty>No results</CommandEmpty>
          <CommandGroup heading="Create">
            <CommandItem shortcut="⌘N" onSelect={() => setPalette(false)}>
              <FilePlus /> New design
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Edit">
            <CommandItem shortcut="⌘D">
              <Copy /> Duplicate
            </CommandItem>
            <CommandItem disabled>
              <Layers /> Group
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandPalette>
    </div>
  );
}
