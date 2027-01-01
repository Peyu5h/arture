import { jobs, lists, plain, sample, summary } from "./make";

export const OFFICE = [
  sample(
    ["office", "Simple resume", "The safe choice for any office job"],
    "plain",
    "simple, basic, ats, clean, standard, administrator, office assistant, coordinator, secretary, operations, one page",
    {
      name: "Claire Donnelly",
      headline: "Operations coordinator",
      place: "Northfield",
      phone: "555 0124",
      email: "claire.donnelly@example.com",
      profile: "network.example.com/claire-donnelly",
    },
    [
      summary(
        "Operations coordinator with six years of keeping offices, suppliers and calendars in order. I like a clear list, and I like it done by Friday.",
      ),
      jobs("work", [
        [
          "Operations coordinator",
          "Alder Logistics | Northfield",
          "May 2021 to Present",
          "Run the day to day of an office of 60 people across two floors",
          "Agreed new terms with 11 suppliers and saved 18% a year on services",
          "Moved paper expense claims online; people are paid back in 4 days where it took 19",
          "Plan travel and meetings for three directors",
        ],
        [
          "Office administrator",
          "Parkway Dental Group | Northfield",
          "Jul 2018 to Apr 2021",
          "Booked around 70 appointments a day for five dentists",
          "Wrote the guide that new reception staff are still trained with",
          "Cut missed appointments by a fifth with a reminder the day before",
        ],
      ]),
      jobs("education", [["BA Business Administration", "Northfield University", "2015 to 2018"]]),
      lists("skills", {
        Tools: "Excel, Google Workspace, Slack, QuickBooks",
        Work: "scheduling, purchasing, event planning, minutes, onboarding",
      }),
      plain("languages", "English (native), German (conversational)"),
    ],
  ),
  sample(
    ["lawyer", "Lawyer", "Traditional, for law and public service"],
    "ledger",
    "legal, attorney, solicitor, paralegal, associate, law firm, government, traditional, formal, classic",
    {
      name: "Eleanor Whitlock",
      headline: "Commercial lawyer",
      place: "Kingsbridge",
      phone: "555 0180",
      email: "e.whitlock@example.com",
    },
    [
      jobs("work", [
        [
          "Senior associate, commercial disputes",
          "Harrow & Vane LLP | Kingsbridge",
          "2021 to Present",
          "Run disputes worth up to 40 million from first letter to hearing, with two junior lawyers",
          "Settled 17 of 22 matters before trial, all within the range agreed with the client",
          "Wrote the firm's guide to electronic evidence, used by 60 lawyers",
        ],
        [
          "Associate",
          "Marlowe Finch | Kingsbridge",
          "2017 to 2021",
          "Drafted pleadings, statements and advice in supply and construction disputes",
          "Second chair in four trials, three of them won in full",
          "Gave 120 hours a year to a free advice clinic for tenants",
        ],
        [
          "Judicial assistant",
          "Court of Appeal | Kingsbridge",
          "2016 to 2017",
          "Researched and summarised points of law for two judges in 48 appeals",
        ],
      ]),
      jobs("education", [
        ["Bar qualification", "Kingsbridge School of Law", "2016", "Ranked third of 210"],
        ["LLB Law, first class", "University of Kingsbridge", "2012 to 2015"],
      ]),
      jobs("publications", [
        ["Disclosure after the cloud", "Commercial Law Quarterly", "2023"],
        ["Good faith in long supply contracts", "Kingsbridge Law Review", "2020"],
      ]),
      lists("skills", {
        Practice: "commercial litigation, arbitration, mediation, contract drafting",
        Admissions: "courts of Kingsbridge, 2016",
      }),
    ],
  ),
  sample(
    ["accountant", "Accountant", "Month ends, audits and savings"],
    ["ledger", "#21456e"],
    "finance, accounting, auditor, bookkeeper, banking, analyst, cpa, tax, payroll",
    {
      name: "Daniel Osei",
      headline: "Chartered accountant",
      place: "Eastport",
      phone: "555 0136",
      email: "daniel.osei@example.com",
    },
    [
      summary(
        "Chartered accountant with eight years in audit and industry. I close the books early, explain them in plain words, and find the mistakes before the auditors do.",
      ),
      jobs("work", [
        [
          "Finance manager",
          "Tidewater Foods | Eastport",
          "2021 to Present",
          "Own the month end for three companies with 85 million in sales",
          "Brought closing down from twelve working days to five",
          "Found and recovered 410,000 in supplier overpayments",
          "Lead a team of four; two have since qualified",
        ],
        [
          "Audit senior",
          "Bell Carter & Co | Eastport",
          "2017 to 2021",
          "Led audits of 14 clients in food, transport and retail, with teams of up to six",
          "Built the stock sampling sheet the office still uses",
        ],
      ]),
      jobs("education", [
        [
          "Chartered accountant",
          "Institute of Accountants",
          "2020",
          "Passed every paper the first time",
        ],
        ["BSc Accounting and Finance", "Eastport University", "2014 to 2017"],
      ]),
      lists("skills", {
        Accounting: "consolidation, IFRS, VAT, cash flow forecasts, budgeting",
        Tools: "Excel, SQL, SAP, Xero, Power BI",
      }),
    ],
  ),
  sample(
    ["project-manager", "Project manager", "A steady path, year by year"],
    "timeline",
    "programme manager, construction, scrum master, delivery, pmp, civil engineer, site manager, planning",
    {
      name: "Ingrid Solberg",
      headline: "Construction project manager",
      place: "Westhaven",
      phone: "555 0155",
      email: "ingrid.solberg@example.com",
      profile: "network.example.com/ingridsolberg",
    },
    [
      summary(
        "Project manager with eleven years on schools, clinics and housing. I bring jobs in on the date we said, and say early when we will not.",
      ),
      jobs("work", [
        [
          "Senior project manager",
          "Northgate Build",
          "2021 to Present",
          "Lead three sites at once with a joint budget of 62 million",
          "Handed over a 420 pupil school nine days early and 3% under budget",
          "Two years without a lost time accident across 140 people on site",
        ],
        [
          "Project manager",
          "Northgate Build",
          "2017 to 2021",
          "Delivered 96 homes and a health centre",
          "Cut waiting between trades by a third with a weekly plan drawn up by the foremen",
        ],
        [
          "Site engineer",
          "Aker & Daughters",
          "2014 to 2017",
          "Set out and checked foundations and frames on four housing sites",
        ],
      ]),
      jobs("education", [
        ["BEng Civil Engineering", "Westhaven Technical University", "2010 to 2014"],
      ]),
      jobs("certificates", [
        ["Project Management Professional", "", "2019"],
        ["Site safety manager", "", "2016"],
      ]),
      lists("skills", {
        Planning: "budgets, tenders, contracts, risk, weekly planning",
        Tools: "MS Project, Primavera P6, BIM 360, AutoCAD",
      }),
    ],
  ),
  sample(
    ["marketing", "Marketing manager", "Loud, with the results up front"],
    "headline",
    "brand, growth, social media manager, content, digital marketing, communications, advertising, bold, modern",
    {
      name: "Maya Lindqvist",
      headline: "Marketing manager, consumer brands",
      place: "Harbour City",
      phone: "555 0171",
      email: "maya@example.com",
      site: "mayalindqvist.example.com",
    },
    [
      summary(
        "I launch products people tell their friends about. Eight years in food and drink, from the first brief to the shelf and the numbers after it.",
      ),
      jobs("work", [
        [
          "Marketing manager",
          "Juniper Drinks",
          "2021 to Present",
          "Launched an alcohol free range that sold 1.2 million bottles in its first year",
          "Lead four people and a yearly budget of 2.4 million",
          "Moved a third of spend from paid ads to tastings; the cost of a new customer fell by 38%",
        ],
        [
          "Brand manager",
          "Oat & Co",
          "2018 to 2021",
          "Relaunched the brand in six markets in five months",
          "Grew the newsletter from 12,000 to 190,000 readers, with an open rate of 46%",
        ],
        [
          "Marketing assistant",
          "Oat & Co",
          "2016 to 2018",
          "Ran the social channels and 30 in store events a year",
        ],
      ]),
      jobs("education", [["BSc Marketing", "Harbour City Business School", "2013 to 2016"]]),
      lists("skills", {
        Brand: "positioning, launches, packaging, campaigns, briefs",
        Numbers: "testing, media planning, Google Analytics, Looker",
      }),
    ],
  ),
  sample(
    ["sales", "Sales", "Targets, and by how much you beat them"],
    ["headline", "#1f4fd8"],
    "account executive, business development, account manager, sales representative, real estate agent, b2b",
    {
      name: "Marcus Bell",
      headline: "Account executive, business software",
      place: "Riverton",
      phone: "555 0109",
      email: "marcus.bell@example.com",
      profile: "network.example.com/marcusbell",
    },
    [
      jobs("work", [
        [
          "Account executive",
          "Ledgerline Software",
          "2021 to Present",
          "Closed 3.1 million in new business in 2025, 128% of target",
          "Above target in 14 of 16 quarters",
          "Brought the average sale down from 94 days to 61 with a shorter trial",
        ],
        [
          "Sales development representative",
          "Ledgerline Software",
          "2019 to 2021",
          "Booked 22 meetings a month where the team average was 13",
          "Wrote the first call script now used by all nine in the team",
        ],
        [
          "Car sales advisor",
          "Riverton Motors",
          "2017 to 2019",
          "Sold 11 cars a month, second of eight advisors",
        ],
      ]),
      lists("skills", {
        Selling: "finding customers, demos, negotiation, renewals",
        Tools: "Salesforce, HubSpot, LinkedIn, Excel",
      }),
      jobs("awards", [["Salesperson of the year", "Ledgerline Software", "2024"]]),
      jobs("education", [["BA Economics", "Riverton University", "2014 to 2017"]]),
    ],
  ),
];
