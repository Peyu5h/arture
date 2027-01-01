"use client";

import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
} from "@arture/ui";
import {
  FileImage,
  FileText,
  Film,
  ImageUp,
  Monitor,
  Moon,
  Presentation,
  SquareDashed,
  Sun,
  Palette as Swatch,
  Table2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, type RefObject, useEffect, useState } from "react";
import { STARTS } from "@/docs/ui/start-art";
import { docHref, type LocalDoc, sizeLabel } from "@/lib/local-docs";
import { GROUPS, SIZES, type Size, sizeText, VIDEO_SIZES } from "@/lib/presets";
import { setTheme, THEMES, themeName } from "@/lib/theme";
import { SHEET_STARTS } from "@/sheet/start-list";
import { useMaker } from "./start/make";

const slides = new Set<Size>(GROUPS.Slides);

export function Palette({
  open,
  onOpenChange,
  docs,
  typed,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  docs: LocalDoc[];
  // what was typed before this was here
  typed: RefObject<string | null>;
}) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (open) setQuery(typed.current ?? "");
    typed.current = null;
  }, [open, typed]);
  const router = useRouter();
  const make = useMaker();
  const { setTheme: setMode } = useTheme();
  const item = (name: string, icon: ReactNode, run: () => void, note = "", more = "") => (
    <CommandItem
      key={`${name} ${note}`}
      value={`${name} ${note} ${more}`}
      onSelect={() => {
        onOpenChange(false);
        run();
      }}
    >
      {icon} <span className="truncate">{name}</span>
      <span className="ml-auto shrink-0 text-fg-muted text-xs tabular-nums">{note}</span>
    </CommandItem>
  );
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} label="Search or start something">
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="A design of yours, a size, a template"
      />
      <CommandList>
        <CommandEmpty>No matches</CommandEmpty>
        {docs.length > 0 && (
          <CommandGroup heading="Yours">
            {docs
              .slice(0, 8)
              .map((d) =>
                item(d.title, <FileImage />, () => router.push(docHref(d)), sizeLabel(d), d.id),
              )}
          </CommandGroup>
        )}
        <CommandGroup heading="Start">
          {SIZES.map((s) =>
            slides.has(s)
              ? item(
                  `${s.name} slides`,
                  <Presentation />,
                  () => make.design(s, "", "deck"),
                  sizeText(s),
                  "new",
                )
              : item(s.name, <SquareDashed />, () => make.design(s), sizeText(s), "new blank"),
          )}
          {item("Your own size", <SquareDashed />, make.ownSize, "px, mm, cm, in", "new custom")}
          {VIDEO_SIZES.map((s) =>
            item(`${s.name} video`, <Film />, () => make.video(s), sizeText(s), "new"),
          )}
          {STARTS.map(({ id, label }) =>
            item(
              label,
              <FileText />,
              () => make.doc(id === "blank" ? {} : { start: id }),
              "Document",
              "new",
            ),
          )}
          {SHEET_STARTS.map(({ id, label }) =>
            item(
              label,
              <Table2 />,
              () => make.sheet(id === "blank" ? {} : { start: { id, title: label } }),
              "Sheet",
              "new spreadsheet excel",
            ),
          )}
          {item(
            "Edit a photo",
            <ImageUp />,
            make.pickPhoto,
            "",
            "remove background crop expand adjust",
          )}
          {item("Import files", <Upload />, make.pickFiles, "", "open upload")}
        </CommandGroup>
        <CommandGroup heading="Appearance">
          {THEMES.map((t) => item(`Theme: ${themeName(t)}`, <Swatch />, () => setTheme(t)))}
          {item("Light mode", <Sun />, () => setMode("light"))}
          {item("Dark mode", <Moon />, () => setMode("dark"))}
          {item("Match system", <Monitor />, () => setMode("system"))}
        </CommandGroup>
      </CommandList>
    </CommandPalette>
  );
}
