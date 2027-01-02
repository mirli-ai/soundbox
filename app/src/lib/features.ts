/**
 * Build-time feature flags (`VITE_*`), each with a server flag to match.
 *
 * Calls (live voice calls with characters) are on. `VITE_CALLS=0` builds the
 * app without them, and `MIRLI_CALLS=0` stops the server serving the Call API.
 *
 * Singing (training a singing voice, Convert Vocals, text to vocals) is off
 * until it is ready, so the code keeps compiling and its tests keep running
 * while nobody can reach it by accident: `VITE_SING=1` shows the pages, and `MIRLI_SING=1` serves the
 * training API. The older `POST /api/convert` job stays on either way, because
 * speech conversion and the MCP server use it too.
 */
export const CALLS_ENABLED = import.meta.env.VITE_CALLS !== "0";
export const SING_ENABLED = import.meta.env.VITE_SING === "1";
