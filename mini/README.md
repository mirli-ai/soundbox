# Mirli Web

Run `npm ci` at the repository root, then `npm run mini:dev` or
`npm run dev -w mini -- --port 5174` alongside `npm run site:dev`.
Production uses `npm run site:build`. The site links to `/mini/` unless
`VITE_WEB_URL` is set. Choose a single canonical creator origin to keep
IndexedDB, model caches and preferences together. A local sound link works
only in the browser profile and origin where it was saved.

The workspace pins a packaged build of [Mirli.js](https://github.com/mirli-ai/mirli.js)
in `vendor/`. Build and test that repository before replacing the tarball.
Run `npm test -w mini` for offline tests. No model weights are bundled.
The free splitter uses stereo placement. HTDemucs is separate, experimental
and limited to scientific use per the weight provider.

## Rights acknowledgment

Mirli claims no ownership of user inputs or outputs. Users confirm rights to
their inputs and accept each model’s terms before first use. Acceptance is
saved per model in localStorage, with a page-only fallback. Changes to the
license or terms version trigger a new review. Each recording still requires
permission before splitting. When usage counts are enabled, model_terms
counts reviews shown, accepted and cancelled by model. Remembered choices
do not count again. These totals cannot identify who agreed.

## Google Analytics reporting

The web creator loads GA4 only after opt-in, on supported production origins
with counts allowed. The tag runs inside the empty measure/ document to keep
automatic measurements away from the editor. Mini events start with mini_.
The regular website still records web_open_click separately.

For internal testing open /mini/?mirli_internal=1 before testing in each
browser profile. This skips Mini counts and GA4, including GA4 on subsequent
main-site loads on the same origin. Use /mini/?mirli_internal=0 to reset.

To authorize the local reporting command, enable the Google Analytics Data
API and Google Analytics Admin API in the Google Cloud project. Create a
Desktop OAuth client, keep its JSON outside the repository and run:

```sh
uv run scripts/mini-analytics.py --login /path/to/desktop-client.json
uv run scripts/mini-analytics.py --days 7
```

Sign in with a property Viewer. Only analytics.readonly is requested.
The OS keyring stores the refresh credentials. Application Default Credentials
also work when no keyring entry exists. Setting GA4_PROPERTY_ID to the numeric
property ID skips Admin API discovery. Never put credentials in Vite variables.
Run python scripts/test_mini_analytics.py for the offline report fixtures.

Counts cover consenting browsers. A repeat open on the first UTC day is
mini_repeat_open. Later days emit mini_return_open. Days 1 and 7 count
one return per browser profile on that UTC day. Rates compare completed
return days with first opens shifted back by the corresponding interval.
GA property time zones, cleared storage, blockers and incomplete data can
affect estimates. mini_generated_export counts the first successful export
request per newly created take in that tab, excluding splits. The ratio uses
distinct exporters and creators in the report window. Loads still pending on
page exit emit mini_load_abandoned on a best-effort basis. Cancellations
and errors have separate events.

## Usage counts

The public website tracks installer and web entry clicks through its existing
analytics configuration. In the browser creator, production builds on
mirli.app and web.mirli.app post only the dimensions in `src/metric-schema.ts`
to `/api/web-metrics/`. Development and preview hosts are excluded.
Use the existing Neon DATABASE_URL or POSTGRES_URL. The function initializes
its tables on first use. GET with a Bearer COUNTS_TOKEN returns daily counts
for the last 90 days. Counts are events, including repeat plays and clicks.
They are susceptible to bots. There are no unique-user or cross-session joins.
Model ready means load completed. Save means IndexedDB committed. Audio export
means a browser save was requested. The browser cannot confirm a disk write.

For optional private feedback, set a separate high-entropy PROMPT_REVIEW_TOKEN
on the server and VITE_PROMPT_SHARING=true at build time. Never expose either
token in frontend variables. GET with the review token at
`/api/web-metrics/?view=prompts` returns up to 500 submissions from the last
30 days. The user must confirm each one. Only the displayed text, model,
export-request flag and submission time are stored. No automatic prompt
collection. Up to 1,000 submissions per database day. Expired rows are purged
on submissions and authenticated reads. Schedule a daily authenticated read
for cleanup during idle periods. Keep request body logging disabled and apply
host rate limits before enabling public submissions. Treat all text as untrusted.
