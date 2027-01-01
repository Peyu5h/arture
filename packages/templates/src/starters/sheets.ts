import { starters } from "./types";

export const SHEETS = starters("sheet", {
  Money: `
budget | Monthly budget | Planned against spent | see where my money goes plan spend save | every month | household person family | clear calm | income rent food chart left over
expenses | Expense log | Every receipt, added up by kind | track spending receipts what did I buy claim back | trip work month | person freelancer employee | quick | date kind amount who paid pivot
savings | Savings goal | When you get there | save up put aside for something how long it takes | holiday car home emergency fund | person couple family | hopeful | months progress chart interest
loan | Loan payoff | Month by month to zero | mortgage debt repay pay back paid back paid off interest calculator what does it cost me | buying a home car | borrower family | sober | payment balance interest chart
trip | Trip costs | Who paid, who owes | split share a bill settle up what everyone paid between friends travel group | holiday weekend shared flat | friends group flatmates | fair | people paid share balance
`,
  Business: `
invoice | Invoice | Adds itself up | bill a client get paid ask for money charge | end of a job month | freelancer contractor small business | tidy | hours rate tax total due date
cashflow | Cash flow | Twelve months ahead | forecast money in and out will we run out of money runway profit | new year planning funding | founder owner small business shop | sure | income costs balance chart
stock | Stock list | Says what to order | inventory products how many are left reorder | counting day delivery | shop warehouse cafe seller | practical | item quantity minimum supplier price value
clients | Client list | Who to call next | crm contacts customers leads sales pipeline follow up | new request quarter | sales freelancer agency | organised | stage value next step date
pricing | Price calculator | From cost to price | what should I charge margin profit markup product cost | new product season | maker shop cafe seller | careful | materials time margin price
`,
  Team: `
plan | Project plan | Tasks, dates and people | gantt timeline schedule who does what when | new project | project manager team | orderly | start days end done
tasks | Task board | What is next, who has it | things to do to-do todo list track work status priorities assign | every week sprint | team lead small team | light | owner status due tick
rota | Shift plan | A week, hours added up | staff schedule working hours roster who works when | next week season | manager cafe shop clinic volunteers | fair | days people hours cover
timesheet | Time sheet | Hours and overtime | track working hours log clock in out pay by the hour | week month end | employee freelancer | exact | start end break total
goals | Goal tracker | Numbers against targets | okr kpi dashboard measure progress targets | quarter year | team lead founder manager | focused | target now progress bars
`,
  "Study and life": `
grades | Grade book | Marks, averages, who needs help | students class scores exam results teacher marks | term semester end of year | teacher tutor school | fair | tests average colour scale
workout | Workout log | Sets, weight, progress | gym training exercise fitness strength plan | new year week | athlete beginner trainer | strong | exercise weight repeats volume chart
meals | Meals and shopping | The week writes the list | plan what to eat grocery shopping list cook | sunday week | family household cook | homely | days meals groceries amount tick
guests | Guest list | Who comes, who sits where | rsvp invitations wedding party event headcount seating | wedding birthday party | host couple organiser | festive | yes no food table count
habits | Habit tracker | A month of small ticks | daily routine streak self improvement start stop quit something | new month new year | person student | kind | days ticks percent
chores | Chores | Taking turns, no arguing | household cleaning duties flatmates kids who does what | every week | family flatmates shared home | fair playful | jobs people turn tick
`,
});
