// what hangs on a cell: words about it, and where a press on it leads
export type Note = { text?: string; link?: string };
export const LONGEST = { text: 4000, link: 2000 };

const MAIL = /^[^\s@:/]+@[^\s@:/]+\.[a-z]{2,}$/i;
const SITE = /^(?:[a-z\d-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i;

// the full address of a page or a mailbox, and nothing for any other kind, which a link could
// run. asked: it stands where an address is wanted, so a bare name of a site is one too
export function addressOf(text: string, asked = false): string | undefined {
  const s = text.trim();
  if (!s || /\s/.test(s) || s.length > LONGEST.link) return undefined;
  if (MAIL.test(s)) return `mailto:${s}`;
  if (/^mailto:/i.test(s)) return MAIL.test(s.slice(7).split("?")[0]!) ? s : undefined;
  const full = /^https?:\/\//i.test(s)
    ? s
    : SITE.test(s) && (asked || /^www\./i.test(s))
      ? `https://${s}`
      : "";
  return URL.canParse(full) ? full : undefined;
}
// an address the way it is read
export const shortAddress = (link: string) =>
  link.replace(/^(?:https?:\/\/(?:www\.)?|mailto:)/i, "").replace(/\/$/, "");
