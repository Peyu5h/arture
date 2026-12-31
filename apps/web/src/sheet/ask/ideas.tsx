import { type Starter, Starters } from "@arture/ui/agent";
import {
  CalendarDays,
  ChartColumn,
  type LucideIcon,
  ReceiptText,
  Sigma,
  Table2,
  Wallet,
} from "lucide-react";
import type { Session } from "../session";

type Idea = { title: string; note: string; Icon: LucideIcon; prompt: string };
const NEW: Idea[] = [
  {
    title: "Budget for a trip",
    note: "Costs per person, with a total",
    Icon: Wallet,
    prompt: "A budget for a four day trip for three people: travel, stay, food, tickets",
  },
  {
    title: "Invoice",
    note: "Hours, rate, tax and total",
    Icon: ReceiptText,
    prompt: "An invoice with hours, a rate, tax and a total that works itself out",
  },
  {
    title: "Plan for a project",
    note: "Tasks, who, dates, days left",
    Icon: CalendarDays,
    prompt: "A project plan with tasks, who does them, start and end dates and the days left",
  },
];
const CHANGE: Idea[] = [
  {
    title: "Add totals",
    note: "Under the columns of numbers",
    Icon: Sigma,
    prompt: "Add totals under the columns of numbers",
  },
  {
    title: "Tidy this table",
    note: "Names on top, the same formats",
    Icon: Table2,
    prompt: "Tidy this table: names on top that stand out, one format per column",
  },
  {
    title: "Draw a chart",
    note: "Of what matters most",
    Icon: ChartColumn,
    prompt: "Draw the chart that says most about this sheet",
  },
];

const empty = ({ sheet }: Session) => !sheet.used.rows;
export function AskEmpty({ s, onPick }: { s: Session; onPick: (text: string) => void }) {
  const starters = (empty(s) ? NEW : CHANGE).map(
    ({ title, note, Icon, prompt }): Starter => ({
      title,
      note,
      icon: <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />,
      onPick: () => onPick(prompt),
    }),
  );
  return (
    <Starters
      greeting={empty(s) ? "What should this sheet do?" : "What should we change?"}
      sub={
        empty(s)
          ? "Describe a table, and get one with formulas you can change."
          : "Ask for a change, or ask what the numbers say."
      }
      starters={starters}
    />
  );
}

// what would still help this sheet, most useful first
export function nextIdeas({ sheet }: Session) {
  return [
    !sheet.charts.length && ["Draw a chart", "Draw the chart that says most about this sheet"],
    ["Add totals", "Add totals under the columns of numbers"],
    ["What stands out?", "What stands out in these numbers?"],
  ]
    .flatMap((x) => (x ? [{ label: x[0]!, prompt: x[1]! }] : []))
    .slice(0, 3);
}
