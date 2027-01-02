# Add pauses and sounds to a line

A performance tag is a word in square brackets inside a line, such as `[pause]`
or `[laugh]`. Mirli acts on the tags on this page and never has them read aloud.

```text
I can't believe it worked. [laugh] You should have seen his face.
Wait. [pause 1.5s] Did you hear that?
```

Tags work in Speech, scripts, audiobooks, the API and agents.

## Add a tag to a line

1. Put the cursor where the sound or the pause goes.
2. Click the **[ ]** button. In a script or an audiobook, it appears when you
   point to the line or edit the paragraph.
3. Pick a pause or a sound. **Not supported** marks the ones the
   line's model can't perform.

You can also type a tag.

## The tags

| Tag | What it does | Works with |
|---|---|---|
| `[pause]` | Half a second of silence | Every model |
| `[pause 1.5s]`, `[pause 300ms]` | Silence of that length, up to 10 seconds | Every model |
| `[short pause]`, `[long pause]` | A quarter of a second, or one second | Every model |
| `[laugh]`, `[chuckle]`, `[sigh]`, `[gasp]`, `[cough]`, `[groan]`, `[sniff]`, `[clear throat]`, `[shush]` | Makes the sound | Chatterbox Turbo |
| `[whisper]` | Nothing yet: it is taken out | No model tested so far |

Other spellings of the same tags work too: `[laughs]`, `[sighs]`, `[whispers]`,
and `<break time="500ms"/>` for a pause.

Emotions such as `[angry]` are not tags, because no model tested performs them
and books use such words in brackets. For a mood, use the model's own
[delivery settings](./VOICE-LAB-DELIVERY.md) where it has them.

A line with pauses is read in parts, so the voice can sound slightly different
after each one. A line of pauses alone is silence. A line can have up to 40 parts and 60 seconds of pauses, and
one read up to 10 minutes of pauses.

## When a model can't perform a tag

Mirli takes the tag out of the line and reads the rest. The app names the tag
under the line, the API lists it in `tags_left_out`, and agents get a note.
Captions never show tags.

In a read of several lines, a line with nothing left is skipped. In a script or
an audiobook, it is a tenth of a second of silence.

Brackets with anything else in them, such as `[sic]` or `[happy]`, stay part of
the text.

## How the models were tested

A model is listed above only if its maker documents the tag and test renders
showed the effect. The sounds were put between two sentences, and the silence
there was compared with the same line without a tag. The takes were measured,
transcribed and viewed as spectrograms. Nobody has judged them by ear.

| Model | Takes | Result |
|---|---|---|
| Chatterbox Turbo | 5 of each sound | The sound was visible in nearly every take, and the tag was never read as a word. The weakest were `[sniff]`, clear in 3 of 5, and `[gasp]` and `[groan]`, in 4 of 5. `[groan]` and `[shush]` can come out as "ugh" and "shh". |
| Chatterbox Turbo, styles | 5 of each | No measurable difference from the plain read |
| VoxCPM2, on cloned voices | 4 of each | `[laughing]`, `[sigh]`, a gasp and a cough left the gap as quiet as before. Directions in round brackets, such as "(whispering)", did not make a whisper. |
| Kokoro, Chatterbox, VibeVoice | None | Their makers document no tags |

In Mirli, Chatterbox Turbo reads only with its built-in voice, in English.

Some models have tags of their own, such as `<giggle>` on Maya1, `<laugh>` on
Supertonic 3 or `[excited]` on Fish Audio. Mirli has not tested them, so the
menu does not offer them, but it sends them to those models as you typed them.
Fish Audio also gets `[pause]` as typed. To have Mirli add the silence, give a
length: `[pause 1s]`.

A [custom endpoint](./ENDPOINTS.md) gets every tag as typed, except pauses,
which Mirli adds itself.

## What's next

- [Control how a line is read](./VOICE-LAB-DELIVERY.md) with a model's settings.
- [Make speech and narration](./GENERATING-SPEECH.md).
- [Speech API](./API-SPEECH.md).
