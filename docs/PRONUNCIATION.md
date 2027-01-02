# Numbers and pronunciation

## Say a name or word your way

Tell Mirli how to say a name or a word once, and every read uses it: Speech,
studio lines, audiobooks, the API and agents. Calls do not use it.

1. Go to **Settings > Sound & files > Pronunciation**.
2. In **Add a word or name**, enter the word as it is written.
3. Enter how to say it, such as "shi-VAWN" for Siobhan. To write phonemes
   instead, choose **IPA** or **CMU**. Models that read only text get a
   respelling made from them.
4. To hear it, click the play button. Then click **Add**.

Rules apply from top to bottom, and the first match wins. A rule's menu has
**Match case** and **Whole word only**. To bring in or save a dictionary, use
**Import .pls or .txt** and the export items in the section's menu.

An audiobook can have rules of its own, which come before these. See
[Make an audiobook](./AUDIOBOOKS.md).

## Numbers, dates and units

Mirli writes English numbers as words before a model reads them, so
"$1,234.56" is said as "one thousand two hundred thirty-four dollars and
fifty-six cents". It covers amounts of money, dates, times, years, phone
numbers, fractions, ranges, percentages and common units. The library, captions
and your script keep the text as you wrote it.

To change this, go to **Settings > Sound & files > Numbers in speech**:

| Option | What it does |
|---|---|
| **Auto** | Writes numbers as words, except for models and endpoints that handle numbers themselves |
| **On** | Writes numbers as words for every model |
| **Off** | Sends the text as you typed it |

Some things to know:

- **English only.** Text in another language is sent as written. Mirli goes by
  the model's language setting, then the text, then the voice's language.
  Short text with no English word in it is sent as written, even for an English
  voice.
- **Dates follow the voice.** 3/4/2025 is March fourth, or the third of April
  for a voice whose accent puts the day first, such as British.
- **Names stay as they are.** A number joined to letters, such as MP3 or 4K, and
  anything in square brackets, tags or links is not changed.
- **Unclear ones stay as typed.** "5m" can be meters, minutes or million, "5g" a
  weight or a network, and "3/4" a date or a fraction. "5 m", "5 g" and "3/4 of"
  are clear, so they are written out.
- **Your spelling wins.** To hear a number another way, write it in words.

## What's next

- [Add pauses and sounds to a line](./PERFORMANCE-TAGS.md).
- [Write text for speech](./GENERATING-PROMPTS.md#write-text-for-speech).
