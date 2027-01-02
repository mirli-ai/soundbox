import agents from "./agents";
import assistant from "./assistant";
import cloudSignup from "./cloud-signup";
import create from "./create";
import exporting from "./export";
import failure from "./failure";
import library from "./library";
import license from "./license";
import loading from "./loading";
import models from "./models";
import onboarding from "./onboarding";
import player from "./player";
import requests from "./requests";
import settings from "./settings";
import shared from "./shared";
import shell from "./shell";
import siteTracks from "./site-tracks";
import sound from "./sound";
import theme from "./theme";
import tours from "./tours";
import voices from "./voices";

/** By area name (`en/app/*.ts`). Loaded when the app's language is this one. */
export const app = {
  agents,
  assistant,
  cloudSignup,
  create,
  export: exporting,
  failure,
  library,
  license,
  loading,
  models,
  onboarding,
  player,
  requests,
  settings,
  shared,
  shell,
  siteTracks,
  sound,
  theme,
  tours,
  voices,
};
