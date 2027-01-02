import agents from "./agents";
import assistant from "./assistant";
import audiobook from "./audiobook";
import audiobookEditor from "./audiobook-editor";
import audiobookFiles from "./audiobook-files";
import calls from "./calls";
import cloudSignup from "./cloud-signup";
import consoleDesk from "./console";
import create from "./create";
import exporting from "./export";
import failure from "./failure";
import library from "./library";
import license from "./license";
import listen from "./listen";
import loading from "./loading";
import midi from "./midi";
import models from "./models";
import onboarding from "./onboarding";
import player from "./player";
import requests from "./requests";
import settings from "./settings";
import shared from "./shared";
import shell from "./shell";
import siteTracks from "./site-tracks";
import singing from "./singing";
import sound from "./sound";
import studio from "./studio";
import theme from "./theme";
import timeline from "./timeline";
import tours from "./tours";
import voices from "./voices";

/** By area name (`en/app/*.ts`). Loaded when the app's language is this one. */
export const app = {
  agents,
  assistant,
  audiobook,
  audiobookEditor,
  audiobookFiles,
  calls,
  cloudSignup,
  console: consoleDesk,
  create,
  export: exporting,
  failure,
  library,
  license,
  listen,
  loading,
  midi,
  models,
  onboarding,
  player,
  requests,
  settings,
  shared,
  shell,
  siteTracks,
  singing,
  sound,
  studio,
  theme,
  timeline,
  tours,
  voices,
};
