/**
 * What this server tells a Wyoming client it can do.
 *
 * The shape is `Info` in
 * https://github.com/OHF-Voice/wyoming/blob/main/wyoming/info.py. One entry
 * with a required field missing breaks the whole message for the client, so
 * every entry goes through `artifact`.
 *
 * Home Assistant reads one text-to-speech program and one speech-to-text
 * program (homeassistant/components/wyoming, 2026.12.4), offers each `voices`
 * entry by its `description`, and sends back its `name`. It fails to add a
 * text-to-speech program that has no voices, so an empty one is left out.
 */

import { VERSION } from "../config.js";
import { asrLanguages } from "../models/audiocpp.js";
import { languageParam, listVoices } from "../routes/elevenlabs.js";
import { READY } from "../routes/openai.js";
import type { ModelInfo } from "../schemas.js";
import type { MirliService } from "../service.js";

const MIRLI = { name: "Mirli", url: "https://mirli.app" };

interface Artifact {
  name: string;
  attribution: { name: string; url: string };
  installed: boolean;
  description: string;
  version: string | null;
}

function artifact(name: string, description: string, version: string | null = null): Artifact {
  return { name, attribution: MIRLI, installed: true, description, version };
}

/** A voice's own language, else the ones its models can be set to, else
 *  English: a voice with none cannot be picked. */
function voiceLanguages(language: string | undefined, models: ModelInfo[]): string[] {
  if (language) return [language];
  const all = new Set(models.flatMap((m) => languageParam(m)?.choices ?? []));
  return all.size ? [...all] : ["en"];
}

export interface WyomingInfo {
  asr: unknown[];
  tts: unknown[];
}

export async function wyomingInfo(svc: MirliService): Promise<WyomingInfo> {
  const ready = (await svc.listModels()).filter((m) => READY.has(m.status) && !m.metered);
  const speech = ready.filter((m) => m.task === "tts");
  const byId = new Map(speech.map((m) => [m.id, m]));
  const voices = speech.length ? await listVoices(svc) : [];
  const ttsVoices = voices.flatMap((v) => {
    const models = (v["high_quality_base_model_ids"] as string[]).flatMap((id) => byId.get(id) ?? []);
    // A saved voice whose model is not ready would be read by another one.
    if (!models.length && v.is_owner) return [];
    const label = v.labels["accent"] ? `${v.name} (${v.labels["accent"]})` : v.name;
    return [{ ...artifact(v.voice_id, label), languages: voiceLanguages(v.labels["language"], models.length ? models : speech) }];
  });
  const transcribers = ready.filter((m) => m.task === "asr");
  return {
    asr: transcribers.length
      ? [
          {
            ...artifact("Mirli", "Speech to text", VERSION),
            models: transcribers.map((m) => ({ ...artifact(m.id, m.name), languages: asrLanguages() })),
            supports_transcript_streaming: false,
            // Mirli does not detect the end of speech; the client must.
            requires_external_vad: true,
          },
        ]
      : [],
    tts: ttsVoices.length
      ? [{ ...artifact("Mirli", "Text to speech", VERSION), voices: ttsVoices, supports_synthesize_streaming: true }]
      : [],
  };
}
