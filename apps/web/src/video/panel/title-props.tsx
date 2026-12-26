import { Button } from "@arture/ui";
import { type Clip, isVisual } from "@arture/video";
import { Trash2, Ungroup } from "lucide-react";
import { type Ctx, command } from "../commands";
import { ColorRow, Field, Section, Slider } from "../controls";
import type { Session } from "../session";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
type Change = Record<string, unknown>;
type Changes = [id: string, props: Change][];

// what can be changed about several clips that are one title: its words, colours and size
export function TitleProps({ ctx, clips }: { ctx: Ctx; clips: Clip[] }) {
  const { session } = ctx;
  const show = (all: Changes) => session.show({ clips: new Map(all) });
  const set = (label: string, all: Changes) =>
    session.apply(
      label,
      all.map(([id, props]) => ({ op: "update", id, props })),
    );
  const written = [...session.tl.store.allClips()].filter((c) => clips.some((x) => x.id === c.id));
  const texts = [...new Set(written.flatMap((c) => (c.type === "text" ? [c.text] : [])))];
  const colors = [...new Set(written.flatMap((c) => colorsOf(c).map(([, v]) => v)))];
  const visual = written.filter(isVisual);
  const held = visual.find((c) => c.type === "text") ?? visual[0];
  const sized = (percent: number): Changes =>
    visual.map((c) => {
      const k = percent / 100 / held!.scale;
      const [x, y] = [held!.x + (c.x - held!.x) * k, held!.y + (c.y - held!.y) * k];
      return [c.id, { scale: c.scale * k, x: Math.round(x), y: Math.round(y) }];
    });
  return (
    <Section title={texts.length ? "Title" : `${clips.length} clips`}>
      {texts.map((text, i) => (
        <Words
          // biome-ignore lint/suspicious/noArrayIndexKey: the words change while it is typed in
          key={i}
          session={session}
          clips={written}
          text={text}
          label={texts.length > 1 ? `Words ${i + 1}` : "Words"}
          show={show}
          set={set}
        />
      ))}
      {colors.length > 0 && (
        <Field label={colors.length > 1 ? "Colours" : "Colour"}>
          <div className="grid grid-cols-2 gap-x-1">
            {colors.map((color, i) => (
              <ColorRow
                // biome-ignore lint/suspicious/noArrayIndexKey: the colour changes while it is picked
                key={i}
                label={`Colour ${i + 1}`}
                value={shownColor(session, written, color)}
                onLive={(to) => show(recolored(written, color, to))}
                onCommit={(to) => set("Colour", recolored(written, color, to))}
              />
            ))}
          </div>
        </Field>
      )}
      {held && (
        <Slider
          label="Size"
          value={Math.round((live(session, held.id)?.scale ?? held.scale) * 100)}
          min={30}
          max={250}
          unit="%"
          onLive={(v) => show(sized(v))}
          onCommit={(v) => set("Size", sized(v))}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button
          title="Edit its parts one by one"
          onClick={() =>
            set(
              "Ungroup",
              clips.map((c) => [c.id, { group: null }]),
            )
          }
        >
          <Ungroup {...ic} />
          Ungroup
        </Button>
        <Button onClick={() => command("delete").run(ctx)}>
          <Trash2 {...ic} />
          Delete
        </Button>
      </div>
    </Section>
  );
}

const live = (session: Session, id: string) => {
  const c = session.gesture?.clips?.get(id);
  return c && "scale" in c ? c : undefined;
};

function Words({
  session,
  clips,
  text,
  label,
  show,
  set,
}: {
  session: Session;
  clips: Clip[];
  text: string;
  label: string;
  show: (all: Changes) => void;
  set: (label: string, all: Changes) => void;
}) {
  const own = clips.filter((c) => c.type === "text" && c.text === text);
  const typed = own[0] && (session.gesture?.clips?.get(own[0].id) as { text?: string })?.text;
  const to = (words: string): Changes => own.map((c) => [c.id, { text: words }]);
  return (
    <textarea
      aria-label={label}
      value={typed ?? text}
      rows={Math.min(6, (typed ?? text).split("\n").length)}
      maxLength={2000}
      onChange={(e) => show(to(e.target.value))}
      onBlur={(e) => {
        if (e.target.value !== text) set("Edit text", to(e.target.value));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.currentTarget.blur();
      }}
      className="block min-h-8 w-full resize-y rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs outline-none hover:border-border-control focus:border-ring"
    />
  );
}

// every colour in a clip and where it is. what cannot be seen through is not worth listing
const DEEP = ["mark", "outline", "stroke"] as const;
function colorsOf(c: Clip): [where: string[], color: string][] {
  const o = c as unknown as Record<string, unknown>;
  const at = [
    ...["color", "background"].map((k) => [[k], o[k]] as const),
    ...DEEP.flatMap((k) =>
      ["color", "ink"].map((p) => [[k, p], (o[k] as Change | undefined)?.[p]] as const),
    ),
  ];
  return at.flatMap(([where, v]) =>
    typeof v === "string" && !/^#[0-9a-f]{6}00$/i.test(v) ? [[[...where], v]] : [],
  );
}

function recolored(clips: Clip[], from: string, to: string): Changes {
  return clips.flatMap((c) => {
    const props: Change = {};
    for (const [[key, deep], v] of colorsOf(c)) {
      if (v !== from || !key) continue;
      // as see-through as it was
      const next = to.slice(0, 7) + v.slice(7);
      const now = (props[key] ?? (c as unknown as Change)[key]) as Change;
      props[key] = deep ? { ...now, [deep]: next } : next;
    }
    return Object.keys(props).length ? [[c.id, props] as [string, Change]] : [];
  });
}

const shownColor = (session: Session, clips: Clip[], color: string) => {
  for (const c of clips) {
    const drawn = session.gesture?.clips?.get(c.id);
    const i = colorsOf(c).findIndex(([, v]) => v === color);
    if (drawn && i >= 0) return colorsOf({ ...c, ...drawn } as Clip)[i]?.[1] ?? color;
  }
  return color;
};
