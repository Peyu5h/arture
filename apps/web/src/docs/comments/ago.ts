const STEPS = [
  [60_000, "minute"],
  [3_600_000, "hour"],
  [86_400_000, "day"],
] as const;

// "now", "5 min. ago", "yesterday", and the date once it is a week old
export function ago(at: number, now: number, locale?: string) {
  const past = now - at;
  const step = STEPS.findLast(([ms]) => past >= ms);
  if (!step) return "now";
  const [ms, unit] = step;
  const n = Math.floor(past / ms);
  if (unit === "day" && n > 6) {
    const year = new Date(at).getFullYear() === new Date(now).getFullYear() ? undefined : "numeric";
    return new Date(at).toLocaleDateString(locale, { day: "numeric", month: "short", year });
  }
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" }).format(-n, unit);
}
