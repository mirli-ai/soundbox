import { describe, expect, it } from "vitest";
import { readNumbers } from "../src/speech/numbers.js";

/** Written, then said. */
const US: [string, string][] = [
  // money
  ["The total is $1,234.56 today.", "The total is one thousand two hundred thirty-four dollars and fifty-six cents today."],
  ["$1 or $1.00", "one dollar or one dollar"],
  ["It costs $0.99.", "It costs ninety-nine cents."],
  ["£20 and £1.01", "twenty pounds and one pound and one penny"],
  ["€3.5 million", "three point five million euros"],
  ["a $5 fee", "a five dollar fee"],
  ["a $5 million deal", "a five million dollar deal"],
  ["I paid a $5 and left", "I paid a five dollars and left"],
  ["$10-$20, or $10-20", "ten to twenty dollars, or ten to twenty dollars"],
  ["raised $12M", "raised twelve million dollars"],
  ["¥500", "five hundred yen"],
  ["-$5", "minus five dollars"],
  // dates
  ["We met on 3/14/2025.", "We met on March fourteenth, twenty twenty-five."],
  ["On 2000-01-01 it ended", "On January first, two thousand it ended"],
  ["March 3rd, 2025", "March third, twenty twenty-five"],
  ["Dec. 25", "December twenty-fifth"],
  ["14 March 2025", "the fourteenth of March twenty twenty-five"],
  ["In May 2024 we", "In May twenty twenty-four we"],
  ["13/13/2025", "13/13/2025"],
  // times
  ["at 5:30 pm.", "at five thirty p.m."],
  ["at 5pm, then 5 PM!", "at five p.m., then five p.m.!"],
  ["12:05 and 17:45", "twelve oh five and seventeen forty-five"],
  ["at 3:00", "at three o'clock"],
  ["9-5pm", "nine to five p.m."],
  ["a run of 1:02:03", "a run of one hour, two minutes and three seconds"],
  ["at 5.30pm", "at five thirty p.m."],
  ["Psalm 23:4", "Psalm twenty-three four"],
  ["a 16:9 screen", "a sixteen to nine screen"],
  // units
  ["It weighs 12.5 kg and is 3 ft long.", "It weighs twelve point five kilograms and is three feet long."],
  ["1 kg, a 5 kg bag, a 5-kg bag", "one kilogram, a five kilogram bag, a five kilogram bag"],
  ["It was -5°C with 80% humidity.", "It was minus five degrees Celsius with eighty percent humidity."],
  ["60 mph, 100km/h, 44.1 kHz", "sixty miles per hour, one hundred kilometers per hour, forty-four point one kilohertz"],
  ["10-15 minutes", "ten to fifteen minutes"],
  ["10–15 kg", "ten to fifteen kilograms"],
  ["He is 5'10\" tall", "He is five foot ten tall"],
  ["5 in the morning", "five in the morning"],
  // years and counts
  ["In 1984, she won 2nd place.", "In nineteen eighty-four, she won second place."],
  ["1905, 1900, 2007, 2026", "nineteen oh five, nineteen hundred, two thousand seven, twenty twenty-six"],
  ["1984 songs", "one thousand nine hundred eighty-four songs"],
  ["1984 was good", "nineteen eighty-four was good"],
  ["the 1990s and the '80s", "the nineteen nineties and the eighties"],
  ["the 2000s, the 1900s", "the two thousands, the nineteen hundreds"],
  ["1990-1995", "nineteen ninety to nineteen ninety-five"],
  ["Chapter 12 covers 1,000,000 people.", "Chapter twelve covers one million people."],
  ["21st, 12th, 30th, 101st", "twenty-first, twelfth, thirtieth, one hundred first"],
  // phones, fractions, signs
  ["Call 555-0142 or (555) 123-4567", "Call five five five, zero one four two or five five five, one two three, four five six seven"],
  ["+1 555-123-4567", "plus one, five five five, one two three, four five six seven"],
  ["+44 20 7946 0958", "plus four four, two zero, seven nine four six, zero nine five eight"],
  ["1,2,3, go", "one, two, three, go"],
  ["Add 3/4 cup, 1 1/2 tsp and ½ lb", "Add three quarters cup, one and a half tsp and one half of a pound"],
  ["2½ cups, 1 1/2 lbs", "two and a half cups, one and a half pounds"],
  ["24/7, 7/10 of them, 98/100", "twenty-four seven, seven out of ten of them, ninety-eight out of one hundred"],
  ["#5, No. 7, ~20, ±3", "number five, number seven, about twenty, plus or minus three"],
  ["version 1.2.3", "version one point two point three"],
  ["agent 007", "agent zero zero seven"],
  ["0.5 and .5", "zero point five and point five"],
  ["0", "zero"],
  ["(3) or “4”", "(three) or “four”"],
  // found in review
  ["10:00-11:30 am, 8 a.m.–5 p.m., 10%–15%", "ten o'clock to eleven thirty a.m., eight a.m. to five p.m., ten percent to fifteen percent"],
  ["180°C/350°F", "one hundred eighty degrees Celsius, three hundred fifty degrees Fahrenheit"],
  ["the year 1066", "the year ten sixty-six"],
  ["+100 XP, +2 Strength, +5 +3 damage", "plus one hundred XP, plus two Strength, plus five plus three damage"],
  ["Up +1000 points", "Up plus one thousand points"],
  ["We met on 12 June. 5 days later", "We met on the twelfth of June. five days later"],
  ["We met in May. 10 people came.", "We met in May. ten people came."],
  ["On the 3rd of June. The 4th of July", "On the third of June. The fourth of July"],
  ["By 1969 astronauts had landed", "By nineteen sixty-nine astronauts had landed"],
  ["Since 2019 prices have doubled", "Since twenty nineteen prices have doubled"],
  ["He ran 9.58s, 1.5x faster", "He ran nine point five eight seconds, one point five times faster"],
  ["1.5bn people, 1.5M users, 1,000s of units", "one point five billion people, one point five million users, thousands of units"],
  ["2025-03-14T10:30:00Z", "March fourteenth, twenty twenty-five at ten thirty"],
  ["US$5 million and A$50", "five million US dollars and fifty Australian dollars"],
  ["5€", "five euros"],
  ["$100k-$120k", "one hundred to one hundred twenty thousand dollars"],
  ["$800k-$1m", "eight hundred thousand to one million dollars"],
  ["a $1 million-dollar idea", "a one million-dollar idea"],
  ["a $5-a-day habit", "a five dollar-a-day habit"],
  ["$4.50-$5", "four dollars and fifty cents to five dollars"],
  ["1-1/2 cups, a 1/2 cup, an 1/8 turn", "one and a half cups, a half cup, an eighth turn"],
  ["350 W 42nd St.", "three hundred fifty W forty-second St."],
  ["a 60W bulb using 60 W.", "a sixty watt bulb using sixty watts."],
  ["the 5 W's", "the five W's"],
  ["3 oz. of rum", "three ounces of rum"],
  ["Call 911", "Call nine one one"],
  ["1-800-555-1234", "one, eight zero zero, five five five, one two three four"],
  ["ZIP 90210; Austin, TX 78701", "ZIP nine zero two one zero; Austin, TX seven eight seven zero one"],
  ["open 24-7 with a 401(k)", "open twenty-four seven with a four oh one k"],
  ["5' 10\"", "five foot ten"],
  ["May 4-6, 2025", "May fourth to sixth, twenty twenty-five"],
];

describe("readNumbers", () => {
  it.each([
    // "m" and "g" right after a number mean too many things.
    ["5m downloads", "5m downloads"],
    ["a 30m deal", "a 30m deal"],
    ["A 5g network", "A 5g network"],
    ["the 100m sprint", "the one hundred meter sprint"],
    ["A 200m butterfly", "A two hundred meter butterfly"],
    ["The ETA is 5m away", "The ETA is 5m away"],
    ["He raised 5m above target", "He raised 5m above target"],
    ["A 30m long call", "A 30m long call"],
    ["We have 5m high-quality images", "We have 5m high-quality images"],
    ["a 5g plan", "a 5g plan"],
    ["Do you have 5g here?", "Do you have 5g here?"],
    ["5g of salt, a 100g bag", "five grams of salt, a one hundred gram bag"],
    ["5¢, 1¢", "five cents, one cent"],
    ["40°N, 74° W", "forty degrees north, seventy-four degrees west"],
    // Names with dashes are not ranges.
    ["Boeing 737-800", "Boeing 737-800"],
    ["Airbus A320-200", "Airbus A320-200"],
    ["Llama-3-8B", "Llama-3-8B"],
    ["1-800-FLOWERS", "1-800-FLOWERS"],
    ["Pages 100-120", "Pages one hundred to one hundred twenty"],
    ["a 2-for-1 deal", "a two-for-one deal"],
    ["05-03-2027", "May third, twenty twenty-seven"],
    ["In March 30-40 people died", "In March thirty to forty people died"],
    // It may be a date.
    ["Due 3/4", "Due 3/4"],
    ["10/12 at 3", "10/12 at three"],
    ["in 4/4 time", "in 4/4 time"],
    ["3/4 of them, 3/4 cup", "three quarters of them, three quarters cup"],
    ["1/1000 of a second", "one thousandth of a second"],
    ["½ price, a ½ cup", "one half price, a half cup"],
    ["3'-6\" wide", "three foot six wide"],
    ["$20 Canadian dollars", "twenty Canadian dollars"],
    ["100+ users, $1M+", "one hundred plus users, one million dollars plus"],
    ["localhost:3000", "localhost:3000"],
    ["A 50-50 chance", "A fifty-fifty chance"],
    ["20-20 vision", "twenty-twenty vision"],
    ["Back in '08", "Back in oh eight"],
    ["½ a cup", "½ a cup"],
    ["I give it 10/10", "I give it ten out of ten"],
    ["photo-001.jpg", "photo-001.jpg"],
    ["5 m of rope", "five meters of rope"],
    ["1h 30m", "one hour thirty minutes"],
    ["It took 1h30m 20s.", "It took one hour thirty minutes twenty seconds."],
    // The currency once, in its place.
    ["$5 billion dollars", "five billion dollars"],
    ["$10-$20 dollars", "ten to twenty dollars"],
    ["a $100 bill and a $5.00 fee", "a one hundred dollar bill and a five dollar fee"],
    ["$100 bill", "one hundred dollar bill"],
    ["$5.00 fee", "five dollar fee"],
    ["$100 went missing", "one hundred dollars went missing"],
    ["$-5", "minus five dollars"],
    ["1.234.567 people", "one million two hundred thirty-four thousand five hundred sixty-seven people"],
    ["In March 30 people died", "In March thirty people died"],
    ["On March 30 people gathered", "On March thirtieth people gathered"],
    ["5:00 o'clock", "five o'clock"],
    ["wait...5", "wait...five"],
    ["00:30", "twelve thirty a.m."],
    ["node 18.x", "node 18.x"],
    ["192.168.1.1", "one nine two dot one six eight dot one dot one"],
    ["id 123e4567-e89b-12d3-a456-426614174000", "id 123e4567-e89b-12d3-a456-426614174000"],
    ['<say-as interpret-as="digits">123</say-as> and 4', '<say-as interpret-as="digits">123</say-as> and four'],
  ])("%s", (written, said) => expect(readNumbers(written)).toBe(said));

  it.each(US)("%s", (written, said) => expect(readNumbers(written)).toBe(said));

  it("follows British habits when asked", () => {
    expect(readNumbers("3/4/2025", { british: true })).toBe("the third of April twenty twenty-five");
    expect(readNumbers("105 and 1,005", { british: true })).toBe("one hundred and five and one thousand and five");
  });

  it.each([
    "MP3, 4K, B2B and GPT4",
    "[laughs 2x] <break time=\"500ms\"/> {emotion: 3}",
    "[Kokoro](/kˈOkəɹO2/)",
    "see https://example.com/2024/05?q=10 or a1@example.com",
    "Speaker 1: hello\nSpeaker 2: hi",
    "No numbers here.",
    "site.com:8080 and example.com/page/2",
    "C:\\temp\\5",
    "a 2.5D look",
    "€1.234,56 and $3,50",
    "17:45hrs or 1:23.456",
    "",
  ])("leaves alone: %s", (text) => expect(readNumbers(text)).toBe(text));

  it("leaves no plain digits behind, and a second pass changes nothing", () => {
    for (const [written] of US) {
      const once = readNumbers(written);
      if (written !== "13/13/2025") expect(once).not.toMatch(/\d/);
      expect(readNumbers(once)).toBe(once);
    }
  });

  it("stays fast on hostile text", () => {
    const started = performance.now();
    for (const unit of ["1", "1,111,", "1-", "1/", "1:", "1.", "$", "[", "<", "1 ", "@", "a 1 kg ", "http://"]) {
      readNumbers(unit.repeat(Math.ceil(20_000 / unit.length)));
    }
    expect(performance.now() - started).toBeLessThan(4000);
  });
});
