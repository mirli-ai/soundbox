/**
 * Dubbing in many writing systems: times for the written words, where lines
 * and sentences end, how long a line takes to say, subtitles laid out by
 * language, and the listen-back check's words. All pure.
 */

import { describe, expect, it } from "vitest";

import { judgeSpeech, werTokens, wordErrorRate } from "../src/audio/qa.js";
import { cues } from "../src/captions.js";
import { splitLines, timeText, type TimedWord } from "../src/dub/lines.js";
import { endsSentence, spokenSeconds } from "../src/dub/text.js";

/** One aligner unit every 0.2 s, back to back. `|` is a one-second pause. */
function units(list: string): TimedWord[] {
  let at = 0;
  return list.split(" ").flatMap((word) => {
    if (word === "|") {
      at += 1;
      return [];
    }
    const start_s = at;
    at += 0.2;
    return [{ word, start_s, end_s: at }];
  });
}
const linesOf = (text: string, heard: string, code: string) =>
  splitLines(timeText(text, units(heard), code), code).map((l) => l.text);
/** As the aligner gives a language with spaces: words without punctuation. */
const spoken = (text: string, code: string) =>
  linesOf(text, text.replace(/[^\p{L}\p{N}\p{M}\s]/gu, "").split(/\s+/).filter(Boolean).join(" "), code);

describe("timing text without spaces", () => {
  it("gives each Chinese character its own time, and punctuation to the one before", () => {
    const words = timeText("你好，世界。", units("你 好 世 界"), "zh");
    expect(words.map((w) => w.word)).toEqual(["你", "好，", "世", "界。"]);
    words.forEach((w, i) => expect(w.start_s).toBeCloseTo(i * 0.2));
  });

  it("keeps quotes and brackets with what they enclose", () => {
    expect(linesOf("他说：“走吧！”我们（三个人）走了。", "他 说 走 吧 我 们 三 个 人 走 了", "zh")).toEqual([
      "他说：“走吧！”",
      "我们（三个人）走了。",
    ]);
    expect(timeText("我们（三个人）走", units("我 们 三 个 人 走"), "zh").map((w) => w.word)).toEqual(
      ["我", "们", "（三", "个", "人）", "走"],
    );
  });

  it("shares a run of kana's time between its characters, and finds 々 a place", () => {
    const words = timeText("人々は、東京です。", units("人 は 東 京 です"), "ja");
    expect(words.map((w) => w.word)).toEqual(["人々", "は、", "東", "京", "で", "す。"]);
    expect(words[1]!.start_s).toBeCloseTo(0.2);
    expect(words[4]!.start_s).toBeCloseTo(0.8);
    expect(words[5]!.start_s).toBeCloseTo(0.9);
    expect(words[5]!.end_s).toBeCloseTo(1);
  });

  it("keeps foreign words and numbers whole, and the spaces that were written", () => {
    const text = "我用 Node.js 写了3.5万行GPT-4代码。";
    const words = timeText(text, units("我 用 Node.js 写 了 3.5 万 行 GPT4 代 码"), "zh");
    expect(words.map((w) => w.word)).toEqual(["我", "用", "Node.js", "写", "了", "3.5", "万", "行", "GPT-4", "代", "码。"]);
    words.forEach((w, i) => expect(w.start_s).toBeCloseTo(i * 0.2));
    expect(splitLines(words, "zh")[0]!.text).toBe(text);
  });

  it("puts a character the aligner left out in the gap, moving no other", () => {
    const heard = units("今 天 天 气 | 很 好");
    const words = timeText("今天天气真很好", heard, "zh");
    expect(words[4]).toMatchObject({ word: "真" });
    expect(words[4]!.start_s).toBeCloseTo(0.8);
    expect(words[4]!.end_s).toBeCloseTo(1.05);
    expect(words[5]!.start_s).toBe(heard[4]!.start_s);
  });

  it("times two minutes of Chinese in well under a second", () => {
    const text = Array.from({ length: 900 }, (_, i) => String.fromCodePoint(0x4e00 + ((i * 37) % 700))).join("");
    const heard = units([...text].join(" "));
    timeText(text, heard, "zh");
    const from = performance.now();
    const words = timeText(text, heard, "zh");
    const took = performance.now() - from;
    console.log(`900 x 900 characters: ${took.toFixed(0)} ms`);
    expect(words.at(-1)!.start_s).toBeCloseTo(899 * 0.2);
    expect(took).toBeLessThan(1000);
  });
});

describe("timing text with spaces", () => {
  it("tells Hindi words apart by their vowel signs, and still matches é to e", () => {
    // की and का differ only in the sign. Without it the first का would be taken.
    const hindi = timeText("की बात", units("का की बात"), "hi");
    expect(hindi[0]!.start_s).toBeCloseTo(0.2);
    const french = timeText("été là", units("ete um la"), "fr");
    expect(french.map((w) => w.start_s)).toEqual([0, 0.4]);
  });

  it("matches Korean however its syllables are encoded", () => {
    const words = timeText("안녕하세요, 여러분!", units("음 안녕하세요 여러분").map((w) => ({ ...w, word: w.word.normalize("NFD") })), "ko");
    expect(words.map((w) => [w.word, w.start_s])).toEqual([["안녕하세요,", 0.2], ["여러분!", 0.4]]);
  });

  it("keeps a line's own spacing", () => {
    expect(spoken("«\u00a0Bonjour\u00a0!\u00a0» dit-elle. Ça va\u00a0? Oui.", "fr")).toEqual([
      "«\u00a0Bonjour\u00a0!\u00a0»",
      "dit-elle.",
      "Ça va\u00a0?",
      "Oui.",
    ]);
  });
});

describe("where a sentence ends", () => {
  it("knows each script's full stop, with a closing quote after it or not", () => {
    for (const word of ["好。", "吗？", "！", "終．", "ｽ｡", "है।", "है॥", "؟", "ہے۔", "ነው።", "ហើយ។", "ហើយ៕", "သည်။", "た。」", "了。』", "fin. »", "Ende.“", "…"]) {
      expect(endsSentence(word, "en"), word).toBe(true);
    }
    for (const word of ["好，", "သည်၊", "か、", "well;", "one"]) expect(endsSentence(word, "en"), word).toBe(false);
  });

  it("reads ; as a question mark in Greek only", () => {
    expect(spoken("Τι κάνεις; Καλά είμαι.", "el")).toEqual(["Τι κάνεις;", "Καλά είμαι."]);
    expect(endsSentence("κάνεις\u037e", "el")).toBe(true);
    expect(spoken("He came; he saw.", "en")).toEqual(["He came; he saw."]);
  });

  it("goes on after an abbreviation, an initial and a German ordinal", () => {
    expect(spoken("Am 3. Mai kam Dr. Weber. Das war z. B. im Jahr 2024. Gut.", "de")).toEqual([
      "Am 3. Mai kam Dr. Weber.",
      "Das war z. B. im Jahr 2024.",
      "Gut.",
    ]);
    expect(spoken("Le livre de J. Verne est là. Mme Roy (cf. p. neuf) rit.", "fr")).toEqual([
      "Le livre de J. Verne est là.",
      "Mme Roy (cf. p. neuf) rit.",
    ]);
    expect(spoken("Это г. Москва, т.е. столица. Писал А.С. Пушкин. Да.", "ru")).toEqual([
      "Это г. Москва, т.е. столица.",
      "Писал А.С. Пушкин.",
      "Да.",
    ]);
    expect(spoken("La Sra. Gil vino. No. Luego se fue.", "es")).toEqual(["La Sra. Gil vino.", "No.", "Luego se fue."]);
    // Only German writes ordinals so.
    expect(spoken("I have 3. You have more.", "en")).toHaveLength(2);
    expect(spoken("So do I. We agree.", "en")).toHaveLength(2);
  });

  it("splits a long line at a full-width comma, and leaves one without whole", () => {
    const half = "春夏秋冬".repeat(7);
    const heard = [...half, ...half].join(" ");
    expect(linesOf(`${half}，${half}。`, heard, "zh")).toEqual([`${half}，`, `${half}。`]);
    expect(linesOf(`${half}、${half}。`, heard, "ja")).toHaveLength(2);
    expect(linesOf(`${half}${half}。`, heard, "zh")).toHaveLength(1);
  });
});

describe("how long a line takes to say", () => {
  const syllables = (text: string, code: string, rate: number) => Math.round(spokenSeconds(text, code)! * rate);

  it("counts syllables the way each script shows them", () => {
    expect(syllables("The cat sat", "en", 6.34)).toBe(3);
    expect(syllables("Hmm, ja", "de", 6.09)).toBe(2);
    expect(syllables("Καλημέρα", "el", 7.47)).toBe(4);
    // Each vowel letter: "saat" is two.
    expect(syllables("Saat kaç", "tr", 7.05)).toBe(3);
    // й is no vowel, and в has none.
    expect(syllables("Мой дом в Москве", "ru", 6.2)).toBe(4);
    expect(syllables("今天天气很好。", "zh", 5.86)).toBe(6);
    expect(syllables("안녕하세요", "ko", 7.12)).toBe(5);
    expect(syllables("Xin chào các bạn", "vi", 5.3)).toBe(4);
    // きょう is two; the two kanji of 東京 are guessed at two each.
    expect(syllables("きょう東京", "ja", 8.03)).toBe(6);
  });

  it("says nothing when it can't tell", () => {
    expect(spokenSeconds("مرحبا بكم", "ar")).toBeNull();
    expect(spokenSeconds("שלום לכם", "he")).toBeNull();
    expect(spokenSeconds("สวัสดีครับ", "th")).toBeNull();
    expect(spokenSeconds("नमस्ते", "hi")).toBeNull();
    expect(spokenSeconds("In 2024", "en")).toBeNull();
    expect(spokenSeconds("…", "en")).toBeNull();
    expect(spokenSeconds("Hello", "xx")).toBeNull();
  });
});

describe("subtitles by language", () => {
  const rowsOf = (text: string, language: string) => cues([{ start_s: 0, end_s: 10, text }], { language }).map((c) => c.text.split("\n"));
  const bare = (s: string) => s.replace(/[\s\u200f]/g, "");
  const wide = (s: string) => [...s].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? 0.5 : 1), 0);
  const letters = (s: string) => s.replace(/\p{M}/gu, "").length;

  const long: [code: string, text: string, size: (s: string) => number, max: number][] = [
    ["zh", "我们昨天去了北京大学，参观了图书馆和博物馆，还在附近的小饭馆里吃了一顿非常好吃的午饭，然后坐地铁回到了酒店休息。".repeat(2), wide, 16],
    ["ja", "昨日は友達と一緒に東京の大きな図書館へ行って、ゆっくりとコーヒーを飲みながら、ずっと読みたかった本を読んでいました。", wide, 13],
    ["ko", "어제는 친구들과 함께 도서관에 가서 열심히 공부했고 저녁에는 맛있는 음식을 먹으면서 즐거운 시간을 보냈습니다.", wide, 16],
    ["th", "เมื่อวานนี้ฉันไปเที่ยวที่พิพิธภัณฑ์กับเพื่อนๆ และเราได้กินอาหารอร่อยมากที่ร้านเล็กๆ ใกล้แม่น้ำก่อนจะเดินทางกลับบ้านด้วยรถไฟฟ้า", letters, 35],
    ["lo", "ມື້ວານນີ້ຂ້ອຍໄປທ່ຽວຫໍພິພິທະພັນກັບໝູ່ເພື່ອນ ແລະພວກເຮົາໄດ້ກິນອາຫານແຊບໆຢູ່ຮ້ານນ້ອຍໃກ້ແມ່ນ້ຳກ່ອນຈະກັບບ້ານ", letters, 35],
    ["km", "ម្សិលមិញខ្ញុំបានទៅលេងសារមន្ទីរជាមួយមិត្តភក្តិរបស់ខ្ញុំ ហើយយើងបានញ៉ាំអាហារឆ្ងាញ់ៗនៅហាងតូចមួយក្បែរមាត់ទន្លេ។ បន្ទាប់មកយើងបានត្រឡប់ទៅផ្ទះវិញ។", letters, 35],
    ["my", "မနေ့က ကျွန်တော် သူငယ်ချင်းတွေနဲ့အတူ ပြတိုက်ကိုသွားလည်ခဲ့ပါတယ်။ ပြီးတော့ မြစ်ကမ်းနားက ဆိုင်လေးမှာ အရသာရှိတဲ့ အစားအစာတွေ စားခဲ့ကြပါတယ်။", letters, 35],
    ["ar", "ذهبنا أمس إلى المتحف الكبير مع أصدقائنا، ثم تناولنا الغداء في مطعم صغير قريب من النهر قبل أن نعود إلى البيت بالقطار.", letters, 42],
    ["hi", "कल हम अपने दोस्तों के साथ संग्रहालय गए थे और फिर नदी के पास एक छोटे से रेस्तराँ में बहुत स्वादिष्ट खाना खाया।", letters, 42],
    ["de", "Gestern waren wir mit unseren Freunden im großen Museum und haben danach in einem kleinen Restaurant am Fluss gegessen.", letters, 42],
  ];

  it.each(long)("keeps %s to its line length, two rows a cue, losing nothing", (code, text, size, max) => {
    const list = rowsOf(text, code);
    const boundaries = new Set([...new Intl.Segmenter(code).segment(bare(text))].map((s) => s.index));
    let at = 0;
    expect(list.length).toBeGreaterThan(1);
    for (const rows of list) {
      expect(rows.length).toBeLessThanOrEqual(2);
      for (const row of rows) {
        expect(size(row), row).toBeLessThanOrEqual(max);
        // Not inside a character, and nothing at either end that can't be there.
        expect(boundaries.has(at), row).toBe(true);
        expect(row).not.toMatch(/^[\p{M}\p{Pe}\p{Pf}、。，！？ーっゃゅょッャュョ々ๆฯໆ។៕ៗ၊။।،]/u);
        expect(row).not.toMatch(/[\p{Ps}\p{Pi}เ-ไເ-ໄ\u17d2\u1039]$/u);
        at += bare(row).length;
      }
    }
    expect(bare(list.flat().join(""))).toBe(bare(text));
  });

  it("fills the lines the language has", () => {
    // Shorter than English's 42 columns, longer than half the limit.
    expect(rowsOf("今天天气很好我们一起去公园散步吧", "zh")).toEqual([["今天天气很好我们一起去公园散步吧"]]);
    expect(rowsOf("今天天气很好我们一起去公园散步吧", "ja")[0]).toHaveLength(2);
    // ー is a full character: 14 of them are one too many.
    expect(rowsOf("スーパーとコーヒーとケーキだ", "ja")[0]).toHaveLength(2);
    // Thai vowels and tone marks above and below take no room: 47 characters, 23 columns.
    const thai = "ที่นี่มีที่นั่งที่ดีที่สุดที่ริมน้ำที่สวยที่สุด";
    expect(thai.length).toBeGreaterThan(35);
    expect(rowsOf(thai, "th")).toEqual([[thai]]);
  });

  it("breaks Chinese, Japanese and Thai between words", () => {
    for (const [code, text, words] of [
      ["zh", "我们明天早上要去北京大学图书馆看书然后去博物馆参观", ["明天", "早上"]],
      ["ja", "明日の朝はコンピューターの勉強をしてからレストランへ行きます", ["コンピューター", "レストラン"]],
      ["th", "พรุ่งนี้เราจะไปโรงเรียนและไปเที่ยวพิพิธภัณฑ์กับเพื่อนที่มหาวิทยาลัย", ["โรงเรียน", "มหาวิทยาลัย"]],
    ] as const) {
      // Shifted along, so that a break would land in every place.
      for (let n = 0; n < 12; n++) {
        const shifted = rowsOf((code === "th" ? "มา" : "春").repeat(n) + text, code).flat();
        for (const word of words) expect(shifted.some((r) => r.includes(word)), `${n} ${word}: ${shifted}`).toBe(true);
      }
    }
  });

  it("never breaks inside a number, or leaves a quote behind", () => {
    for (let n = 1; n < 30; n++) {
      const zh = rowsOf(`${"春".repeat(n)}10:30二十三万"好"（大）3.5%${"秋".repeat(9)}`, "zh").flat();
      for (const whole of ["10:30", "二十三万", '"好"', "（大）", "3.5%"]) {
        expect(zh.some((r) => r.includes(whole)), `${whole} in ${zh}`).toBe(true);
      }
      const fr = rowsOf(`${"a ".repeat(n)}« oui » 10 000 fois ! ${"b ".repeat(20)}`, "fr").flat();
      for (const whole of ["« oui »", "10 000", "fois !"]) {
        expect(fr.some((r) => r.includes(whole)), `${whole} in ${fr}`).toBe(true);
      }
    }
  });

  it("marks only right-to-left rows that start with a Latin letter", () => {
    expect(rowsOf("Mirli يعمل على جهازك.", "ar")).toEqual([["\u200fMirli يعمل على جهازك."]]);
    expect(rowsOf("(YouTube) הוא אתר.", "he")[0]![0]).toBe("\u200f(YouTube) הוא אתר.");
    expect(rowsOf("אני אוהב את YouTube.", "he")).toEqual([["אני אוהב את YouTube."]]);
    expect(rowsOf("2024 كان عاما جيدا.", "ar")[0]![0]).toBe("2024 كان عاما جيدا.");
    expect(rowsOf("Mirli works.", "en")).toEqual([["Mirli works."]]);
  });

  it("shares a line's time between its cues without gaps", () => {
    const list = cues([{ start_s: 2, end_s: 12, text: long[0]![1] }], { language: "zh" });
    expect(list[0]!.start_s).toBe(2);
    expect(list.at(-1)!.end_s).toBe(12);
    for (let i = 1; i < list.length; i++) expect(list[i]!.start_s).toBe(list[i - 1]!.end_s);
  });

  it("ends a cue at a sentence end, but no row at an abbreviation", () => {
    const first = "Gestern haben wir im großen Krankenhaus Dr. Weber getroffen.";
    const list = rowsOf(`${first} Er war nett.`, "de");
    expect(list[0]!.join(" ")).toBe(first);
    for (let n = 1; n < 30; n++) {
      const rows = rowsOf(`${"a ".repeat(n)}am 3. Mai kam Dr. Weber ${"b ".repeat(20)}`, "de").flat();
      for (const whole of ["3. Mai", "Dr. Weber"]) expect(rows.some((r) => r.includes(whole)), `${n} ${whole}`).toBe(true);
    }
  });

  it("ends a long cue at a comma when there is one past the middle", () => {
    const list = rowsOf(`${"春夏秋冬".repeat(5)}，${"东南西北".repeat(8)}`, "zh");
    expect(list[0]!.join("")).toBe(`${"春夏秋冬".repeat(5)}，`);
  });
});

describe("the listen-back check's words", () => {
  it("keeps Hindi words whole", () => {
    expect(werTokens("हिन्दी में किताब।")).toEqual(["हिन्दी", "में", "किताब"]);
    expect(wordErrorRate("की", "का").wer).toBe(1);
  });

  it("compares Lao, Khmer and Burmese by character", () => {
    for (const text of ["ສະບາຍດີ", "សួស្តី", "မင်္ဂလာပါ"]) expect(werTokens(text)).toEqual([...text]);
  });

  it("doesn't count optional spelling as a mishearing", () => {
    expect(judgeSpeech("ذَهَبَ أحمد إلى المدرســة", "ذهب احمد الي المدرسة").wer).toBe(0);
    expect(wordErrorRate("שָׁלוֹם", "שלום").wer).toBe(0);
    expect(wordErrorRate("İstanbul", "istanbul").wer).toBe(0);
    expect(werTokens("I ❤️ it")).toEqual(["i", "it"]);
  });
});
