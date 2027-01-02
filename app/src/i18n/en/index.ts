/**
 * The English strings for the translated pages, one file per page plus
 * `common` for what every page shares (the nav, the rail, the footer).
 *
 * English is the source: every other language's files are typed against these
 * (`Messages`), so a key added here and missing from a translation fails the
 * typecheck rather than rendering blank. Write a new string here first, then
 * add it to each language.
 *
 * Conventions, for whoever edits these files:
 * - `{name}` is a value filled in by the page (`fmt`).
 * - `<tag>text</tag>` is markup the page supplies, usually a link (`rich`).
 *   Keep the tags, translate the text between them.
 * - Product and model names, commands, file names and numbers stay as they are.
 */

import common from "./common";
import home from "./home";
import sfx from "./sfx";
import music from "./music";
import studio from "./studio";
import models from "./models";
import mcp from "./mcp";
import developers from "./developers";
import press from "./press";
import download from "./download";
import tracks from "./tracks";
import features from "./features";

export const en = {
  common,
  home,
  sfx,
  music,
  studio,
  models,
  mcp,
  developers,
  press,
  download,
  tracks,
  features,
};

export type Messages = typeof en;
