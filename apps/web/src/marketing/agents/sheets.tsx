import { cn } from "@arture/ui";
import { Table2 } from "lucide-react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const ROWS: [string, number, number][] = [
  ["Quartet", 900, 900],
  ["Hall", 600, 650],
  ["Sound", 400, 400],
  ["Posters", 150, 120],
  ["Drinks", 600, 580],
];
const sum = (k: 1 | 2) => ROWS.reduce((n, r) => n + r[k], 0);
const money = (n: number) => n.toLocaleString("en-US");
const cell = "border-border border-r border-b px-2.5 py-1.5 tabular-nums";

function Art() {
  return (
    <div className="flow-room">
      <div data-s="sheet" className="flow-sheet">
        <p className="border-border border-b px-3 py-2 font-mono text-2xs text-fg-subtle">
          fx <span data-s="formula" className="text-fg">{`=SUM(C2:C${ROWS.length + 1})`}</span>
        </p>
        <div className="grid grid-cols-[1.4fr_1fr_1fr]">
          {["Jazz night", "Planned", "Spent"].map((h, i) => (
            <span key={h} className={cn(cell, "text-fg-muted", i && "text-right")}>
              {h}
            </span>
          ))}
          {ROWS.map(([name, plan, spent], i) => (
            <div key={name} className="contents">
              <span className={cell}>
                <span data-s={`name-${i}`}>{name}</span>
              </span>
              <span className={cn(cell, "text-right")}>
                <span data-s={`plan-${i}`}>{money(plan)}</span>
              </span>
              <span
                data-s={`cell-${i}`}
                className={cn(cell, "flow-cell text-right")}
                data-on={spent > plan ? "" : undefined}
              >
                <span data-s={`spent-${i}`}>{money(spent)}</span>
              </span>
            </div>
          ))}
          <span className={cn(cell, "font-medium")}>Total</span>
          <span className={cn(cell, "text-right font-medium")}>
            <span data-s="total-1">{money(sum(1))}</span>
          </span>
          <span data-s="sum" className={cn(cell, "text-right font-medium")}>
            <span data-s="total-2">{money(sum(2))}</span>
          </span>
        </div>
        <div className="flex h-24 items-end gap-3 px-3 pt-4">
          {ROWS.map(([name, plan, spent], i) => (
            <span key={name} className="flex h-full flex-1 flex-col justify-end gap-1">
              <span className="flex h-full items-end gap-0.5">
                <i
                  data-s={`bar-${i}-a`}
                  className="flow-bar bg-border-strong"
                  style={{ height: `${plan / 9}%` }}
                />
                <i
                  data-s={`bar-${i}-b`}
                  className={cn("flow-bar", spent > plan ? "bg-brand" : "bg-fg")}
                  style={{ height: `${spent / 9}%` }}
                />
              </span>
              <span className="truncate pb-2 text-2xs text-fg-subtle">{name}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

async function play(s: Stage, show: Show) {
  const some = ["name-", "plan-", "spent-"];
  const over = ROWS.findIndex(([, plan, spent]) => spent > plan);
  s.hide("agent", "you", "total-1", "total-2");
  s.set(
    some.flatMap((k) => s.all(k)),
    { opacity: 0 },
  );
  s.set(s.all("bar-"), { scaleY: 0 });
  s.el(`cell-${over}`)?.removeAttribute("data-on");
  s.el("formula")!.textContent = "";
  s.set("agent", s.spot("sheet", 0.9, 0.9));

  show({ mood: "working", say: "Filling in what we agreed", step: 0 });
  await s.come("sheet", 14);
  for (const i of ROWS.keys())
    for (const k of some) await s.to(`${k}${i}`, { opacity: 1 }, { duration: 0.09 });
  show({ say: "Adding the formula", step: 1 });
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  await s.click("agent", "sum", 0.4, 0.5);
  await s.type("formula", `=SUM(C2:C${ROWS.length + 1})`, 16);
  s.set("total-1", { opacity: 1 });
  s.set("total-2", { opacity: 1 });
  await s.count(0, sum(2), 0.6, (v) => {
    s.el("total-2")!.textContent = money(Math.round(v));
  });
  show({ mood: "looking", say: "Checking every line", step: 2 });
  await s.click("agent", `cell-${over}`, 0.5, 0.5);
  s.el(`cell-${over}`)?.setAttribute("data-on", "");
  show({ say: "The hall went 50 over" });
  await s.wait(0.9);
  show({ mood: "working", say: "Drawing it as a chart", step: 3 });
  await s.to("agent", { opacity: 0 }, { duration: 0.2 });
  for (const i of ROWS.keys())
    await s.to(s.all(`bar-${i}`), { scaleY: 1 }, { duration: 0.28, ease: "easeOut" });
  await s.wait(0.4);
}

export const sheets: Flow = {
  id: "sheets",
  name: "Sheets",
  Icon: Table2,
  soon: true,
  ask: "A budget for the jazz night. Are we over?",
  steps: ["Builds the table", "Adds the formulas", "Checks every line", "Draws the chart"],
  done: "On budget. Posters and drinks made up for the hall",
  held: "pencil",
  alt: "Arture builds a budget table, adds the total, marks the line that went over and draws a chart",
  Art,
  play,
};
