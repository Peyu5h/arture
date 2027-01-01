import { starters } from "./types";

export const PDFS = starters("pdf", {
  Agreements: `
contract | Work for a client | What, by when, for how much | service contract freelance agreement terms of work statement sign a deal | before a job starts | freelancer agency builder consultant client | plain fair | parties fee deadline signature clauses
nda | Keep it between us | For a first talk | nda non-disclosure confidentiality secret private information | before sharing an idea | founder inventor company partner | short serious | both sides signature
let | Renting a room or flat | House rules and a deposit | lease tenancy rental agreement landlord tenant rent an apartment | moving in | landlord tenant flatmate | clear calm | rent deposit notice signature
loan | Money lent to a friend | Paid back by when | iou promissory note borrow owe private loan pay back | helping family or a friend | friends family | kind exact | amount dates signature
release | May we use this photo? | One page, one signature | photo release consent permission to photograph film ask parents model release picture of a child | event shoot school | photographer school club | friendly simple | tick boxes signature
`,
  "Money and orders": `
invoice | Invoice | Fill in and send | bill a client ask for payment | after work is done | freelancer small business tradesman | plain | lines total tax due date
quote | Quote | What it will cost | estimate offer price for a job bid tender | a customer asks | builder painter tradesman | clear | lines total valid until signature
receipt | Receipt | Paid, with thanks | proof of payment received cash donation | right after paying | shop landlord club | short | amount date signature
order | Order form | What, how many, where to | purchase order buy goods supplies sell by post | ordering | shop supplier school club | plain | lines quantity address delivery
expenses | Expense claim | Get your money back | reimbursement travel costs receipts refund from work | after a trip month end | employee volunteer | plain | lines total approval signature
`,
  Forms: `
apply | Application form | For a job or a place | apply for work course membership job application | open position | company school club applicant | fair clear | name experience references tick
signup | Event sign-up | Who comes and what they eat | registration rsvp register enrol camp workshop class | before an event | organiser club school | friendly | name meal allergies emergency contact
intake | New customer | What to know before we start | client intake questionnaire onboarding patient details first visit | first appointment | therapist salon trainer vet lawyer | calm | contact history tick consent
feedback | How was it? | Five questions | survey feedback review questionnaire satisfaction rate what people guests think opinion | after an event visit | organiser shop teacher | light | scale comments
incident | Something happened | Written while it is fresh | incident accident report somebody got hurt injury injured damage complaint | right after | school workplace shop | sober exact | when where who witness signature
`,
  Checklists: `
handover | Handing over a flat | Room by room, with meters | moving out inspection inventory move in condition keys | moving day | landlord tenant agent | exact fair | table rooms meter keys signature
opening | Opening and closing | The same every day | daily checklist shop cafe start of day cleaning routine | every morning evening | shop cafe manager staff | brisk | tick boxes week
visit | Site visit | Seen, noted, to do | inspection safety check audit building walk through | weekly check | builder safety officer engineer | practical | table ok not ok notes
`,
  "To give and to print": `
certificate | Certificate | For something done well | award diploma of completion achievement training course winner | end of a course | teacher trainer club | proud | landscape frame name date signature
voucher | Voucher | A gift to be used later | gift card coupon present certificate | birthday christmas | shop family friend | warm | amount code date landscape
week | Week planner | Seven boxes and a list | planner schedule agenda weekly plan calendar | sunday evening | student family anyone | quiet | days to do notes
paper | Squared paper | Or dots, or lines | grid graph ruled lined dotted notebook sheet blank | school drawing notes | student designer teacher | empty | print three pages
`,
});
