import { Group, KINDS, newEntry, newId, type Section } from "@arture/resume";
import { Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { iconBtn } from "@/editor/toolbar";
import type { ResumeSession } from "../session";
import { EntryForm } from "./entry";
import { Area, Field } from "./field";
import { entryName, wordsOf } from "./kinds";
import { Row } from "./row";
import { Sort } from "./sort";

const Add = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="ml-5 flex h-8 items-center gap-1.5 rounded-sm px-1.5 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
  >
    <Plus size={14} strokeWidth={1.5} aria-hidden />
    {children}
  </button>
);

// what is in one part, unfolded
export function SectionForm({ s, section }: { s: ResumeSession; section: Section }) {
  const { cv } = s;
  const { id } = section;
  const name = (
    <div className="pr-3 pb-2 pl-6">
      <Field
        field="name"
        label="Title on the page"
        value={section.title}
        onChange={(title) => cv.setSection(id, { title }, `${id}.title`)}
      />
    </div>
  );
  if (section.shape === "text")
    return (
      <div className="pb-4">
        {name}
        <div className="pr-3 pl-6">
          <Area
            field="text"
            label={KINDS[section.kind]?.hint ?? "Text"}
            rows={4}
            value={section.text}
            onChange={(text) => cv.setSection(id, { text }, `${id}.text`)}
          />
        </div>
      </div>
    );
  if (section.shape === "groups")
    return (
      <div className="pb-4">
        {name}
        <Sort
          items={section.groups}
          label={section.title}
          name={(g) => g.label || "group"}
          onMove={(item, to) => cv.moveItem({ section: id, item }, to)}
        >
          {(g, handle) => (
            <div className="flex items-start pr-1.5 pb-2">
              <span className="pt-5">{handle}</span>
              <div className="grid min-w-0 flex-1 grid-cols-[2fr_3fr] gap-2">
                <Field
                  field="label"
                  label="Group"
                  placeholder="Tools"
                  value={g.label}
                  onChange={(label) =>
                    cv.setItem({ section: id, item: g.id }, { label }, `${g.id}.l`)
                  }
                />
                <Area
                  field="items"
                  label="What is in it"
                  rows={1}
                  placeholder="Excel, SQL"
                  value={g.items}
                  onChange={(items) =>
                    cv.setItem({ section: id, item: g.id }, { items }, `${g.id}.i`)
                  }
                />
              </div>
              <button
                type="button"
                aria-label={`Delete ${g.label || "group"}`}
                onClick={() => cv.dropItem({ section: id, item: g.id })}
                className={`${iconBtn} mt-5`}
              >
                <X size={14} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          )}
        </Sort>
        <Add onClick={() => cv.addItem(id, Group.parse({ id: newId() }))}>Add a group</Add>
      </div>
    );

  const { one } = wordsOf(section.kind);
  return (
    <div className="pb-3">
      {name}
      <Sort
        items={section.entries}
        label={section.title}
        name={(e) => entryName(e, one)}
        onMove={(item, to) => cv.moveItem({ section: id, item }, to)}
      >
        {(e, handle) => {
          const ref = { section: id, item: e.id };
          const open = s.spot?.item === e.id;
          return (
            <div data-spot={e.id}>
              <Row
                handle={handle}
                title={entryName(e, one)}
                note={[e.title && e.place, e.from].filter(Boolean).join(", ")}
                open={open}
                hidden={e.hidden}
                onToggle={() => s.set("spot", open ? { section: id } : ref)}
                acts={[
                  {
                    label: "Make a copy",
                    run: () =>
                      cv.addItem(
                        id,
                        newEntry({ ...e, id: newId() }),
                        section.entries.indexOf(e) + 1,
                      ),
                  },
                  {
                    label: e.hidden ? "Show on the page" : "Keep off the page",
                    run: () => cv.setItem(ref, { hidden: !e.hidden }),
                  },
                  { label: "Delete", danger: true, run: () => cv.dropItem(ref) },
                ]}
              />
              {open && <EntryForm s={s} section={section} e={e} />}
            </div>
          );
        }}
      </Sort>
      <Add
        onClick={() => {
          const e = newEntry();
          // the newest is on top
          cv.addItem(id, e, 0);
          s.go({ section: id, item: e.id });
        }}
      >
        Add {/^[aeiou]/.test(one) ? "an" : "a"} {one}
      </Add>
    </div>
  );
}
