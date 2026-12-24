const WORDS = "options|variants|versions|ideas|alternatives|choices|drafts";
const ASK = new RegExp(
  `^\\s*(?:(?:can|could) you\\s+)?(?:(?:give|show|make|send|create|design)(?:\\s+me)?\\s+)?(?:(?:some|a few|few|several|\\d+|two|three|four|five)\\s+)?(?:different\\s+)?(?:${WORDS})\\s*(?:for|of|:)\\s*`,
  "i",
);

export const wantsOptions = (text: string) => new RegExp(`\\b(?:${WORDS})\\b`, "i").test(text);

// "three options for a jazz poster" would otherwise get three posters on every page
export const subject = (text: string) => text.replace(ASK, "").trim() || text;

// a first version is a better answer to a real brief than a question about it
export const saysEnough = (text: string) => text.trim().length >= 40;

const CUT = [
  "\\bcut(?:ting)?[\\s-]*(?:\\w+\\s+){0,3}?out\\b",
  "\\bbackground\\s+(?:is\\s+)?(?:remov|eras|delet|gone)",
  "\\b(?:remov|eras|delet|strip|without|drop)\\w*\\s+(?:\\w+\\s+){0,3}?background\\b",
  "\\btransparent background\\b",
].join("|");
export const wantsCutout = (text: string) => new RegExp(CUT, "i").test(text);

// a new design is called what was asked for: "Poster for a book fair, Saturday 11 to 5" is a
// "Poster for a book fair"
export function nameFor(text: string) {
  const all = subject(text).replace(
    /^(?:please\s+)?(?:make|create|design|draw|build)\s+(?:me\s+)?(?:(?:an?|the)\s+)?/i,
    "",
  );
  const first = all.split(/[,;!?\n]|[.:]\s/)[0]!.trim();
  const name = first.split(/\s+/).length < 3 ? all : first;
  const short = name.length > 48 ? name.slice(0, 48).replace(/\s+\S*$/, "") : name;
  return short.charAt(0).toUpperCase() + short.slice(1);
}
