import { env, InferenceSession, Tensor } from "onnxruntime-web/webgpu";
import { Tokenizer } from "@huggingface/tokenizers";
import { chitraBase, chitraFiles, toRgb, safetyInput, step } from "./cover-model";

// Keep only one graph resident. The encoder and safety classifier use quantized CPU kernels.
env.wasm.numThreads = 1;
async function file(path: keyof typeof chitraFiles) {
  const url = chitraBase + path;
  const cache = await globalThis.caches?.open("mirli-cover-v1").catch(() => undefined);
  const hit = await cache?.match(url);
  const response = hit ?? await fetch(url);
  if (!response.ok) throw new Error("Could not load " + path);
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== chitraFiles[path]) throw new Error("Incomplete " + path);
  if (!hit && cache) await cache.put(url, new Response(bytes)).catch(() => undefined);
  return bytes;
}

async function graph<T>(name: "text_encoder" | "transformer" | "vae_decoder" | "safety",
  run: (session: InferenceSession) => Promise<T>) {
  self.postMessage({ stage: name });
  const bytes = await file(`onnx/${name}.onnx`);
  const session = await InferenceSession.create(new Uint8Array(bytes), {
    executionProviders: name === "transformer" || name === "vae_decoder" ? ["webgpu", "wasm"] : ["wasm"],
  });
  try { return await run(session); } finally { await session.release(); }
}

async function draw(prompt: string) {
  const tokenizer = new Tokenizer(JSON.parse(new TextDecoder().decode(await file("tokenizer/tokenizer.json"))),
    { eos_token: "</s>", pad_token: "<pad>" });
  const ids = new BigInt64Array(154);
  const mask = new Uint8Array(154);
  for (const [i, text] of [prompt, ""].entries()) {
    const tokens = tokenizer.encode(text, { add_special_tokens: false }).ids.slice(0, 76);
    tokens.push(1);
    ids.set(tokens.map(BigInt), i * 77);
    mask.fill(1, i * 77, i * 77 + tokens.length);
  }
  const txt = await graph("text_encoder", async session => {
    const result = await session.run({
      input_ids: new Tensor("int64", ids, [2, 77]),
      attention_mask: new Tensor("int64", BigInt64Array.from(mask, BigInt), [2, 77]),
    });
    return result.last_hidden_state;
  });
  const txt_mask = new Tensor("bool", mask, [2, 77]);
  const x = Float32Array.from({ length: 4096 }, () =>
    Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()));
  await graph("transformer", async session => {
    const batch = new Float32Array(8192);
    for (let i = 0; i < 50; i++) {
      batch.set(x);
      batch.set(x, x.length);
      const t = 1 - i / 50;
      const { v } = await session.run({
        x: new Tensor("float32", batch, [2, 4, 32, 32]), t: new Tensor("float32", [t, t], [2]), txt, txt_mask,
      });
      step(x, v.data as Float32Array);
      self.postMessage({ stage: "drawing", progress: i + 1 });
    }
  });
  const pixels = await graph("vae_decoder", async session => {
    const { image } = await session.run({ latent: new Tensor("float32", x.map(v => v / 0.18215), [1, 4, 32, 32]) });
    return image.data as Float32Array;
  });
  await graph("safety", async session => {
    const { logits } = await session.run({ pixel_values: new Tensor("float32", safetyInput(pixels), [1, 3, 224, 224]) });
    const [normal, unsafe] = logits.data as Float32Array;
    if (!(normal > unsafe)) throw new Error("Cover withheld by the image safety check.");
  });
  return toRgb(pixels);
}

self.onmessage = async ({ data }: MessageEvent<string>) => {
  try { self.postMessage({ pixels: await draw(data) }); }
  catch (error) { self.postMessage({ error: String(error) }); }
};
