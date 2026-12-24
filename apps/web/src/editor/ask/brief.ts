const WORDS = "options|variants|versions|ideas|alternatives|choices|drafts";
const ASK = new RegExp(
  `^\\s*(?:(?:can|could) you\\s+)?(?:(?:give|show|make|send|create|design)(?:\\s+me)?\\s+)?(?:(?:some|a few|few|several|\\d+|two|three|four|five)\\s+)?(?:different\\s+)?(?:${WORDS})\\s*(?:for|of|:)\\s*`,
  "i",
);

export const wantsOptions = (text: string) => new RegExp(`\\b(?:${WORDS})\\b`, "i").test(text);

// "three options for a jazz poster" would otherwise get three posters on every page
export const subject = (text: string) => text.replace(ASK, "").trim() || text;
