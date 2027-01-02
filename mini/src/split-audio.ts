import type { StemSelection } from "../../app/src/lib/api";

export async function splitAudio(url: string, selection: StemSelection | "stereo", signal: AbortSignal, progress: (n: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Could not read the audio");
  const context = new OfflineAudioContext(2, 1, 44100);
  const decoded = await context.decodeAudioData(await response.arrayBuffer());
  if (selection === "stereo" && decoded.numberOfChannels !== 2) throw new Error("Choose a stereo track with two channels");
  if (decoded.duration > 600) throw new Error("Choose a track under 10 minutes");
  const left = decoded.getChannelData(0).slice();
  const right = decoded.getChannelData(decoded.numberOfChannels > 1 ? 1 : 0).slice();
  signal.throwIfAborted();
  // Terminate the worker on every exit, including cancellation during inference.
  const worker = new Worker(new URL("./stem-worker.ts", import.meta.url), { type: "module" });
  return new Promise<Record<string, Float32Array>>((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    worker.onerror = e => reject(new Error(e.message || "Stem worker failed"));
    worker.onmessage = ({ data }) => {
      if (data.error) reject(new Error(data.error));
      else if (data.parts) resolve(data.parts);
      else progress(data.progress);
    };
    worker.postMessage({ left, right, selection }, [left.buffer, right.buffer]);
  }).finally(() => worker.terminate());
}
