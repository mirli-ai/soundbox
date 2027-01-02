# Privacy: what leaves your machine

## Mirli Web

The web creator runs on your device. Your browser stores WAV files, prompt and
speech text, lyrics, generation settings and library details in IndexedDB.
Anyone using that browser profile can open them. Clearing site storage removes
them. Models and examples are fetched from their hosts when needed.

On mirli.app and web.mirli.app the creator sends daily usage counts to Mirli.
These include the model, type of action, browser GPU availability, prompt
length ranges, generation time ranges, model terms reviews, saves, plays and
export requests.
The counter stores no account, device ID, recording, filename or prompt text.
As with any web request, the hosting provider receives network information.
Turn off counts in **Privacy** in the sidebar. Do Not Track and Global Privacy
Control also disable counts.

If you select **Allow analytics**, the creator also loads Google Analytics.
Google receives browser and network information, a referring site origin and
activity such as model loads, generations and export requests. Cookies help
estimate distinct visitors, traffic sources and country. This browser stores
your first and last visit days and whether you generated audio to measure
return visits. The integration excludes your prompt text, lyrics, audio,
filenames and project links. You can turn off Google Analytics in **Privacy**
without disabling anonymous counts. Disabling counts also stops Google
Analytics in the creator. The public website has separate analytics settings.

Where available, **Share prompt with Mirli** lets you review and send one
prompt or speech script, its model and whether you requested an export in
that tab. This is separate from usage counts. Mirli can review submissions
for 30 days to improve generation. Older submissions are removed on the next
submission or report request. Do not share private information.

## Mirli Desktop

Mirli Desktop runs on your computer. Your prompts, lyrics, voices, sounds and
projects stay in the data directory, and generation never uploads them. This
page lists every request the app makes on its own, so you can check it.

## The daily update check

Once a day, at most, a running Mirli asks whether a newer version exists.

- **What is sent.** One `GET` to `https://mirli.app/api/update` with two query
  values: the version you run (`v=0.4.1`) and your platform (`p=win32-x64`).
  No body, no cookie, no account, no install ID, nothing about your sounds,
  prompts, files, hardware or usage.
- **What the project keeps.** A counter per day, per version and platform, such
  as "0.4.1 on win32-x64: 412 on 2026-11-17". That is how we learn roughly how
  many copies are running and which versions people are on. The request cannot
  be tied to you: there is nothing in it that identifies an install. As with any
  web request, the host can see your IP address. The endpoint's code
  ([`api/update.ts`](../api/update.ts)) neither reads nor stores it.
- **How often.** The time of the last answer is saved in your data directory,
  so restarting the app does not send another request the same day.
- **What comes back.** The newest release number and its GitHub release page.
  Mirli shows that an update is available. It does not download or install
  anything by itself, unless you turn on **Install updates automatically** in
  the desktop app.
- **Turning it off.** Settings → Updates → **Check for updates**, or set
  `MIRLI_UPDATE_CHECK=0` in the server's environment (Docker, services; the
  variable wins over the setting). Off means no request at all. `npm run dev`
  starts with it off.
- **A fork or your own host.** `MIRLI_UPDATE_URL` points the check somewhere
  else.

## The star count

While update checks are on, Mirli also asks `https://mirli.app/api/stars`
every 15 minutes for the project's GitHub star count, which the **Star**
button shows. That request carries nothing: no query, no body, no cookie, not
even your version. It is not counted, and the endpoint's code
([`api/stars.ts`](../api/stars.ts)) stores nothing. Turning update checks off
stops it too.

## The audio.cpp version check

While update checks are on and the runtime is Mirli's own install, opening
Models or Settings asks GitHub for the newest audio.cpp release
(`GET https://api.github.com/repos/0xShug0/audio.cpp/releases/latest`), at
most every 12 hours while Mirli runs. Nothing about your install goes with it.
GitHub sees the request, as for any download. The answer only decides whether
Models offers **Update runtime**; nothing downloads until you press it or
download a model that needs a newer runtime. Turning update checks off stops
it.

## Desktop app updates

The desktop app asks GitHub for the newest release when you open the update
window, and downloads it from GitHub when you press **Download and restart**.
With **Install updates automatically** on, it does both at launch. That setting
is off by default, and does nothing while update checks are off. GitHub sees
these requests, as for any download.

## Things you ask for

- **Model downloads** come from Hugging Face or GitHub when you press Download,
  or from a Hugging Face mirror if you set one. Mirli asks them for the files.
  It sends your Hugging Face token only if you saved one for gated models, and
  only to Hugging Face.
- **Removing noise from a recording** downloads an 11 MB model from audio.cpp's
  GitHub repository the first time. The recording stays on your computer.
- **Custom endpoints and hosted providers** receive the prompt and text you
  send through them. You add these yourself in Settings, and they are off until
  you do.
- **OpenTelemetry export** sends MCP call traces to the collector you name. Off
  until you set one.
- **The Mirli Cloud waitlist** gets the email address you type into the Mirli
  Cloud dialog when you press Join. Your Mirli server passes it to
  cloud.mirli.app; nothing about your install goes with it. The email you get
  back has a link that takes you off the list. After you join, the dialog may
  ask four optional questions: what you would make, what it is for, whether you
  have a graphics card that runs AI, and how you heard about Mirli. The answers
  you pick go to the same place when you press Send, and are stored with your
  address. Skip sends nothing.

Nothing else is sent. If you see a request that is not on this page, please
open an issue.
