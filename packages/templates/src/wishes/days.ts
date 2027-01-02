// when each festival falls in 2027, month and day: India's from its central holiday list, the rest
// from calendarific.com. a feast that follows the moon moves by up to three weeks from year to
// year, which is near enough to put the coming ones first
const DAYS: Record<string, string> = {
  "New Year": "01-01",
  Lohri: "01-13",
  "Makar Sankranti": "01-14",
  Uttarayan: "01-14",
  Pongal: "01-15",
  "Republic Day": "01-26",
  "Lunar New Year": "02-06",
  Ramadan: "02-09",
  Carnival: "02-09",
  "Vasant Panchami": "02-11",
  "Valentine's Day": "02-14",
  "Lantern Festival": "02-20",
  "Maha Shivaratri": "03-06",
  "Women's Day": "03-08",
  "Chaand Raat": "03-09",
  Eid: "03-10",
  "St Patrick's Day": "03-17",
  Nowruz: "03-20",
  Holi: "03-23",
  Hanami: "03-27",
  Easter: "03-28",
  "Gudi Padwa": "04-07",
  Ugadi: "04-07",
  Songkran: "04-13",
  Baisakhi: "04-14",
  Vishu: "04-14",
  Bihu: "04-15",
  "Poila Boishakh": "04-15",
  "Ram Navami": "04-15",
  "Earth Day": "04-22",
  "Children's Day": "05-05",
  "Mother's Day": "05-09",
  "Buddha Purnima": "05-20",
  Vesak: "05-20",
  "Dragon Boat Festival": "06-09",
  "Independence Day": "08-15",
  "Raksha Bandhan": "08-17",
  Janmashtami: "08-25",
  Teej: "09-03",
  "Ganesh Chaturthi": "09-04",
  Onam: "09-12",
  "Mid-Autumn Festival": "09-15",
  Chuseok: "09-15",
  Navratri: "09-30",
  "National Day": "10-01",
  "Durga Puja": "10-07",
  Dussehra: "10-09",
  Dashain: "10-09",
  "Karwa Chauth": "10-18",
  Dhanteras: "10-27",
  Diwali: "10-29",
  Tihar: "10-29",
  Halloween: "10-31",
  "Bhai Dooj": "10-31",
  "Day of the Dead": "11-02",
  "Chhath Puja": "11-04",
  "Loy Krathong": "11-13",
  Gurpurab: "11-14",
  Thanksgiving: "11-25",
  "Victory Day": "12-16",
  Christmas: "12-25",
  Hanukkah: "12-25",
};

const YEAR = 365;
const inYear = (date: Date) => (date.getTime() - Date.UTC(date.getUTCFullYear(), 0)) / 86_400_000;

// how many days there are until it, the day itself counting as none; a day not listed comes last
export function nextDay(day: string, today: Date) {
  const on = DAYS[day];
  if (!on) return YEAR;
  const to = inYear(new Date(`2027-${on}T00:00:00Z`)) - Math.floor(inYear(today));
  return to < 0 ? to + YEAR : to;
}
