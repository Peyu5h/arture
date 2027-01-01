import { matchJob } from "@arture/resume";
import { cn } from "@arture/ui";
import { Check, CircleAlert, Lightbulb } from "lucide-react";
import { useDeferredValue, useMemo } from "react";
import { AREA } from "../form/field";
import type { ResumeSession } from "../session";
import { useSession } from "../use-session";

// what to look at again before it is sent, and how it stands next to a job
export function CheckPanel({ s, onGo }: { s: ResumeSession; onGo: () => void }) {
  useSession(s);
  const all = s.checks;
  const job = useDeferredValue(s.cv.job);
  const r = useDeferredValue(s.cv.value);
  const words = useMemo(() => (job.trim() ? matchJob(r, job) : []), [r, job]);
  const has = words.filter((w) => w.has);
  const missing = words.filter((w) => !w.has);
  return (
    <div className="pb-6">
      {all.length ? (
        <ul className="py-1.5">
          {all.map((c) => {
            const Icon = c.must ? CircleAlert : Lightbulb;
            const place = c.ref ?? (c.field ? { section: "person" } : null);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={!place}
                  onClick={() => {
                    if (!place) return;
                    onGo();
                    s.go({ ...place, field: c.field, point: c.point });
                  }}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm enabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
                >
                  <Icon
                    size={15}
                    strokeWidth={1.5}
                    aria-label={c.must ? "Needed" : "Idea"}
                    className={cn("mt-0.5 shrink-0", c.must ? "text-danger" : "text-fg-subtle")}
                  />
                  <span>{c.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-2 px-3 py-4 text-sm">
          <Check size={15} strokeWidth={1.5} aria-hidden className="text-success" />
          Nothing stands out. Let somebody else read it too.
        </p>
      )}
      <section className="space-y-2.5 border-border border-t px-3 pt-3">
        <label className="block">
          <span className="mb-1 block font-medium text-sm">Next to a job</span>
          <textarea
            rows={3}
            value={s.cv.job}
            onChange={(e) => s.cv.setJob(e.target.value)}
            placeholder="Paste what the job asks for"
            className={cn(AREA, "max-h-48")}
          />
        </label>
        {words.length > 0 && (
          <div className="space-y-3 text-sm">
            <p>
              You have {has.length} of the {words.length} words this job uses most.
            </p>
            <Words title="Not in your resume" list={missing.map((w) => w.word)} />
            <Words title="In your resume" list={has.map((w) => w.word)} quiet />
            <p className="text-fg-muted text-xs">Add only what is true of you.</p>
          </div>
        )}
      </section>
    </div>
  );
}

const Words = ({ title, list, quiet }: { title: string; list: string[]; quiet?: boolean }) =>
  list.length > 0 && (
    <div>
      <h3 className="mb-1.5 text-fg-muted text-xs">{title}</h3>
      <ul className="flex flex-wrap gap-1">
        {list.map((w) => (
          <li
            key={w}
            className={cn(
              "rounded-sm border border-border px-1.5 py-0.5 text-xs",
              quiet && "text-fg-muted",
            )}
          >
            {w}
          </li>
        ))}
      </ul>
    </div>
  );
