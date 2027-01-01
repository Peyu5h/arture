import { jobs, lists, plain, sample, summary } from "./make";

// nobody in these is a real person, and none of the places they worked at exist
export const CARE = [
  sample(
    ["nurse", "Nurse", "Wards, licences and shifts"],
    "band",
    "registered nurse, healthcare, hospital, rn, caregiver, medical, patient care, midwife",
    {
      name: "Amara Cole",
      headline: "Registered nurse, acute care",
      place: "Northfield",
      phone: "555 0142",
      email: "amara.cole@example.com",
    },
    [
      summary(
        "Registered nurse with seven years on acute and surgical wards. Calm with a full ward, trusted to train new staff, and careful with handovers.",
      ),
      jobs("work", [
        [
          "Senior staff nurse, surgical ward",
          "Northfield General Hospital",
          "Mar 2022 to Present",
          "Look after up to eight patients a shift on a 28 bed ward, before and after surgery",
          "Lead a team of five nurses and two assistants on nights",
          "Rewrote the handover sheet; missed medication notes fell from nine a month to two",
          "Trained 14 new nurses, all of whom passed their first review",
        ],
        [
          "Staff nurse, acute medicine",
          "Riverton Community Hospital",
          "Aug 2018 to Feb 2022",
          "Cared for patients with heart and breathing problems on a 24 bed ward",
          "Set up a weekly call to patients sent home, which cut returns within a month by 11%",
          "Chosen by the ward as its contact for infection control",
        ],
      ]),
      jobs("certificates", [
        ["Registered nurse licence", "State board of nursing", "2018"],
        ["Advanced life support", "", "2023"],
        ["Mentoring in practice", "", "2021"],
      ]),
      jobs("education", [["BSc Nursing", "Riverton University", "2014 to 2018"]]),
      lists("skills", {
        Clinical: "wound care, IV therapy, cannulation, pain management, triage",
        "On the ward": "handover, discharge planning, electronic records, shift planning",
      }),
      plain("languages", "English (native), French (good)"),
    ],
  ),
  sample(
    ["teacher", "Teacher", "Classes, results and the rest of school life"],
    "sidebar",
    "primary school teacher, education, classroom, tutor, lecturer, school, assistant",
    {
      name: "Tomás Rivera",
      headline: "Primary school teacher",
      place: "Eastport",
      phone: "555 0117",
      email: "tomas.rivera@example.com",
    },
    [
      summary(
        "Primary teacher with nine years in classes of mixed ability. I plan lessons children talk about at home, and I keep parents close.",
      ),
      jobs("work", [
        [
          "Year 4 class teacher and maths lead",
          "Harbour Lane Primary School",
          "Sep 2020 to Present",
          "Teach a class of 29, six of them learning English as a second language",
          "Brought in daily ten minute number talks across the school; children at the expected level in maths rose from 64% to 81% in two years",
          "Run a Saturday workshop where parents learn the methods their children use",
        ],
        [
          "Year 2 class teacher",
          "Mill Road School",
          "Sep 2016 to Jul 2020",
          "Taught reading, writing and maths to classes of 26 to 30",
          "Started a lunchtime reading club that 40 children joined",
          "Planned the science week for all 240 pupils three years in a row",
        ],
      ]),
      jobs("education", [
        ["Postgraduate certificate in education", "Eastport University", "2015 to 2016"],
        ["BA English and Drama", "Eastport University", "2012 to 2015"],
      ]),
      lists("skills", {
        Teaching: "maths, phonics, mixed ability groups, lesson planning",
        "In school": "safeguarding, parent meetings, school trips",
      }),
      lists("languages", { English: "fluent", Spanish: "native" }),
      jobs("certificates", [
        ["Qualified teacher status", "", "2016"],
        ["First aid for children", "", "2024"],
      ]),
      jobs("volunteering", [
        [
          "Youth football coach",
          "Eastport Juniors",
          "2018 to Present",
          "Coach 18 children aged eight and nine on Saturdays",
        ],
      ]),
    ],
  ),
  sample(
    ["chef", "Chef", "Kitchens, menus and numbers that count"],
    "editorial",
    "cook, sous chef, restaurant, hospitality, kitchen, baker, hotel, catering, food",
    {
      name: "Noor Haddad",
      headline: "Head chef",
      place: "Old Harbour",
      phone: "555 0168",
      email: "noor@example.com",
      site: "noorhaddad.example.com",
    },
    [
      summary(
        "Chef with twelve years in small kitchens that cook with the season. I write short menus, buy close by, and run a kitchen people stay in.",
      ),
      jobs("work", [
        [
          "Head chef",
          "The Salt House",
          "2020 to Present",
          "Lead a kitchen of nine and a menu of fourteen dishes that changes every month",
          "Brought food cost down from 34% to 28% by buying whole and keeping the menu short",
          "Kept seven of nine cooks for more than two years",
        ],
        [
          "Sous chef",
          "Brasserie Lune",
          "2016 to 2020",
          "Ran the pass for 120 covers a night, six nights a week",
          "Built a bread section from nothing that now sells to three shops nearby",
        ],
        [
          "Chef de partie",
          "Hotel Meridian Court",
          "2013 to 2016",
          "Worked through fish, sauce and pastry; cooked for weddings of up to 300",
        ],
      ]),
      jobs("education", [
        ["Diploma in professional cookery", "Old Harbour Culinary School", "2011 to 2013"],
      ]),
      lists("skills", {
        Kitchen: "menu writing, butchery, bread, preserving, pastry",
        Running: "food cost, ordering, rotas, food safety level 3, training",
      }),
      jobs("awards", [["Best small restaurant", "Old Harbour Food Awards", "2023"]]),
    ],
  ),
  sample(
    ["retail", "Shop and customer service", "For shops, tills and help desks"],
    ["band", "#0b6b57"],
    "retail, cashier, customer service, sales assistant, shop, store, call centre, part time, support agent",
    {
      name: "Jonah Price",
      headline: "Customer service and retail",
      place: "Riverton",
      phone: "555 0193",
      email: "jonah.price@example.com",
    },
    [
      summary(
        "Five years of helping customers in a busy shop and on the phone. Patient, quick at the till, and the one colleagues ask when a return gets tricky.",
      ),
      jobs("work", [
        [
          "Team lead",
          "Fern & Field Home Store",
          "Jan 2023 to Present",
          "Lead six people on the shop floor and open or close the store five days a week",
          "Handle returns and complaints; our rating from customers went from 4.1 to 4.6 in a year",
          "Plan the rota around 30 to 40 hours of cover a day",
        ],
        [
          "Sales assistant",
          "Fern & Field Home Store",
          "Jun 2020 to Dec 2022",
          "Served around 90 customers a day at the till and on the floor",
          "Sold the most care plans in the store three quarters in a row",
        ],
        [
          "Phone support agent",
          "Brightline Broadband",
          "Aug 2019 to May 2020",
          "Answered 50 calls a day and solved four in five of them without passing them on",
        ],
      ]),
      jobs("education", [["High school diploma", "Riverton High School", "2015 to 2019"]]),
      lists("skills", {
        "With customers": "listening, complaints, upselling, phone and chat",
        "In the shop": "tills, stock counts, displays, rotas, cash handling",
      }),
    ],
  ),
];
