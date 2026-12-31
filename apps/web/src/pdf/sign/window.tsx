import type { Point } from "@arture/pdf";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogFooter,
  Input,
  SegmentedControl,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@arture/ui";
import { FileUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import { registerFont } from "@/lib/font-catalogue";
import type { PdfSession } from "../session";
import { forgetSignature, keepSignature, keptSignatures, type Signature } from "./kept";
import { Pad } from "./pad";
import { inkOnly } from "./paper";
import { sign, strokesOf } from "./place";

const FONTS = ["Dancing Script", "Caveat", "Shadows Into Light", "Pacifico"];
const INKS = [
  { value: "#111111", label: "Black" },
  { value: "#1d3fae", label: "Blue" },
] as const;
type Ink = (typeof INKS)[number]["value"];

export function SignWindow({
  s,
  where,
}: {
  s: PdfSession;
  where: NonNullable<PdfSession["signing"]>;
}) {
  const [kept, setKept] = useState(keptSignatures);
  const [how, setHow] = useState("draw");
  const [color, setColor] = useState<Ink>("#111111");
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [text, setText] = useState("");
  const [font, setFont] = useState(FONTS[0]!);
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    for (const f of FONTS) registerFont(f);
  }, []);
  useEffect(() => () => URL.revokeObjectURL(picture?.url ?? ""), [picture]);

  const made: Signature | File | null =
    how === "draw"
      ? strokes.length
        ? { kind: "drawn", strokes, color }
        : null
      : how === "type"
        ? text.trim()
          ? { kind: "typed", text: text.trim(), font, color }
          : null
        : (picture?.file ?? null);

  const use = (signature: Signature | File) => {
    if (!(signature instanceof File)) keepSignature(signature);
    s.set("signing", null);
    void s.during("Signing", () => sign(s, signature, where));
  };
  const take = async (file: File | undefined) => {
    const photo = file && (await createImageBitmap(file).catch(() => null));
    if (!photo) return file && toast.error(`${file.name} could not be read as an image`);
    const ink = await inkOnly(photo);
    photo.close();
    if (ink) setPicture({ file: ink, url: URL.createObjectURL(ink) });
    else toast("No signature was found in this picture");
  };

  return (
    <Dialog open onOpenChange={() => s.set("signing", null)}>
      <DialogContent size="md" title="Your signature">
        {kept.length > 0 && (
          <ul aria-label="Used before" className="flex gap-2">
            {kept.map((k) => (
              <li key={JSON.stringify(k)} className="relative min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={k.kind === "typed" ? `Use ${k.text}` : "Use your drawn signature"}
                  onClick={() => use(k)}
                  className="grid h-16 w-full place-items-center overflow-hidden rounded-md border border-border bg-white px-6 hover:border-fg focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Look signature={k} />
                </button>
                <button
                  type="button"
                  aria-label="Forget this signature"
                  onClick={() => {
                    forgetSignature(k);
                    setKept(keptSignatures());
                  }}
                  className="absolute top-1 right-1 grid size-5 place-items-center rounded-sm text-neutral-600 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X size={12} strokeWidth={1.5} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Tabs value={how} onValueChange={setHow}>
          <div className="flex items-end justify-between">
            <TabsList className="flex-1 px-0">
              <TabsTrigger value="draw">Draw</TabsTrigger>
              <TabsTrigger value="type">Type</TabsTrigger>
              <TabsTrigger value="photo">Photo</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="draw" className="pt-3">
            <Pad strokes={strokes} color={color} onChange={setStrokes} />
          </TabsContent>
          <TabsContent value="type" className="space-y-3 pt-3">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
              maxLength={60}
            />
            <div role="radiogroup" aria-label="Handwriting" className="grid grid-cols-2 gap-2">
              {FONTS.map((f) => (
                // biome-ignore lint/a11y/useSemanticElements: a button shows the name in its own hand
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={f === font}
                  aria-label={f}
                  onClick={() => setFont(f)}
                  className={cn(
                    "h-14 truncate rounded-md border border-border bg-white px-3 text-2xl focus-visible:outline-2 focus-visible:outline-ring",
                    f === font && "ring-2 ring-ring",
                  )}
                  style={{ fontFamily: `"${f}"`, color }}
                >
                  {text || "Your name"}
                </button>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="photo" className="pt-3">
            <label className="grid h-42 cursor-pointer place-items-center rounded-md border border-border border-dashed bg-white text-neutral-600 focus-within:outline-2 focus-within:outline-ring hover:border-fg">
              {picture ? (
                // biome-ignore lint/performance/noImgElement: a local file
                <img src={picture.url} alt="Your signature" className="max-h-36 max-w-full px-4" />
              ) : (
                <span className="flex flex-col items-center gap-2 text-xs">
                  <FileUp size={20} strokeWidth={1.25} aria-hidden />A photo of your signature on
                  white paper
                </span>
              )}
              <input
                type="file"
                accept="image/*"
                aria-label="Choose a photo of your signature"
                className="sr-only"
                onChange={(e) => void take(e.target.files?.[0])}
              />
            </label>
          </TabsContent>
        </Tabs>
        <p className="text-fg-muted text-xs">
          This puts a picture of your signature on the page. It does not prove who signed, the way a
          certificate does.
        </p>
        <DialogFooter className="items-center">
          {how !== "photo" && (
            <SegmentedControl label="Ink" items={INKS} value={color} onChange={setColor} />
          )}
          {how === "draw" && (
            <Button variant="ghost" disabled={!strokes.length} onClick={() => setStrokes([])}>
              Clear
            </Button>
          )}
          <Button
            variant="primary"
            className="ml-auto"
            disabled={!made}
            onClick={() => made && use(made)}
          >
            Sign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Look({ signature }: { signature: Signature }) {
  if (signature.kind === "typed")
    return (
      <span
        className="max-w-full truncate text-xl"
        style={{ fontFamily: `"${signature.font}"`, color: signature.color }}
      >
        {signature.text}
      </span>
    );
  const { w, h, d } = strokesOf(signature.strokes);
  return (
    <svg viewBox={`-4 -4 ${w + 8} ${h + 8}`} aria-hidden className="h-10 max-w-full">
      <path d={d} fill="none" stroke={signature.color} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}
