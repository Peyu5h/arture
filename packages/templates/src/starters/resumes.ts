import { starters } from "./types";

// id | title | note | what for | occasion | who by | mood | what is in it. the ids are those of the
// samples in @arture/resume
export const RESUMES = starters("resume", {
  Office: `
office | Simple resume | The safe choice for any office job | ats friendly clean basic standard form | apply for an office job | administrator assistant coordinator secretary operations receptionist | plain simple | one column summary skills
lawyer | Lawyer | Traditional, for law and public service | legal court firm formal classic | apply to a law firm or the government | attorney solicitor paralegal associate civil servant | formal serif | cases admissions publications
accountant | Accountant | Month ends, audits and savings | finance bank money books tax payroll | apply in finance | accountant auditor bookkeeper controller banker | formal calm | audits numbers qualifications
project-manager | Project manager | A steady path, year by year | lead projects plan budgets timeline construction | apply to lead a project | project programme site manager civil engineer planner | steady warm | dates along a line certificates
marketing | Marketing manager | Loud, with the results up front | brand campaigns social media advertising content growth | apply in marketing | marketer brand manager communications | bold red | launches numbers budget
sales | Sales | Targets, and by how much you beat them | sell customers business development deals real estate | apply in sales | account executive representative agent | bold blue | quota awards tools
`,
  "Tech and design": `
software-engineer | Software engineer | A lot on one page, easy to scan | code programming web apps computer it | apply to a tech company | developer programmer frontend backend devops | dense green | skills first projects open source
data-analyst | Data analyst | Questions, tools and what changed | statistics sql dashboards machine learning reports numbers | apply for a data job | data scientist analyst business intelligence | dense purple | tools results projects
designer | Designer | Quiet, so the work can speak | design ux ui graphic art portfolio creative | apply to a studio or product team | product graphic designer architect artist | minimal calm white space | titles in the margin portfolio link
`,
  "People and places": `
nurse | Nurse | Wards, licences and shifts | hospital patients care health medical | apply to a hospital or clinic | nurse midwife caregiver doctor assistant therapist | clear blue | licences certificates wards
teacher | Teacher | Classes, results and school life | school classroom children lessons education tutor | apply to a school | teacher teaching assistant tutor lecturer | friendly green | two columns languages volunteering
chef | Chef | Kitchens, menus and numbers that count | restaurant food cooking hotel hospitality bakery | apply to a restaurant or hotel | chef cook baker barista waiter | warm serif | kitchens awards
retail | Shop and customer service | For shops, tills and help desks | store customers phone support part time cashier | apply to a shop or call centre | sales assistant cashier support agent | clear green | team lead tills complaints
`,
  "First steps and new ones": `
student | Student or first job | When school is most of the story | internship no experience entry level graduate first resume | apply for an internship or a first job | student graduate school leaver apprentice | plain | education projects volunteering
new-career | Changing careers | Skills first, then the path there | career change return to work gap skills based | start in another field come back after a break | parent veteran teacher | calm green | what I bring courses
academic | Academic CV | As long as it needs to be | curriculum vitae research university publications grants long | apply for a professorship or a grant | researcher scientist professor postdoc phd | formal | publications talks page numbers
`,
});
