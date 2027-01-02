// Env vars fall back to their pre-rename SOUNDBOX_* names (src/env.ts), so a
// SOUNDBOX_* left in the developer's shell would leak into every test that
// clears the MIRLI_* name to get a default. Drop them; renameFallbacks.test.ts
// sets the ones it needs.
for (const name of Object.keys(process.env)) {
  if (name.startsWith("SOUNDBOX_")) delete process.env[name];
}

// Calls are on by default, and without this every app a test builds would
// write the shared call secret into the developer's home folder.
process.env.MIRLI_CALL_SECRET ??= "test-call-secret";
