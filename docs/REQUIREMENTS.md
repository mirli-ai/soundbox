# System requirements

The memory of your graphics card (video memory, or VRAM) decides how fast Mirli is and which models fit.

Every model also runs without a graphics card. It is slower: a sound that takes seconds on a graphics card takes
minutes on the processor. A card with 4 GB of video memory fits Stable Audio 3.0 SFX, Stable Audio 3.0 Small
Music, Kokoro 82M, Chatterbox Turbo and HTDemucs 6-stem.

## Operating systems

| System | Supported versions | Notes |
|---|---|---|
| Windows | Windows 10 and 11, 64-bit | |
| macOS | Apple silicon (M1 and later), and Intel Macs | Not yet confirmed with the main models on a Mac |
| Linux | 64-bit, glibc 2.35 or later: Ubuntu 22.04, Debian 12, Fedora 36 and later | The AppImage needs FUSE 2. There is no ARM build. |

## Graphics cards

| Graphics | What Mirli uses |
|---|---|
| NVIDIA | The graphics card, through CUDA. The fastest option. |
| Apple silicon | The Mac's graphics, through Metal. |
| AMD or Intel | The processor. Developers can try the graphics card through the [Vulkan backend](./AUDIOCPP-BINARY.md#choose-a-backend). |
| None | The processor. |

## Memory and download size by model

Video memory is the estimate the **Models** page shows. Without a graphics card, the model is held in system memory
(RAM) instead, so you need that much free RAM on top of what your other programs use. Downloads are approximate,
and each one stays on disk until you delete the model.

| Kind | Model | Video memory | Download, approximate |
|---|---|---|---|
| Sound effects | Stable Audio 3.0 SFX | 2.4 GB | 1.6 GB |
| Sound effects | MiDashengLM-Gen | 3.4 GB | 3.1 GB |
| Sound effects | ControlFoley Large | 15.6 GB | 11.7 GB |
| Music | Stable Audio 3.0 Small Music | 2.4 GB | 1.6 GB |
| Music | ACE-Step 1.5 Turbo | 7.1 GB | 5.8 GB |
| Music | MiniMax Music 3 | 9.8 GB | 7.9 GB |
| Music | ACE-Step 1.5 XL Turbo | 13.7 GB | 10.0 GB |
| Speech | Kokoro 82M | 1.7 GB | 181 MB |
| Speech | Chatterbox Turbo | 2.1 GB | 667 MB |
| Speech | Qwen3 TTS 1.7B Base | 3.2 GB | 2.5 GB |
| Speech | VibeVoice 1.5B | 4.8 GB | 3.0 GB |
| Stem separation | HTDemucs 6-stem | 1000 MB | 41 MB |

The other models in the catalogue need from 400 MB to 35.1 GB of video memory. The **Models** page shows each one's
estimate, and its **Fits my GPU** filter hides those that do not fit an NVIDIA card.

If a model runs out of memory, see [The GPU ran out of memory](./TROUBLESHOOTING.md#the-gpu-ran-out-of-memory).
