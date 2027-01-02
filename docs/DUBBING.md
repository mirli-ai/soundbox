# Dub a video

Mirli can speak a video in other languages, in each speaker's own voice,
on your own machine. One video can have many languages, and you can correct
every line before and after it is spoken.

It takes MP4 or MOV videos up to 30 minutes long and 2 GB, and subtitle files
(SRT or VTT), with or without a video.

## Before you start

Open **Tools**, then **Video Dubbing**. Under **Needed for dubbing**, choose
**Install**. Mirli downloads what is missing, about 6.8 GB in all:

| Model | Does | Download | Licence |
|---|---|---|---|
| Mel-Band RoFormer | Splits speech from music | 252 MB | MIT, from the repository's metadata only |
| Qwen3-ASR 0.6B | Writes down the words | 1.2 GB | Apache 2.0 |
| Qwen3 Forced Aligner 0.6B | Times each word | 1.1 GB | Apache 2.0 |
| Hy-MT3 1.8B | Translates | 1.3 GB | Apache 2.0 |
| VoxCPM2 | Speaks the dub | 3.0 GB | Apache 2.0 |

It also installs the audio.cpp and llama.cpp engines if you don't have them. If
you already have another separation or transcription model, Mirli uses that.
Check its licence first: HTDemucs, for one, is for non-commercial use.

## Dub it

1. Under **Into**, pick one or more languages. Leave **From** on **Detect**, or
   choose what is spoken.
2. Choose **Add a video**. Mirli writes down the words and translates them.
3. Read the original on the left of each line. Names are the usual mistake.
   After your corrections, choose **Translate**; only the lines you changed are
   redone, in every language.
4. Change any translated line you would say differently.
5. If more than one person speaks, choose **Add speaker**, then pick who says
   each line.
6. Pick a voice for each speaker. For their own, turn on **I have permission to
   use this voice**; see [Consent](./VOICE-LAB-CONSENT.md). Or pick a voice you
   cloned.
7. Choose **Speak**. Mirli listens back to each line and reads unclear ones
   again, up to three times.
8. Switch languages above the lines, and between **Original** and the dub under
   the video. To get a different read of a line, choose **Redo**.
9. Choose **Export MP4**, or **Export all** for one file per language.
   **Export SRT** saves the shown language's subtitles.

The MP4 has your picture exactly as it was, the dub as the first sound track
and the original sound as the second. With burned-in subtitles the picture is
encoded again.

To add a language later, choose **Add language**. The transcript, its timing and
the speakers are shared, so only the new language is translated and spoken.

## Long videos

A long video is done in sections of up to two minutes, cut where nobody is
speaking. If Mirli or the computer stops, choose **Continue**: it starts again
at the section it was in. **Speak** keeps every 40 lines as they are finished.

The time left comes from how fast this job's own steps have gone, and from
earlier jobs on your computer. The first long video shows none until the words
are translated.

Half an hour needs about 1 GB of free disk space besides the video, and 550 MB
more for each language. Mixing needs 700 MB for a moment.

## Subtitles in the picture

Turn on **Burn in subtitles** to draw them into the exported picture, where every
player shows them and nobody can turn them off. **Subtitle style** sets their
size, position, color, background and font. The player shows the same thing
before you export.

Fonts are the ones on your computer. HDR video comes out as SDR.

## Dub from a subtitle file

Drop an SRT or VTT file to dub it without a video. Say which language it is in,
pick a library voice for each speaker, and export the sound as a WAV.

To use one with a video, add the video first, then choose **Use a subtitle
file**. Its text and times replace the transcript.

Each line is spoken where the file says. A sentence spread over several
subtitles becomes one line, from the start of the first to the end of the last.
Sound descriptions in square brackets, song lines marked ♪ and speaker names in
capitals aren't spoken.

## What the marks on a line mean

| Mark | Meaning | Fix |
|---|---|---|
| **Changed** | The words, the speaker or the voice changed after it was spoken | Speak it again |
| **Unclear** | The check heard something else, shown under the line | Redo it, or reword the line |
| **May be too long** | The words will probably not fit | Shorten it |
| **Too long** | It runs past the next line's start even 1.2 times faster | Shorten it |

The counts beside **Export MP4** jump to the first such line.

A speaker's own voice is copied from where they speak longest without a break.
If giving lines to somebody else changes that stretch, the speaker's other lines
are marked **Changed** too.

## Languages

**From:** Cantonese, Chinese, English, French, German, Italian, Japanese,
Korean, Portuguese, Russian and Spanish. These are the 11 that both
[Qwen3-ASR](https://huggingface.co/Qwen/Qwen3-ASR-0.6B) and the
[Qwen3 aligner](https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B) support.

**Into:** the 28 in the table that aren't hidden.
[VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) speaks 30 languages, and
[Hy-MT3](https://huggingface.co/tencent/Hy-MT3-1.8B) translates to all of them.
Chinese is Mandarin in simplified characters. You can't choose between, say,
Brazilian and European Portuguese.

> [!IMPORTANT]
> No native speaker has checked any of these. Have one read and hear a dub
> before you publish it.

### How each one did

Mirli's own 40-second tour film, eight lines with one generated voice, was
dubbed from English into every language. Eight lines is a small test.

These were measured when each line was still translated on its own.

| Language | Heard wrong | Unclear lines of 8 | Too long | Meaning kept | Peak dBTP | LUFS | Label |
|---|---|---|---|---|---|---|---|
| Arabic | 3.4% | 1 | 1 | 72 | -1.5 | -14.8 |  |
| Burmese | Not checked | Not checked | 0 | 60 | -1.5 | -15.0 | Not checked |
| Chinese | 3.5% of characters | 0 | 0 | 69 | -1.5 | -13.4 |  |
| Danish | 26.0% | 3 | 0 | 82 | -1.5 | -14.3 | Often unclear |
| Dutch | 5.6% | 0 | 0 | 83 | -1.5 | -14.6 |  |
| English | 4.2% | 0 | 0 | 97 | -1.5 | -14.2 |  |
| Filipino | 20.7% | 2 | 1 | 77 | -1.5 | -14.9 | Often unclear |
| Finnish | 25.5% | 4 | 0 | 60 | -1.5 | -14.4 | Often unclear |
| French | 5.4% | 1 | 0 | 82 | -1.5 | -13.9 |  |
| German | 6.0% | 0 | 0 | 80 | -1.5 | -14.1 |  |
| Greek | 37.8% | 6 | 1 | 75 | -1.5 | -14.4 | Often unclear |
| Hebrew | Not checked | Not checked | 0 | 57 | -1.5 | -14.3 | Not checked |
| Hindi | 3.5% | 0 | 0 | 77 | -1.5 | -14.5 |  |
| Indonesian | 3.3% | 0 | 0 | 62 | -1.5 | -14.4 |  |
| Italian | 5.8% | 1 | 0 | 78 | -1.5 | -14.1 |  |
| Japanese | 6.5% of characters | 1 | 0 | 80 | -1.5 | -14.8 |  |
| Khmer | Not checked | Not checked | 1 | 63 | -1.5 | -15.2 | Not checked |
| Korean | 2.4% of characters | 0 | 1 | 73 | -1.5 | -15.3 |  |
| Lao | Not checked | Not checked | 2 | 52 | -1.5 | -15.2 | **Hidden** |
| Malay | 8.6% | 0 | 1 | 67 | -1.5 | -14.3 |  |
| Norwegian | Not checked | Not checked | 1 | 82 | -1.5 | -14.2 | Not checked |
| Polish | 8.8% | 1 | 0 | 66 | -1.5 | -14.1 |  |
| Portuguese | 5.2% | 0 | 0 | 84 | -1.5 | -14.0 |  |
| Russian | 3.4% | 0 | 0 | 68 | -1.5 | -14.1 |  |
| Spanish | 5.3% | 0 | 0 | 88 | -1.5 | -13.9 |  |
| Swahili | Not checked | Not checked | 0 | 51 | -1.5 | -13.0 | **Hidden** |
| Swedish | 20.6% | 2 | 0 | 82 | -1.5 | -14.3 | Often unclear |
| Thai | 7.1% of characters | 1 | 0 | 67 | -1.5 | -14.2 |  |
| Turkish | 11.5% | 1 | 0 | 73 | -1.5 | -13.7 |  |
| Vietnamese | 3.0% | 1 | 0 | 66 | -1.5 | -14.8 |  |

- **Heard wrong** is the share of words that differ when Qwen3-ASR transcribes
  the finished speech, or of characters where the language is written without
  spaces, and in Korean. The two can't be compared. It includes the
  transcriber's own mistakes, such as Greek words spelled as they sound. From
  20% a language is labelled **Often unclear** in the app; that limit is our
  choice.
- **Not checked** means Qwen3-ASR doesn't know the language, so Mirli can't
  listen back to it or mark unclear lines.
- **Meaning kept** is how close the text comes to the original when Hy-MT3
  translates it back to English, as chrF from 0 to 100. It finds lines that went
  wrong, and a good translation can still score in the 60s. The same model did
  both directions.
- Lao and Swahili are hidden because their translations failed. Lao came back
  partly in Thai and Vietnamese, with "eight voices" as eight colours. Swahili
  said nine voices.
- No dub clipped, and all passed `scripts/audio-qa.ts`.

### Lines that lean on their neighbors

Mirli translates five lines at a time, with two more on either side, so a short
line keeps the meaning it has there. This was compared with one line at a time,
on 28 lines in four short scripts, into all 27 languages other than English:

| Line | Wrong alone | Wrong with its neighbors |
|---|---|---|
| "Describe a sound, and it makes one." | 14 languages ("it makes someone feel") | 1 (Dutch) |
| "At noon we stopped at the bank.", on a river | 22 languages (a money bank) | 0 |

Meaning kept, over all 28 lines, went from 69 to 67. Most of the lines that
scored lower were right and worded more freely: "a new one" became "a new
ticket". A few were new mistakes. Norwegian poured in flour instead of milk.
In a shorter river script, without a word like "rowed" to go by, the bank was
still a money bank. Short lines are still worth checking by hand.

To run the speech half on your own clip, see `scripts/dub-languages.ts`.

### Videos in other languages

The finished dubs were then used as the originals, with their music:

| From | Detected | Transcript wrong |
|---|---|---|
| Chinese | Yes | 5.2% of characters |
| English | Yes | 2.8% |
| French | Yes | 2.7% |
| German | Yes | 4.5% |
| Italian | Yes | 7.2% |
| Japanese | Yes | 8.1% of characters |
| Korean | Yes | 4.1% of characters |
| Portuguese | Yes | 6.5% |
| Russian | Yes | 3.4% |
| Spanish | Yes | 4.0% |

These are generated voices, which are easier than real ones. Cantonese hasn't
been tried.

### A real person

The only real speech tried is 18 seconds of one person reading, from
[LibriSpeech](https://www.openslr.org/12) (CC BY 4.0). Its 51 words were all
written down right, and all 12 lines in Spanish, French, German and Japanese
were heard back as clear. Two were too long for their place. No video of people
talking has been tried.

### Half an hour

A 30 minute narration, 440 lines, was dubbed into Spanish on an RTX 5080. The
narration is a generated voice, and repeats every three minutes. Mirli was
stopped part way on purpose, and carried on.

| Step | Time |
|---|---|
| Separating speech from music | 6 min |
| Writing down the words | 3 min |
| Timing each word | 11 min |
| Translating | 1 min |
| Speaking and checking | 28 min, with another program using the graphics card for part of it |
| Mixing | Under 1 min |

Every line was spoken, and 3 of the 440 were marked unclear.

## Limits

- Lips are not matched to the dub.
- Mirli doesn't tell speakers apart by itself. You pick who says each line.
- The check compares words. It can't tell you whether a line sounds natural.
- Singing in the background is treated as speech.
- An SRT file can't name a font. If Chinese, Japanese, Thai or Burmese subtitles
  show as boxes, pick a font in your player that has the script.

## How it was chosen

**Translation.** These were run on the same eight lines and scored against a
hand-written Spanish translation with chrF:

| Model | Licence | Download | chrF | Notes |
|---|---|---|---|---|
| [Hy-MT3 1.8B](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) | Apache 2.0 | 1.3 GB | 75.8 | Natural and accurate. Used |
| [Qwen3 1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) | Apache 2.0 | Already in Mirli | 67.0 | Broken Spanish in places |

Hy-MT3 writes Spanish for Spain (*ordenador*, not *computadora*) even when
asked for Latin American Spanish. Giving it the whole script as background
turned commands into infinitives, and made it translate the background too, so
the neighboring lines go in as part of the text and only the wanted ones are
kept. Asking for a shorter version made it invent text, so shortening is left to
you.

**No ffmpeg.** Mirli doesn't ship ffmpeg. The page reads and writes the video
itself with [Mediabunny](https://mediabunny.dev/), and the server only handles
sound and text. That is why export happens in the page.

**Subtitles.** Line lengths and reading speeds follow
[Netflix's timed text guides](https://partnerhelp.netflixstudios.com/hc/en-us/sections/22463232153235-Timed-Text-Style-Guides)
for each language that has one. Speaking rates for the length estimate come from
[Coupé and others, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6984970/);
languages they didn't measure get no estimate.

**Invented limits.** The 30 minute limit, the 2 minute sections, the 8 speakers, the 1.2 times speed-up
and the three reads are our choices, not taken from a source.

To dub from a script, see [Dubbing endpoints](./API-DUBBING.md).
