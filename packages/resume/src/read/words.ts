// what the parts of a resume are called, in other people's words
export const TITLES: [kind: string, name: RegExp][] = [
  [
    "summary",
    /^(professional |career |executive |personal )?(summary|profile|statement|objective|overview)$|^about( me)?$/,
  ],
  [
    "work",
    /^((work|professional|relevant|employment|career|job|teaching|clinical|industry) )?(experience|history|employment|appointments|background)s?$|^(work|employment|positions|experience and employment)$/,
  ],
  [
    "projects",
    /^((personal|selected|side|academic|key|open source) )?(projects|work samples|portfolio)$/,
  ],
  [
    "education",
    /^(education|academic background|qualifications|studies|degrees)( and (training|qualifications|certifications?))?$/,
  ],
  [
    "skills",
    /^((technical|core|key|top|professional|relevant|other|hard|soft) )?(skills|competencies|expertise|technologies|tools|strengths|proficiencies)( and (tools|interests|expertise|technologies|abilities))?$|^what i bring$/,
  ],
  ["languages", /^languages?( skills)?$/],
  [
    "certificates",
    /^(licen[cs]es?|certificat(e|ion)s?|courses|training|professional development)( and (licen[cs]es|certificat(e|ion)s|training|courses))?$/,
  ],
  [
    "awards",
    /^(awards?|honou?rs|achievements|scholarships|grants|accomplishments|prizes)([ -]and[ -](awards|honou?rs|achievements|scholarships))?$/,
  ],
  [
    "volunteering",
    /^(volunteer(ing)?|community|voluntary)( (work|experience|service|involvement))?$/,
  ],
  [
    "publications",
    /^((selected|research) )?(publications|papers|articles|patents|talks|presentations)( and (talks|presentations))?$/,
  ],
  ["interests", /^(interests|hobbies)( and (interests|hobbies|activities))?$/],
  [
    "custom",
    /^(references|extracurricular activities|activities|memberships|affiliations|teaching and service|teaching|service|contact|additional information|leadership)$/,
  ],
];
export function kindOf(line: string): string | null {
  const s = line
    .toLowerCase()
    .replace(/&|\+/g, " and ")
    .replace(/[^\p{L}\s-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s || s.length > 45) return null;
  return TITLES.find(([, name]) => name.test(s))?.[0] ?? null;
}

const MONTH =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|autumn|fall|winter)\\.?";
const DAY = `(?:${MONTH}\\s*,?\\s*(?:19|20)\\d\\d|\\d{1,2}[/.](?:19|20)\\d\\d|(?:19|20)\\d\\d)`;
const NOW = "(?:present|current|now|today|ongoing)";
// 2019 to 2021, Mar 2020 – Present, 06/2018 - 2019, or one year alone
export const DATES = new RegExp(
  `\\(?\\b(${DAY})(?:\\s*(?:-|–|—|to|until)\\s*(${DAY}|${NOW}))?(?![\\d/%]|\\s*(?:heat|people|students))\\)?(?:\\s*\\(.{0,24}(?:months?|mos?|years?|yrs?)\\))?`,
  "i",
);
export const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
export const PHONE = /(?:\+|\(|\b)\d[\d\s().-]{5,17}\d\b/;
export const WEB = /(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s,|·•]*)?/i;
export const BULLET = /^\s*(?:[•●▪■◦○‣∙·*➢✓]|[-–—](?=\s)|o(?=\s\p{Lu}))\s*/u;

const ROLE =
  /\b(engineer|developer|manager|director|analyst|assistant|designer|teacher|nurse|chef|cook|lawyer|associate|accountant|auditor|consultant|intern|lead|head|officer|coordinator|administrator|specialist|representative|executive|advisor|agent|barista|cashier|driver|technician|scientist|researcher|professor|lecturer|president|founder|owner|partner|editor|writer|architect|supervisor|clerk|secretary|receptionist|trainee|apprentice|tutor|coach|treasurer|volunteer|bsc|msc|ba|ma|bs|ms|be|btech|mtech|mba|phd|beng|meng|llb|diploma|degree|bachelor|master|doctor|certificate)\b/i;
const FIRM =
  /\b(inc|ltd|llc|llp|gmbh|corp|company|co|group|university|college|school|institute|hospital|bank|studio|academy|agency|council|department|association|foundation|services|technologies|labs?|software|systems)\b\.?/i;
// how much a text sounds like something a person is, and not a place
export const roleish = (s: string) => (ROLE.test(s) ? 1 : 0) - (FIRM.test(s) ? 1 : 0);
