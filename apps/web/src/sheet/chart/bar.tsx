import {
  CHART_TYPES,
  type ChartSpec,
  changeChart,
  chartData,
  keptRect,
  readRef,
  rectName,
  refRect,
} from "@arture/sheet";
import {
  Input,
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  toast,
} from "@arture/ui";
import { ChevronDown, Palette, PanelsTopLeft, Settings2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type RefObject, useId, useState } from "react";
import { CHARTS } from "../bar/data";
import { icon, opener, tool } from "../bar/icons";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import type { Layout } from "../view/layout";
import { HEAD } from "../view/layout";
import { pictureOf, placeOf } from "./charts";
import { COLORS } from "./draw";

// above the chosen chart, and in view when the chart is only partly
export function followChart(el: HTMLElement | null, s: Session, at: Layout) {
  const spec = s.chart && s.sheet.charts.find((c) => c.id === s.chart);
  if (!el || !spec) return;
  const p = placeOf(s, spec);
  const x = at.side - at.sx + p.x * at.k + (spec.w * at.k - el.offsetWidth) / 2;
  const y = HEAD - at.sy + p.y * at.k - el.offsetHeight - 8;
  const left = Math.min(at.w - el.offsetWidth - 8, Math.max(8, x));
  el.style.transform = `translate(${left}px, ${Math.min(at.h - 60, Math.max(HEAD + 8, y))}px)`;
}

export function ChartBar({ s, bar }: { s: Session; bar: RefObject<HTMLDivElement | null> }) {
  useSteps(s);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const spec = s.sheet.charts.find((c) => c.id === s.chart);
  if (!spec) return null;
  const change = (patch: Partial<ChartSpec>) =>
    changeChart(s.book, s.sheet, spec.id, patch, Object.keys(patch).join());
  const use = async () => {
    setBusy(true);
    try {
      const pic = pictureOf(chartData(s.sheet, spec), spec, false, "Geist");
      if (!pic) return toast("There is nothing to draw yet");
      const { toDesign } = await import("./to-design");
      router.push(`/app/d/${await toDesign(pic, spec.title)}`);
    } catch (e) {
      toast("Could not make the design", { description: e instanceof Error ? e.message : "" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="Chart"
      className="absolute top-0 left-0 z-(--z-float) flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-1 shadow-md"
    >
      <Menu modal={false}>
        <MenuTrigger aria-label={`Type: ${CHARTS[spec.type]}`} className={opener}>
          {CHARTS[spec.type]}
          <ChevronDown size={10} strokeWidth={1.5} aria-hidden />
        </MenuTrigger>
        <MenuContent className="w-36">
          <MenuRadioGroup
            value={spec.type}
            onValueChange={(v) => change({ type: v as ChartSpec["type"] })}
          >
            {CHART_TYPES.map((t) => (
              <MenuRadioItem key={t} value={t}>
                {CHARTS[t]}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <Popover>
        <Tooltip label="Colour">
          <PopoverTrigger aria-label="Colour" className={opener}>
            <Palette {...icon} />
          </PopoverTrigger>
        </Tooltip>
        <PopoverContent className="flex w-auto gap-1.5 p-2" aria-label="Colour">
          {COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${i + 1}`}
              aria-pressed={(spec.color ?? COLORS[0]) === c}
              onClick={() => change({ color: c })}
              style={{ background: c }}
              className="size-5 rounded-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-pressed:outline-2 aria-pressed:outline-fg aria-pressed:outline-offset-1"
            />
          ))}
        </PopoverContent>
      </Popover>
      <Popover>
        <Tooltip label="Title and cells">
          <PopoverTrigger aria-label="Title and cells" className={opener}>
            <Settings2 {...icon} />
          </PopoverTrigger>
        </Tooltip>
        <PopoverContent className="w-64 space-y-3 p-3" aria-label="Title and cells">
          <Settings key={spec.id} s={s} spec={spec} change={change} />
        </PopoverContent>
      </Popover>
      <Tooltip label="Put it in a design">
        <button
          type="button"
          aria-label="Put it in a design"
          disabled={busy}
          onClick={use}
          className={tool}
        >
          <PanelsTopLeft {...icon} />
        </button>
      </Tooltip>
      <Tooltip label="Delete" keys="Del">
        <button
          type="button"
          aria-label="Delete the chart"
          onClick={() => {
            s.dropChart();
            s.focus();
          }}
          className={tool}
        >
          <Trash2 {...icon} />
        </button>
      </Tooltip>
    </div>
  );
}

function Settings({
  s,
  spec,
  change,
}: {
  s: Session;
  spec: ChartSpec;
  change: (p: Partial<ChartSpec>) => void;
}) {
  const [wrong, setWrong] = useState(false);
  const [title, cells] = [useId(), useId()];
  const range = keptRect(spec.range, s.sheet.rows, s.sheet.cols);
  return (
    <>
      <label htmlFor={title} className="block text-fg-muted text-xs">
        Title
        <Input
          id={title}
          defaultValue={spec.title}
          maxLength={120}
          onChange={(e) => change({ title: e.target.value })}
          className="mt-1 h-7 text-fg"
        />
      </label>
      <label htmlFor={cells} className="block text-fg-muted text-xs">
        Cells
        <Input
          id={cells}
          defaultValue={range ? rectName(range) : ""}
          aria-invalid={wrong}
          onChange={(e) => {
            const ref = readRef(e.target.value);
            setWrong(!ref);
            if (ref) change({ range: s.sheet.keep(refRect(ref)) });
          }}
          className="mt-1 h-7 text-fg"
        />
      </label>
      {(
        [
          ["head", "The first row holds names"],
          ["names", "The first column holds names"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={spec[key]}
            onChange={(e) => change({ [key]: e.target.checked })}
            className="size-3.5 accent-(--accent)"
          />
          {label}
        </label>
      ))}
    </>
  );
}
