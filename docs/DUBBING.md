# Dub a video

Mirli can turn a short English video into Spanish, in the speaker's own voice,
on your own machine. You can correct every line before and after it is spoken.

This is a first version. It takes one speaker, English to Spanish as spoken in
Spain, in MP4 or MOV videos up to 2 minutes long.

## Before you start

Open **Tools**, then **Video Dubbing**. Under **Needed for dubbing**, choose
**Install**. Mirli downloads what is missing, about 6.8 GB in all:

| Model | Does | Download | Licence |
|---|---|---|---|
| Mel-Band RoFormer | Splits speech from music | 252 MB | MIT, from the repository's metadata only |
| Qwen3-ASR 0.6B | Writes down the words | 1.2 GB | Apache 2.0 |
| Qwen3 Forced Aligner 0.6B | Times each word | 1.1 GB | Apache 2.0 |
| Hy-MT3 1.8B | Translates | 1.3 GB | Apache 2.0 |
| VoxCPM2 | Speaks the Spanish | 3.0 GB | Apache 2.0 |

It also installs the audio.cpp and llama.cpp engines if you don't have them. If
you already have another separation or transcription model, Mirli uses that.
Check its licence first: HTDemucs, for one, is for non-commercial use.

## Dub it

1. Choose **Add a video**. Mirli writes down the words and translates them.
2. Read the **English** side. Names are the usual mistake. After your
   corrections, choose **Translate**; only the lines you changed are redone.
3. Change any **Spanish** line you would say differently.
4. Pick a voice. For the speaker's own, turn on **I have permission to use this
   voice**; see [Consent](./VOICE-LAB-CONSENT.md). Or pick a voice you cloned.
5. Choose **Speak**. Mirli listens back to each line and reads unclear ones
   again, up to three times.
6. Switch between **Original** and **Spanish** as the video plays. To hear a
   line, use its play button; to get a different read, use its redo button.
7. Choose **Export MP4**. **Subtitles** saves the Spanish as an SRT file.

The MP4 has your picture exactly as it was, Spanish as the first sound track
and the original sound as the second.

## What the marks on a line mean

| Mark | Meaning | Fix |
|---|---|---|
| **Changed** | The words or the voice changed after it was spoken | Speak it again |
| **Unclear** | The listen-back check heard something else | Redo it, or reword the line |
| **Too long** | It runs past the next line's start even 1.2 times faster | Shorten the Spanish |

## Limits

- Lips are not matched to the Spanish.
- With two speakers, both get the same voice.
- The check compares words. It can't tell you whether a line sounds natural.
- Singing in the background is treated as speech.

## How it was chosen

**Translation.** These were run on the eight lines of Mirli's own tour film and
scored against a hand-written translation with chrF, from 0 to 100. Eight lines
is a small test.

| Model | Licence | Download | chrF | Notes |
|---|---|---|---|---|
| [Hy-MT3 1.8B](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) | Apache 2.0 | 1.3 GB | 75.8 | Natural and accurate. Used |
| [Qwen3 1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) | Apache 2.0 | Already in Mirli | 67.0 | Broken Spanish in places |

Hy-MT3 writes Spanish for Spain (*ordenador*, not *computadora*) even when
asked for Latin American Spanish. Giving it the whole script as background
turned commands into infinitives, and asking for a shorter version made it
invent text, so Mirli sends one line at a time and leaves shortening to you.

**No ffmpeg.** Mirli doesn't ship ffmpeg. The page reads and writes the video
itself with [Mediabunny](https://mediabunny.dev/), and the server only handles
sound and text. That is why export happens in the page.

**Invented limits.** The 2 minute limit, the 1.2 times speed-up and the three
reads are our choices, not taken from a source.

To dub from a script, see [Dubbing endpoints](./API-DUBBING.md).
