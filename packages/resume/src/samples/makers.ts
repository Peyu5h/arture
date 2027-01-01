import { jobs, lists, sample, summary } from "./make";

export const MAKERS = [
  sample(
    ["software-engineer", "Software engineer", "A lot on one page, easy to scan"],
    "engineer",
    "developer, programmer, frontend, backend, full stack, coding, tech, it, devops, computer science",
    {
      name: "Priya Raman",
      headline: "Software engineer",
      place: "Harbour City",
      phone: "555 0188",
      email: "priya.raman@example.com",
      site: "priyaraman.example.com",
      profile: "code.example.com/priyar",
    },
    [
      lists("skills", {
        Languages: "TypeScript, Go, Python, SQL",
        "Built with": "React, Node, PostgreSQL, Redis, Kafka, Kubernetes, AWS",
      }),
      jobs("work", [
        [
          "Senior software engineer",
          "Parcelway | Harbour City",
          "Feb 2022 to Present",
          "Lead the team of five behind the tracking service, which answers 9,000 requests a second",
          "Split a slow nightly job into a stream; customers see a scan in 2 seconds where it took up to 24 hours",
          "Cut the yearly cloud bill by 31% by moving cold data to cheaper storage",
          "Started a rota for incidents and a habit of writing them up; repeats fell from 11 to 2 a quarter",
        ],
        [
          "Software engineer",
          "Tally Finance | Harbour City",
          "Jul 2019 to Jan 2022",
          "Built the invoice editor in React that 40,000 small companies use",
          "Brought the first load down from 5.8 to 1.4 seconds on a mid range phone",
          "Wrote the payment matching service in Go, with 99.98% of payments matched without a person",
        ],
        [
          "Engineering intern",
          "Opengrid Maps | Remote",
          "Summer 2018",
          "Added offline search to the phone app, now used in 3 of every 10 sessions",
        ],
      ]),
      jobs("projects", [
        [
          "Slowlog",
          "",
          "2023",
          "Open source tool that finds slow database queries in a log; 2,100 stars and 34 contributors",
        ],
        [
          "Tidewatch",
          "",
          "2021",
          "Tide times for 800 harbours as a page that works without a connection",
        ],
      ]),
      jobs("education", [
        [
          "BSc Computer Science, first class",
          "Harbour City University",
          "2015 to 2019",
          "Thesis on conflict free editing of shared documents",
        ],
      ]),
    ],
  ),
  sample(
    ["data-analyst", "Data analyst", "Questions, tools and what changed"],
    ["engineer", "#5b3a8c"],
    "data scientist, business intelligence, statistics, machine learning, sql, analytics, bi, reporting",
    {
      name: "Yusuf Demir",
      headline: "Data analyst",
      place: "Westhaven",
      phone: "555 0127",
      email: "yusuf.demir@example.com",
      profile: "code.example.com/yusufd",
    },
    [
      summary(
        "Data analyst with five years in retail and transport. I start from the decision somebody has to make, and work back to the query.",
      ),
      jobs("work", [
        [
          "Senior data analyst",
          "Metroline Transit | Westhaven",
          "2023 to Present",
          "Forecast passengers on 64 bus lines; the plan built on it took 9% of empty journeys off the road",
          "Replaced 40 weekly spreadsheets with six dashboards that 300 people open each week",
          "Teach a monthly SQL class; 55 colleagues now answer their own questions",
        ],
        [
          "Data analyst",
          "Corner & Co Grocers | Westhaven",
          "2020 to 2023",
          "Found that stock outs on Sundays cost 1.3 million a year, and helped fix the delivery plan",
          "Ran 28 price tests in 120 shops and wrote up each one in a page",
        ],
      ]),
      jobs("projects", [
        ["Open air", "", "2024", "Air quality for 200 cities, updated hourly and free to use"],
      ]),
      jobs("education", [
        ["MSc Statistics", "Westhaven University", "2018 to 2020"],
        ["BSc Mathematics", "Westhaven University", "2015 to 2018"],
      ]),
      lists("skills", {
        Analysis: "SQL, Python, R, forecasting, A/B tests, regression",
        Showing: "Tableau, Power BI, Looker, clear writing",
      }),
    ],
  ),
  sample(
    ["designer", "Designer", "Quiet, so the work can speak"],
    "margin",
    "product designer, ux, ui, graphic designer, creative, portfolio, art director, architect, minimal",
    {
      name: "Jonas Weber",
      headline: "Product designer",
      place: "Harbour City",
      email: "hello@jonasweber.example.com",
      phone: "555 0133",
      site: "jonasweber.example.com",
    },
    [
      summary(
        "I design tools people use all day. Ten years from agency to product teams, most of it on software that has to be learnt in a morning.",
      ),
      jobs("work", [
        [
          "Lead product designer",
          "Fieldnote",
          "2021 to Present",
          "Redesigned the planning view; weekly use rose from 41% to 67% of customers",
          "Built a library of 58 parts that four teams ship from",
          "Hired three designers and set up a weekly review open to everyone",
        ],
        [
          "Product designer",
          "Kestrel Bank",
          "2017 to 2021",
          "Made opening an account a matter of six minutes, from 23",
          "Ran 90 interviews with customers, a third of them with people who rely on screen readers",
        ],
        [
          "Designer",
          "Studio Norden",
          "2014 to 2017",
          "Identities, signs and websites for museums and public libraries",
        ],
      ]),
      jobs("education", [["BA Graphic Design", "Harbour City School of Art", "2011 to 2014"]]),
      lists("skills", {
        Design: "interaction, type, prototyping, design systems",
        Research: "interviews, usability tests, accessibility",
        Tools: "Figma, HTML and CSS, After Effects",
      }),
    ],
  ),
  sample(
    ["student", "Student or first job", "When school is most of the story"],
    "plain",
    "graduate, internship, no experience, entry level, fresher, college, university, first resume, teenager, apprentice",
    {
      name: "Sofia Marchetti",
      headline: "Economics student looking for a summer internship",
      place: "Kingsbridge",
      phone: "555 0161",
      email: "sofia.marchetti@example.com",
    },
    [
      jobs("education", [
        [
          "BSc Economics",
          "University of Kingsbridge",
          "2024 to 2027",
          "On course for a first; best marks in statistics and public economics",
          "Group project on bus fares, presented to the city council",
        ],
        [
          "High school diploma",
          "St Anne's School",
          "2017 to 2024",
          "Maths, history and Italian with top grades",
        ],
      ]),
      jobs("projects", [
        [
          "Rent map",
          "",
          "2025",
          "Collected 1,800 rental ads and mapped prices by street with Python",
          "The student paper ran it on its front page",
        ],
      ]),
      jobs("work", [
        [
          "Weekend barista",
          "Corner Coffee",
          "2023 to Present",
          "Serve around 150 people a shift, and open the shop on Sundays",
          "Trained three new colleagues",
        ],
      ]),
      jobs("volunteering", [
        [
          "Treasurer",
          "Economics society",
          "2025 to Present",
          "Look after a budget of 6,000 and nine events a year",
        ],
      ]),
      lists("skills", {
        Tools: "Excel, Python, R, PowerPoint",
        Languages: "English and Italian (native), Spanish (good)",
      }),
    ],
  ),
  sample(
    ["new-career", "Changing careers", "Skills first, then the path that led there"],
    ["margin", "#2f5d50"],
    "career change, returning to work, skills based, functional, parent, veteran, gap, second career",
    {
      name: "Helen Achebe",
      headline: "Teacher moving into learning design",
      place: "Riverton",
      phone: "555 0149",
      email: "helen.achebe@example.com",
    },
    [
      summary(
        "After ten years in classrooms I design courses for adults. I know how people learn when they are tired, busy and not sure they can.",
      ),
      lists(
        "skills",
        {
          "Course design": "planned and wrote 40 units of science, from goals to tests",
          "Online learning": "built a course in Articulate that 900 pupils took from home",
          "Working with experts":
            "turned what nurses and engineers know into lessons others can teach",
        },
        { title: "What I bring" },
      ),
      jobs("projects", [
        [
          "Food safety in an hour",
          "Riverton Food Bank",
          "2025",
          "Course for volunteers, written and built alone; 130 have passed it so far",
        ],
      ]),
      jobs("work", [
        [
          "Head of science",
          "Riverton High School",
          "2019 to 2025",
          "Led eight teachers and the move to a new curriculum",
          "Pupils choosing science after 16 went from 38% to 52%",
        ],
        [
          "Science teacher",
          "Riverton High School",
          "2015 to 2019",
          "Taught biology and chemistry to classes of up to 31",
        ],
      ]),
      jobs("certificates", [["Certificate in learning design", "Open Learning Institute", "2025"]]),
      jobs("education", [["BSc Biology", "Riverton University", "2011 to 2014"]]),
    ],
  ),
  sample(
    ["academic", "Academic CV", "As long as it needs to be, with page numbers"],
    "academic",
    "cv, curriculum vitae, researcher, professor, phd, postdoc, scientist, lecturer, publications, university, grant",
    {
      name: "Dr Lena Hofmann",
      headline: "Marine ecologist",
      place: "Department of Biology, University of Westhaven",
      email: "lena.hofmann@example.edu",
      site: "hofmannlab.example.edu",
    },
    [
      jobs(
        "work",
        [
          [
            "Associate professor of marine ecology",
            "University of Westhaven",
            "2021 to Present",
            "Lead a group of nine who study how seagrass recovers after heat",
            "Teach ecology to 180 first year students",
          ],
          [
            "Postdoctoral researcher",
            "Institute for Coastal Research",
            "2017 to 2021",
            "Ran a four year study of 36 meadows along 900 km of coast",
          ],
        ],
        { title: "Appointments" },
      ),
      jobs("education", [
        [
          "PhD Marine Biology",
          "University of Kingsbridge",
          "2013 to 2017",
          "Thesis: Memory of heat in seagrass meadows",
        ],
        ["MSc Ecology", "University of Kingsbridge", "2011 to 2013"],
      ]),
      jobs(
        "awards",
        [
          [
            "Meadows after heat: 1.4 million over five years",
            "National Science Fund",
            "2022 to 2027",
          ],
          ["Early career fellowship: 210,000", "Coastal Trust", "2018 to 2020"],
        ],
        { title: "Grants" },
      ),
      jobs("publications", [
        [
          "Seagrass keeps a memory of warm summers",
          "Hofmann L, Okafor D, Silva R. Journal of Coastal Ecology 41",
          "2024",
        ],
        [
          "Shade buys time: field trials in 36 meadows",
          "Hofmann L, Silva R. Marine Letters 18",
          "2022",
        ],
        [
          "A cheap logger for shallow water",
          "Okafor D, Hofmann L. Methods in Field Biology 9",
          "2021",
        ],
        ["Recovery after the 2016 heatwave", "Hofmann L, Berg T. Coastal Science 77", "2019"],
        [
          "How deep is deep enough? Light and growth in Zostera",
          "Hofmann L. Botany of the Sea 30",
          "2016",
        ],
      ]),
      jobs(
        "custom",
        [
          ["What a meadow remembers, keynote", "Meeting of the Coastal Society", "2025"],
          ["Counting seagrass from the air, workshop", "Ecology Week", "2023"],
        ],
        { title: "Talks" },
      ),
      jobs(
        "custom",
        [
          [
            "Supervision",
            "",
            "2018 to Present",
            "Four doctoral students, two of them finished; eleven master's theses",
          ],
          ["Editor", "Marine Letters", "2023 to Present"],
          ["Head of the field safety committee", "University of Westhaven", "2022 to Present"],
        ],
        { title: "Teaching and service" },
      ),
      lists("skills", {
        Methods: "field experiments, mixed models in R, drone surveys, scientific diving",
        Languages: "German (native), English (fluent), Portuguese (good)",
      }),
    ],
  ),
];
