import { KINDS, PERSON_PART } from "@arture/resume";
import { Button, Menu, MenuContent, MenuItem, MenuTrigger } from "@arture/ui";
import { Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ResumeSession } from "../session";
import { useSession } from "../use-session";
import { Field } from "./field";
import { Row } from "./row";
import { SectionForm } from "./section";
import { Sort } from "./sort";

const ABOUT = [
  ["name", "Name", "name"],
  ["headline", "What you are", "organization-title"],
  ["email", "Email", "email"],
  ["phone", "Phone", "tel"],
  ["place", "City", "address-level2"],
  ["site", "Website", "url"],
  ["profile", "Profile, such as LinkedIn or GitHub", "off"],
] as const;

// everything on the page, in its order
export function ContentPanel({ s }: { s: ResumeSession }) {
  useSession(s);
  const box = useRef<HTMLDivElement>(null);
  const { cv, spot, jumps } = s;
  const { person, sections } = cv.value;
  // somebody asked to be taken to a field
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when asked for
  useEffect(() => {
    if (!jumps || !spot || !box.current) return;
    const row = box.current.querySelector(`[data-spot="${CSS.escape(spot.item ?? spot.section)}"]`);
    const { item, point, field: name } = spot;
    const wanted =
      point !== undefined
        ? `[data-point="${point}"]`
        : // what is written in a part comes before its title
          `[data-field="${name ?? (item ? "title" : "text")}"]`;
    const field =
      row?.querySelector<HTMLElement>(wanted) ??
      row?.querySelector<HTMLElement>("button[aria-expanded]");
    field?.focus({ preventScroll: true });
    (field ?? row)?.scrollIntoView({ block: "center" });
  }, [jumps]);
  const toggle = (section: string) => s.set("spot", spot?.section === section ? null : { section });
  const used = new Set(sections.map((x) => x.kind));
  return (
    <div ref={box} className="py-1.5 pb-10">
      <div data-spot={PERSON_PART}>
        <Row
          strong
          title="You"
          note={person.name}
          open={spot?.section === PERSON_PART}
          onToggle={() => toggle(PERSON_PART)}
        />
        {spot?.section === PERSON_PART && (
          <div className="grid grid-cols-2 gap-x-2 gap-y-2.5 pt-1 pr-3 pb-4 pl-6">
            {ABOUT.map(([key, label, complete]) => (
              <Field
                key={key}
                field={key}
                label={label}
                autoComplete={complete}
                type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                value={person[key]}
                onChange={(v) => cv.setPerson({ [key]: v }, `person.${key}`)}
                className={key === "email" || key === "phone" ? "" : "col-span-2"}
              />
            ))}
          </div>
        )}
      </div>
      <Sort
        items={sections}
        label="Parts"
        name={(x) => x.title}
        onMove={(id, to) => cv.moveSection(id, to)}
      >
        {(section, handle) => {
          const open = spot?.section === section.id;
          const count = section.entries.length;
          return (
            <div data-spot={section.id}>
              <Row
                strong
                handle={handle}
                title={section.title || "No title"}
                note={count ? String(count) : ""}
                open={open}
                hidden={section.hidden}
                onToggle={() => toggle(section.id)}
                acts={[
                  {
                    label: section.hidden ? "Show on the page" : "Keep off the page",
                    run: () => cv.setSection(section.id, { hidden: !section.hidden }),
                  },
                  { label: "Delete", danger: true, run: () => cv.dropSection(section.id) },
                ]}
              />
              {open && <SectionForm s={s} section={section} />}
            </div>
          );
        }}
      </Sort>
      <div className="px-3 pt-3">
        <Menu>
          <MenuTrigger asChild>
            <Button className="w-full">
              <Plus size={14} strokeWidth={1.5} aria-hidden />
              Add a part
            </Button>
          </MenuTrigger>
          <MenuContent className="w-72">
            {Object.entries(KINDS)
              .filter(([kind]) => kind === "custom" || !used.has(kind))
              .map(([kind, { title, hint }]) => (
                <MenuItem
                  key={kind}
                  className="h-auto flex-col items-start gap-0 py-1.5"
                  onSelect={() => s.go({ section: cv.addSection(kind) })}
                >
                  <span>{title}</span>
                  <span className="text-fg-muted text-xs">{hint}</span>
                </MenuItem>
              ))}
          </MenuContent>
        </Menu>
      </div>
    </div>
  );
}
