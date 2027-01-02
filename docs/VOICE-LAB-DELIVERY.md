# Control how a line is read

![The studio's Script panel with the Delivery box open, saying this model takes no delivery settings](../site/public/docs/making/docs-making-delivery.webp)

## Before you begin

- Have a script in the studio with its lines cast to voices. See
  [Turn a script into a scene](./STUDIO-SCRIPT.md).
- Check which settings your voice's model offers, in
  [What each model offers](#what-each-model-offers). Many models offer none.

## Set the delivery for the whole script

1. Open the script in the studio.
2. In the **Script** panel, click **Delivery**. A box opens, titled with the
   model the lines are read through.
3. Under **Delivery**, change the settings.
4. To hear the change on a line that is already read, click **Read this line
   again** on that line.

## Set the delivery for one line

1. In the **Script** panel, point to the line. A sliders icon appears on it.
2. Click the sliders icon. A box opens for this line only.
3. Change the settings you want this line to read differently. Settings you do
   not change follow the script's delivery.
4. Click **Read this line again**.

To return a setting to the script's value, click its reset icon.

## What each model offers

| Model | Delivery settings |
| --- | --- |
| Chatterbox | **exaggeration**, 0 to 2, default 0.5. Higher is more expressive. |
| NeuTTS 2E | **emotion**: angry, disgusted, sad, happy, fearful, neutral or surprised. |
| Qwen3 TTS 1.7B CustomVoice and VoiceDesign | **instruct**: a written direction, such as "whispering, tense". The Base versions ignore it. |
| OmniVoice | **speed**, 0.5 to 2, and **instruct**. |
| IndexTTS2 and IndexTTS2.5 | **emotion_text** and related settings that set the emotion from a description. |
| Supertonic 3 and Inflect Micro v2 | **speaking_rate**, 0.5 to 2. |
| Kokoro, VibeVoice, Fish Audio, Higgs Audio | None. The box says the model takes no delivery settings: the words, the punctuation and the voice are its only controls. |

Chatterbox's authors suggest an **exaggeration** of about 0.7 or more for
dramatic speech. Higher values also speed the read up.

## Write directions in square brackets

A direction in round brackets is read aloud by most models: "(whispering) Run!"
can make the voice say the word "whispering". Use the settings on this page, or
a [performance tag](./PERFORMANCE-TAGS.md) such as `[pause]` or `[whisper]` in
the line. Mirli takes out a tag the model can't perform.

To get an angrier read from a clone on a model with no delivery settings, clone
from an angrier recording; see [Record a good sample](./VOICE-LAB-SAMPLE.md).

## What's next

- [Make speech and narration](./GENERATING-SPEECH.md) for single lines.
- [Clone a voice](./VOICE-LAB-CLONE.md) on a model with the settings you need.
- Arrange the read lines in the [studio](./STUDIO.md).
