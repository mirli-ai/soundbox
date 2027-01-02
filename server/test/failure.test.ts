import { describe, expect, it } from "vitest";

import { buildFailure, classify } from "../src/failure.js";

describe("classify", () => {
  it.each([
    ["ggml_backend_cuda_buffer_type_alloc_buffer: allocating 2048 MB on device 0: cudaMalloc failed: out of memory", "gpu_oom"],
    ["vk::Device::allocateMemory: ErrorOutOfDeviceMemory", "gpu_oom"],
    // What a full card looks like through the model server: the reply, then its log.
    ["audio.cpp could not run this request (HTTP 500): failed to allocate VibeVoice decoder prefill graph\n\nRunning on the GPU (cuda).", "gpu_oom"],
    ["audio.cpp could not run this request (HTTP 500): failed to allocate graph\n\nRunning on the GPU (vulkan).", "gpu_oom"],
    ["audio.cpp could not run this request (HTTP 500): Mimi conv1d graph allocation failed\n\nRunning on the processor.\nggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer of size 9", "host_memory"],
    ["ggml_aligned_malloc: insufficient memory (attempted to allocate 9000.00 MB)", "host_memory"],
    ["audio.cpp exited with signal SIGKILL while it was working (socket hang up).", "host_memory"],
    ["audio.cpp exited with code 3221226505 while it was working (read ECONNRESET).", "no_audio"],
    ["audio.cpp exited with code 1.\n\nCPU buffer size = 12 MiB\ncudaMalloc failed: out of memory", "gpu_oom"],
    ["audio.cpp exited with code 1.\n\nggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer of size 900", "host_memory"],
    ["failed to allocate graph\n\nRunning on the GPU (cuda).\nCPU buffer size = 12 MiB", "gpu_oom"],
    ["audio.cpp exited with signal SIGKILL.\n\nloading", "host_memory"],
    ["audio.cpp stopped answering while it was working (fetch failed).", "no_audio"],
    ["std::bad_alloc", "host_memory"],
    ["Error: spawn ENOMEM", "host_memory"],
    ["[WinError 1455] The paging file is too small for this operation to complete", "paging_file"],
    ["Stable Audio Open Small's weights are not downloaded yet.", "model_not_installed"],
    ["Download the weights first.", "model_not_installed"],
    ["audiocpp_cli disappeared mid-generation.", "runtime_missing"],
    ["Could not run audio.cpp: Error: spawn C:\\x\\audiocpp_cli.exe ENOENT", "runtime_missing"],
    ["Download of https://huggingface.co/x/y stalled — no data for 60s. Check your network and try again.", "download_stalled"],
    ["Download of https://huggingface.co/x/y ended early: got 100 of 200 bytes.", "download_truncated"],
    ["Download of https://x is 100 bytes, expected 200. The file upstream may have changed, or the transfer was cut short.", "download_truncated"],
    ["ENOSPC: no space left on device, write", "disk_full"],
    ["X is a gated model. Accept the licence at https://huggingface.co/x/y with your Hugging Face account", "hf_gated"],
    ["Could not reach huggingface.co. Check your network.\n\n(TypeError: fetch failed)", "hf_unreachable"],
    ["Could not reach mirror.test (ENOTFOUND), used by the download mirror. Check the address in HF_ENDPOINT.", "hf_unreachable"],
    ["The download mirror at https://mirror.test answered HTTP 403 for a/b.gguf.", "hf_gated"],
    ["audio.cpp did not finish within 600s.", "timeout"],
    ["audio.cpp finished but wrote no audio.\n\n<tail>", "no_audio"],
    ["gguf_init_from_file: invalid magic characters", "model_file_corrupt"],
    ["CUDA error: cudaErrorInsufficientDriver", "backend_mismatch"],
    ["Windows Smart App Control blocked audiocpp_cli.exe.\n\nCould not run audio.cpp: Error: spawn UNKNOWN", "app_control_blocked"],
    ["audio.cpp v0.9.7 downloaded but did not start on this machine (A Windows app control policy blocked a library audiocpp_cli.exe needs). Nothing was installed.", "app_control_blocked"],
    ["audio.cpp v0.9.7 downloaded but did not start on this machine (audiocpp_cli.exe --version exited with code 3221225781). Nothing was installed.", "runtime_missing"],
  ])("%s → %s", (text, topic) => {
    expect(classify(text)).toBe(topic);
  });

  it("keeps GPU and host memory apart", () => {
    expect(classify("std::bad_alloc")).not.toBe("gpu_oom");
    expect(classify("CUDA out of memory")).toBe("gpu_oom");
  });

  it("does not read any 1455 as the paging file", () => {
    expect(classify("wrote 1455 bytes then failed")).toBeNull();
  });

  it("does not read \"installed\" as a stalled download", () => {
    expect(classify("Kokoro isn't installed.")).toBe("model_not_installed");
    expect(classify("Nothing was installed.")).toBeNull();
  });

  it("returns null for the unknown", () => {
    expect(classify("")).toBeNull();
    expect(classify("The trim's end must be after its start.")).toBeNull();
    expect(classify(undefined)).toBeNull();
  });

  it("ignores terminal colour codes", () => {
    expect(classify("\x1b[31mcudaMalloc failed: out of memory\x1b[0m")).toBe("gpu_oom");
  });
});

describe("buildFailure", () => {
  it("carries a title, a hint, at most two fixes and the raw text", () => {
    const f = buildFailure(new Error("cudaMalloc failed: out of memory on device"), { stage: "generating" });
    expect(f.topic).toBe("gpu_oom");
    expect(f.title).toMatch(/GPU ran out of memory/);
    expect(f.hint).toMatch(/not system RAM/);
    expect(f.fixes.length).toBeLessThanOrEqual(2);
    expect(f.fixes[0]?.to).toBe("/models");
    expect(f.stage).toBe("generating");
    expect(f.detail).toContain("cudaMalloc");
    expect(f.terminal).toBe(false);
  });

  it("does not call a working runtime missing when an update won't start", () => {
    const f = buildFailure(
      "audio.cpp v0.9.10 downloaded but did not start on this machine (audiocpp_cli.exe --version exited with code 3). Mirli keeps using v0.9.7.",
    );
    expect(f.topic).toBe("runtime_outdated");
    expect(f.title).toBe("The audio.cpp update did not start");
  });

  it("names a missing engine rather than missing weights", () => {
    for (const text of ["The artwork engine isn't installed yet.", "The artwork engine (sd-server) isn't installed. Install it from Settings", "The prompt-assistant engine isn't installed."]) {
      expect(buildFailure(text).title).toBe("The engine for this isn't installed");
    }
  });

  it("gives rules that share a topic their own cards", () => {
    expect(buildFailure("X is a gated model. Accept the licence at https://huggingface.co/x/y").title).toBe("Hugging Face refused the download");
    expect(buildFailure("The download mirror at https://mirror.test answered HTTP 403 for a/b.gguf.").title).toBe("The download mirror refused the file");
  });

  it("still describes an unclassified error", () => {
    const f = buildFailure(new Error("Something odd\nsecond line"));
    expect(f.topic).toBeNull();
    expect(f.title).toBe("Something odd");
    expect(f.hint).toBeNull();
    expect(f.fixes).toEqual([]);
    expect(f.detail).toBe("Something odd\nsecond line");
  });

  it("never produces an empty title", () => {
    expect(buildFailure(new Error("")).title).not.toBe("");
    expect(buildFailure(null).title).not.toBe("");
  });

  it("marks what a plain retry cannot fix", () => {
    expect(buildFailure("ENOSPC: no space left on device").terminal).toBe(true);
    expect(buildFailure("Download stalled — no data for 60s").terminal).toBe(false);
  });
});
