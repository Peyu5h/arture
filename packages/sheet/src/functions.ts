export type Fn = { name: string; args: string[]; help: string; group: string };

// name, what goes in, what it does. [ ] is optional, ... may be repeated
const LIST = `
# Add up and count
SUM(number, ...) Adds numbers
AVERAGE(number, ...) The average of numbers
COUNT(value, ...) How many of the cells hold numbers
COUNTA(value, ...) How many of the cells are not empty
COUNTBLANK(range) How many of the cells are empty
MIN(number, ...) The smallest number
MAX(number, ...) The largest number
MEDIAN(number, ...) The number in the middle
MODE.SNGL(number, ...) The number that comes up most
PRODUCT(number, ...) Multiplies numbers
SUMPRODUCT(range, ...) Multiplies ranges cell by cell and adds the results
SUMIF(range, condition, [sum_range]) Adds the cells that meet a condition
SUMIFS(sum_range, range, condition, ...) Adds the cells that meet every condition
COUNTIF(range, condition) Counts the cells that meet a condition
COUNTIFS(range, condition, ...) Counts the rows that meet every condition
AVERAGEIF(range, condition, [average_range]) Averages the cells that meet a condition
AVERAGEIFS(average_range, range, condition, ...) Averages the cells that meet every condition
MINIFS(min_range, range, condition, ...) The smallest number that meets every condition
MAXIFS(max_range, range, condition, ...) The largest number that meets every condition
SUBTOTAL(kind, range, ...) A sum, average or count that skips other subtotals; 9 is a sum
LARGE(range, k) The k-th largest number
SMALL(range, k) The k-th smallest number
RANK.EQ(number, range, [order]) The place of a number among others
STDEV.S(number, ...) How far numbers spread, from a sample
STDEV.P(number, ...) How far numbers spread, from all of them
VAR.S(number, ...) The variance of a sample
VAR.P(number, ...) The variance of all numbers
CORREL(range, range) How closely two ranges move together, -1 to 1
SLOPE(known_y, known_x) The slope of the best line through points
INTERCEPT(known_y, known_x) Where the best line crosses zero
GEOMEAN(number, ...) The geometric mean
# Round and calculate
ROUND(number, digits) Rounds to a number of decimals
ROUNDUP(number, digits) Rounds away from zero
ROUNDDOWN(number, digits) Rounds toward zero
MROUND(number, multiple) Rounds to the nearest multiple
CEILING(number, multiple) Rounds up to a multiple
FLOOR(number, multiple) Rounds down to a multiple
INT(number) Rounds down to a whole number
TRUNC(number, [digits]) Cuts decimals off
ABS(number) The size of a number, without its sign
SIGN(number) 1, 0 or -1 for the sign of a number
MOD(number, divisor) What is left after dividing
QUOTIENT(number, divisor) The whole part of a division
POWER(number, power) A number raised to a power
SQRT(number) The square root
EXP(number) e raised to a power
LN(number) The natural logarithm
LOG(number, [base]) The logarithm, base 10 when left out
LOG10(number) The logarithm to base 10
PI() The number pi
SIN(angle) The sine of an angle in radians
COS(angle) The cosine of an angle in radians
TAN(angle) The tangent of an angle in radians
ASIN(number) The angle with this sine, in radians
ACOS(number) The angle with this cosine, in radians
ATAN(number) The angle with this tangent, in radians
ATAN2(x, y) The angle to a point, in radians
DEGREES(angle) Radians to degrees
RADIANS(angle) Degrees to radians
FACT(number) The factorial of a number
COMBIN(number, chosen) How many ways to choose some out of many
GCD(number, ...) The greatest common divisor
LCM(number, ...) The least common multiple
RAND() A new random number between 0 and 1 at every change
RANDBETWEEN(bottom, top) A new random whole number at every change
# Decide
IF(test, then, [else]) One value when a test is true, another when it is not
IFS(test, value, ...) The value of the first test that is true
IFERROR(value, instead) Something else when a formula fails
IFNA(value, instead) Something else when nothing was found
SWITCH(value, case, result, ..., [default]) The result of the case that matches
AND(test, ...) True when every test is true
OR(test, ...) True when any test is true
NOT(test) Turns true into false and back
XOR(test, ...) True when an odd number of tests is true
# Look up
XLOOKUP(value, look_in, give_back, [if_none], [match], [search]) Finds a value and gives back what stands beside it
VLOOKUP(value, table, column, [near]) Finds a value in the first column and gives back one from its row
HLOOKUP(value, table, row, [near]) Finds a value in the first row and gives back one from its column
INDEX(range, row, [column]) The cell at a place in a range
MATCH(value, range, [kind]) The place of a value in a range; kind 0 is exact
XMATCH(value, range, [match], [search]) The place of a value in a range
CHOOSE(index, value, ...) One of the values by its number
OFFSET(cell, rows, columns, [height], [width]) A range some steps away from a cell
INDIRECT(text) The cell a text names
ROW([cell]) The number of a row
COLUMN([cell]) The number of a column
ROWS(range) How many rows a range has
COLUMNS(range) How many columns a range has
FILTER(range, include, [if_none]) The rows that meet a condition
SORT(range, [column], [order]) A range in order; order -1 goes down
SORTBY(range, by, [order], ...) A range ordered by another
UNIQUE(range) Every different value once
SEQUENCE(rows, [columns], [start], [step]) A run of numbers
TRANSPOSE(range) Turns rows into columns
LET(name, value, ..., result) Names a value to use it in the result
# Words
CONCATENATE(text, ...) Joins texts
CONCAT(text, ...) Joins texts and ranges
TEXTJOIN(between, skip_empty, text, ...) Joins texts with something between them
LEFT(text, [count]) The first letters of a text
RIGHT(text, [count]) The last letters of a text
MID(text, start, count) Letters from the middle of a text
LEN(text) How many letters a text has
LOWER(text) All small letters
UPPER(text) All capital letters
PROPER(text) Every Word With A Capital
TRIM(text) Without extra spaces
CLEAN(text) Without signs that cannot be printed
SUBSTITUTE(text, old, new, [which]) Puts new words in place of old ones
REPLACE(text, start, count, new) Puts new words at a place
FIND(what, text, [start]) Where a text stands in another, capitals matter
SEARCH(what, text, [start]) Where a text stands in another
EXACT(text, text) True when two texts are the same, capitals too
REPT(text, times) Repeats a text
TEXT(value, format) A value written in a format such as "0.0%"
VALUE(text) A text turned into a number
CHAR(number) The letter with a number
CODE(text) The number of the first letter
TEXTBEFORE(text, mark) What stands before a mark
TEXTAFTER(text, mark) What stands after a mark
T(value) A text as it is, anything else as nothing
N(value) A value as a number
# Dates and times
TODAY() The date today
NOW() The date and time now
DATE(year, month, day) A date from its parts
TIME(hour, minute, second) A time from its parts
DATEVALUE(text) A text turned into a date
YEAR(date) The year of a date
MONTH(date) The month of a date, 1 to 12
DAY(date) The day of a month, 1 to 31
HOUR(time) The hour of a time
MINUTE(time) The minute of a time
SECOND(time) The second of a time
WEEKDAY(date, [kind]) The day of the week as a number
WEEKNUM(date, [kind]) The week of the year
ISOWEEKNUM(date) The week of the year, weeks starting on Monday
EDATE(date, months) The same day some months later
EOMONTH(date, months) The last day of a month some months later
DAYS(end, start) How many days lie between two dates
DATEDIF(start, end, unit) Time between two dates; unit "Y", "M" or "D"
NETWORKDAYS(start, end, [holidays]) Working days between two dates
WORKDAY(start, days, [holidays]) The date some working days later
YEARFRAC(start, end, [basis]) The part of a year between two dates
# Money
PMT(rate, periods, amount, [end_value], [type]) The payment on a loan
PV(rate, periods, payment, [end_value], [type]) What future payments are worth today
FV(rate, periods, payment, [amount], [type]) What savings grow to
NPER(rate, payment, amount, [end_value], [type]) How many payments a loan takes
RATE(periods, payment, amount, [end_value], [type]) The interest of a loan for each period
IPMT(rate, period, periods, amount) The interest part of one payment
PPMT(rate, period, periods, amount) The part of one payment that pays back
NPV(rate, value, ...) What yearly amounts are worth today
IRR(range, [guess]) The yearly return of a run of amounts
XNPV(rate, values, dates) What dated amounts are worth today
XIRR(values, dates, [guess]) The yearly return of dated amounts
SLN(cost, end_value, life) Yearly loss of value in equal parts
# Check
ISBLANK(value) True when a cell is empty
ISNUMBER(value) True for a number
ISTEXT(value) True for a text
ISLOGICAL(value) True for TRUE and FALSE
ISERROR(value) True when a formula fails
ISNA(value) True when nothing was found
ISEVEN(number) True for an even number
ISODD(number) True for an odd number
NA() Marks a value as not available`;

export const FUNCTIONS: readonly Fn[] = LIST.trim()
  .split("# ")
  .flatMap((part) => {
    const [group, ...lines] = part.trim().split("\n");
    return lines.map((l) => {
      const [, name, args, help] = /^([\w.]+)\((.*?)\) (.*)$/.exec(l)!;
      return { name: name!, args: args ? args.split(", ") : [], help: help!, group: group! };
    });
  });
const byName = new Map(FUNCTIONS.map((f) => [f.name, f]));
export const functionOf = (name: string) => byName.get(name.toUpperCase());

// for somebody who has typed the first letters: names that begin so, then those that have it
export function suggest(typed: string, most = 8): Fn[] {
  const t = typed.toUpperCase();
  const starts = FUNCTIONS.filter((f) => f.name.startsWith(t));
  const inside = FUNCTIONS.filter(
    (f) => !f.name.startsWith(t) && t.length > 1 && f.name.includes(t),
  );
  return [...starts, ...inside].slice(0, most);
}

export const ERRORS: Record<string, string> = {
  "#DIV/0!": "It divides by zero or by an empty cell.",
  "#N/A": "Nothing matches what it looks for.",
  "#NAME?":
    "It uses a function or a name that does not exist. Check the spelling, and put words in quotes.",
  "#REF!": "A cell or sheet it used was deleted.",
  "#VALUE!": "One of its values is of the wrong kind, such as words where a number belongs.",
  "#NUM!": "It got a number it cannot work with, or the result is too large.",
  "#CIRC!": "It uses its own result, directly or through other cells.",
  "#SPILL!": "Its results need more cells than are free. Clear the cells beside or below it.",
  "#CALC!": "It has nothing to give back, for instance when no row is left.",
  "#NULL!": "The ranges in it do not cross.",
  "#NIMPL!": "It uses a function that is not available here yet.",
  "#ERROR!":
    "It is not written in a way that can be read. Look for a missing bracket, comma or quote.",
};
