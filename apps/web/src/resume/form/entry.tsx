import type { Entry, Section } from "@arture/resume";
import type { ResumeSession } from "../session";
import { Area, Field } from "./field";
import { wordsOf } from "./kinds";
import { Points } from "./points";

const NOW = "Present";

export function EntryForm({ s, section, e }: { s: ResumeSession; section: Section; e: Entry }) {
  const words = wordsOf(section.kind);
  const ref = { section: section.id, item: e.id };
  const put = (patch: Partial<Entry>, as: string) => s.cv.setItem(ref, patch, `${e.id}.${as}`);
  const line = (key: "title" | "place" | "where" | "link", className?: string) => {
    const named = words[key];
    return (
      named && (
        <Field
          field={key}
          label={named[0]}
          placeholder={named[1]}
          value={e[key]}
          onChange={(v) => put({ [key]: v }, key)}
          className={className}
        />
      )
    );
  };
  return (
    <div className="space-y-2.5 pt-1 pr-3 pb-4 pl-6">
      {line("title")}
      {line("place")}
      {line("where")}
      {words.dates === "one" ? (
        <Field
          field="from"
          label="When"
          placeholder="2024"
          value={e.from}
          onChange={(from) => put({ from }, "from")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Field
            field="from"
            label="From"
            placeholder="Mar 2021"
            value={e.from}
            onChange={(from) => put({ from }, "from")}
          />
          <Field
            field="to"
            label="To"
            placeholder="Present"
            value={e.to}
            onChange={(to) => put({ to }, "to")}
          >
            <label className="mt-1.5 flex items-center gap-1.5 text-fg-muted text-xs">
              <input
                type="checkbox"
                checked={e.to === NOW}
                onChange={(ev) => put({ to: ev.target.checked ? NOW : "" }, "now")}
                className="accent-fg"
              />
              Still there
            </label>
          </Field>
        </div>
      )}
      {line("link")}
      {(e.text || words.points === false) && (
        <Area
          field="text"
          label="In a sentence"
          value={e.text}
          onChange={(text) => put({ text }, "text")}
        />
      )}
      {words.points !== false && (
        <Points
          points={e.points}
          onChange={(points, as) => (as ? put({ points }, as) : s.cv.setItem(ref, { points }))}
        />
      )}
    </div>
  );
}
