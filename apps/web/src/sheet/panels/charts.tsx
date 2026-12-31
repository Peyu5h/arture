import {
  CHART_TYPES,
  type ChartSpec,
  type ChartType,
  chartData,
  headsOf,
  rectName,
} from "@arture/sheet";
import { cn } from "@arture/ui";
import { ChartColumn, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import { CHARTS } from "../bar/data";
import { pictureOf } from "../chart/charts";
import type { Picture } from "../chart/draw";
import { Shape } from "../chart/shapes";
import type { Session } from "../session";
import { useSteps } from "../use-session";

const SMALL = { w: 260, h: 168 };

// each kind of chart, drawn with the numbers that are chosen
export function ChartsPanel({ s }: { s: Session }) {
  useSteps(s);
  const { sheet, area, edits } = s;
  const dark = useTheme().resolvedTheme === "dark";
  const from = sheet.trimmed(s.block(area));
  const at = from ? rectName(from) : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: the cells may have changed
  const drawn = useMemo(() => {
    if (!from) return null;
    const spec = { title: "", range: sheet.keep(from), ...headsOf(sheet, from), ...SMALL };
    const all = CHART_TYPES.map((type) => {
      const one = { ...spec, type, row: "", col: "", dx: 0, dy: 0 };
      return [type, pictureOf(chartData(sheet, one, 40), one, dark)] as const;
    });
    return all.some(([, pic]) => pic) ? new Map(all) : null;
  }, [sheet, at, edits, dark]);

  return (
    <div className="space-y-5 p-3">
      <section aria-label="New chart">
        <p className="pb-2 text-fg-muted text-xs">
          {drawn ? (
            <>
              Of <span className="text-fg tabular-nums">{at}</span>
            </>
          ) : (
            "Choose cells with numbers, and see each chart of them here."
          )}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {CHART_TYPES.map((type) => (
            <Tile
              key={type}
              type={type}
              pic={drawn?.get(type) ?? null}
              onPick={() => s.addChart(type)}
            />
          ))}
        </div>
      </section>
      {sheet.charts.length > 0 && (
        <section aria-label="On this sheet">
          <h3 className="pb-1 text-fg-subtle text-xs">On this sheet</h3>
          <ul className="-mx-1.5">
            {sheet.charts.map((c) => (
              <Row key={c.id} s={s} chart={c} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Tile({ type, pic, onPick }: { type: ChartType; pic: Picture | null; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Add ${CHARTS[type].toLowerCase()} chart`}
      disabled={!pic}
      onClick={onPick}
      className="group rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:opacity-60"
    >
      <span className="grid aspect-[3/2] place-items-center rounded-md bg-surface-hover p-2 transition-colors duration-(--duration-fast) group-enabled:group-hover:bg-surface-active">
        {pic ? (
          <svg viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden className="size-full">
            {/* words this small only blur the shape of it */}
            {pic.layers.map((l, i) =>
              l.type === "text" || l.name.startsWith("Key ") ? null : (
                <Shape key={`${i.toString()}${l.name}`} layer={l} />
              ),
            )}
          </svg>
        ) : (
          <ChartColumn size={20} strokeWidth={1.25} aria-hidden className="text-fg-subtle" />
        )}
      </span>
      <span className="block pt-1.5 text-xs">{CHARTS[type]}</span>
    </button>
  );
}

function Row({ s, chart }: { s: Session; chart: ChartSpec & { id: string } }) {
  const name = chart.title || `${CHARTS[chart.type]} chart`;
  const b = s.sheet.rect(chart.range);
  return (
    <li
      className={cn(
        "group flex h-9 items-center rounded-sm pr-1 hover:bg-surface-hover",
        s.chart === chart.id && "bg-surface-active",
      )}
    >
      <button
        type="button"
        onClick={() => {
          if (b) s.reveal({ r: b.r0, c: b.c1 + 3 });
          s.chart = chart.id;
          s.changed();
        }}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-sm px-1.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ChartColumn size={14} strokeWidth={1.5} aria-hidden className="shrink-0 text-fg-muted" />
        <span className="truncate">{name}</span>
        {b && <span className="ml-auto text-fg-subtle text-xs tabular-nums">{rectName(b)}</span>}
      </button>
      <button
        type="button"
        aria-label={`Delete ${name}`}
        onClick={() => {
          s.chart = chart.id;
          s.dropChart();
        }}
        className="grid size-6 shrink-0 place-items-center rounded-sm text-fg-muted opacity-0 hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring group-hover:opacity-100 pointer-coarse:opacity-100"
      >
        <Trash2 size={14} strokeWidth={1.5} aria-hidden />
      </button>
    </li>
  );
}
