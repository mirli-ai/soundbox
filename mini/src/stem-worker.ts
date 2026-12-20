import { separate, splitStereo } from "mirli.js/audio";

self.onmessage = async ({ data }) => {
  try {
    const report = (progress: number) => self.postMessage({ progress });
    const parts = data.selection === "stereo"
      ? splitStereo(data.left, data.right, report)
      : await separate(data, data.selection, report);
    self.postMessage({ parts }, { transfer: Object.values(parts).map(samples => samples.buffer) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
