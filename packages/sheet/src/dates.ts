// days since 1899-12-30, as every spreadsheet counts them; the time is the part of a day
const DAY = 86_400_000;
const ZERO = Date.UTC(1899, 11, 30);
export const serial = (y: number, m: number, d: number, h = 0, min = 0, s = 0) =>
  (Date.UTC(y, m - 1, d, h, min, s) - ZERO) / DAY;
export const dateOf = (v: number) => new Date(Math.round((v * DAY) / 1000) * 1000 + ZERO);

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// a date that exists: 31 February does not
export function realDate(y: number, m: number, d: number): number | null {
  const at = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && at.getUTCMonth() === m - 1 && at.getUTCDate() === d ? serial(y, m, d) : null;
}
