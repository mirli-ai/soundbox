/**
 * English numbers as a person says them: "$1,234.56" becomes "one thousand two
 * hundred thirty-four dollars and fifty-six cents".
 *
 * Most open speech models get raw text, and a digit is the part of it they
 * misread most. Writing the number out before the model sees it takes the
 * guess away. Everything here is pure and works on one piece of text.
 *
 * Three rules keep it safe:
 *   - Each step writes words, so a later step never sees the same number.
 *   - A number joined to letters is a name ("MP3", "4K", "B2B") and stays.
 *   - Stage directions, markup, links and "Speaker 1:" labels are left alone:
 *     they are instructions to the model, not words to say.
 */

export interface ReadOptions {
  /** British habits: day before month in 3/4/2025, and "one hundred and five". */
  british?: boolean;
}

/* ----------------------------------------------------------------- words */

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = ["", " thousand", " million", " billion", " trillion"];
/** Longer than this is an identifier, not an amount: read digit by digit. */
const MAX_DIGITS = 15;

const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November",
  "December",
];
const MONTH = "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?";

const monthName = (s: string): string => MONTHS.find((m) => m.slice(0, 3).toLowerCase() === s.slice(0, 3).toLowerCase())!;

function under1000(n: number, british: boolean): string {
  const out: string[] = [];
  if (n >= 100) out.push(`${ONES[Math.floor(n / 100)]} hundred`);
  const rest = n % 100;
  if (rest) {
    if (british && n >= 100) out.push("and");
    out.push(rest < 20 ? ONES[rest]! : TENS[Math.floor(rest / 10)]! + (rest % 10 ? `-${ONES[rest % 10]}` : ""));
  }
  return out.join(" ");
}

const digitByDigit = (s: string): string => [...s.replace(/\D/g, "")].map((d) => ONES[Number(d)]).join(" ");

/** A whole number, with or without commas. "007" and very long runs are read digit by digit. */
export function cardinal(raw: string, british = false): string {
  const digits = raw.replace(/,/g, "");
  if (digits.length > MAX_DIGITS || (digits.length > 1 && digits[0] === "0")) return digitByDigit(digits);
  let n = Number(digits);
  if (n === 0) return "zero";
  const parts: string[] = [];
  for (let scale = 0; n > 0; scale++, n = Math.floor(n / 1000)) {
    const group = n % 1000;
    if (!group) continue;
    const and = british && scale === 0 && group < 100 && digits.length > 3 ? "and " : "";
    parts.unshift(and + under1000(group, british) + SCALES[scale]);
  }
  return parts.join(" ");
}

/** A whole number or a decimal: "12.5" is "twelve point five". */
function amount(raw: string, british = false): string {
  const [whole, fraction] = raw.split(".") as [string, string | undefined];
  const head = whole ? cardinal(whole, british) : "";
  return fraction === undefined ? head : `${head} point ${digitByDigit(fraction)}`.trim();
}

const ORDINALS: Record<string, string> = {
  one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth",
};

export function ordinal(raw: string, british = false): string {
  return cardinal(raw.replace(/^0+(?=\d)/, ""), british).replace(/[a-z]+$/, (last) =>
    ORDINALS[last] ?? (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`));
}

/** A year the way it is said: 1984, 1905, 1900, 2000, 2007, 2026. */
export function year(raw: string): string {
  const n = Number(raw);
  const high = Math.floor(n / 100);
  const low = n % 100;
  if (raw.length !== 4 || n < 1000 || n % 1000 === 0 || (n >= 2000 && n < 2010)) return cardinal(raw);
  if (low === 0) return `${cardinal(String(high))} hundred`;
  return `${cardinal(String(high))} ${low < 10 ? "oh " : ""}${cardinal(String(low))}`;
}

const plural = (word: string): string =>
  word.endsWith("y") ? `${word.slice(0, -1)}ies` : /(?:x|ch|s)$/.test(word) ? `${word}es` : `${word}s`;

/* ----------------------------------------------------------------- units */

/** Written unit -> [one, many]. Only units that cannot be mistaken for a word
 *  are here: "in" is missing because "5 in the morning" is not five inches. */
const UNITS: Record<string, [string, string]> = {};
const unit = (one: string, many: string, ...written: string[]) => {
  for (const w of written) UNITS[w] = [one, many];
};
unit("kilogram", "kilograms", "kg");
unit("gram", "grams", "g");
unit("milligram", "milligrams", "mg");
unit("pound", "pounds", "lb", "lbs");
unit("ounce", "ounces", "oz");
unit("kilometer", "kilometers", "km");
unit("meter", "meters", "m");
unit("centimeter", "centimeters", "cm");
unit("millimeter", "millimeters", "mm");
unit("mile", "miles", "mi");
unit("foot", "feet", "ft");
unit("yard", "yards", "yd", "yds");
unit("square foot", "square feet", "sq ft", "ft²");
unit("square meter", "square meters", "sq m", "m²");
unit("square kilometer", "square kilometers", "km²");
unit("cubic meter", "cubic meters", "m³");
unit("mile per hour", "miles per hour", "mph");
unit("kilometer per hour", "kilometers per hour", "km/h", "kph");
unit("meter per second", "meters per second", "m/s");
unit("liter", "liters", "l", "L");
unit("milliliter", "milliliters", "ml", "mL");
unit("kilobyte", "kilobytes", "kB", "KB");
unit("megabyte", "megabytes", "MB");
unit("gigabyte", "gigabytes", "GB");
unit("terabyte", "terabytes", "TB");
unit("megabit per second", "megabits per second", "Mbps");
unit("hertz", "hertz", "Hz");
unit("kilohertz", "kilohertz", "kHz");
unit("megahertz", "megahertz", "MHz");
unit("gigahertz", "gigahertz", "GHz");
unit("watt", "watts", "W");
unit("kilowatt", "kilowatts", "kW");
unit("kilowatt hour", "kilowatt hours", "kWh");
unit("volt", "volts", "V");
unit("decibel", "decibels", "dB");
unit("millisecond", "milliseconds", "ms");
unit("second", "seconds", "sec", "secs");
unit("minute", "minutes", "min", "mins");
unit("hour", "hours", "h", "hr", "hrs");
unit("degree Celsius", "degrees Celsius", "°C", "° C", "℃");
unit("degree Fahrenheit", "degrees Fahrenheit", "°F", "° F", "℉");
unit("degree", "degrees", "°");
unit("percent", "percent", "%");

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).map(escape).join("|");

const CURRENCY: Record<string, { one: string; many: string; cent?: [string, string] }> = {
  $: { one: "dollar", many: "dollars", cent: ["cent", "cents"] },
  "£": { one: "pound", many: "pounds", cent: ["penny", "pence"] },
  "€": { one: "euro", many: "euros", cent: ["cent", "cents"] },
  "¥": { one: "yen", many: "yen" },
  "₹": { one: "rupee", many: "rupees", cent: ["paisa", "paise"] },
};
const MAGNITUDE: Record<string, string> = {
  k: "thousand", K: "thousand", thousand: "thousand",
  m: "million", M: "million", mn: "million", million: "million",
  b: "billion", B: "billion", bn: "billion", billion: "billion",
  t: "trillion", T: "trillion", tn: "trillion", trillion: "trillion",
};
const MAG = "thousand|million|billion|trillion|mn|bn|tn|[kKmMbBtT]";

/* -------------------------------------------------------------- patterns */

const NUM = "(?:\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d+)";
const DEC = `(?:${NUM}(?:\\.\\d+)?|\\.\\d+)`;
/** A number starts here: not inside a word, a longer number, or an address. */
const START = "(?<![\\p{L}\\p{N}_]|[\\p{N}][.,:/]|[\\p{L}\\p{N}_][/@\\\\])";
/** ...and ends here. "3.5" ends after the 5, and "3." ends a sentence. */
const END = "(?![\\p{L}\\p{N}_]|[.,:/]\\p{N})";
const DASH = "\\s?[-–—]\\s?";
const re = (source: string, flags = "gu"): RegExp => new RegExp(source, flags);

/** Instructions, markup, links and speaker labels: never rewritten. */
const PROTECTED = re(
  "\\[[^\\[\\]\\n]{0,200}\\](?:\\([^()\\n]{0,200}\\))?" +
    "|<[^<>\\n]{1,200}>|\\{[^{}\\n]{0,200}\\}" +
    "|(?<![\\p{L}\\p{N}])(?:https?://|www\\.)[^\\s]+" +
    "|(?<![^\\s(])[^\\s@()]{1,64}@[^\\s@]{1,255}" +
    "|^[ \\t]*Speaker \\d+[ \\t]*:",
  "gimu",
);

/** After "a" or "an", a measure describes the next word: "a $5 fee" is "a five
 *  dollar fee". These words after it mean it does not. */
const NOT_A_NOUN = "(?:a|an|and|are|as|at|but|by|for|from|if|in|is|it|more|of|off|on|or|over|per|than|that|the|to|was|were|when|with)\\b";
const DESCRIBES = `(?= (?!${NOT_A_NOUN})\\p{Ll}{2})`;

/** A bare 1100 to 2099 is a year, unless it counts something: "1500 people"
 *  reads the same either way, "1984 songs" does not. */
const YEAR = "(?:1[1-9]|20)\\d\\d";
const COUNTS = "(?= (?!(?:is|was|has|as|this|his|its|us|plus|versus|various|perhaps|across|thus|always|does|towards|besides)\\b)\\p{Ll}+s\\b)";

interface Rule {
  find: RegExp;
  say: (m: RegExpExecArray, british: boolean) => string | null;
}

const clock = (h: string, m: string, half: string | undefined): string => {
  const suffix = half ? ` ${half[0]!.toLowerCase()}.m.` : "";
  const hour = cardinal(String(Number(h)));
  if (m !== "00") return `${hour} ${m[0] === "0" ? "oh " : ""}${cardinal(String(Number(m)))}${suffix}`;
  if (suffix) return hour + suffix;
  return Number(h) === 0 ? "midnight" : Number(h) <= 12 ? `${hour} o'clock` : `${hour} hundred`;
};
const HALF = "(?:\\s?([ap]\\.m\\.|[ap]m\\b))";

function money(symbol: string, raw: string, mag: string | undefined, describes: boolean, british: boolean): string {
  const c = CURRENCY[symbol]!;
  if (mag) return `${amount(raw, british)} ${MAGNITUDE[mag]} ${describes ? c.one : c.many}`;
  const [whole = "", fraction] = raw.replace(/,/g, "").split(".") as [string, string | undefined];
  const units = Number(whole || "0");
  const name = (n: number): string => (n === 1 || describes ? c.one : c.many);
  if (fraction === undefined || (/^00$/.test(fraction) && c.cent)) return `${cardinal(whole, british)} ${name(units)}`;
  if (fraction.length !== 2 || !c.cent) return `${amount(raw, british)} ${describes ? c.one : c.many}`;
  const cents = Number(fraction);
  const small = `${cardinal(String(cents))} ${c.cent[cents === 1 || (describes && c.cent[0] === "cent") ? 0 : 1]}`;
  return units === 0 ? small : `${cardinal(whole, british)} ${name(units)} and ${small}`;
}

const date = (y: string | undefined, month: number, d: string, british: boolean): string | null => {
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const said = british ? `the ${ordinal(d)} of ${MONTHS[month - 1]}` : `${MONTHS[month - 1]} ${ordinal(d)}`;
  return y ? `${said}${british ? "" : ","} ${year(y)}` : said;
};

const fullYear = (y: string): string => (y.length === 2 ? (Number(y) < 70 ? `20${y}` : `19${y}`) : y);

const FRACTIONS: Record<string, [string, string]> = {
  2: ["half", "halves"], 3: ["third", "thirds"], 4: ["quarter", "quarters"], 5: ["fifth", "fifths"],
  6: ["sixth", "sixths"], 8: ["eighth", "eighths"], 16: ["sixteenth", "sixteenths"],
};
const GLYPHS: Record<string, string> = {
  "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5",
  "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
};
const fraction = (top: string, bottom: string): string | null => {
  const names = FRACTIONS[bottom];
  const n = Number(top);
  return names && n > 0 && n < Number(bottom) ? `${cardinal(top)} ${names[n === 1 ? 0 : 1]}` : null;
};

/** In order: the more a pattern says about itself, the earlier it runs. */
const RULES: Rule[] = [
  // Dates: 2025-03-14, 3/14/2025, March 14th, 2025, 14 March 2025.
  { find: re(`${START}(\\d{4})-(\\d\\d)-(\\d\\d)${END}`), say: (m, gb) => date(m[1], Number(m[2]), m[3]!, gb) },
  {
    find: re(`${START}(\\d{1,2})([/.])(\\d{1,2})\\2(\\d{4}|\\d\\d)${END}`),
    say: (m, gb) => {
      if (m[2] === "." && m[4]!.length !== 4) return null;
      const [a, b] = [Number(m[1]), Number(m[3])];
      // 14/3 can only be one thing; 3/4 follows the voice. Dots are day first.
      const dayFirst = a > 12 || (b <= 12 && (gb || m[2] === "."));
      return date(fullYear(m[4]!), dayFirst ? b : a, String(dayFirst ? a : b), gb);
    },
  },
  {
    find: re(`\\b(${MONTH})\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:(,? )(\\d{4}))?${END}`),
    say: (m) => {
      if (Number(m[2]) < 1 || Number(m[2]) > 31) return null;
      return `${monthName(m[1]!)} ${ordinal(m[2]!)}${m[4] ? `${m[3]}${year(m[4])}` : ""}`;
    },
  },
  {
    find: re(`${START}(\\d{1,2})(?:st|nd|rd|th)?( of)? (${MONTH})\\b\\.?(?:(,? )(\\d{4})${END})?`),
    say: (m) => {
      if (Number(m[1]) < 1 || Number(m[1]) > 31) return null;
      return `the ${ordinal(m[1]!)} of ${monthName(m[3]!)}${m[5] ? `${m[4]}${year(m[5])}` : ""}`;
    },
  },

  // Money, before anything splits it: $10-$20, $3.5 million, a $5 fee.
  {
    find: re(`([$£€¥₹])(${DEC})${DASH}[$£€¥₹]?(${DEC})(?: ?(${MAG}))?${END}`),
    say: (m, gb) => `${amount(m[2]!, gb)} to ${money(m[1]!, m[3]!, m[4], false, gb)}`,
  },
  {
    find: re(`(\\b[Aa]n? )([$£€¥₹])(${DEC})(?:[ -]?(${MAG}))?${END}${DESCRIBES}`),
    say: (m, gb) => m[1] + money(m[2]!, m[3]!, m[4], true, gb),
  },
  {
    find: re(`([-−])?([$£€¥₹])(${DEC})(?: ?(${MAG}))?${END}`),
    say: (m, gb) => (m[1] ? "minus " : "") + money(m[2]!, m[3]!, m[4], false, gb),
  },

  // Telephone and other dashed numbers, digit by digit.
  {
    find: re(`(?<![\\p{L}\\p{N}_])\\+\\d{1,3}(?:[ -]?\\(?\\d{1,4}\\)?){2,6}${END}`),
    say: (m) => `plus ${m[0].split(/[^\d]+/).filter(Boolean).map(digitByDigit).join(", ")}`,
  },
  {
    find: re(`(?<![\\p{L}\\p{N}_])(?:\\((\\d{3})\\) ?|(\\d{3})[-. ])(\\d{3})[-. ](\\d{4})${END}`),
    say: (m) => [m[1] ?? m[2]!, m[3]!, m[4]!].map(digitByDigit).join(", "),
  },
  {
    find: re(`${START}\\d+(?:-\\d+){2,}${END}|${START}\\d{3}-\\d{4}${END}`),
    say: (m) => m[0].split("-").map(digitByDigit).join(", "),
  },

  // Times: 5:30 pm, 17:45, 5pm, 1:02:03.
  {
    find: re(`${START}(\\d{1,2}):([0-5]\\d):([0-5]\\d)${END}`),
    say: (m) => {
      const part = (n: string, name: string) => `${cardinal(String(Number(n)))} ${Number(n) === 1 ? name : `${name}s`}`;
      return `${part(m[1]!, "hour")}, ${part(m[2]!, "minute")} and ${part(m[3]!, "second")}`;
    },
  },
  { find: re(`${START}(1[0-2]|[1-9])\\.([0-5]\\d)${HALF}`, "giu"), say: (m) => clock(m[1]!, m[2]!, m[3]) },
  {
    find: re(`${START}([01]?\\d|2[0-4]):([0-5]\\d)(?:${HALF}|${END})`, "giu"),
    say: (m) => clock(m[1]!, m[2]!, m[3]),
  },
  {
    find: re(`${START}(1[0-2]|[1-9])${DASH}(1[0-2]|[1-9])${HALF}`, "giu"),
    say: (m) => `${cardinal(m[1]!)} to ${clock(m[2]!, "00", m[3])}`,
  },
  { find: re(`${START}(1[0-2]|[1-9])${HALF}`, "giu"), say: (m) => clock(m[1]!, "00", m[2]) },
  // "Psalm 23:4" names a place; "16:9" on its own is a ratio.
  { find: re(`(?<=\\p{Lu}\\p{Ll}{1,20} )(\\d{1,3}):(\\d{1,3})${END}`), say: (m, gb) => `${cardinal(m[1]!, gb)} ${cardinal(m[2]!, gb)}` },
  { find: re(`${START}(\\d+):(\\d+)${END}`), say: (m, gb) => `${cardinal(m[1]!, gb)} to ${cardinal(m[2]!, gb)}` },

  // Decades: 1990s, '90s, the 80s.
  {
    find: re(`${START}(1[1-9]|20)(\\d)0'?s\\b`),
    say: (m) =>
      `${cardinal(m[1]!)} ${m[2] === "0" ? "hundreds" : m[2] === "1" ? "tens" : plural(TENS[Number(m[2])]!)}`
        .replace("twenty hundreds", "two thousands"),
  },
  { find: re(`(?<![\\p{L}\\p{N}_])['’]?([2-9])0s\\b`), say: (m) => plural(TENS[Number(m[1])]!) },

  // Heights, then mixed numbers and fractions: 5'10", 1 1/2, 3/4, 24/7.
  {
    find: re(`${START}(\\d)['′](1[01]|\\d)(?:["″]|${END})`),
    say: (m) => `${cardinal(m[1]!)} foot ${cardinal(m[2]!)}`,
  },
  {
    find: re(`${START}(${NUM}) (\\d{1,2})/(\\d{1,2})${END}(?: ?(${UNIT})(?![\\p{L}\\p{N}_]))?`),
    say: (m, gb) => {
      const part = fraction(m[2]!, m[3]!);
      if (!part) return null;
      const said = part.replace(/^one (?=eighth)/, "an ").replace(/^one /, "a ");
      return `${cardinal(m[1]!, gb)} and ${said}${m[4] ? ` ${UNITS[m[4]]![1]}` : ""}`;
    },
  },
  {
    find: re(`${START}(\\d{1,2})/(\\d{1,2})${END} ?(${UNIT})(?![\\p{L}\\p{N}_])`),
    say: (m) => {
      const part = fraction(m[1]!, m[2]!);
      const [one] = UNITS[m[3]!]!;
      return part && `${part} of ${/^(?:hour|ounce)/.test(one) ? "an" : "a"} ${one}`;
    },
  },
  {
    find: re(`${START}(\\d{1,4})/(\\d{1,4})${END}`),
    say: (m, gb) => {
      const [a, b] = [cardinal(m[1]!, gb), cardinal(m[2]!, gb)];
      if (["24/7", "9/11", "50/50"].includes(m[0])) return `${a} ${b}`;
      return fraction(m[1]!, m[2]!) ?? (/^10+$/.test(m[2]!) ? `${a} out of ${b}` : `${a} over ${b}`);
    },
  },

  // Signs that only mean something in front of a number.
  { find: re(`(?<![\\p{L}\\p{N}_])(?:#|№ ?|Nos?\\. ?)(?=\\d)`), say: () => "number " },
  { find: re(`± ?(?=\\.?\\d)`), say: () => "plus or minus " },
  { find: re(`(?<![\\p{L}\\p{N}_])~ ?(?=\\.?\\d)`), say: () => "about " },
  { find: re(`(?<![^\\s(“"'])[-−](?=\\.?\\d)`), say: () => "minus " },

  // Ranges and versions: 10-15 kg, pages 3–7, 1.2.3.
  { find: re(`${START}\\d+(?:\\.\\d+){2,}${END}`), say: (m, gb) => m[0].split(".").map((p) => cardinal(p, gb)).join(" point ") },
  {
    find: re(`${START}(${YEAR})[-–—](${YEAR}|\\d\\d)${END}`),
    say: (m) => {
      const to = m[2]!.length === 2 ? m[1]!.slice(0, 2) + m[2] : m[2]!;
      return Number(to) > Number(m[1]) ? `${year(m[1]!)} to ${m[2]!.length === 2 ? cardinal(m[2]!) : year(to)}` : null;
    },
  },
  // Only the first number is written here; the second goes on to the rules
  // below with its unit.
  { find: re(`${START}(${DEC})(?:[-–—]|\\s[–—]\\s)(?=\\.?\\d)`), say: (m, gb) => `${amount(m[1]!, gb)} to ` },

  // Units: a 5 kg bag, 5-kg, 12.5 kg, 80%.
  {
    find: re(`(\\b[Aa]n? )(${DEC})[ -]?(${UNIT})(?![\\p{L}\\p{N}_])${DESCRIBES}`),
    say: (m, gb) => `${m[1]}${amount(m[2]!, gb)} ${UNITS[m[3]!]![0]}`,
  },
  { find: re(`${START}(${DEC})-(${UNIT})(?![\\p{L}\\p{N}_])`), say: (m, gb) => `${amount(m[1]!, gb)} ${UNITS[m[2]!]![0]}` },
  {
    find: re(`${START}(${DEC}) ?(${UNIT})(?![\\p{L}\\p{N}_])`),
    say: (m, gb) => `${amount(m[1]!, gb)} ${UNITS[m[2]!]![m[1] === "1" ? 0 : 1]}`,
  },

  // What is left: 2nd, 1984, 1,000,000, 12.5, 007.
  { find: re(`${START}(${NUM})(?:st|nd|rd|th)\\b`, "giu"), say: (m, gb) => ordinal(m[1]!.replace(/,/g, ""), gb) },
  { find: re(`${START}(${YEAR})${END}(?!${COUNTS})`), say: (m) => year(m[1]!) },
  { find: re(`(?<![\\p{L}\\p{N}_]|\\p{N}\\.)(${DEC})(?![\\p{L}\\p{N}_])`), say: (m, gb) => amount(m[1]!, gb) },
];

function readPlain(text: string, british: boolean): string {
  if (!/[\d½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(text)) return text;
  let out = text.replace(/(\d)?([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/gu, (_, before: string | undefined, g: string) =>
    (before ? `${before} ` : "") + GLYPHS[g]);
  for (const rule of RULES) {
    out = out.replace(rule.find, (...args) => {
      const groups = args.slice(0, args.findIndex((a) => typeof a === "number"));
      const all = args[groups.length + 1] as string;
      const end = (args[groups.length] as number) + (groups[0] as string).length;
      const said = rule.say(groups as unknown as RegExpExecArray, british);
      if (said === null) return groups[0] as string;
      // "at 5 pm." already has the full stop that "p.m." brings.
      return said.endsWith(".m.") && all[end] === "." ? said.slice(0, -1) : said;
    });
  }
  return out;
}

/** Rewrite the words to be said, and leave stage directions, markup and links as they are. */
export function outsideMarkup(text: string, rewrite: (words: string) => string): string {
  let out = "";
  let from = 0;
  for (const m of text.matchAll(PROTECTED)) {
    out += rewrite(text.slice(from, m.index)) + m[0];
    from = m.index + m[0].length;
  }
  return out + rewrite(text.slice(from));
}

/** `text` with its numbers, dates, times, money and units written as English words. */
export function readNumbers(text: string, options: ReadOptions = {}): string {
  return outsideMarkup(text, (words) => readPlain(words, options.british ?? false));
}
