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
const DEC = `(?:${NUM}(?:\\.\\d+)?|(?<!\\.)\\.\\d+)`;
/** A number starts here: not inside a word, a longer number, or an address. */
const START = "(?<![\\p{L}\\p{N}_\\uE000]|[\\p{N}][.,:/]|[\\p{L}\\p{N}_][/@\\\\])";
/** ...and ends here. "3.5" ends after the 5, "3." ends a sentence, and "18.x"
 *  is a version. */
const END = "(?![\\p{L}\\p{N}_]|[.,:/]\\p{N}|\\.[xX](?![\\p{L}\\p{N}]))";
const DASH = "\\s?[-–—]\\s?";
/** A unit ends here: "5 W's" and "5 mg/dL" are not five watts or five milligrams. */
const UNIT_END = "(?![\\p{L}\\p{N}_]|['’]\\p{L}|/\\p{L})";
/** "3 oz. of rum": the dot belongs to the unit, not to a sentence. */
const UNIT_DOT = "(?:\\.(?= \\p{Ll}))?";
const re = (source: string, flags = "gu"): RegExp => new RegExp(source, flags);

/** Instructions, markup, links and speaker labels: never rewritten. */
const PROTECTED = re(
  "\\[[^\\[\\]\\n]{0,200}\\](?:\\([^()\\n]{0,200}\\))?" +
    "|<(say-as|sub|phoneme)\\b[^<>\\n]{0,200}>[^<>\\n]{0,500}</\\1>" +
    "|<[^<>\\n]{1,200}>|\\{[^{}\\n]{0,200}\\}" +
    "|(?<![\\p{L}\\p{N}])(?:https?://|www\\.)[^\\s]+" +
    // site.com:8080, example.com/page/2, C:\temp\5
    "|(?<![\\p{L}\\p{N}.-])(?:[a-z][a-z\\d-]{0,62}\\.){1,4}[a-z]{2,10}(?::\\d|/)[^\\s]*" +
    "|(?<![\\p{L}\\p{N}])[a-z]:\\\\[^\\s]+" +
    "|(?<![\\p{L}\\p{N}.-])localhost:\\d[^\\s]*" +
    // photo-001.jpg
    "|(?<![\\p{L}\\p{N}_.-])[\\p{L}\\p{N}_.-]{1,100}\\.(?:jpe?g|png|gif|webp|svg|pdf|docx?|xlsx?|pptx?|txt|csv|json|xml|ya?ml|mp[34]|wav|flac|ogg|mov|mkv|zip|exe|dll|html?|css|[jt]sx?|py|md|srt|vtt)(?![\\p{L}\\p{N}_])" +
    // The groups of a UUID are not numbers.
    "|(?<![\\p{L}\\p{N}])[\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12}(?![\\p{L}\\p{N}])" +
    "|(?<![^\\s(])[^\\s@()]{1,64}@[^\\s@]{1,255}" +
    "|^[ \\t]*Speaker \\d+[ \\t]*:",
  "gimu",
);

/** After "a" or "an", a measure describes the next word: "a $5 fee" is "a five
 *  dollar fee". These words after it mean it does not. */
const NOT_A_NOUN = "(?:a|an|and|are|as|at|but|by|for|from|if|in|is|it|more|of|off|on|or|over|per|than|that|the|to|was|were|when|with)\\b";
/** ...and with no "a", after these: "$100 bill", but not "$100 went missing". */
const PRICED = "(?= (?:bills?|notes?|coins?|fees?|fines?|tickets?|deposits?|budgets?|deals?|prizes?|coupons?|vouchers?|discounts?|loans?|tips?|donations?|bonus|bonuses|refunds?|payments?|salary|salaries|investments?|contracts?|bets?|chips?|co-?pays?|minimum|maximum|limit|threshold|credit|surcharges?|entry|gift cards?)\\b)";
/** "$5 billion dollars" says the currency twice. */
const SAID_TWICE = "(?: (?:US )?(?:dollars?|bucks|pounds(?: sterling)?|euros?|yen|rupees?)\\b)?";
const DESCRIBES = `(?= (?!${NOT_A_NOUN})\\p{Ll}{2})`;

/** A bare 1100 to 2099 is a year, unless it counts something: "1500 people"
 *  reads the same either way, "1984 songs" does not. */
const YEAR = "(?:1[1-9]|20)\\d\\d";
/** "By 1969 astronauts had landed": after these, it is a year whatever follows. */
const IN_YEAR = "(?<=\\b(?:[Ii]n|[Bb]y|[Ss]ince|[Ff]rom|[Uu]ntil|[Tt]ill|[Bb]efore|[Aa]fter|[Dd]uring|[Aa]round|[Cc]irca|[Yy]ear|[Ee]arly|[Ll]ate|[Mm]id) )";
const COUNTS = "(?= (?!(?:is|was|has|as|this|his|its|us|plus|versus|various|perhaps|across|thus|always|does|towards|besides)\\b)\\p{Ll}+s\\b)";

/** Put before a number that stays, so the rules after it leave it too. It
 *  counts as part of a word, and comes out again at the end. */
const HOLD = "\uE000";
const hold = (s: string): string => s.replace(/\d+/g, `${HOLD}$&`);

interface Rule {
  find: RegExp;
  say: (m: RegExpExecArray, british: boolean) => string | null;
}

const clock = (h: string, m: string, half: string | undefined): string => {
  // Just after midnight, and nobody says "zero thirty".
  if (h === "00" && m !== "00" && !half) return clock("12", m, "am");
  const suffix = half ? ` ${half[0]!.toLowerCase()}.m.` : "";
  const hour = cardinal(String(Number(h)));
  if (m !== "00") return `${hour} ${m[0] === "0" ? "oh " : ""}${cardinal(String(Number(m)))}${suffix}`;
  if (suffix) return hour + suffix;
  return Number(h) === 0 ? "midnight" : Number(h) <= 12 ? `${hour} o'clock` : `${hour} hundred`;
};
const HALF = "(?:\\s?([ap]\\.m\\.|[ap]m\\b))";

/** A currency sign and the country before it, as two groups: US$, A$, HK$. */
const SYMBOL = "(?:(?<![\\p{L}\\p{N}])(US|AU?|CA?|HK|NZ|S)(?=\\$)|(?<![\\p{L}\\p{N}]))([$£€¥₹])";
const COUNTRY: Record<string, string> = {
  US: "US", A: "Australian", AU: "Australian", C: "Canadian", CA: "Canadian", HK: "Hong Kong", NZ: "New Zealand",
  S: "Singapore",
};

const COUNTRY_CODE = Object.fromEntries(Object.entries(COUNTRY).reverse().map(([code, name]) => [name, code]));

function money(
  symbol: string, raw: string, mag: string | undefined, describes: boolean, british: boolean, country?: string,
): string {
  const plain = CURRENCY[symbol]!;
  const of = country ? `${COUNTRY[country]} ` : "";
  const c = { ...plain, one: of + plain.one, many: of + plain.many };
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

/** "In March 30 people died": a count follows the month, not a day. */
const COUNT_IN_MONTH = /\b(?:in|during|last|next|this|every) $/i;

const countsInMonth = (m: RegExpExecArray, dated: boolean): boolean =>
  !dated &&
  /^ \p{Ll}/u.test(m.input.slice(m.index + m[0].length, m.index + m[0].length + 3)) &&
  COUNT_IN_MONTH.test(m.input.slice(Math.max(0, m.index - 12), m.index));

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
const GLYPH_UNIT = re(`^ ?(?:${UNIT})${UNIT_END}`, "u");
const fraction = (top: string, bottom: string): string | null => {
  const names = FRACTIONS[bottom];
  const n = Number(top);
  return names && n > 0 && n < Number(bottom) ? `${cardinal(top)} ${names[n === 1 ? 0 : 1]}` : null;
};

/** In order: the more a pattern says about itself, the earlier it runs. */
const RULES: Rule[] = [
  // Names with dashes: Llama-3-8B, 1-800-FLOWERS, A320-200, Boeing 737-800.
  {
    find: re(`(?<![\\p{L}\\p{N}_-])[\\p{L}\\p{N}]{1,40}(?:-[\\p{L}\\p{N}.]{1,40}){2,8}`),
    say: (m) => (/\p{Lu}/u.test(m[0]) && /\d/.test(m[0]) && !/^\d{4}-\d\d-\d\dT/.test(m[0]) ? hold(m[0]) : null),
  },
  { find: re(`(?<![\\p{L}\\p{N}_-])\\p{L}{1,10}\\d{1,10}-\\d{1,10}${END}`), say: (m) => hold(m[0]) },
  {
    find: re(`(?<=(?<![\\p{L}\\p{N}])(?!(?:About|Around|Between|From|Nearly|Roughly|Some|Over|Under|Only|The|Add|Pages?|Lines?|Rooms?|Verses?|Lots?|Items?|Numbers?|Nos?) )\\p{Lu}\\p{L}{1,30} )\\d{3}-\\d{3}${END}`),
    say: (m) => hold(m[0]),
  },

  // "$20 Canadian dollars" is C$20, and "100+" is a hundred plus.
  {
    find: re(`(?<![\\p{L}\\p{N}])\\$(${DEC}(?: ?(?:${MAG}))?) (US|Australian|Canadian|Hong Kong|New Zealand|Singapore) dollars?\\b`),
    say: (m) => `${COUNTRY_CODE[m[2]!]}$${m[1]}`,
  },
  { find: re(`(?<=(?<![\\p{L}\\p{N}.,])[$£€]?\\d{1,3}(?:,?\\d{3}){0,4}(?:\\.\\d{1,3})?[kKMB]?)\\+(?![\\p{L}\\p{N}+])`), say: () => " plus" },

  // Dates: 2025-03-14, 3/14/2025, March 14th, 2025, 14 March 2025.
  {
    find: re(`${START}(\\d{4})-(\\d\\d)-(\\d\\d)[T ](\\d\\d):(\\d\\d)(?::\\d\\d(?:\\.\\d+)?)?(?:Z|[+-]\\d\\d:?\\d\\d)?${END}`),
    say: (m, gb) => {
      const day = date(m[1], Number(m[2]), m[3]!, gb);
      return day && Number(m[4]) < 25 && Number(m[5]) < 60 ? `${day} at ${clock(m[4]!, m[5]!, undefined)}` : null;
    },
  },
  { find: re(`${START}(\\d{4})-(\\d\\d)-(\\d\\d)${END}`), say: (m, gb) => date(m[1], Number(m[2]), m[3]!, gb) },
  {
    find: re(`${START}(\\d{1,2})([/.-])(\\d{1,2})\\2(\\d{4}|\\d\\d)${END}`),
    say: (m, gb) => {
      if (m[2] !== "/" && m[4]!.length !== 4) return null;
      const [a, b] = [Number(m[1]), Number(m[3])];
      // 14/3 can only be one thing; 3/4 follows the voice. Dots are day first.
      const dayFirst = a > 12 || (b <= 12 && (gb || m[2] === "."));
      return date(fullYear(m[4]!), dayFirst ? b : a, String(dayFirst ? a : b), gb);
    },
  },
  {
    find: re(`\\b(${MONTH}) (\\d{1,2})[-–](\\d{1,2})(?:(,? )(\\d{4}))?${END}`),
    say: (m) =>
      Number(m[2]) < Number(m[3]) && Number(m[3]) < 32 && !countsInMonth(m, Boolean(m[5]))
        ? `${monthName(m[1]!)} ${ordinal(m[2]!)} to ${ordinal(m[3]!)}${m[5] ? `${m[4]}${year(m[5])}` : ""}`
        : null,
  },
  {
    // Only a shortened month has a dot of its own: "in May. 10 people" is two sentences.
    find: re(`\\b(${MONTH})(?:(?<=\\b\\p{L}{3,4})(?<!\\b(?:May|June|July))\\.)? (\\d{1,2})(st|nd|rd|th)?(?:(,? )(\\d{4}))?${END}(?![-–]\\d)`),
    say: (m) => {
      if (Number(m[2]) < 1 || Number(m[2]) > 31) return null;
      if (countsInMonth(m, Boolean(m[3] || m[5]))) return null;
      return `${monthName(m[1]!)} ${ordinal(m[2]!)}${m[5] ? `${m[4]}${year(m[5])}` : ""}`;
    },
  },
  {
    find: re(`(\\b[Tt]he )?${START}(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})\\b(?:\\.(?= (?:\\d{4}|\\p{Ll})))?(?:(,? )(\\d{4})${END})?`),
    say: (m) => {
      if (Number(m[2]) < 1 || Number(m[2]) > 31) return null;
      return `${m[1] ?? "the "}${ordinal(m[2]!)} of ${monthName(m[3]!)}${m[5] ? `${m[4]}${year(m[5])}` : ""}`;
    },
  },

  // "$-5" is "-$5".
  { find: re(`(?<![^\\s(])([$£€¥₹])[-−](?=\\.?\\d)`), say: (m) => `-${m[1]}` },

  // Money, before anything splits it: $10-$20, $3.5 million, a $5 fee.
  {
    find: re(`${SYMBOL}(${DEC})(?: ?(${MAG}))?${DASH}[$£€¥₹]?(${DEC})(?: ?(${MAG}))?${END}${SAID_TWICE}`),
    say: (m, gb) => {
      // "$4.50-$5" names its cents; "$10-20" says dollars once.
      const first = /\.\d\d$/.test(m[3]!) && !m[4]
        ? money(m[2]!, m[3]!, undefined, false, gb, m[1])
        : amount(m[3]!, gb) + (m[4] && m[4] !== m[6] ? ` ${MAGNITUDE[m[4]]}` : "");
      return `${first} to ${money(m[2]!, m[5]!, m[6], false, gb, m[1])}`;
    },
  },
  // $1 million-dollar idea, $5-a-day habit.
  {
    find: re(`${SYMBOL}(${DEC})[ -]?(${MAG})?-(dollar|pound|euro)\\b`),
    say: (m, gb) => `${amount(m[3]!, gb)}${m[4] ? ` ${MAGNITUDE[m[4]]}` : ""}-${m[5]}`,
  },
  {
    find: re(`${SYMBOL}(${DEC})(?=-(?:an?|per)-\\p{L})`),
    say: (m, gb) => money(m[2]!, m[3]!, undefined, true, gb, m[1]),
  },
  { find: re(`${START}(${DEC}) ?¢`), say: (m, gb) => `${amount(m[1]!, gb)} ${m[1] === "1" ? "cent" : "cents"}` },
  // 5€ and 20 £ are written after the number too.
  {
    find: re(`${START}(${DEC}) ?([£€])(?![\\p{L}\\p{N}])`),
    say: (m, gb) => money(m[2]!, m[1]!, undefined, false, gb),
  },
  {
    find: re(`(\\b[Aa]n? )${SYMBOL}(${DEC})(?:[ -]?(${MAG}))?${END}${DESCRIBES}`),
    say: (m, gb) => m[1] + money(m[3]!, m[4]!, m[5], true, gb, m[2]),
  },
  {
    find: re(`${SYMBOL}(${DEC})(?:[ -]?(${MAG}))?${END}${PRICED}`),
    say: (m, gb) => money(m[2]!, m[3]!, m[4], true, gb, m[1]),
  },
  {
    find: re(`((?<![^\\s(])[-−])?${SYMBOL}(${DEC})(?: ?(${MAG}))?${END}${SAID_TWICE}`),
    say: (m, gb) => (m[1] ? "minus " : "") + money(m[3]!, m[4]!, m[5], false, gb, m[2]),
  },

  // Telephone and other dashed numbers, digit by digit.
  {
    find: re(`(?<![\\p{L}\\p{N}_])\\+\\d[\\d ()-]{5,20}\\d${END}`),
    // "+1000" is a bonus, "+442079460958" a telephone number.
    say: (m) => m[0].replace(/\D/g, "").length < (/\d[^\d]+\d/.test(m[0]) ? 8 : 10) ? null : `plus ${m[0].split(/[^\d]+/).filter(Boolean).map(digitByDigit).join(", ")}`,
  },
  {
    find: re(`${START}(1[-. ])?(?:\\((\\d{3})\\) ?|(\\d{3})[-. ])(\\d{3})[-. ](\\d{4})${END}`),
    say: (m) => [m[1] ?? "", m[2] ?? m[3]!, m[4]!, m[5]!].filter(Boolean).map(digitByDigit).join(", "),
  },
  // Call 911, ZIP 90210, Austin, TX 78701, 401(k).
  {
    find: re(`(\\b(?:[Cc]all|[Dd]ial|[Rr]ing|[Pp]hone|[Tt]ext)(?:ed|ing)? |\\bZIP(?: code)? |\\b[A-Z]{2} (?=\\d{5}))(\\d{3}(?!-)|\\d{5}(?:-\\d{4})?)${END}`),
    say: (m) => m[1] + m[2]!.split("-").map(digitByDigit).join(", "),
  },
  { find: re(`${START}40([13])\\((k|b)\\)`), say: (m) => `four oh ${cardinal(m[1]!)} ${m[2]}` },
  {
    find: re(`${START}\\d+(?:-\\d+){2,}${END}|${START}\\d{3}-\\d{4}${END}`),
    say: (m) => m[0].split("-").map(digitByDigit).join(", "),
  },

  // 10:00-11:30, 8 a.m.–5 p.m., 10%–15%; 180°C/350°F.
  { find: re(`(?<=\\d:\\d\\d|\\d ?[ap]\\.?m\\.?|\\d%|°[CF])${DASH}(?=\\d)`, "giu"), say: () => " to " },
  { find: re(`(?<=\\d ?°[CF])/(?=\\d)`), say: () => ", " },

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
    find: re(`${START}([01]?\\d|2[0-4]):([0-5]\\d)(?:${HALF}|${END}(?: o['’]clock\\b)?)`, "giu"),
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

  // 1h 30m, 2h5m, 1 hr 30 min.
  {
    find: re(`${START}(\\d+) ?(?:h|hrs?|hours?) ?(\\d{1,2}) ?(?:m|mins?)(?: ?(\\d{1,2}) ?(?:s|secs?))?${UNIT_END}`),
    say: (m, gb) => {
      const part = (n: string, name: string) => `${cardinal(n, gb)} ${Number(n) === 1 ? name : `${name}s`}`;
      return [part(m[1]!, "hour"), part(m[2]!, "minute"), ...(m[3] ? [part(m[3], "second")] : [])].join(" ");
    },
  },

  // Decades: 1990s, '90s, the 80s.
  {
    find: re(`${START}(1[1-9]|20)(\\d)0'?s\\b`),
    say: (m) =>
      `${cardinal(m[1]!)} ${m[2] === "0" ? "hundreds" : m[2] === "1" ? "tens" : plural(TENS[Number(m[2])]!)}`
        .replace("twenty hundreds", "two thousands"),
  },
  { find: re(`(?<![\\p{L}\\p{N}_$£€])['’]?([2-9])0s\\b`), say: (m) => plural(TENS[Number(m[1])]!) },

  // Hundreds of, 1,000s of; then 1.5bn, 1.5M, 1.5x: a decimal and its ending.
  {
    find: re(`${START}(100|1,?000|1,000,000)s\\b`),
    say: (m) => ({ 3: "hundreds", 4: "thousands", 7: "millions" })[m[1]!.replace(/,/g, "").length] ?? null,
  },
  { find: re(`${START}(${DEC}) ?(mn|bn|tn)${END}`), say: (m, gb) => `${amount(m[1]!, gb)} ${MAGNITUDE[m[2]!]}` },
  { find: re(`${START}(\\d+\\.\\d+)([kKMB])${END}`), say: (m, gb) => `${amount(m[1]!, gb)} ${MAGNITUDE[m[2]!]}` },
  { find: re(`${START}(\\d+\\.\\d+)x${END}`), say: (m, gb) => `${amount(m[1]!, gb)} times` },
  { find: re(`${START}(\\d+\\.\\d+) ?s${END}`), say: (m, gb) => `${amount(m[1]!, gb)} seconds` },

  // Heights, then mixed numbers and fractions: 5'10", 1 1/2, 3/4, 24/7.
  {
    find: re(`${START}(\\d)['′](?:(1[01]|\\d)(?:["″]|${END})|[ -](1[01]|\\d)["″])`),
    say: (m) => `${cardinal(m[1]!)} foot ${cardinal(m[2] ?? m[3]!)}`,
  },
  {
    find: re(`(\\b[Aa]n? )1/(\\d{1,2})${END}`),
    say: (m) => {
      const [one] = FRACTIONS[m[2]!] ?? [];
      return one ? `${one === "eighth" ? `${m[1]![0]}n ` : `${m[1]![0]} `}${one}` : null;
    },
  },
  {
    find: re(`${START}(${NUM})[ -](\\d{1,2})/(\\d{1,2})${END}(?: ?(${UNIT})${UNIT_END}${UNIT_DOT})?`),
    say: (m, gb) => {
      const part = fraction(m[2]!, m[3]!);
      if (!part) return null;
      const said = part.replace(/^one (?=eighth)/, "an ").replace(/^one /, "a ");
      return `${cardinal(m[1]!, gb)} and ${said}${m[4] ? ` ${UNITS[m[4]]![1]}` : ""}`;
    },
  },
  {
    find: re(`${START}(\\d{1,2})/(\\d{1,2})${END} ?(${UNIT})${UNIT_END}${UNIT_DOT}`),
    say: (m) => {
      const part = fraction(m[1]!, m[2]!);
      const [one] = UNITS[m[3]!]!;
      return part && `${part} of ${/^(?:hour|ounce)/.test(one) ? "an" : "a"} ${one}`;
    },
  },
  // "Due 3/4" may be a date, so it takes a word that says it is not.
  {
    find: re(`${START}(?:\\d{1,2}/(?:1[0-2]|[1-9])|(?:1[0-2]|[1-9])/(?:3[01]|[12]?\\d))${END}(?! (?:of|cups?|tsps?|tbsps?|teaspoons?|tablespoons?|pints?|quarts?|gallons?|inch|inches|mile|miles|full|empty|majority)\\b)`),
    say: (m) => (["24/7", "9/11", "50/50", "20/20", "10/10"].includes(m[0]) ? null : hold(m[0])),
  },
  {
    find: re(`${START}(\\d{1,4})/(\\d{1,4})${END}`),
    say: (m, gb) => {
      const [a, b] = [cardinal(m[1]!, gb), cardinal(m[2]!, gb)];
      if (["24/7", "9/11", "50/50", "20/20"].includes(m[0])) return `${a} ${b}`;
      if (m[1] === "1" && /^10+$/.test(m[2]!) && m.input.startsWith(" of", m.index + m[0].length)) return m[2] === "10" ? "one tenth" : ordinal(m[2]!);
      return fraction(m[1]!, m[2]!) ?? (/^10+$/.test(m[2]!) ? `${a} out of ${b}` : `${a} over ${b}`);
    },
  },

  { find: re(`${START}24-7${END}`), say: () => "twenty-four seven" },
  { find: re(`${START}([25]0)-\\1${END}`), say: (m) => `${cardinal(m[1]!)}-${cardinal(m[1]!)}` },
  // "Back in '08".
  { find: re(`(?<![\\p{L}\\p{N}_])['’]0([1-9])${END}`), say: (m) => `oh ${cardinal(m[1]!)}` },

  // Signs that only mean something in front of a number.
  { find: re(`(?<![\\p{L}\\p{N}_])(?:#|№ ?|Nos?\\. ?)(?=\\d)`), say: () => "number " },
  { find: re(`± ?(?=\\.?\\d)`), say: () => "plus or minus " },
  { find: re(`(?<![\\p{L}\\p{N}_])~ ?(?=\\.?\\d)`), say: () => "about " },
  { find: re(`(?<![^\\s(“"'])\\+(?=\\.?\\d)`), say: () => "plus " },
  { find: re(`(?<![^\\s(“"'])[-−](?=\\.?\\d)`), say: () => "minus " },

  // 192.168.1.1, and 1.234.567 with dots for commas.
  {
    find: re(`${START}(\\d{1,3}(?:\\.\\d{1,3}){3})(?::(\\d{2,5}))?${END}`),
    say: (m) => m[1]!.split(".").some((p) => Number(p) > 255)
      ? null
      : m[1]!.split(".").map(digitByDigit).join(" dot ") + (m[2] ? `, port ${digitByDigit(m[2])}` : ""),
  },
  { find: re(`${START}[1-9]\\d{0,2}(?:\\.\\d{3}){2,}${END}`), say: (m, gb) => cardinal(m[0].replace(/\./g, ""), gb) },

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

  // "5m" is meters, minutes or million, and "5g" a network or a weight. Only
  // the words after it tell, so without them it stays as it is written.
  {
    find: re(`${START}(${DEC})m(?= (?:sprint|dash|hurdles|relay|freestyle|butterfly|backstroke|breaststroke|pool)s?\\b)`),
    say: (m, gb) => `${amount(m[1]!, gb)} meter`,
  },
  { find: re(`${START}${DEC}m${UNIT_END}|${START}[2-6]g(?! of\\b)${UNIT_END}`), say: (m) => HOLD + m[0] },

  {
    find: re(`${START}(${DEC}) ?° ?([NSEW])(?![\\p{L}\\p{N}])`),
    say: (m, gb) => `${amount(m[1]!, gb)} ${m[1] === "1" ? "degree" : "degrees"} ${{ N: "north", S: "south", E: "east", W: "west" }[m[2]!]}`,
  },

  // Units: a 5 kg bag, 5-kg, 12.5 kg, 80%.
  {
    // "350 W 42nd St" and "a V neck": on their own, one capital is rarely a unit.
    find: re(`${START}(${DEC}) ([WV])(?=[,;)]|\\.?\\s*$)`),
    say: (m, gb) => `${amount(m[1]!, gb)} ${UNITS[m[2]!]![m[1] === "1" ? 0 : 1]}`,
  },
  {
    find: re(`(\\b[Aa]n? )(${DEC})[ -]?(?!(?<= )[WV])(${UNIT})${UNIT_END}${UNIT_DOT}${DESCRIBES}`),
    say: (m, gb) => `${m[1]}${amount(m[2]!, gb)} ${UNITS[m[3]!]![0]}`,
  },
  { find: re(`${START}(${DEC})-(${UNIT})${UNIT_END}`), say: (m, gb) => `${amount(m[1]!, gb)} ${UNITS[m[2]!]![0]}` },
  {
    find: re(`${START}(${DEC}) ?(?!(?<= )[WV])(${UNIT})${UNIT_END}${UNIT_DOT}`),
    say: (m, gb) => `${amount(m[1]!, gb)} ${UNITS[m[2]!]![m[1] === "1" ? 0 : 1]}`,
  },

  // What is left: 2nd, 1984, 1,000,000, 12.5, 007.
  { find: re(`${START}(${NUM})(?:st|nd|rd|th)\\b`, "giu"), say: (m, gb) => ordinal(m[1]!.replace(/,/g, ""), gb) },
  { find: re(`${IN_YEAR}(1\\d{3}|20\\d\\d)${END}`), say: (m) => year(m[1]!) },
  { find: re(`${START}(${YEAR})${END}(?!${COUNTS})`), say: (m) => year(m[1]!) },
  // A count, "1,2,3, go", but not a European decimal such as 12,5.
  {
    find: re(`${START}\\d{1,2}(?:,\\d{1,2}){2,}${END}`),
    say: (m, gb) => m[0].split(",").map((p) => cardinal(p, gb)).join(", "),
  },
  // Whole or not at all: half of "9.58s" in words is worse than none.
  { find: re(`${START}(?<![$£€¥₹])(${DEC})${END}`), say: (m, gb) => amount(m[1]!, gb) },
];

function readPlain(text: string, british: boolean): string {
  if (!/[\d½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(text)) return text;
  let out = text.replace(/(\d)?([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/gu, (_, before: string | undefined, g: string, at: number) => {
    if (before) return `${before} ${GLYPHS[g]}`;
    if (/^ an? /.test(text.slice(at + 1, at + 5))) return g;
    // With a unit, "a" or a whole number beside it, the rules below say it better.
    const beside = /(?:\b[Aa]n?|\d) $/.test(text.slice(Math.max(0, at - 4), at)) || GLYPH_UNIT.test(text.slice(at + 1, at + 30));
    return beside ? GLYPHS[g]! : fraction(...(GLYPHS[g]!.split("/") as [string, string]))!;
  });
  for (const rule of RULES) {
    out = out.replace(rule.find, (...args) => {
      const groups = args.slice(0, args.findIndex((a) => typeof a === "number"));
      const all = args[groups.length + 1] as string;
      const index = args[groups.length] as number;
      const end = index + (groups[0] as string).length;
      const said = rule.say(Object.assign(groups, { index, input: all }) as unknown as RegExpExecArray, british);
      if (said === null) return groups[0] as string;
      // "at 5 pm." already has the full stop that "p.m." brings.
      return said.endsWith(".m.") && all[end] === "." ? said.slice(0, -1) : said;
    });
  }
  return out.replaceAll(HOLD, "");
}

/** Where the stage directions, markup and links are. */
export function markupSpans(text: string): { start: number; end: number }[] {
  return [...text.matchAll(PROTECTED)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}

/** Rewrite the words to be said, and leave the markup as it is. */
function outsideMarkup(text: string, rewrite: (words: string) => string): string {
  let out = "";
  let from = 0;
  for (const { start, end } of markupSpans(text)) {
    out += rewrite(text.slice(from, start)) + text.slice(start, end);
    from = end;
  }
  return out + rewrite(text.slice(from));
}

/** `text` with its numbers, dates, times, money and units written as English words. */
export function readNumbers(text: string, options: ReadOptions = {}): string {
  return outsideMarkup(text, (words) => readPlain(words, options.british ?? false));
}
