import { toast } from "sonner";
import type { ImageStatus, Sound } from "@/lib/api";
import { chitraFiles, chitraRepo } from "./cover-model";
import { confirmModel } from "./model-consent";

const cover = {
  id: "chitra-tiny", name: "Chitra Tiny", family: "chitra", task: "image" as const, hf_repo: chitraRepo,
  browser_bytes: Object.values(chitraFiles).reduce((a, b) => a + b, 0),
  license: { name: "Apache 2.0", commercial: "yes" as const,
    note: "Experimental 256 × 256 cover art. First use loads 833 MB including the image check. The decoder uses the MIT license. Your prompt stays in this browser." },
};
let drawing = false;

export function imageStatus(ready: boolean): ImageStatus {
  return {
    ready, mode: ready ? "managed" : "off", running: drawing, auto_artwork: false,
    detail: ready ? null : "Cover generation requires WebGPU.",
    engine: { installed: ready, backend: "WebGPU", version: null },
    external: { kind: "openai", base_url: "", model: "", api_key_set: false },
    model: null, catalog: [], detected: [],
  };
}

export async function drawCover(sound: Sound) {
  if (drawing) throw new Error("Another cover is being drawn.");
  await confirmModel(cover);
  if (drawing) throw new Error("Another cover is being drawn.");
  const worker = new Worker(new URL("./cover-worker.ts", import.meta.url), { type: "module" });
  drawing = true;
  const controller = new AbortController();
  const notify = (message: string) => toast.loading(message, {
    id: "cover", action: { label: "Cancel", onClick: () => controller.abort() },
  });
  try {
    notify("Loading Chitra Tiny…");
    const pixels = await new Promise<Uint8ClampedArray<ArrayBuffer>>((resolve, reject) => {
      controller.signal.onabort = () => reject(controller.signal.reason);
      worker.onerror = e => reject(new Error(e.message || "Cover worker failed"));
      worker.onmessage = ({ data }) => {
        if (data.error) reject(new Error(data.error));
        else if (data.pixels) resolve(data.pixels);
        else notify(data.progress ? "Drawing cover · " + data.progress + "/50" :
          data.stage === "safety" ? "Checking cover…" : "Loading " + data.stage.replaceAll("_", " ") + "…");
      };
      const subject = (sound.prompt.trim() || sound.name).slice(0, 320);
      worker.postMessage("Abstract illustrated album cover, vibrant colors, geometric forms, no people or text. " + subject);
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not save this cover");
    ctx.putImageData(new ImageData(pixels, 256, 256), 0, 0);
    return canvas.toDataURL("image/webp", 0.9);
  } finally {
    drawing = false;
    worker.terminate();
    toast.dismiss("cover");
  }
}
