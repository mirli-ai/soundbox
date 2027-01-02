# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project aims
to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Removed

- Mirli Synth FX is no longer offered in Mirli Web.

### Changed

- Every page in the app has the same size of title. A book in **Listen** shows its name in the breadcrumb, the Console's example text can be read, and the copy button no longer covers the command on a phone.
- **Show file** says so when the computer Mirli runs on has no file manager.
- A video exported from the studio is saved in Mirli's `exports/videos` folder, with its location and **Show file** in the studio. On another computer, or with Mirli in Docker, it still downloads.
- The studio timeline's tools fit any width, phones included: those without room are under **More tools**. Clip names no longer sit under the fade handle.
- Searching the website's sound effects matches each word, so "door slam" finds door slams, and it covers the titles and prompts of the whole sound library.
- Search results for the translated home pages show a short title in full, and the download page's title says it's free, in every language.
- In Mirli Web, the button says **Load model** and its download size until the model is in the browser, then **Generate** or **Create**.
- The download page says how to get past the Windows warning about the unsigned installer, and no longer says the installer files are named Soundbox.
- The website loads faster on a phone. Each page downloads its own code and fonts, not the whole site's.
- The download button and the Windows or macOS install steps are on the first screen of the download page, which now lists Linux too.
- **The desktop app asks before it updates.** A small notice says when a new version is out, and **Update** opens its release notes with a **Download and restart** button. Earlier versions installed it at launch without asking. To keep that, turn on **Settings > Updates & telemetry > Install updates automatically**.
- Reading and writing WAV files is hundreds of times faster, so mastering, exports, mixes, loops and repairs of long sounds finish much sooner. The audio is unchanged.
- Added flag-controlled Google AdSense placements to sound effect collections, featured effects and the empty stereo splitter.
- Mirli Web's stereo splitter now supports drag and drop and explains the center and side tracks before splitting.

- Removed the breadcrumb row from public website pages.

- Moved Mirli Web breadcrumbs into page content and removed the Library shortcut from site and web app navigation.

### Added

- **One pronunciation dictionary.** Say how a name or word is read under **Settings > Sound & files > Pronunciation**, and Speech, the studio, audiobooks, the API and MCP all use it. Calls do not yet. Rules you added for **All books** are in it already, and a book's own rules still come first. `POST /api/speak` takes `use_dictionary: false` to leave it out.
- **Home Assistant.** Use your voices and local speech recognition in Home Assistant, over the Wyoming protocol. Off by default: turn on **Wyoming server** under **Settings** > **Home Assistant**. It answers this computer only until you allow other devices, and the protocol has no password. See [Use Mirli with Home Assistant](docs/HOME-ASSISTANT.md).
- **Word timings for speech.** Send `word_timings: true` with a read, over the API or MCP, to learn when each word is said. ElevenLabs' `with-timestamps` works too. Needs the new **Qwen3 Forced Aligner** model (1.1 GB, Apache 2.0). See [Word timings](docs/API-SPEECH.md#word-timings).
- **Speak text while it is being written.** `GET /api/speak/socket` is a WebSocket that takes text a few words at a time, reads each sentence as soon as it is complete, and stops when you cancel. See [Stream text into speech](docs/API-SPEECH.md#stream-text-into-speech).
- Apps that use ElevenLabs' `stream-input` WebSocket, including the Python SDK's `convert_realtime`, can use Mirli. See [ElevenLabs-compatible endpoints](docs/API-ELEVENLABS.md#stream-text-into-speech).
- Fit a sound effect to a moment: mark a region in the studio and turn on **Fit to marked region** in the **Prompt** panel's **SFX** tab. Each variation is exactly as long as the region, and the first one lands on it.
- `fit: "start"` in `POST /api/generate` and `mirli.generate`: a sound of exactly the length you ask for, beginning on its first sound.
- An empty studio timeline offers **Add a sound** and **Add a video**.
- A new marker's name is ready to type. Adding one where there already is one renames it instead.
- Describe a sound effect in the studio: the **Prompt** panel has **Music** and **SFX**, each with its own form and models.
- Mark every cut in a studio video: **Find cuts** in the **Video** panel shows the first frame of each shot, with a sensitivity slider, and adds a marker to the ones you keep. **Find a tempo** on the **Markers** row lists the tempos whose beats come closest to your markers, in frames. Agents can pass `at_cuts` to `mirli.add_markers`.
- **The app in Simplified Chinese.** It follows your system's language, or pick one under **Settings → Interface → Language**. Navigation, first-run setup, Settings, Models, the Library and a sound's own page are translated; the remaining pages still show in English.
- **Pauses, laughs and sighs in a line.** Write `[pause 1s]` or `[laugh]` in Speech, a script, an audiobook or the API, or pick one from the **[ ]** menu. Pauses work with every model and the sounds with Chatterbox Turbo. A tag the model can't perform is left out, never read aloud. See [Add pauses and sounds to a line](docs/PERFORMANCE-TAGS.md).
- **Describe a voice.** Write what a voice sounds like, hear three takes and save one as a voice you can use anywhere. Works with VoxCPM2, Qwen3 TTS VoiceDesign and the Irodori VoiceDesign models. Also `POST /api/voices/design` and `mirli.design_voice`.
- Apps written for ElevenLabs can use Mirli by changing their base URL to `http://127.0.0.1:17494/elevenlabs`. Text to speech (whole or streamed), sound effects, speech to text, voices and models are covered, with the access token as `xi-api-key`. See [ElevenLabs-compatible endpoints](docs/API-ELEVENLABS.md).
- **Master a song or a studio mix.** **Master…** in a sound's menu, and **Export** in the studio, offer three characters (Warm, Balanced, Bright) at three loudness levels. The master is a new sound that lists its integrated loudness, true peak (never above -1 dBTP) and loudness range, and it plays against the original at matched loudness. Also `POST /api/sounds/<SOUND_ID>/master` and `mirli.master`.
- Lower music under speech in the studio: the microphone on a track turns it down while a voice is heard on another, shows the level as a line on the track, and has settings for how far, how long to hold through pauses and what to ignore. Exports match. Also `duck` and `speech` on tracks, over HTTP and in `mirli.mix_track`.
- Voices have tags and attributes (gender, age, accent, language and use case). Filter by them in the Voice Lab, every voice picker and `mirli.list_voices`.
- **Clean up speech.** Take background noise, mains hum and room echo out of a recording, from **Clean up speech…** in a sound's menu. The result is a new sound, ready to make a voice from. Also `POST /api/sounds/<SOUND_ID>/clean` and `mirli.clean_speech`.
- Search the Kokoro voices on the website by name, language, accent or gender, and filter the list. A filtered list has its own link.
- The website has pages for describing a voice and for seamless loops, each with real takes to play, in all 13 languages.
- The website has pages for mastering a song and mixing its stems. Switch masters while the song plays, or turn the vocals down.
- The website has a page for exporting sounds to Godot, Unity, Unreal, the web and mobile, with packs to download. The speech API page shows how to point an app written for ElevenLabs at Mirli.
- Fit music to a scene: mark a region in the studio and turn on **Fit to marked region** in the **Prompt** panel. The music starts at the region's start and its ending lands on the region's end. Close to a model's longest length it can end a few seconds early. Also `fit: "end"` in the API and `mirli.generate`.
- Studio stories export captions of their spoken lines as SRT or VTT, with speaker names on or off. `mirli.export_story` takes `captions` too.
- Export a studio story as stems: a zip with a full-length WAV for each track and the mix they add up to. Also `stems` in `POST /api/stories/<STORY_ID>/export` and `mirli.export_story`.
- Replacing a story's video keeps its original sound's track, volume, mute and devices.
- Download models where huggingface.co is blocked: set **Download mirror** in Settings, or `HF_ENDPOINT`. Files from a mirror are checked against checksums that ship with Mirli, and your Hugging Face token is never sent to one.
- The create panel, the assistant chat, Voice Lab, Agents, audiobooks, Listen, Calls, the Console and the Studio's script, MIDI, timeline, effects, history and video panels are in Simplified Chinese too. **Settings > Interface** says when a language is only partly translated.
- The app is in Spanish, German and Brazilian Portuguese as well, under **Settings > Interface > Language**. Parts of the Studio still show in English.
- Pasted Chinese scripts split at 。！？, keep to the length limit, and give lines like 小红：你好。 to their speaker.
- Mix a split track's stems on its own page: volume, mute and solo for each stem as it plays, **Save this mix**, and **Download stems** as a zip. **Open stems in Studio** carries the balance across. New stems keep the level they had in the track instead of each being evened to the same loudness.
- Repair a clipped or clicky sound without generating it again. The Library shows **Repair** next to the quality label, and it is available as the `declip`, `declick` and `repair` edits and the `mirli.repair_sound` MCP tool.
- **Numbers are read the way you would say them.** English prices, dates, times, years, phone numbers, fractions and units are written as words before a speech model reads them: in Speech, the studio, audiobooks, the API and MCP. **Settings > Sound & files > Numbers in speech** has Auto, On and Off. Also `read_numbers` in the API and `apply_text_normalization` on the ElevenLabs-compatible routes.
- **Score a video in the studio.** Drop a video on the timeline to see its frames above the lanes and watch it in a **Video** panel that follows the playhead and opens in its own window. Its original sound gets its own track. Name moments with markers that clips snap to, and export the whole video without re-encoding the picture, or only a marked region. Agents can do the same with `mirli.attach_video`, `mirli.get_video_frames`, `mirli.add_markers`, `mirli.remove_marker` and `mirli.export_video`. See [Score a video](docs/STUDIO-VIDEO.md).
- Export sounds with a preset for Godot, Unity, Unreal, web or mobile, or save your own. Many sounds go to one folder with a JSON manifest. Downloads can also be OGG Vorbis or Opus. Available in the library, over HTTP and over MCP.
- **Three new tours under What's new.** Score a video in the studio, describe a voice, and work on many sounds at once. The quality-check tour now mentions **Repair**.

- Restored the Star on GitHub link in the website header on desktop and mobile.

- Make seamless loops: a **Loop** setting for sound effects, `loop` in the API and `mirli.generate`, and loop points you can set from a waveform selection. Loops repeat in the player and in studio clips, and their WAV files carry the points for game engines.

- **Variation sets for games.** **Make variations…** in a sound's menu makes up to 16 copies with small random changes of pitch, volume and tone, without a model. Group them or your own sounds in **Library > Sets**, hear them as a game would play them, and export the set with a random-playback file for Godot, Unity or Unreal. Also over HTTP, and as `mirli.make_variants`, `mirli.list_variation_sets` and `mirli.save_variation_set`. See [Vary a sound for a game](docs/VARIATION-SETS.md).
- **Select** in the library ticks several sounds to export or group at once.

- Mirli Web offers optional Google Analytics for repeat visits and audio creation, with controls in Privacy.

- Mirli Web remembers model terms in this browser and includes review outcomes in optional usage counts.
- Split saved sounds from the list or detail page. Stereo recordings can be separated into center and sides without a model.
- **+** on the studio timeline opens your library: search for a sound and it goes in at the playhead, from the keyboard too. Import, generate and voice line are below the list.
- The website's home page shows Mirli's GitHub stars and the systems it runs on.
- **Find similar.** In a sound's menu, **Find similar** lists the sounds in your library that sound most like it. It compares the audio itself, needs no model or download, and measures your library in the background. Also over HTTP, and as `mirli.find_similar_sounds`. See [Find similar sounds](docs/LIBRARY.md#find-similar-sounds).
- Draw a cover on demand in WebGPU browsers with Chitra Tiny. The first use loads about 833 MB.
- The studio's **Export** asks for WAV, MP3 or OGG, and then shows the file and its folder, with **Show file** and **Download**.

- **Batch.** Repair, trim, level, convert or split up to 500 library sounds, or a folder of files, in one job. Each file shows its own result, and **Stop** keeps what is finished. Also `POST /api/batch` and `mirli.batch_sounds`.

- Browse all 135 sound effect collections in Mirli Web. Use a library prompt with Stable Audio on WebGPU.

- Mirli Web asks you to confirm input rights and review model terms before first use, and checks permission for each track you split.
- The website links examples to the browser creator. Explore Mirli’s sample project, try a stock voice or split local stereo audio into center and sides for free.
- The browser creator has a privacy control for aggregate counts and an optional one-time prompt review flow. Smoke and Liquid respond more gently to sound and pointer movement.

- Mirli Web shares the app’s creation, library, project, sound detail and trash pages. Try prompts from the website with local speech, music and sound effects models. Mirli Synth FX uses MiniLM to select one of nine synthesized game and interface effects on the CPU.

- Compare six local ElevenLabs alternatives and solo the voices, score and sound effects on the *Six Knocks* timeline. The website follows your system theme by default, and the theme picker can switch back to System.

- Crescent Bay now picks from three seated views, with a 5% chance of a bear taking the chair instead. The bear also appears in link previews. Beach ambience now starts at 25% volume.

- Sharing Crescent Bay now shows a wide preview of the beach and radio, with a description for screen readers.

- Explore Crescent Bay at `/crescent-bay/`, an interactive radio demo with music, voices and beach sounds made in Mirli. Preview individual clips in the sound library or tune in to Surf Club and Mirli Mix. Hide the bottom menu with its chevron and bring it back in Settings. The beach adjusts rendering to your device and keeps the radio usable without WebGL.

### Fixed

- Two requests arriving just after an engine crash no longer start two engines, one of which kept its graphics memory.
- **A long library stays quick and keeps your place.** Starring, renaming or deleting a sound refreshes only the part of the list near the screen. **Back** returns to the same row with the same search and filters, and an open dialog survives scrolling.
- A sound deleted by another app while you scroll the library no longer makes the list skip one.
- On a phone, the Library no longer slides off the screen while a sound is being made, so **Cancel** stays in reach. Its filters are behind one **Filters** button.
- Vevo2 is no longer picked to read text with no voice chosen. It needs a voice recording to copy.
- On the website, going back from a sound's page keeps your search, and searching the sound library for "shot" no longer lists every one-shot group.
- Cancelling a read before it starts no longer leaves an empty session in the library.
- **Settings > Performance > Compute device** works. Models ran on the graphics card whatever you chose. If you set it to CPU before, it now applies. While a model downloads, a change applies to new sounds at once, and to speech that plays as it is made when the download finishes. When the graphics card runs out of memory, the card offers **Use the processor**.
- Speech to text from ElevenLabs' Python SDK no longer fails with `entity_detection is not supported`.
- New sounds no longer land on a muted track in the studio.
- On touch screens, **Find a tempo** in the studio opens when tapped. It added a marker instead.
- Searching the website's sound effects lists matching sounds first, and a collection only when its name fits the search. Sounds named for what you searched come first, so "doors" opens with doors, not a stairwell. "Boxes" and "knives" find a box and a knife.
- When the prompt assistant can't be reached, takes too long, refuses the request or returns an error, the message says so instead of blaming Hugging Face.
- In Mirli Web, the analytics notice is at the top of the page and no longer covers the **Load model** button.
- A sound that takes more than five minutes to make no longer fails on a slow computer. The card used to blame Hugging Face. The limit is 30 minutes.
- When a model runs out of memory, the card says whether it was the graphics card or the computer, for more models. Some showed only the engine's own error.
- Access checks are applied consistently to every route.
- An empty Music, SFX or Speech page points to the form beside it, with an example of its own. SFX used to send you to the Music Builder, and Music on a phone suggested a door slam.
- Models show how much video memory they need, measured on a graphics card: ACE-Step 1.5 Turbo said 4 GB and needed over 9, VibeVoice said 3 GB and needs 4.8, and Kokoro said 600 MB and needs 1.7 GB. First-run setup no longer picks ACE-Step for a 6 GB card.
- ACE-Step uses about 2.5 GB less video memory, and sounds the same.
- The studio works on a phone: one panel at a time at full width, with a tab for each, and **Export** no longer sits under the profile button.
- **Generate & insert** no longer runs out of the studio's **Prompt** panel in a small window.
- The library shows every sound, and loads more as you scroll. It used to stop at the newest 100 with no way to see the rest. **Select all** and **Export** now cover the whole list, up to 500 sounds at a time.
- When Windows Smart App Control blocks the audio.cpp runtime, Mirli says so instead of showing "spawn UNKNOWN" or "The download stopped receiving data". The runtime still needs a signed build to run on those PCs.
- Screen readers say what each slider is and its value in the units on screen, in the create panel, the sound editor, speech settings and the audiobook player.
- An engine or model that isn't installed is no longer reported as a download that stopped.
- A gated model refused by Hugging Face no longer shows the card for a download mirror.
- Versions of one sound are called variations everywhere, not also variants and takes. On a phone, the create form names **Guidance** (it was CFG), **Seed**, **Negative prompt** and **Tags**. A sound's menu names your computer's own file manager, and a **Conditional** licence badge opens its conditions.
- The Linux `.deb` installs alongside the `nodejs` package. Both contained `/usr/bin/node`, so whichever came second failed to install. Mirli's own copy of Node is now `mirli-node`, and updating removes the old one. If you used Mirli's `node` command yourself, or forced the old package over `nodejs`, run `sudo apt install --reinstall nodejs` after updating.
- Closing a dialog with the keyboard puts you back on the button that opened it, instead of at the top of the page. Popovers and a few unlabelled fields now have names for screen readers.
- `/v1/audio/speech` with no voice named no longer picks a model that only clones when another speech model is ready.
- A good read of a line with numbers, such as "$5 at 3:30", is no longer marked as garbled and read again.
- Cancelling a job while its model loads shows it as cancelled, not failed.
- Cancelling a job that is waiting on a custom endpoint no longer risks closing Mirli.
- VoxCPM2 no longer reserves about 10 GB of memory it never uses. On Windows that could run the PC out of memory and fail the read.
- Keyboard and screen readers: **Skip to content** is the first Tab stop, each page has its own title, and renders are announced when they start, finish or fail. Script lines and audiobook paragraphs are announced as one run, with a count at the end. Progress bars report their percentage.
- 32-bit float WAV files above 48 kHz or with more than two channels, as ffmpeg writes them, no longer load as noise.
- Opening web.mirli.app takes you to the same browser library as the website’s Create link. Breadcrumbs now sit inside the page panel below the navigation.
- With reduced motion turned on, jumping to a section or following along in a book no longer scrolls smoothly.
- A new install no longer shows What's new over the setup window, and its sidebar starts open with labels. Folding or unfolding the sidebar is remembered.
- On a phone, the sound form shows every setting above Generate. Duration was cut off and the rest were out of sight.
- An open sidebar stays open after the update that starts remembering it, and the last smooth scrolls in the chat, the API reference and the website follow reduced motion.
- **A search on the website survives the menu and a change of language.** Back returns to it after you click the page you are already on, and another language opens with the same search.
- Page titles on the website and in the app keep their line breaks while their font loads, so the page below no longer jumps.
- Small grey text, log errors and warning labels are easier to read in both themes, and models you haven't installed are no longer faded in the model picker.
- Library pages no longer repeat the same help text under every title. The number of sounds stays.

## [0.11.1] - 2026-12-28

### Fixed

- The Linux AppImage no longer freezes when you play a sound. The GStreamer plugins that play audio are now packed inside it. ([#369](https://github.com/mirli-ai/soundbox/issues/369))

### Changed

- **Includes everything in 0.11.0.** Calls from the Windows installer, Calls under **Tools**, and a picture for every tool are listed under [0.11.0](https://github.com/mirli-ai/soundbox/blob/v0.11.1/CHANGELOG.md#0110---2026-12-17).

## [0.11.0] - 2026-12-17

### Screens

![The Tools page: ten tools, each with its own picture](https://raw.githubusercontent.com/mirli-ai/soundbox/v0.11.0/site/public/product/app-tools.webp)

### Added

- **Calls work from the Windows installer.** The voice worker now comes with the app. Press **Set up calls** once on the Calls page to download its models (up to about 6 GB, less if you already have the prompt assistant's), then place a call: Mirli starts the worker, and stops it again after the idle time set in Settings. Needs an NVIDIA GPU. A worker you run yourself is still used if it is up. The voice list fills before the first call.
- **A Calls walkthrough in What's new.** Three steps: set up, pick who to call, make your own character.

### Changed

- **Calls is under Tools.** It no longer has its own entry in the sidebar: open it from **Tools**, or with **Go to Calls** in the command palette.
- **A picture for every tool.** The cards on the **Tools** page show what each tool is, in place of the plain gradient tiles.

## [0.10.0] - 2026-12-16

### Added

- **Calls.** Talk out loud with a character in real time: it answers in one of your voices, with live captions, and you can talk over it. Santa is built in; write your own with a persona, a voice and a portrait. **Calls** is in the sidebar and under **Tools**, and the Discord bot's calls work again. The voice worker that runs a call is not in the installers or the Docker image: it needs Windows, an NVIDIA GPU and a [separate setup from the source](https://github.com/mirli-ai/soundbox/blob/main/live/README.md). Until it is running, the page says so. `MIRLI_CALLS=0` turns the Call API off.
- **Four optional questions after joining the Mirli Cloud waitlist.** What you would make, what it is for, whether you have a graphics card that runs AI, and how you heard about Mirli. One tap each; **Skip** sends nothing. They show only once the waitlist at cloud.mirli.app asks for them.

### Fixed

- **The import window's footer stays inside it.** Back and Next in **Import a manuscript** sat on a bar wider than the window.
- **Kokoro no longer offers five Japanese voices that always failed.** `jf_alpha`, `jf_gongitsune`, `jf_nezumi`, `jf_tebukuro` and `jm_kumo` need a Japanese dictionary that the model Mirli downloads does not include. The other 49 voices are unchanged.
- **Calls stop cutting you off and going quiet on a long call.** The end of your turn waits for 600 ms of silence instead of 400, and up to 1.4 seconds when what was heard can't be a whole sentence yet (English only), so a pause in the middle of a thought isn't taken for the end. This adds about 200 ms before a reply starts. A long conversation is trimmed to the local model's context window (`LLM_CONTEXT`); before, once it outgrew the window every later turn failed and the call sat on "thinking". A reply that fails now ends its turn with an error. Markdown in a reply (headings, list numbers, bold, code, links, table rows) is no longer read aloud or shown in the caption.
- **Call failures say what went wrong.** A call the live voice worker turns away (a bad or expired token, the wrong origin) shows the worker's reason instead of "Couldn't reach the live voice worker." With `LLM_PROVIDER=claude`, a sign-in failure is retried once on a fresh `claude` process and then the caller is told to sign in, where it used to be silence. A 401 or 403 from the worker comes back from the Mirli API as a 502 that names the worker, so it no longer reads as Mirli's own. If hanging up can't reach Mirli, the app tries once more, and the Call ended screen says so and how soon the line frees itself.

## [0.9.0] - 2026-12-14

### Added

- **Tools.** A new page in the sidebar lists every tool in one searchable grid: Music, Sound Effects, Text to Speech, the script and music builders, Clone a Voice, Audiobooks, Console and Chat. A tool opened from the grid shows **Tools** in the breadcrumb as the way back.

### Changed

- **`mirli` is the command now.** The CLI installs as `mirli` and the stdio bridge as `mirli-mcp`; `soundbox` and `soundbox-mcp` still work as the same programs. The Docker image has both.
- **MCP tools are `mirli.*`.** `mirli.generate`, `mirli.speak` and the rest. Calls to the old `soundbox.*` names still work, so existing agent setups and skills keep running, but only the new names are listed. The setup snippets on the Agents page and in the docs now name the server `mirli`, so new installs show up as `mcp__mirli__…` in Claude Code. If you allow-listed `mcp__soundbox__…` tools, add the new names.
- **Installers are named `Mirli_<version>_…`.** For example `Mirli_0.9.0_x64-setup.exe`. The app still installs to the same folder and updates in place.
- **Includes everything in 0.8.1.** Its security, macOS and Docker fixes are listed under [0.8.1](https://github.com/mirli-ai/soundbox/blob/v0.9.0/CHANGELOG.md#081---2026-12-09).

## [0.8.1] - 2026-12-09

### Fixed

- **The macOS app is signed and notarized.** It opens like any other downloaded app, without the trip to System Settings → Privacy & Security. The 0.8.0 Mac downloads weren't, despite what its notes said. The Windows installer is still unsigned.
- **Changing the OpenTelemetry endpoint in Settings takes effect.** Traces used to keep going to the old endpoint until Mirli restarted.
- **The Docker image loads the OpenTelemetry versions it was built with.** It could drop some of the server's packages and fall back to older copies.

### Changed

- **Dependencies updated**, including React 19.3, OpenTelemetry 3 and the Tauri dialog plugin.

### Security

- **Audiobook find and replace refuses runaway patterns.** In regex mode, back-references and a repeated group that itself repeats (such as `(a+)+`) are turned down, and patterns are capped at 200 characters (plain text at 1,000). URL import now connects only to the exact address it checked, so a host name can't switch to a private address between the check and the connection.
- **Hardened how Mirli starts audio.cpp and other helper programs.** The program to run is now always the resolved binary, never anything from a request. Lyrics, track names and seeds reach it only as literal arguments. Release tags are checked again where they become install paths. On Windows, `MIRLI_AUDIOCPP_BIN` pointing at a `.bat` or `.cmd` file is refused with a clear message; point it at the `.exe`.
- **Trained voices and profiles stay in their own folders.** A voice id or profile name from a request can no longer name a folder outside the data directory. Importing a voice model checks each file first: a full path on this computer, the right file type (`.pth`, `.index`, an image or an audio file), a real file and not a folder, and under a size limit (2 GB for a model, 4 GB for an index, 25 MB for a portrait, 250 MB for a demo).
- **Folders you pick are checked the same way.** The sounds folder, a skills install folder, a folder of takes and a folder holding a voice model must be full paths on this computer with no `..` in them (encoded or not), and a folder rather than a file. Each take in a folder has to be a `.wav` file of at most 1 GB; anything else is skipped with the reason.

## [0.8.0] - 2026-12-05

### Added

- **Starter voices.** Voice Lab opens with the cast from the website's voices page: Juno, Atlas, Sol, Pip and Marisol on Kokoro, Wren and Otis cloned on Chatterbox from CC0 speakers, and Dex on Chatterbox Turbo, each with its portrait and marked **Starter**. A starter whose model isn't installed says so and links to **Models**. They are added once, also on upgrade; delete one and it stays deleted.
- **Walkthroughs.** The first time a new version opens, a **What's new** dialog lists short guided tours of what changed; the same list stays under **What's new** in the sidebar, and a new tour is offered once the first time you open the page it covers. Starting a tour from anywhere takes you to the page it needs and starts it there. The first one walks through the audiobook editor: chapters, voices for each character, pronunciation, rendering, the timeline and export. A book's **⋯** menu has **Take the tour** as well.
- **A tour for each new feature.** What's new has ten walkthroughs: starting a book from a manuscript or a classic, the audiobook editor, beds and the suggested soundscape, the editor's assistant, export and the ACX check, Listen, the player, Explore, the quality check on every render, and Undo with the trash. A tour that can't run yet (no voiced book, the prompt assistant off) says what it needs instead of doing nothing.
- **Audiobooks.** Build a book from chapters and paragraphs at **Audiobooks**: each chapter is a script you can also open in the studio timeline, each paragraph shows whether it is voiced, unvoiced, stale or locked, and characters give paragraphs their own voices. Each voice reads on the model it was made on, shown beside it in the pickers (pin an older clone to one in Voice Lab under Edit → Reads on); a single paragraph can be read on another model under Advanced. Find and replace works across the whole book and leaves locked paragraphs alone. The API is under `/api/audiobooks`.
- **Filter and sort the audiobook library.** The Audiobooks page has one row of filters, like a reading app's shelf: status (not started, in progress, voiced), type (novels, novellas, short stories, poetry, children's), genre, length and language, with counts, plus a sort (recently edited or added, title, author, shortest first, oldest first, most voiced) and search. A book's type comes from the classic it was started from or a form genre it carries, and books added from the classics now keep the catalogue's genres. Listen and Explore have a one-row header with the Your shelf and Explore tabs at the top right, and their shelf rows page sideways with arrow buttons instead of a scrollbar.
- **Undo instead of "Are you sure?".** Deleting a sound (from its card or its page), a project, a voice or a custom endpoint no longer asks first: it disappears at once and a toast offers **Undo** for eight seconds, and the delete is only sent when the toast closes (or the window does). Restoring a book version, clearing the Hugging Face token and running setup again work the same way. Ctrl+Z (Cmd+Z) undoes the newest toast when the page has no undo of its own. Removing a track in the studio or a lane in a chapter's timeline no longer asks either: Undo on the toast, or Ctrl+Z, puts the lane back where it was with its settings and clips. Deleting a chapter in the audiobook editor removes it from the list at once and only sends the delete (which takes its voiced audio) when the toast closes, so Undo or Ctrl+Z in the editor brings it back as it was. In Explore, a classic's **+** adds it to your library without leaving the page, with **Open** and **Undo** on the toast; Add to library in its details does the same instead of jumping to the new book.
- **A trash.** Deleting a sound, a session (with its sounds) or an audiobook (with its chapters and voiced audio) moves it to the trash instead of deleting it at once, and the toast's **Undo** brings it back, also after a reload. **Trash** in the sidebar lists what is there with **Restore** and **Delete forever**; things are deleted for good after 30 days. Deleting a session or a book no longer asks first. Agents get the same: `delete_sound` moves to the trash, and `delete_audiobook`, `list_trash` and `restore_from_trash` are new MCP tools, so the assistant can undo a delete too. The API takes `?permanent=true` to skip the trash.
- **Rename where the name is shown.** A sound's name is edited in place, in its row, its details panel or its page, instead of in a dialog: click the name in the panel or page, or pick Rename in the ··· menu (or press F2 on the name) in the Library. Enter or clicking away saves, Escape cancels. A voice's name and notes are edited the same way in its panel. In the audiobook editor, click the book's title or author in the header to change it.
- **One details panel, in the address.** Sound, voice, model and classic details open in the same panel beside the page, and the address says which (`?detail=voice:…`), so Back closes it, Forward opens it again and a copied link opens it. A voice's panel now holds everything that used to open a dialog on top of it: the model a clone reads on (saved when picked), its clips with each clip's transcript (click to edit) and adding a clip, and its reads, with Show more. Rename, Model, Clips and History in a voice's ··· menu open its panel at that part. A classic's details in Explore open in the panel too, and say when the book is already in your library. Escape closes the panel, and focus goes back to what opened it.
- **An assistant in the audiobook editor.** With the prompt assistant on, the editor's right-hand panel has an Assistant tab. Ask about the book or say what to change, and it proposes steps using the same `soundbox.*` tools an agent gets over MCP: set a character's voice, add a pronunciation or a bed, edit a paragraph, voice or export a chapter, and the rest. Each step shows as a row on a card; reading runs at once, everything else waits for **Accept** (per row or all at once), steps that make audio are marked and deleting is red. **Reject** runs nothing, **Tweak** puts the request back in the box, and **Undo** reverses what it can and says what it can't. The studio's chat cards use the same card. New `POST /api/agent/plan` and `POST /api/agent/run`.
- **The chapter timeline, docked in the audiobook editor.** The studio timeline sits along the bottom of the book editor on the chapter being edited, resizable and foldable. The narration ripples: a paragraph voiced to a new length pushes the rest along, and dragging a paragraph's clip reorders the text to match. Clicking a clip selects its paragraph, the text follows the playhead, and timeline edits share the editor's undo. Beds, recordings and imported sounds go on the lanes below. Unvoiced paragraphs hold their place in reading order at an estimated length instead of piling up at the start, so the timeline shows the whole chapter; voicing one swaps in its real length. The editor's script gets more room: the timeline opens shorter (180 px), and the header, chapter list, script, inspector and timeline are each one panel with the inner divider lines gone.
- **Listen.** Play your audiobooks at **Listen**, a tab beside **Make** under **Audiobooks** in the sidebar: shelves for continue listening, recently finished, each genre and each series, with search and filters for genre, tag, language and length. A book page shows the cover, credits, details, table of contents, a Preview of the retail sample and more in the series. The player has a full-screen view with read-along text that highlights the paragraph and word being read (tap a paragraph to play from it), a mini player that stays up while you browse, chapter skip, 15 and 30 second skips, speed from 0.25x to 4x with pitch kept, a sleep timer (5 to 60 minutes or end of chapter), bookmarks with notes, resume, and media keys. **Publish and share** checks a book against what Spotify for Authors, Apple Books, read-along apps and podcast directories ask for, and exports a self-contained web player (opens offline from disk, with schema.org `Audiobook` data) or a podcast RSS feed with one episode per chapter.
- **Music and effects under a chapter.** A chapter's **Beds** section adds music, ambience or a sound effect from the library or from a prompt. Beds loop to the chapter's length, fade, can play as an intro or outro only, and duck under the narration with adjustable depth, attack, release and lookahead. Each bed is its own track in the chapter's timeline. The export dialog warns where beds may not belong (ACX retail samples must not contain music) and can leave them out. **Suggest soundscape** reads a chapter and proposes a quiet ambience or music bed per scene and sound effects at the paragraphs that name a sound, for you to edit, accept or reject; it uses the prompt assistant when it is on and a keyword lexicon otherwise.
- **Audiobook tools for agents.** Nineteen MCP tools build and edit a book end to end: `create_audiobook`, `import_manuscript`, `list_audiobooks`, `get_audiobook`, `set_character_voice`, `add_pronunciation`, `render_audiobook`, `add_bed` and `master_and_export_audiobook`; for the text, `edit_paragraph`, `cast_paragraphs`, `lock_paragraphs`, `split_paragraph`, `merge_paragraphs` and `find_replace`; and for chapters, `add_chapter`, `edit_chapter`, `move_chapter` and `delete_chapter`. The editor's assistant uses the same tools. `docs/AUDIOBOOKS.md` is the new user guide.
- **Audiobook export and ACX check.** Export a book as MP3 (constant bitrate), M4B with chapter markers and cover, FLAC or WAV, as one file or one file per chapter with ACX names. The ACX preset masters each chapter to mono 44.1 kHz at about −20 dB RMS with peaks under −3 dB and room tone at both ends, and a pass/fail check shows each chapter's RMS, peak, noise floor and room tone with hints on what to fix. Chapters over ACX's 120-minute limit are split into several files, at a heading paragraph where there is one, and every file in a book gets the same mono or stereo layout. Mastering runs in the background without slowing the rest of the app. It can also add opening and closing credits, cut a 1–5 minute retail sample, and write SRT/VTT captions and a read-along JSON. MP3, M4B and FLAC need ffmpeg; the dialog says so when it is missing.
- **Start an audiobook from a classic.** A library of 42 public-domain short stories, children's stories, fairy tales, fables, novellas and poems ships with Mirli (O. Henry, Poe, Chekhov, Gilman, Dickens, Stevenson, Carroll, Wilde, Kipling, the Brothers Grimm, Aesop, Keats, Shelley, Blake, Rossetti, Dickinson, Whitman and more), taken from Standard Ebooks and Project Gutenberg editions. Pick one under **Classics** and it opens in the import review, with chapters split and poems kept line by line.
- **Explore in Listen.** A second Listen tab for finding what to listen to next, among your books and the classics you haven't added: a Top picks carousel, collections built from your library (short listens, poems, fairy tales, series and more), rows with View all, filters for genre, tags, narration, language, length and sort, and Add to library on any classic. The shelf also gains an All books row, so a book with no genre or series still shows.
- **Import a manuscript as an audiobook.** Drop in an EPUB, PDF, Word, OpenDocument, RTF or FB2 file, a text or Markdown file, an HTML page or a web address, or paste text. Books in German, French, Spanish, Italian, Portuguese, Dutch, Polish, Russian, Chinese and Japanese get their chapters and front matter detected too, and DRM-protected EPUB and Kindle files are refused with an explanation. Chapters, title, author, cover and other details are read from the file; copyright pages, tables of contents and similar front and back matter are detected and can be left out. Review the sections (rename, change kind, merge, split, reorder), check the details and cover, pick a narrator and model, and the book opens ready to voice. Web imports only reach public addresses unless `MIRLI_IMPORT_PRIVATE_HOSTS` allows a private one.
- **Cast, pronunciation, takes and rendering for audiobooks.** **Detect** finds who speaks each quoted line (with the prompt assistant, or from "said X" tags without it), can split dialogue into its own paragraphs, and suggests a different voice for each character from your saved voices; preview any voice on a real line from the book, merge characters, or replace a voice across the book. A pronunciation dictionary per book, plus one shared by every book, holds alias, IPA and CMU rules (first match wins), suggests names and unusual words from the text, plays a term in its sentence, imports and exports PLS and TXT, and marks affected paragraphs stale. Every generation of a paragraph is kept as a take you can play, put back or delete, and you can select a few words and regenerate only those. **Render** voices a book or chapter in order with the book's pacing, shows an estimate first, can be paused, resumed or cancelled, picks up after a restart, and re-voices a paragraph up to twice when it comes out silent, clipped, the wrong length, or (with a speech-recognition model installed) with the wrong words, logging why. In a paragraph cast to a character, the character reads the quoted words and the narrator the rest; a tag that only says who is talking ("she said", "said Scrooge") is left out and the quotes either side are read as one line in one take (the book setting `narrate_tags` has the narrator read them instead).
- **Convert vocals.** A new page beside the Voice Lab sings a recorded vocal again in another voice, keeping the melody, timing and words. Upload, record or pick a vocal, optionally strip the instrumental first, pick a cloned voice (Seed-VC singing) or one of RVC's voices, shift the pitch by semitones, set the strength, and run several conversions at once. Every take lands in your library. Voices trained from your recordings appear there once training exists. `POST /api/convert` takes the same new options: `semitones`, `strength`, `model_voice`, `isolate_vocals`.
- **The website and README in 12 more languages.** The homepage, Music, Sound effects, Studio, Models, MCP, Developers, Press and Download pages are now in Spanish, German, Brazilian Portuguese, Simplified Chinese, French, Arabic, Japanese, Korean, Turkish, Indonesian, Vietnamese and Polish, at /es/, /de/ and so on, with a language menu in the rail, the phone menu and the homepage footer. Arabic reads right to left. The languages are the ones the site's visitors came from most. Docs, blog posts and individual sample, track and model pages stay in English for now. The README has a translation in each language in docs/readme/.
- **audio.cpp updates itself when a model needs it.** Mirli used to install audio.cpp once and keep that version for good, so a newer model such as CosyVoice3 failed with "unsupported model family". Catalogue entries now carry the oldest audio.cpp they run on, a model on a runtime that is too old shows **Needs update**, and downloading it updates the runtime first. **Update runtime** in Models and Settings installs the newest release whenever one is out. The new version installs beside the old one and Mirli only switches once it starts, so a failed update leaves the old one working; `POST /api/models/audiocpp/engine/rollback` goes back.
- **A sound library on mirli.app.** /sfx/library has thousands of ready-made sound effects to browse by category, play, and download as MP3, free for commercial use under the Mirli Sound Licence. Every sound has its own page with its prompt.
- **The daily update check is counted.** mirli.app now keeps the count it always described (per day, version and platform, nothing else) in its own database table, readable by the maintainer through a token-protected `/api/counts`. What the app sends is unchanged.
- Contact addresses on the press page and an Investors link in the site footer.
- **A privacy page.** /docs/privacy lists every request the app makes on its own, and the home footer links to it.
- **Singing, off for now.** Training your own singing voice, Convert vocals and text to vocals are built but hidden until they're ready. Developers can turn them on with `VITE_SING=1` (app build) and `MIRLI_SING=1` (server), which otherwise serves no trainer or sing API. `POST /api/convert` works either way and takes new options: `semitones`, `strength`, `model_voice`, `isolate_vocals`.
- **Every render is checked before you hear it.** Mirli now listens for silent, clipped and blown-out renders as it saves them. If a take comes back silent or clipped, it makes it once more with a new seed. If that one fails too, it keeps it and labels it "Silent", "Clipped", "Garbled" or "Too loud" in the Library and the Studio. Agents see the same report as `quality` on generate and get_sound results.
- **Speech is checked against its script.** With a transcription model (Qwen3-ASR) installed, Mirli transcribes each spoken line on the CPU and compares it with what you wrote. A line that comes back garbled gets a second take, the same as a silent one.

### Changed

- **Loudness normalising now stops at -1 dBTP.** Before, a loud, peaky sound could be normalised to within 0.1 dB of full scale, then clip once it was made into an MP3 or played in a browser. Those sounds now come out up to about a decibel quieter.
- **Every MCP tool says whether it only reads, adds, or changes data.** The 27 tools now carry MCP annotations (`readOnlyHint`, `destructiveHint`), so an agent client can run lookups without asking and ask before a delete. The stdio bridge's six tools carry the same ones.
- **A sound's page has the same header as a music track's or a voice's:** a squircle cover as tall as the words beside it, the kicker, title, details line, prompt and actions. The extra play button above the waveform is gone; the waveform player plays.
- **The home page leads with the agent section.** "Let your coding agent make the sounds" now comes right after the hero, and the game audio page links the Claude Code + Godot walkthrough from its sound-pass point.
- **The home page, /mcp and the press kit mention the agent skills,** including the full game sound pass, and link the Claude Code + Godot walkthrough.
- **Music track pages say "a rented 24 GB GPU"** for the tracks that weren't rendered on the desktop card.
- **The sound effects page has a side rail, like the music page.** Jump straight to Games, Film & video, World & nature and the other families instead of scrolling one long page. The gap that sat under its panel is gone.
- **Sound effect covers match the rest of the site.** The 30 collection covers on /sfx were pink, teal and purple. They are now quiet dusk photographs in charcoal and slate with one small amber light, like the homepage pictures. The 26 collections that have no photo yet show the same dusk with one amber dot instead of a coloured gradient.
- **Music comes first in the site nav,** then Sound effects.
- **A calmer home page under the hero.** The three picture cards after the hero are now one line of text and a row of chips, with more space around them.

### Fixed
- **mirli.app shows its own page for a missing or broken page.** A link to an address that does not exist, or a page that fails while loading, now gets a "Page not found" or "This page failed to load" page in the site's own frame, with links back in, instead of the router's developer error screen. In `vite dev`, `/developers/index.md` and each `/docs/<page>/index.md` are now served too, so the "This page as Markdown" link works locally.
- **The site's Linux, tool and model counts agree.** Linux has had an AppImage and .deb since 0.6.0, but several pages still said to run it from source. Every page now says 27 MCP tools and 63 opt-in models.
- **The download count on the site counts installers only.** It used to add in update checks and signature files, which roughly tripled it.

### Removed
- **The 'not confirmed on a Mac' caveats** are gone from the site, README and press kit, and the voices page no longer counts how many voice models were verified end to end. Each model page still shows its own status.

## [0.7.4] - 2026-12-03

### Fixed
- **Voice cloning works on CosyVoice3, VoxCPM2 and Qwen3-TTS Base** ([#267](https://github.com/mirli-ai/soundbox/issues/267)). VoxCPM2 and Qwen3-TTS Base now show up on the clone page. CosyVoice3 no longer fails with "flow requires generated speech tokens". Mirli now passes your clips' transcripts to the models that use them. When a clip has no transcript, CosyVoice3 and Qwen3-TTS clone from the audio alone instead.
- **Long ACE-Step extends no longer go silent every 30 seconds.** Extending past the model's maximum runs in passes, and each pass wrote a song ending into its last few seconds, so the finished take had about 3 seconds of dead air at every seam. Each pass now renders a few seconds past what it keeps and drops that ending, and the next pass continues from the music before it. Lyrics are still given whole to every pass, so very long extends can repeat a chorus.
- **The desktop app opens even while a development server is running.** `npm run dev` puts its server on the app's port, 17494, without the app's pages. The desktop app connected to it and showed a line of JSON saying the UI is not bundled. It now connects only to a server that serves the app. Otherwise it starts its own on the next free port.

## [0.7.3] - 2026-12-01

### Added
- **Join Mirli Cloud without leaving the app.** Mirli Cloud in the sidebar and in the "You" sheet now opens a small sign-up dialog: type your email, press Join, and you're on the waitlist. The dialog remembers that you joined.

### Fixed
- **Star and About open in your browser for real this time.** In 0.7.1 and 0.7.2 the desktop app's links to other sites were still dead: the app page wasn't allowed to call the command that opens the browser, and the refusal was silent. It is allowed now, and if opening ever fails the link falls back to the shell's own handler rather than doing nothing. The Activity page's backend check and Restart button had the same problem and work again too.
- **Updating no longer looks like a crash.** On Windows the app closes while an update installs. Until now nothing was on screen during that time, so it looked like Mirli had quit. A small progress window now shows while the update installs, and when Mirli reopens its window comes to the front.
- **One Mirli at a time.** Opening the desktop app while it's already running brings the open window forward instead of opening a second one.

## [0.7.2] - 2026-12-01

### Fixed
- **Links open in front.** On Windows, Star, Mirli Cloud and About could open your browser behind the app, so pressing them looked like nothing happened. The browser now comes to the front.
- **The star count keeps up.** The Star button's number was a snapshot from the once-a-day update check. It now refreshes every 15 minutes while update checks are on, from a separate request that sends nothing and is not counted.

## [0.7.1] - 2026-12-01

### Fixed
- **Star, Mirli Cloud and About open your browser again in the desktop app.** In 0.7.0 on Windows these links did nothing when pressed. The app now hands any link to another site straight to your default browser.

## [0.7.0] - 2026-12-01

### Added
- **"You" on phones and tablets.** A profile button at the top right of a phone, and "You" at the foot of the tablet rail, open a sheet with your profile, Projects, Models, Agents, Activity, Settings, Theme and About.
- **Phones get a bottom tab bar.** Below 600 px wide, Home, Library, Create, Studio and Voices sit in a bar along the bottom, with Create in the middle. The player sits just above it.
- **Tablets get a rail.** From 600 to 839 px, the same places run down the left edge with their labels, and a menu button at the top opens the full sidebar.
- **Touch-friendly controls.** On a touch screen every button has a tap area of at least 44 px, menu rows are 44 px tall, and controls that only appeared on hover are always shown. Timeline clips and tracks get a ⋯ button for the menu you'd normally right-click for; those menus open as a sheet from the bottom. The piano roll gets a Delete note button.
- **A star button in the top bar.** From 1024 px wide, the right end of the app's top bar (the title bar in the desktop app) has **Star** with the project's GitHub star count. The count comes with the daily update check, so the app makes no extra request; with update checks off the button shows no number.
- **Mirli Cloud in the sidebar.** A **Mirli Cloud** entry under About Mirli opens the waitlist. Phones and tablets have it, and Star on GitHub, at the foot of the "You" sheet.
- **Two new tips while the desktop app starts:** one asking for a star on GitHub, one about Mirli Cloud. Their links open in your browser.
- **Effects are in the export.** Exporting a story now runs each track through its device rack (compressor, EQ, reverb, delay, distortion, gate, limiter, autotune) before the track's volume, the same order the timeline plays them in. Bypassed devices are left out, and reverb and delay tails ring on past the last clip until they fade. Agents get the same mixdown from `soundbox.export_story`.
- **Sort the Library.** A sort menu at the end of the filter row lists sounds newest first, oldest first, longest first, shortest first or by name. The API's `GET /api/sounds` takes the same orders as `sort=newest|oldest|longest|shortest|name`.

### Changed
- **The voices page has a cast to listen to.** /voices now works like the music and sound effects pages: eight example agents with portraits, each saying hello, and 28 spoken clips (narration, assistants, game characters, two conversations and six languages) with the exact script beside each one. It also explains the OpenAI-compatible speech API, and has a player docked along the bottom.
- **The desktop app has the Mirli icon.** Installers, the taskbar, the Dock and the Start menu showed the orange waveform from when the app was called Soundbox. They now show the Mirli M on its dark tile, with the amber dot from 48 px up.
- **The docs are rebuilt as three parts: Guides, Developers and AI agents.** Guides walk through the app step by step with screenshots and no code: a first-sound tutorial, system requirements, making sound, the Voice Lab, the studio, models and licences, and troubleshooting. Developer pages cover running from source, Docker, desktop builds and the HTTP API, one endpoint template throughout. The AI agents part has a connect guide with a tab per client, the MCP tool reference and recipes. Code blocks have colours, a Copy button and OS or client tabs, GitHub-style callouts render, and every page was checked against the code.
- **The website has pictures, cut as squircles.** The homepage gets eight abstract dusk pictures beside its text sections. Covers on the music and sound effects pages are larger and use the same rounded-square shape, with each title under its cover.
- **Music and sound effects pages read as landing pages.** Each opens with a short headline, two plain paragraphs and one large picture, and closes with prose on prompting, agents and what it costs. Headings are smaller, and track and cover titles are set in the body typeface.
- **Track and sample lists are simpler.** The number and licence columns and the column headings are gone. Each row is a picture, title, prompt, model and length. A track's or sample's own page still states its licence.
- **A sound's page is laid out like a song page.** The cover, title, model, age and length are at the top with the prompt under them, and one row of actions sits below: Play, Favourite, Download, **Open in Studio**, **Split into stems**, and a ⋯ menu for the rest (reuse prompt, rename, move to a project, delete). Lyrics now show on the page. Stems, edits made from the sound, and its details each have their own section.
- **Splitting can open the Studio in one step.** The split dialog has **Split and open in Studio**. After a plain split the stems appear on the page with **Open stems in Studio** beside them. Either way the dialog closes and the split's progress shows on the page.
- **The waveform editor has a proper timeline.** A ruler in clock time that you can click to seek, the time under your pointer, a selection with visible grips and a readout of its start, end and length, a back-to-start button, Loop for the selection or the whole clip, and Left/Right keys to seek. Its tools are named and grouped by whether they act on the selection or the whole clip. Gain and loudness are one **Volume** tool.
- **The bottom player's bar shows the time under your pointer** and lights up to where a click would land. Click the time on the right to switch between total length and time remaining.
- **Kokoro and KittenTTS say how to get eSpeak-ng.** Both models need eSpeak-ng, which is a separate install. When it is missing, the error now says how to install it instead of showing audio.cpp's raw output. On Windows, Mirli also finds eSpeak NG in its default folder when that folder is not on your PATH, so a read works straight after installing it, without restarting Mirli.
- **New icons.** The app and the website now draw their icons from Hugeicons instead of Lucide: rounder shapes with a slightly lighter line. Eject is the one icon that stays as it was.
- **Studio has one icon everywhere.** The sidebar, the phone tab bar, the Home quick link and the website's app preview all show Studio as three timeline bars. It used to be chat bubbles in one place, sparkles in another and sliders in a third.
- **The full sidebar starts at 840 px** instead of 768 px. Between 768 and 839 px you now get the tablet rail, and the Studio and the side panels use their narrow layouts.
- **The header has no background.** It sits on the page like the panels do, and on pages that scroll it scrolls away with the page instead of staying pinned.
- **Open in Studio and Extend are on every Library row.** They were buried in the ⋯ menu. Now each row has labelled buttons for them (Extend on music only), and they head the ⋯ menu too. **Open in Studio** asks whether to open the sound whole or split it into stems first, with a lane per stem; a stem or an edit opens whole straight away. Without a separator model the stems choice says what to install and links to Models. **Split into stems…**, which leaves the stems in the Library, is in the ⋯ menu. Extend works from the combined Library as well and opens the Music page with the edit set up, in the order you had the list sorted.
- **Bigger Library rows.** Taller rows, larger cover tiles, names and filter controls, and a line under the title saying what you can do with a sound.
- **The desktop app's sidebar has a Home entry.** The desktop window has no logo to click, so Home sits at the top of the sidebar and takes you back to the dashboard.
- **The desktop title bar lines up with what is under it.** The sidebar button sits above the sidebar's icons, and with the sidebar folded the back button sits above the page's left edge.
- **Links to websites open in your browser in the desktop app.** A link to GitHub, mirli.app or anywhere else off your computer used to open a bare window inside Mirli on Windows and do nothing on macOS and Linux. It now opens in your default browser, where you are signed in.
- **The mirli.app home page opens with sounds you can play.** Six example renders sit around the headline as cards, each drawn as its own waveform; press one to hear it. On a narrow window they are one row that scrolls sideways. The app screenshot now follows below.

### Fixed
- **Deleting a session works when its sounds have edits or stems.** It used to fail with a server error. Edits and stems kept outside the session stay in the library and only lose their link back. A session with a sound on a story's timeline is refused with a message naming the story, instead of a server error.
- **Extending a sound past a model's maximum length works.** The extend was meant to run in several passes, each continuing from the last one's end, but the request was refused before it started. Other generates past the maximum are still refused.
- **A new desktop install can make sound without a command line.** The desktop app does not ship the audio.cpp runtime, and nothing in the app installed it, so every model download failed with "isn't on this machine yet". A model's first download now installs the runtime before the weights, from the Models page, first-run setup and the API alike. The Models page says when the runtime is missing and has **Install runtime**, as do a **Runtime missing** model's details and Settings → Models & engines. If `MIRLI_AUDIOCPP_BIN` points at a missing file, Mirli does not install over it and says to fix the path. Servers with downloads turned off (`MIRLI_DISABLE=downloads`) still refuse both.
- **Deleting a sound that has stems or edited versions works.** It used to fail with a server error. The stems and edits stay in the library and only lose their link to the original.
- **A sound on a story's timeline can't be deleted by accident.** Deleting it now stops with a message naming the story, instead of a server error. Take it off the timeline first.
- **"Normalise loudness" can be switched off.** Switching it off in Settings did nothing, because the server ignored the change. Over the API, `PATCH /api/settings` with `"normalize_lufs": null` now turns normalisation off.
- **Agents can see what each model supports.** `soundbox.list_models` over MCP now returns `supports` for every model: `lyrics`, `negative_prompt`, `seed`, `extend`, `cover` and `repaint`. The tool descriptions already told agents to check it there.
- **`npx soundbox` works after the first build of a fresh clone.** It used to need a second `npm install` after `npm run build`. Before the build, the command now says to run `npm run build`.

## [0.6.4] - 2026-11-25

### Changed
- **Theme opens a dialog.** The sidebar's **Theme** item now opens a dialog where you pick light or dark, the background behind the panels (Pixel, Smoke, Liquid, Gradient or None, each with a swatch), and whether it moves with your pointer and sound. Changes apply as you pick them. Settings → Interface still has the same choices.
- **Pixel is the default background** for new installs. If you already picked a background, or changed another interface setting, you keep what you had.
- **The Smoke background is calmer while music plays.** It still swells and speeds up with the sound, but less, and it eases into each beat instead of jumping. The smoke used to lurch on every kick once the app had been open a while. Its look when nothing is playing is unchanged.

### Removed
- **Calls are off for now.** Live voice calls aren't ready, so the Calls tab is gone and the server no longer serves the Call API. That also covers the Discord bot's calls. The code stays in the repo, and developers can turn calls back on with `VITE_CALLS=1` (app build) and `MIRLI_CALLS=1` (server).

## [0.6.3] - 2026-11-24

### Added
- **Calls: talk live with a character, by voice.** The new **Calls** page in the sidebar puts you on a voice call with Mirli or one of your characters: you talk, they answer out loud in one of your saved voices, and you can talk over them. A character is a name, a persona, a voice and an optional portrait (uploaded or drawn); Santa is built in, and **Make a call voice from a preset** turns a model's preset voice into one a call can use. You can switch character in the middle of a call. Calls run on the live voice worker (`live/voice`), a separate process on your GPU; start it with `npm start` there. It can answer with the local model, any OpenAI-compatible endpoint, or your own signed-in Claude Code (`LLM_PROVIDER=claude`, no API key). Voice only for now. See `live/README.md`.
- **Mirli in Discord.** `integrations/discord` is a bot that brings one of your characters into a Discord voice channel under the character's name: `/mirli join character:`, then switch character, voice or a one-off persona mid-call. It sees the same characters as the app and listens to one person at a time. See `integrations/discord/README.md`.
- **Agents can work in the studio you have open.** Three new MCP tools. `soundbox.studio_context` reads the open studio as it is on screen: tracks with their effects, every clip with its id and words, the playhead, the selection and the voices a line can be cast to. `soundbox.studio_apply` edits it with the same actions as the studio's own chat (mute, rename, move, fade, recast, write and read lines, effects, a generated take on a track, panels), and one action can cover many clips. Every edit goes through the studio's own controls, so it is on your undo stack. Ids the agent made up are dropped and reported, and deletes are held unless the agent passes `allow_delete`. `soundbox.search_docs` finds the parts of Mirli's own docs that answer a question. See "The open studio" in `docs/MCP.md`.
- **Mirli Cloud waitlist links on mirli.app.** The top nav, the home page and the download page point people without a graphics card to the Mirli Cloud waitlist at cloud.mirli.app.
- **Sandboxed mode for shared servers.** `MIRLI_SANDBOXED=1` runs Mirli for people who don't own the machine: folder browsing, profile folders, downloads, local models, custom endpoints, the update check, the server log and agent skill installs are off, and settings that name a path, an engine or a URL are locked. The guards match the route the server resolved, so an encoded path can't slip past them. `MIRLI_DISABLE` turns off single capabilities, and `GET /api/capabilities` reports what the server allows. See `docs/INSTALL.md`.
- **OpenAI-compatible speech routes.** Point anything with an OpenAI base URL setting at `http://127.0.0.1:17494/v1` and it can use Mirli for speech: `POST /v1/audio/speech` (WAV, 24 kHz PCM, and MP3 when ffmpeg is installed; streamed where the model can stream, or as `speech.audio.delta` events), `POST /v1/audio/transcriptions`, `GET /v1/models` and `GET /v1/audio/voices`. `voice` is a saved voice's name or id, or one of a model's own voices; a model name the server doesn't know, such as `tts-1`, falls back to the voice's model or a ready one. Reads are not kept in the library unless the request says `"keep": true`. With `MIRLI_API_TOKEN` set, the token is the API key. See `docs/API.md`.
- **Exit when idle.** `MIRLI_IDLE_EXIT_MINUTES` stops the server after that long with no requests, none still being answered and no jobs, for hosts that scale to zero. It shuts down the same way Ctrl+C does.
- **Model downloads resume, retry and check the disk first.** A download that is cut off continues from where it stopped (an HTTP `Range` request from the `.part` file) instead of starting again, also after a restart of Mirli. If the file changed upstream in between, or the server cannot continue it, it starts again from the beginning; size and SHA-256 are still checked before the file is put in place. A dropped connection, a stall, a 429 or a 5xx is retried up to five times with a growing wait, following `Retry-After`; a 401, 403 or 404 is not. Before any download starts, Mirli compares what is still to fetch plus 2 GB with the free space at the models folder, and says which sizes and folder are involved when it will not fit. The progress line shows the transfer rate and the time left. The reason a download failed is kept per model across restarts and shown on the Models page with **Retry**, or **Repair** for an incomplete model; `GET /api/models` returns it as `download_failure`. See "When a download is interrupted" in `docs/INSTALL.md`.
- **Checksums for the installers.** Each release now carries `SHA256SUMS.txt`, the SHA-256 of every installer, so you can check a download is the file the release built. `docs/DESKTOP.md` shows how on Windows, macOS and Linux.
- **A slim Docker image without audio.cpp** (`Dockerfile.slim`), for a server that only uses custom endpoints or other remote models; local models are off in it. CI builds it and checks that it starts. See `docs/INSTALL.md`.
- **Game music on /music.** A "Game music" table on mirli.app/music plays the themes, loops and choir stings from the /sfx pages (8-bit and chiptune scores, boss themes, a fanfare, chants) in the page's player, each linking to its sample page. ACE-Step 1.5 XL Turbo gets its own model page.
- **Hear an SFX prompt on more than one model.** Some samples on mirli.app's /sfx pages are now rendered on Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music and ACE-Step 1.5 Turbo: a switch under the prompt plays each take, and a "By model" filter shows one model's takes.

- **A moving background behind the panels.** The app, the desktop launch screen and the Mirli Cloud pages now draw a faint moving ground in the gaps around the panels, behind the sidebar and under the player. Choose it in Settings → Interface → Background: **Smoke** (the default) rolls in from a corner and your pointer blows it away; **Liquid** is warm colour you can stir; **Gradient** is a quiet wash of the accent from the corners; **Pixel** is a grid of soft lights that shows the spectrum of what is playing; or **None**. Each one reacts to your pointer and a little to whatever is playing; **Reactive background** turns both off and leaves it drifting. The sidebar's current page and hover are frosted glass over it. It listens without rerouting audio, so the output device you chose in Settings still applies. It draws one still frame when the system asks for reduced motion, and the old flat background where WebGL is missing. Colours are the `--ambient-*` variables in `app/src/index.css`.

- **The desktop app draws its own title bar.** On Windows and Linux the window has no system frame any more: one 40px bar across the top holds the sidebar button, back and forward, where you are, the page's own controls, the queue, search, and Windows-style minimize, maximize and close. Drag it to move the window and double-click it to maximize. On macOS the real traffic lights sit over the left end of the bar. In a studio the sidebar is hidden completely; hover the window's left edge or press the menu button to slide it out over the page. Pop-out panel windows keep the system frame. `MIRLI_DESKTOP_PORT` picks the port the desktop app runs its server on.

### Fixed
- Asking the studio's chat to hide a panel ("hide the library") now hides it. The studio reopened the panel straight after closing it.

### Changed
- **The MCP page fits on one screen, with setup for 14 clients.** mirli.app/mcp opens with the pitch and a connect card: the server URL, a client picker and the one thing to copy, plus an install link for Cursor, VS Code, Goose and LM Studio. Below it is a guide for each of Claude Code, Claude Desktop, Cursor, VS Code, Codex, Antigravity (formerly Gemini CLI), Devin Desktop (formerly Windsurf), Zed, Cline, Goose, LM Studio, opencode and Continue, with steps, config paths, how to check it worked and a link to that vendor's docs. The same guides are in the API & MCP reference, and `docs/MCP.md` has a section for each.
- **Voice Lab opens on a cast grid.** Every voice is a square tile in its own tint, with its name, kind and a play button for a clone's clip, the model and notes underneath; a switch beside the filters turns it into the list, and the choice is remembered. The header is a voice count, **New voice** and a ⋯ menu with Import; All, Cloned and Built-in are tabs as in the Library, and a Model pill replaces the per-family chips. The "Your voices" shelf and the page's explanation are gone, the voices are sorted by most used, and the detail panel's test read and Compare share one line.
- **mirli.app looks like the app.** Every page now sits in the app's own frame: the moving smoke ground behind everything, a slim icon rail down the left for the rest of the site, and each page as a floating rounded panel with the app's bar along its top (back, forward and `Mirli / Sound effects / Video game`). On /sfx and /music the jump-link rail is a panel of its own beside the page, as the app's Create panel is, and the player strip sits frosted on the ground under both. The rail has a light/dark switch. Phones keep the top nav. On /music the twenty-act section is now just "More samples", without the fictional-label framing.
- New screenshots of the 0.6 app in the README, on the site and in the press kit, with the Studio timeline second in the README. `npm run capture:media` takes them again from the app's mock backend, so they can be kept current.
- **The /sfx collection pages share /music's layout.** A left rail with jump links, sibling collections and a "Make your own" card, and the tile shelves on /music and /sfx are carousels with arrow buttons instead of a scrollbar.
- **Two setups: on this computer, or elsewhere.** First-run setup now starts by asking where sounds should be made. "On this computer" is the app as before. "Elsewhere" is a simple setup with nothing to download: renders go to a server you run or a hosted API with your own key, the Models page and pickers list only those models, and the settings for running models locally are hidden. Settings → Setup switches between them, and can keep the models already installed here in the simple setup; switching to it unloads a model left in memory. "On this computer" is preselected, and a server that can't run models itself skips the question.
- Agents and the app no longer pick a model that may charge you per render unless you choose it. A custom endpoint outside your machine, your local network and a private overlay network such as Tailscale (a hosted API used with your own key) is marked as metered: the composer never lands on it by default, and `soundbox.generate` and `soundbox.speak` without a `model` skip it and say how to name one. A voice made on a metered model is still read on it, since choosing the voice chooses its model.

### Fixed
- **Claude Desktop setup.** The docs told you to put an HTTP `url` in `claude_desktop_config.json`, which Claude Desktop does not support. It now connects through `npx -y mcp-remote http://127.0.0.1:17494/mcp`, or Mirli's own stdio bridge without Node.js.
- **Recent opens the sound, not a chat.** Clicking an entry under **Recent** in the sidebar used to replay that session as a chat on the old Generate page. It now opens the session's newest sound on its own library page (Music, SFX or Speech) with its details panel open. The entry stays highlighted, and anything made from that page's composer still joins the session.
- **Blown-out sound effects on mirli.app re-rendered.** Stable Audio 3.0 SFX breaks at 1.5 and 2.5 second lengths: over half the samples asked for those lengths came back as a steady hum or a wall of clipped noise in place of the sound. 77 sound effects are re-rendered: those, plus clips with clipping baked into the render and dry clicks sitting on hiss. Samples asked for 1.5 or 2.5 s now ask for the next whole second. Each was picked from four to six takes for no clipping and a real event rather than hum, and its seed is pinned. 20 of the 21 game-music pieces on the /sfx pages (8-bit and chiptune themes, choir stings) move from the SFX model and ACE-Step 1.5 Turbo to ACE-Step 1.5 XL Turbo, and the page copy says so.
- **Sound effect samples on mirli.app play at one loudness, without the noisy ones.** Every sample on the /sfx pages is levelled to the same loudness with a true-peak ceiling, so the list no longer jumps from a whisper to a shout or clips in the browser. Seven synth and UI samples that the model had rendered as hiss or hum (insert coin, shield hit, save chime, token accepted, magic coin, success chime, bright ping) are re-rendered on a pinned seed, and three of their prompts are reworded to the phrasing that renders cleanly.

## [0.6.2] - 2026-11-20

### Fixed
- **Scrubbing the player works.** Dragging the yellow ball on the player's timeline now moves playback there. The server sent sound files without byte-range support, so the browser (and the desktop app's window) treated them as unseekable and every scrub snapped back. `/files/{name}` now answers `Range` requests with `206 Partial Content`.

### Changed
- **A sound plays once and stops.** The bottom player no longer runs on to the next sound in the list when one ends. Two toggles beside the transport turn on **Autoplay** (play the next sound) and **Repeat** (loop this one); both are off by default and remembered in this browser.
- **A livelier splash screen.** While the desktop app starts, the mark plays a loop: rain falls into a puddle, the ripples swell into a sound wave, the wave folds into the M, the M opens into a pulsing ring and sinks back into the puddle. A slow amber glow breathes from the window's edges. Under the mark there is now just one status line and one thin progress bar, which also shows an update's download; tips take turns at the bottom edge instead of stacking under the status. Both settle to a still M when the app is ready, and stay still with reduced motion.
- **Desktop updates install at launch.** A new version now installs on the splash screen before the app opens, with its progress shown, and Mirli reopens on it. No more "Update available" dialog over the app after it has started, and on Windows no installer window: the per-user installer runs silently. The check gives up after 5 seconds when offline, and **Settings → Updates → Check for updates** still turns it off.
- **New screenshots.** The README and the mirli.app home page show the 0.6.0 redesign: the dashboard, the library with the player, the Create panel, the docked details panel, Voice Lab and the voice clone page.

## [0.6.0] - 2026-11-20

### Added
- **Export a MIDI take as `.mid`.** The MIDI panel and the piano roll can save the current take as a Standard MIDI File, at the roll's tempo and with each note's velocity. Render the part on another instrument, in a DAW or elsewhere, and drag the WAV back onto a lane.
- **MIDI takes keep their notes.** A take placed from the MIDI panel or the piano roll now stores its notes, tempo, instrument and cover prompt with the clip. Right-click the dry clip or its cover and choose **Edit notes** to open the take in the piano roll, fix it, and **Re-render dry** or **Re-render instrument**. The new audio replaces the old in place, and Undo brings the old take back. Clips placed before this are unchanged and stay audio only. `soundbox.get_story` and the segments API return the notes as `midi`.
- **Sampled instruments for the MIDI dry take.** The piano roll and the MIDI panel can render a take with real orchestral recordings instead of the synth: solo violin, violin section, cello section, harp, flute, clarinet, trumpet and French horn, from VSCO 2 Community Edition (CC0). Each is a separate download of 25-75 MB from **Samples** next to the Instrument menu; nothing is bundled. Place dry and Generate instrument use the samples, and the cover pass keeps the notes better from a real instrument than from the synth. The synth presets stay the default, and a take whose samples are missing renders on the synth and says so.
- **Voice clips transcribe themselves.** On the clone page each clip (an upload, a recording or a library sound) gets its transcript filled in automatically when a transcription model is installed, and every clip has a **Transcribe** button; the words stay editable. Transcription runs on Qwen3-ASR 0.6B through audio.cpp (Apache 2.0, about 1.2 GB, opt-in from the Models page), and the API gains `POST /api/transcribe`, which returns the text and language.
- **Linux desktop packages.** Releases now include an AppImage and a `.deb` for x64 Linux, built on Ubuntu 22.04, so they run on glibc 2.35 and newer. They have not been tested on a real Linux desktop yet, so reports are welcome. `docs/DESKTOP.md` covers installing and the NVIDIA blank-window workarounds.

### Changed
- The header bar across the window is gone: the toggle, back and forward, the breadcrumb and a page's own controls are the first row of the page panel, and the logo stays at the top of the sidebar. The profile picker is an avatar at the foot of the sidebar, with the profile's initials.
- The sidebar runs the full height again with the logo at its top left, on the same line as the header bar, which now starts where the first panel starts and keeps the toggle, back and forward, the breadcrumb and a page's own controls such as the Studio's story title on one line. The project picker moves to the bottom of the sidebar.
- The Models page is one list with one search: a kind switch (SFX, Music, Speech, Separation) and Installed, Commercial use and Fits my GPU filters sit in one row, the extra audio.cpp models you can add are in the same list, downloads show progress in the row, and a click opens the model's details (licence, specs, settings, files, delete) in a panel on the right.
- **A slim header bar above the panels.** The logo, sidebar toggle, back and forward buttons, breadcrumb and project picker sit in one bar across the top of the window, and on Studio pages it carries the title, Export, the Columns/Canvas switch and the Panels menu. Every panel is the same height between the bar and the player, and the player lines up with the panels above it. Create and Library come first in the sidebar. Music uses the same list page as SFX and Speech, with Extend and Cover in each track's menu. Sound lists drop their column headings and inline waveforms, and right-clicking a row opens its menu.
- **Panels resize.** Drag the inner edge of the Create panel or a details panel to make it wider or narrower; Mirli remembers the width, and a double-click resets it. The Library splits All, Music, SFX and Speech into tabs, pages fill the window, the sidebar sits on the background without a frame, and the header loses the rule between the back buttons and the breadcrumb.
- Settings are grouped by what you are trying to do and searchable (Ctrl/Cmd+K or `/`). Each setting saves as you change it and says so on its row, marks when it differs from the default with a one-click reset, and can be linked to directly with `#/settings?s=<id>`. Clearing the Hugging Face token and re-running first-run setup sit together at the end and ask before they act.
- The music and sound effect pages on mirli.app look like the app: tracks and samples are listed as rows with a play-on-hover tile, length, model and licence; collections are shelves of square tiles; collection, track and sample pages open with a header and a Play button; and the player is a thin timeline with a yellow playhead you can drag while it plays.
- **Voice Lab reads like a voice library.** Chips filter by clone, built-in or model family; a "Your voices" shelf holds the most-read voices; every voice is a row with its kind, model and read count, and the avatar plays the reference clip. Clicking a voice opens a side panel with its test read, reference clip and recent reads; the rarer actions sit in a ··· menu.
- Adding a voice is now a page instead of a dialog. **Add voice** in the Voice Lab opens Voice Creation, with a card for each way to make one: clone, a model's built-in voice, or import a voice file. Cloning gathers several uploaded or recorded clips at once, each with its own transcript, and a ring shows how much audio you have against the 90-second limit. *Make a voice from this* on a sound lands there with the sound as the first clip.
- **The Library is a tracklist.** Each sound is one row with its tile, name, licence, model and length; the row that is playing is marked with a thin yellow line, and the window is two floating panels with the player running full width beneath them. On the Music page the Quantity and Create controls stay in reach as the form scrolls.
- **Soundbox is now Mirli.** The site, page titles, share cards, press kit, blog, README, docs and issue templates use the new name, and the README and docs link to https://mirli.app. Nothing you rely on moves: the `soundbox` command, the `soundbox.*` MCP tools, the Docker image, the GitHub repository and the installer file names keep the old name for now, and existing installs carry on as they were. The home page, the download page, the press kit and the README each say once that Mirli was formerly Soundbox.
- The app and the server now say Mirli: the sidebar, settings, onboarding, the MCP server name and instructions, tool descriptions, CLI help, log lines and the bundled skills. Environment variables are read as `MIRLI_*` first, and the old `SOUNDBOX_*` names are still accepted, so existing Docker and MCP client configs keep working. A new install keeps its data in `~/.mirli`, and an existing `~/.soundbox` is used as long as there is no `~/.mirli`. Browser settings carry over on their own. The `soundbox.*` MCP tool names and the `soundbox` command stay as they are.
- **The desktop installer and start-up screen are on brand.** The Windows installer has its own side and header art in place of the stock wizard, and its description reads "Sound, music and voice". The start-up screen uses the new palette, shows three steps as the app boots, and the mark morphs from the M into a sound wave while it works. The window title, start-up messages and update prompt say Mirli.

### Removed
- **Blog read-alouds, for now.** The Listen card, the docked player and the paragraph highlight are gone from blog posts, along with the recordings, their timing files and `scripts/blog-narration.mjs`. The recordings said the old name, and the feature can come back from git history when the posts are re-voiced.

## [0.5.0] - 2026-11-18

### Added
- **A daily update check, which you can turn off.** Once a day at most, a running Soundbox asks whether a newer version is out. The request carries the version and the platform and nothing else: no install ID, no account, no cookie. The project counts requests per day, version and platform to learn roughly how many copies run and on which versions. When there is a newer version, Settings and the sidebar say so and link to the release page; nothing is downloaded for you. Turn it off in Settings → Updates or with `SOUNDBOX_UPDATE_CHECK=0`, and no request is sent; the desktop app's installer prompt is skipped too. `docs/PRIVACY.md` lists everything the app sends on its own.
- **Hosted providers with your own key.** Custom endpoints have presets for ElevenLabs sound effects, music and speech, and for ACE-Step on fal, used with your own account. The provider bills you directly, and Soundbox takes no cut. Endpoints can send the key in any header with any prefix, download audio from a link in a JSON answer, and put `{{voice}}` or `{{language}}` in the URL.
- **An optional access token.** Set `SOUNDBOX_API_TOKEN` and every API, MCP and file request needs it, so a Soundbox on a rented GPU or a LAN box is no longer open to anyone who can reach its port. The web UI asks for the token once and stays signed in for 30 days; scripts and MCP clients send it as a bearer header, and the stdio bridge and CLI pick it up from the environment. The health check stays open, and wrong tokens are rate limited per address. Off by default, so a desktop install is unchanged.
- **Streaming speech.** `POST /api/speak/stream` speaks a line and sends the audio while it's still being generated, as server-sent events or raw 16-bit PCM, for game dialogue and chat agents. Closing the connection cancels it; nothing is saved unless you ask. Models that can stream report `supports.streaming`, read from the audio.cpp build's own model specs. See `docs/STREAMING.md`.
- **Render and wait.** `POST /api/render` runs one generation or speech job and answers with the WAV once it is done, so a single request gets a file back. If the caller hangs up, the job is cancelled. New **Another Soundbox** endpoint presets use it, so one Soundbox can send its renders to another one, such as a desktop with a bigger GPU.

### Changed
- The sounds the site lets you play are better matched and level-matched. The home page's example chips now play a sound made from exactly the prompt in the box (the old ones played a near match), there is a new sung song with its lyric sheet, two new instrumentals, a coin pickup and a voice clip that no longer says the product's name, and every clip sits at the same loudness (-18 LUFS, peaks under -1 dBTP) so none is suddenly louder than the last. `site/public/examples/renders.json` records how each new one was made, and `scripts/check-examples.ts` checks the list against it.
- The home page is reordered and shorter: the pitch and a system-aware Download button, five things it does (each with a playable real sound and a link to its page), the running app, a "Soundbox next to a hosted service" table, the models, agents and API, an FAQ, then the installers. The animated pillars and the Local, Prompting and Getting started sections are replaced by these; the comparison and FAQ text is shared with the search landing pages.
- The README and the install docs send people to https://mirli.app/download/, which picks the installer for their system, instead of the GitHub releases page.
- Five search landing pages, in the sitemap and linked from the home page footer but not the top nav: `/alternatives/elevenlabs`, `/alternatives/suno`, `/make/sound-effects`, `/make/game-audio` and `/make/voiceovers`. Each has a playable real example, a numbered list of what it does, a screenshot, an FAQ with structured data and the installers; the alternative pages carry the README's comparison table.
- Pages that talk about a sound now let you play one: the home page's example chips (one real render each, with its prompt), the model cards and model pages, the MCP page's vault door, and a new "Hear a voice" section on the voices page. A new `scripts/check-examples.ts` checks each example still matches the SFX and music catalogues.
- The home page's first screen has a Download button that names your system (Windows, Mac or Intel Mac) and links straight to that installer, with the version and size under it. A row of all three installers, with yours marked, sits in Getting started. A phone or Linux visitor gets a plain Download link to the download page.
- A new look for the app and the site: warm paper by day and dark grey at dusk, with one accent, a beak yellow that marks where sound is playing. The mark and app icon are a one-line M (a sound wave that turns into the letter). Titles are Big Shoulders Display in capitals, labels and readouts are typewritten in Courier Prime, corners are soft and buttons are pills.
- Every blog post can be listened to, read by a new, softer Soundbox voice (Bea, on Chatterbox). The post page has a Listen card, a player that docks to the bottom with 15-second skips and 0.75× to 2× speed, and a highlight that follows the paragraph being read; click a paragraph to jump to it.
- The site's download page has a new design: a full-width hero, the Soundbox film in a frame that flattens as you scroll, live GitHub numbers and a card per installer.

### Fixed
- The site opens each new page at the top instead of keeping the scroll position of the page you came from. A link with a `#section` still goes to that section, and the back button returns you to where you were.
- Fish Audio S2 Pro cloning: save a Reference Transcript for each voice clip, pass the selected voice's transcripts in combined-audio order in Speak and Script Builder, and report missing transcripts before synthesis. Translate request options to audio.cpp's HTTP `options` map so the runtime receives them.
- `soundbox ps` asked the server for `/models` instead of `/api/models`, so it always reported that no server was running.
- Security: updated dependencies with open advisories: the system information library, the HTTP server adapter, and the desktop updater's zip support (Dependabot alerts).

## [0.4.1] - 2026-10-29

### Added

- **Device tools for agents.** `soundbox.add_device`, `soundbox.set_device`
  and `soundbox.remove_device` put a device on a story track, turn its knobs or
  bypass it, and take it off, with the same eight kinds, knobs and ranges as the
  studio's rack. Over-range values land at the end of the knob and are reported;
  unknown knobs are an error. An open studio shows the change as it lands.
  `soundbox.get_story` now returns each track's chain. Devices are still heard
  on the timeline only; `export_story` mixes dry.

- **Docker images publish with each release.** When a release is tagged,
  `ghcr.io/hamsanders/soundbox:<version>` and `:<version>-cuda` are built and
  pushed automatically; a full release also moves `latest` and `cuda`.
- **A download page on the site.** `/download` links the latest release's
  installers directly, picks the visitor's OS, plays the 30-second Soundbox
  film and shows live GitHub stars, downloads and forks. Every Download CTA on
  the site points at it.
- **Prebuilt Docker images.** `ghcr.io/hamsanders/soundbox` is published per
  release (`:vX.Y.Z`, `:vX.Y.Z-cuda`, plus `:latest` and `:cuda`) by a manual
  `docker-publish` workflow. `docker compose up -d` now pulls the image instead
  of building; to build from the checkout, add `-f docker-compose.build.yml`
  (see docs/INSTALL.md). amd64 only.
- **`SOUNDBOX_LOG_LEVEL`.** Sets the server's log level (`debug`, `info`,
  `warning`, `error`, `critical`) when `--log-level` isn't given. Unlike the
  flag, it reaches `npm run dev`, Docker and the desktop app. The startup banner
  shows the level in force, and an unknown value warns instead of being
  silently ignored. `debug` now logs each request to the prompt assistant,
  artwork and custom endpoints (URL, status, timing; never keys or prompts).
  Before this there were no debug lines at all, so `--log-level debug` showed
  nothing extra. (#22)
- **Press kit on the website.** `/press/` collects quotable descriptions, a
  fact sheet, the launch films with direct MP4 downloads, screenshots, GIFs
  and the mark for anyone writing or filming about Soundbox, and the landing
  page footer links to it.

### Changed

- **Device racks are stored with the story.** Each track's chain is saved on
  the server next to its name, mute, solo and volume
  (`PATCH /api/stories/:id/tracks/:n` takes `devices`), instead of in the
  browser's localStorage, so it reaches other windows and machines and follows
  its lane when a lane below it is removed. A rack saved by 0.4 is moved up the
  first time its story is opened. A dial sweep is saved once the dial settles,
  not on every step.

### Security

- **Dependency updates for the open Dependabot alerts.** Vite, the MCP SDK,
  Fastify, Hono, js-yaml, brace-expansion, proxy-addr, source-map-js,
  postcss-selector-parser and the app's react-router move to patched releases.
  The server's zod moves to 4.6.7 (the 3.x line has no fix for the
  oversized-collection memory issue).
- **Code-scanning fixes.** The MCP endpoint's trailing-slash trim no longer
  backtracks on a long run of slashes, profile ids are checked before they are
  joined into a path that delete can remove recursively, HTML-tag stripping in
  the docs search and heading plugin repeats until nothing is left, and the
  release scripts escape every regular-expression character.

### Fixed

- Trackpad gestures work on the story timeline. Only a pinch (or Ctrl+wheel)
  zooms now; a two-finger swipe pans left and right and a two-finger scroll
  moves the lanes up and down, where before every scroll was read as a zoom.
- **macOS: the server starts again.** The ad-hoc signed app gave its bundled
  Node the hardened runtime without the JIT entitlements, so Node died with a
  trace trap before writing a log and the app said the server did not start in
  time (0.3.0 and 0.4.0). Ad-hoc builds now leave the hardened runtime off, and
  every build embeds Node's entitlements for when a Developer ID build turns it
  on. (#71)
- Soundbox starts again on libraries from the voice-profiles era. Their old
  `voice_samples` table stopped the server with "no such column: voice_id"
  before it could write a log. The table is now renamed to
  `voice_samples_legacy` and kept, not dropped.
- **Prompt assistant and artwork base URLs ending in `/v1`.** Soundbox added
  `/v1/chat/completions` or `/v1/images/generations` to the base URL as typed,
  so the `…/v1` form most servers document became `/v1/v1/…` and a 404. The
  path is now joined without doubling, so a root, `…/v1`, `…/sdapi/v1` or the
  full endpoint all work. Errors name the full URL tried, and a 404 explains
  what to check. (#22)

- **Studio assistant: add a device, then set it.** A plan that added a device
  and then turned its knobs applied the second step to the rack as it was
  before the plan, which wrote the new device back out again.

## [0.4.0] - 2026-10-25

### Added

- **Studio: canvas layout and pop-out windows.** The studio can lay its
  panels out as free cards on a grid instead of three columns: drag a card's
  header to move it, drag its edges to resize it, and Panels → Tidy puts it
  back. Positions are remembered per builder. Any panel can also leave the
  studio for a window of its own, so you can put it on another monitor. Drag
  its header past the edge of the window, or press its pop-out button. A
  popped-out panel shares the studio's state, opens its menus in its own
  window and passes keyboard shortcuts through. Closing the window puts the
  panel back, and docking or closing the panel, or leaving the studio, closes
  the window. The desktop app opens these as native windows.
- **Failure cards.** A generation or download that fails now says what
  happened, why, what to do and what is kept, with up to two fix links, Retry
  where a retry can help, the raw text under Details and a Copy diagnostic
  button, in place of a bare red line or a toast. The server classifies the
  common causes (GPU out of memory, system memory, paging file, missing
  runtime, model not downloaded, corrupt model file, stalled or truncated
  download, Hugging Face gated or unreachable, disk full, timeout) in
  `server/src/failure.ts`; jobs carry the result as `failure`. A failed
  generation also stays on the Library page as a card instead of vanishing.
- **Command palette.** Ctrl/⌘+K now finds sounds, stories, voices and models
  as well as pages: a sound opens, a story opens in its builder, a model
  loads, downloads or unloads from the row. Settings rows appear once you
  type. On a page with a composer the first row is Generate, or Cancel while
  a job runs. `?` opens a keyboard cheatsheet.
- **Script Builder: paste a script.** Paste a scene or a passage and
  Auto-cast reads the speaker cues and "said X" attributions, hands each
  character a voice (a voice of the same name if there is one, otherwise the
  next unused one) and adds the lines; or split prose into lines by
  sentence, paragraph or chapter with a longest-line limit. An empty script
  offers Add first line, Paste a script and Load sample.
- **Library.** Every row carries its recipe (model, length, seed, steps,
  CFG, and whether it was extended or covered) so two takes of one prompt
  can be told apart; the sound page has a "How it was made" list with Copy
  recipe. A sound's menu has Send to: add it to a story, open it in the
  studio, or make a voice from it in the Voice Lab. The tag, model,
  favourites and by-agents filters fold behind a Filters button whose
  summary shows each chosen value as a chip that clears itself.
- **Models page.** Packs: one Install for a sensible model each for sound
  effects, music and voice at Fast, Balanced, Quality or Max, with the size
  to download; the category tabs say how many of each are on this machine;
  a model whose download stopped shows as Incomplete with Repair, which
  fetches only what is missing; and a Self-test in a model's details renders
  one second through the normal path and reports the time and device without
  saving anything (`POST /api/models/:id/selftest`).
- **README.** Shorter and faster to scan: a Make / Arrange / Connect table,
  a hardware table, profiles, an "install with a prompt" block for coding
  agents, and the source, Docker and API sections folded. `docs/INSTALL-AGENT.md`
  is the runbook that prompt points at.

### Changed

- **Composer.** The Generate button keeps one width and names the running
  job's stage ("Loading model", "Generating 42%"), Cancel keeps its place
  instead of pushing the pills about, a progress strip runs along the card's
  bottom edge, and whatever stops a run is said in one sentence with the link
  that fixes it rather than a greyed-out button.
- **Sidebar.** Each area's icon carries its own hue, the sidebar folds to an
  icon rail on studio, Music and Voice Lab pages (with a "keep expanded"
  preference in Settings → Interface and on the rail itself), and the device
  row in the footer opens a panel with the GPU, VRAM in use, the loaded model
  and an Unload button that frees the memory without a trip to Models.

## [0.3.0] - 2026-10-24

### Added

- **Custom endpoints.** Settings → Endpoints sends sound effects, music or
  speech to a server you already run (LocalAI, an OpenAI-compatible speech
  server) instead of downloading the model. The request body is a JSON
  template with variables such as `{{prompt}}`, `{{lyrics}}`, `{{bpm}}` and
  `{{key}}`. Each endpoint appears in the model pickers. WAV and PCM are read
  directly; other formats need ffmpeg. Endpoints outside the local network
  are marked, since prompts leave the machine. See `docs/ENDPOINTS.md`. (#22)
- **Updates in the desktop app.** On launch, an installed copy checks for a
  newer release and offers to install it and restart. Models and projects are
  kept. Copies installed before this version need one manual download to get
  it.

### Fixed

- **GPU name and VRAM on NVIDIA.** `/api/health` reports the GPU's name and
  its total and free VRAM from `nvidia-smi`, for the first GPU in
  `CUDA_VISIBLE_DEVICES` or GPU 0, so the sidebar, Settings and onboarding show
  them instead of only "cuda". Other GPUs still report `null`. (#17)
- **`SOUNDBOX_ALLOWED_HOSTS` behind a reverse proxy.** The server's `Host`
  check now accepts the names in `SOUNDBOX_ALLOWED_HOSTS`, so `soundbox` on
  `127.0.0.1` behind Caddy or nginx no longer answers 403 "Forbidden host" to
  every request. Before, the variable only reached CORS and `/mcp`. A bare
  `host` matches any port and `host:port` only that port, the same in every
  check. (#22)
- **Dev mode from another machine.** `npm run dev` passes
  `SOUNDBOX_ALLOWED_HOSTS` to Vite's `server.allowedHosts`, and a new
  `SOUNDBOX_DEV_HOST` sets the address Vite listens on. Both are unset by
  default, which keeps the dev UI on localhost. (#22)

## [0.2.0] - 2026-10-23

### Added

- **Compare voices.** The Voice Lab reads one line in two to four voices side
  by side, so a cast can be chosen by ear.
- **A new look.** Graphite surfaces with a faint teal cast, teal kept for what
  is sounding, selected or focused, each sound's own envelope as its icon, and
  mono numerals for times, seeds and sizes. Applied through the shared
  components, in both themes.
- **MCP progress notifications.** Tools that wait on a job (`generate`,
  `speak`, `speak_story`, `separate`, `export_story` and the rest) send
  `notifications/progress` when the request carries a `progressToken`, so a
  client with a short tool-call timeout no longer drops a long music render.
- **Docker.** `docker compose up -d --build` runs the server and web UI
  headless with the audio.cpp runtime inside; CPU by default, CUDA with
  `docker-compose.cuda.yml`. See `docs/INSTALL.md#docker`.
- 19 opt-in catalog entries for models that audio.cpp 0.9.2 runs: MiDashengLM-Gen
  and ControlFoley (sound effects), ACE-Step 1.5 XL Turbo and SFT, HTDemucs
  6-stem, MeanVC2, and TTS from Chatterbox Turbo, Kokoro, CosyVoice 3, Maya1,
  BreezeTTS 2, FireRedTTS3, VoxCPM 1, KittenTTS, MagpieTTS, KugelAudio,
  Irodori v4.1 Anime and Soprano. MiDashengLM-Gen, HTDemucs 6-stem and
  Chatterbox Turbo were run end to end. See `docs/new-models-2026-10.md`.
- `duration_option` catalog field, for a `gen` family that takes its length
  under its own option name. A `gen` entry with `supports.steps` or
  `supports.cfg` false is no longer sent a step count or guidance scale.
- **Several clips per voice.** A cloned voice can hold up to five clips of the
  same speaker, added by upload or recording in the Voice Lab's Clips dialog or
  by `POST /api/voices/{id}/samples`. They are levelled and joined into the one
  reference the model reads.
- **Reference clip checks and tidying.** A clip under 1 s, over 60 s or almost
  silent is refused with a reason. "Tidy the clip" cuts silence off the ends and
  pulls back a clipping peak, without making the clip louder.
- **Per-voice history.** Each voice card shows how many sounds were read in it
  and opens them; `GET /api/sounds?voice_id=` and the MCP `list_sounds` tool
  filter by voice.
- **Voice export and import** as a `.soundbox-voice.json` file with the clips
  inside.

### Fixed

- A line cast to a cloned voice is read on the model that voice was made on
  when no model is passed, instead of whichever model happened to be ready.
  In a story with mixed voices, each line uses its own voice's model.
- After the audio.cpp server restarts, a model Soundbox thought was still
  loaded is reloaded instead of every request failing with "unknown model id".
- `soundbox model install audiocpp` handles audio.cpp 0.9.x releases. It
  fetches the `cudart` runtime package beside a CUDA build. It picks the CUDA
  build the driver supports, matches Linux's `ubuntu` assets, and skips the
  `lib`, config and Colab packages, which contain no CLI.

## [0.1.0] - 2026-10-07

Initial public release, MIT-licensed. Everything below is new.

### Added

- **Sound effects** from a text prompt, with duration, seed, steps, CFG and
  negative prompt exposed; every generation is saved with its parameters so it
  can be regenerated, varied or reused.
- **Music**, instrumental or sung from a `[verse]`/`[chorus]` lyric sheet, with
  extend, cover and repaint on models that support them, and stem separation
  into drums, bass, vocals and other.
- **Speech and voices**: text-to-speech, voice cloning from a clip or the
  microphone, voice conversion, and a Voice Lab whose voices are cast onto
  lines of a multi-character script.
- **Studio**: a multi-track timeline with per-track effects, MIDI input, a
  piano roll, recording and one-click mixdown, plus an assistant chat that
  proposes edits as a plan you confirm.
- **MCP server** (21 tools) for Claude Code, Cursor and other MCP clients, an
  Agents page showing every call each client made, and an **HTTP API**
  (see `docs/API.md`).
- **Local model runtime** via [audio.cpp](docs/AUDIOCPP.md): one managed
  native binary with CUDA/HIP/Metal/Vulkan/CPU backends, no Python required.
- **Licences up front**: each model's licence and commercial-use status is
  shown before download, and non-commercial weights need explicit confirmation.
- **Local library**: one SQLite file and a folder of WAVs under `~/.soundbox`;
  works offline once weights are downloaded.
- **Desktop app** for Windows and macOS (Apple silicon and Intel), built on
  Tauri 2: an installer that carries its own Node and server, starts and
  supervises the server, and stops it on exit. Not signed yet.
- Optional local **artwork** (cover art, voice avatars) via stable-diffusion.cpp.

### Security

- Native binaries (`audiocpp_cli`, `llama-server`, `sd-server`) are verified
  against a published SHA-256 before install; unverifiable downloads are refused
  unless `SOUNDBOX_ALLOW_UNVERIFIED_BINARIES=1` is set.
- The server binds to loopback by default, rejects non-loopback `Host` headers,
  trusts only an allowlist of browser origins (its own, the Vite dev server and
  `SOUNDBOX_ALLOWED_HOSTS`), and requires JSON or an `X-Soundbox` header on
  mutating API requests.

[Unreleased]: https://github.com/mirli-ai/soundbox/compare/v0.11.0...HEAD
[0.11.0]: https://github.com/mirli-ai/soundbox/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/mirli-ai/soundbox/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/mirli-ai/soundbox/compare/v0.8.0...v0.9.0
[0.8.1]: https://github.com/mirli-ai/soundbox/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/mirli-ai/soundbox/compare/v0.7.3...v0.8.0
[0.7.3]: https://github.com/mirli-ai/soundbox/compare/v0.7.2...v0.7.3
[0.7.2]: https://github.com/mirli-ai/soundbox/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/mirli-ai/soundbox/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/mirli-ai/soundbox/compare/v0.6.4...v0.7.0
[0.6.4]: https://github.com/mirli-ai/soundbox/compare/v0.6.3...v0.6.4
[0.6.3]: https://github.com/mirli-ai/soundbox/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/mirli-ai/soundbox/compare/v0.6.0...v0.6.2
[0.6.0]: https://github.com/mirli-ai/soundbox/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mirli-ai/soundbox/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/mirli-ai/soundbox/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/mirli-ai/soundbox/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/mirli-ai/soundbox/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mirli-ai/soundbox/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/mirli-ai/soundbox/releases/tag/v0.1.0
