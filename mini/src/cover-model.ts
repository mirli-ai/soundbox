// ONNX export and sampler settings from https://huggingface.co/udgamlabs/Chitra-Tiny-ONNX
export const chitraRepo = "udgamlabs/Chitra-Tiny-ONNX";
export const chitraBase = "https://huggingface.co/" + chitraRepo + "/resolve/569cfa961e1b503070b6aeae3ccccdd9587360ec/";
export const chitraFiles = {
  "tokenizer/tokenizer.json": 2424332,
  "onnx/transformer.onnx": 425094468,
  "onnx/text_encoder.onnx": 219558333,
  "onnx/vae_decoder.onnx": 99180368,
  "onnx/safety.onnx": 86924762,
};

export function step(x: Float32Array, v: Float32Array) {
  if (v.length !== x.length * 2) throw new Error("Unexpected cover prediction size");
  for (let i = 0; i < x.length; i++) {
    const negative = v[i + x.length];
    x[i] -= (negative + 7 * (v[i] - negative)) / 50;
  }
}

export function safetyInput(pixels: Float32Array) {
  if (pixels.length !== 3 * 256 * 256 || !pixels.every(Number.isFinite)) throw new Error("Invalid cover image");
  const input = new Float32Array(3 * 224 * 224);
  for (let c = 0; c < 3; c++) for (let y = 0; y < 224; y++) for (let x = 0; x < 224; x++) {
    const src = (c * 256 + Math.floor((y + 0.5) * 256 / 224)) * 256 + Math.floor((x + 0.5) * 256 / 224);
    input[(c * 224 + y) * 224 + x] = Math.max(-1, Math.min(1, pixels[src]));
  }
  return input;
}

export function toRgb(pixels: Float32Array) {
  const output = new Uint8ClampedArray(256 * 256 * 4);
  for (let i = 0; i < 65536; i++) {
    for (let c = 0; c < 3; c++) output[i * 4 + c] = (pixels[c * 65536 + i] + 1) * 127.5;
    output[i * 4 + 3] = 255;
  }
  return output;
}
