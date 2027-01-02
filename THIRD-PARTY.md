# Third-party code in the app bundle

Code under a licence that asks for more than the usual notice. Models are in
[MODEL-WEIGHTS.md](MODEL-WEIGHTS.md), and bundled media in [ASSETS.md](ASSETS.md).

| Package | Used for | Licence | Source |
|---|---|---|---|
| `mediabunny` | Reading and writing video files for dubbing | MPL-2.0 | <https://github.com/Vanilagy/mediabunny> |
| `@mediabunny/aac-encoder` | AAC sound in dubbed videos | MPL-2.0. It contains a WebAssembly build of FFmpeg's AAC encoder, under LGPL-2.1-or-later | <https://github.com/Vanilagy/mediabunny>, <https://ffmpeg.org/> |

Both are used unmodified, as published on npm. Their licence texts are in
`node_modules/mediabunny/LICENSE` and `node_modules/@mediabunny/aac-encoder/licenses/`.
