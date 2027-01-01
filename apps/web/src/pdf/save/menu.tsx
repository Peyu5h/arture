import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { Download } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { pagesOf } from "../commands";
import type { PdfSession } from "../session";
import { useSession } from "../use-session";
import { readRange, sayRange } from "./range";
import type { Format } from "./save";

const FORMATS = [
  { value: "pdf", label: "PDF" },
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "docx", label: "Word" },
  { value: "txt", label: "Text" },
] as const;

const SIZES = [
  { value: "full", label: "Full quality" },
  { value: "light", label: "Easy to send" },
] as const;

const NOTES: Partial<Record<Format, string>> = {
  docx: "Headings, paragraphs and lists, without pictures, columns and tables.",
  txt: "Only the words.",
};

export function SaveMenu({ s }: { s: PdfSession }) {
  useSession(s);
  return (
    <Popover open={!!s.saving} onOpenChange={(o) => s.set("saving", o ? "all" : null)}>
      <PopoverTrigger asChild>
        <Button className="ml-1" disabled={s.empty || !!s.busy}>
          <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
          {s.busy === "Saving" ? "Saving…" : "Save"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-76 p-3" aria-label="Save">
        <SaveForm key={s.saving} s={s} />
      </PopoverContent>
    </Popover>
  );
}

function SaveForm({ s }: { s: PdfSession }) {
  const count = s.pages.length;
  const at = new Map(s.pages.map((p, i) => [p.id, i]));
  const chosen = sayRange(pagesOf(s).map((id) => at.get(id)!));
  const [format, setFormat] = useState<Format>("pdf");
  const [range, setRange] = useState(s.saving === "chosen" ? chosen : `1-${count}`);
  const [each, setEach] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [size, setSize] = useState<"full" | "light">("full");
  useEffect(() => {
    // a line that is being written is a part of the file once it is closed
    s.use("select");
    s.hasForm().then(setForm, () => undefined);
  }, [s]);
  const pages = readRange(range, count);
  const every = each ? Number(each) : 0;
  const parts = pages ? split(pages, every) : [];
  const fine = pages && (!each || (Number.isInteger(every) && every > 0));

  const go = () => {
    const ids = parts.map((part) => part.map((n) => s.pages[n]!.id));
    s.set("saving", null);
    void s.during("Saving", async () => {
      const { save } = await import("./save");
      const out = await save(s, {
        format,
        parts: ids,
        fixed,
        light: size === "light",
        ...(password && { password }),
      });
      toast(`Saved ${out.name}`, {
        description: `${(out.blob.size / 1024 / 1024).toFixed(2)} MB, in your downloads`,
      });
    });
  };

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (fine) go();
      }}
    >
      <Field label="Format" note={NOTES[format]}>
        <SegmentedControl
          label="Format"
          items={FORMATS}
          value={format}
          onChange={setFormat}
          className="w-full [&>*]:flex-1"
        />
      </Field>
      {count > 1 && (
        <Field
          label="Pages"
          note={pages ? undefined : `Write pages like 1-3, 5. There are ${count}.`}
        >
          <Input
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Pages"
            aria-invalid={!pages}
          />
        </Field>
      )}
      {format === "pdf" && count > 1 && (
        <Field
          label="Split"
          note={each && fine ? `${parts.length} files, in a zip` : "Leave it empty for one file"}
        >
          <span className="flex items-center gap-2 text-xs">
            A new file every
            <Input
              inputMode="numeric"
              value={each}
              onChange={(e) => setEach(e.target.value.trim())}
              aria-label="Pages in each file"
              aria-invalid={!fine}
              className="w-14"
            />
            pages
          </span>
        </Field>
      )}
      {format === "pdf" && (
        <Field
          label="Size"
          note={size === "light" ? "Pictures are made smaller. Words stay sharp." : undefined}
        >
          <SegmentedControl
            label="Size"
            items={SIZES}
            value={size}
            onChange={setSize}
            className="w-full [&>*]:flex-1"
          />
        </Field>
      )}
      {format === "pdf" && (
        <Field
          label="Password"
          note="Who opens the file has to know it. Nobody can get it back for you."
        >
          <Input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label="Password"
            placeholder="None"
          />
        </Field>
      )}
      {format === "pdf" && form && (
        <label className="flex items-start gap-2 text-xs">
          <input
            type="checkbox"
            checked={fixed}
            onChange={(e) => setFixed(e.target.checked)}
            className="mt-0.5 accent-fg"
          />
          Make the form a part of the pages, so nobody can change it
        </label>
      )}
      <Button type="submit" variant="primary" className="w-full" disabled={!fine}>
        Download
      </Button>
    </form>
  );
}

function split(pages: readonly number[], size: number) {
  if (!size) return [pages];
  return Array.from({ length: Math.ceil(pages.length / size) }, (_, i) =>
    pages.slice(i * size, (i + 1) * size),
  );
}

const Field = ({
  label,
  note,
  children,
}: {
  label: string;
  note?: string | undefined;
  children: ReactNode;
}) => (
  <div>
    <p className="mb-1.5 text-fg-muted text-xs">{label}</p>
    {children}
    {note && <p className="mt-1.5 text-2xs text-fg-subtle">{note}</p>}
  </div>
);
