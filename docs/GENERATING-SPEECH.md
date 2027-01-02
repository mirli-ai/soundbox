# Make speech and narration

![The Speech tab with the Narrator voice picked and one line entered, and the Text to Speech page's list of earlier reads](../site/public/docs/making/docs-making-speech.webp)

## Before you begin

- Download a text-to-speech model on the **Models** page.
- Optional: make or save a voice in the Voice Lab. See
  [Use the Voice Lab](./VOICE-LAB.md).

## Read a line aloud

1. In the sidebar, click **Create**, and then click the **Speech** tab.
2. In the text box, click the voice name. It reads **Default voice** until you
   pick one.
3. In the voice list, select a voice. Each voice shows the model it speaks
   through, and selecting the voice selects that model too. To hear one line in
   several voices first, use [Compare voices](./VOICE-LAB.md#compare-voices).
4. In the text box, enter the words to be spoken. See
   [Write text for speech](./GENERATING-PROMPTS.md#write-text-for-speech).
5. Click **Speak**. The read appears first in the **Text to Speech** list, named
   after its first words.

**Seed**, **Project** and **Tags** work as they do for
[sound effects](./GENERATING-SFX.md#change-the-settings).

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

## Pronunciation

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

## Pauses, laughs and whispers

To add one to the line, click the **[ ]** button in the text box, or type it:
`[pause 1s]`, `[laugh]`, `[whisper]`. The menu shows which ones the selected
model supports. See [Add pauses, laughs and whispers](./PERFORMANCE-TAGS.md).

## Narrate a longer text

For a narration, a scene with several characters or a trailer, use a script in
the studio.

1. In the sidebar, click **Studio**.
2. Click **New**.
3. In the **What are you making?** dialog, click **Voice & dialogue**. The
   studio opens with an empty script.
4. In the **Script** panel, click **Paste a script**.
5. Paste your text into the box. Prose is split into lines; screenplay cues such
   as "MARA:" are cast to a voice for each character.
6. Click **Add lines**.

To cast the lines and read them, see
[Turn a script into a scene](./STUDIO-SCRIPT.md).

## What's next

- [Clone a voice](./VOICE-LAB-CLONE.md) in the Voice Lab.
- [Find and manage your reads](./LIBRARY.md) in the library.
- Build a scene line by line in the [studio](./STUDIO.md).
