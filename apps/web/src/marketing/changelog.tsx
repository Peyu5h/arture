// built in the open: the latest shipped changes, newest first; keep each line true of the live app
const CHANGES = [
  { date: "2026-12-13", text: "Corner radius, borders and rotation in the inspector" },
  { date: "2026-12-13", text: "Copy, rename and delete designs from the editor menu" },
  { date: "2026-12-11", text: "Searchable Indian-language text in exported PDFs" },
  { date: "2026-12-11", text: "Sixty templates across eleven formats" },
];

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function Changelog() {
  return (
    <section aria-labelledby="changelog-title" className="border-border border-t">
      <div className="mx-auto grid max-w-360 gap-6 px-6 py-10 md:grid-cols-[12rem_1fr] md:px-10">
        <h2 id="changelog-title" className="font-mono text-highlight-fg text-xs">
          Built in the open
        </h2>
        <ol className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHANGES.map((c) => (
            <li key={c.text} className="border-border border-l pl-4">
              <time dateTime={c.date} className="font-mono text-2xs text-fg-subtle">
                {fmt.format(new Date(c.date))}
              </time>
              <p className="mt-1 text-pretty text-fg text-sm">{c.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
