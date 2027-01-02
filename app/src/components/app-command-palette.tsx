/**
 * The app-wide palette: ⌘K anywhere in the shell.
 *
 * It indexes what you would otherwise go looking for: recent sounds, the
 * stories, the voices, the models, the pages, and the profiles. Settings rows
 * are in the index too but stay out of the default list until something is
 * typed, so the first screen is the things you jump to, not a settings menu.
 * The first row is contextual: Generate when a page with a composer is
 * showing and the box has words in it, Cancel while a job runs.
 *
 * Anything that acts on the open document belongs to that page's own
 * palette instead. The list component is `command-palette.tsx`, which knows
 * how to choose a command and nothing about what any of them do.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { CommandPalette, type Command } from "@/components/command-palette";
import { KeyboardCheatsheet } from "@/components/keyboard-cheatsheet";
import { NewStudioDialog } from "@/components/new-studio-dialog";
import { ProfileManagerDialog } from "@/components/profile-manager";
import { GENERATE_EVENT } from "@/hooks/use-generate-session";
import {
  useActivateProfile,
  useCancelJob,
  useModelAction,
  useModels,
  useProfiles,
  useSounds,
  useStories,
  useVoices,
  useCan,
} from "@/lib/queries";
import { isDownloadable } from "@/components/model-shared";
import { MOD } from "@/lib/platform";
import { useSessionStore } from "@/lib/session-store";
import { CALLS_ENABLED, SING_ENABLED } from "@/lib/features";
import type { CapabilityKey, Model, Profile } from "@/lib/api";
import { scrollBehavior } from "@/lib/scroll-behavior";
import { useAudiobookCommands } from "@/components/audiobook/shelf/use-audiobook-commands"; // [audiobooks:core]
import { useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";

const NO_PROFILES: Profile[] = [];

/** Words live in `shellText.palette`, by these keys. */
type Words = (typeof shellText)["en"]["palette"];

type Page = { key: keyof Words["goTo"]; to: string };

const PAGES: Page[] = [
  { key: "dashboard", to: "/dashboard" },
  { key: "generate", to: "/chat" },
  { key: "console", to: "/console" },
  { key: "tools", to: "/tools" },
  ...(CALLS_ENABLED ? ([{ key: "calls", to: "/calls" }] satisfies Page[]) : []),
  { key: "library", to: "/library" },
  { key: "batch", to: "/library/batch" },
  { key: "sfx", to: "/library/sfx" },
  { key: "music", to: "/library/music" },
  { key: "textToSpeech", to: "/library/speech" },
  { key: "studio", to: "/studio" },
  { key: "voiceLab", to: "/voice/lab" },
  ...(SING_ENABLED
    ? ([
        { key: "convertVocals", to: "/voice/convert" },
        { key: "singingVoices", to: "/voice/singing" },
      ] satisfies Page[])
    : []),
  { key: "projects", to: "/projects" },
  { key: "models", to: "/models" },
  { key: "agents", to: "/agents" },
  { key: "activity", to: "/activity" },
  { key: "settings", to: "/settings" },
];

/** Settings rows, by the words people search for. Each lands on its section
 *  of the one Settings page. Hidden until typed: see the file comment. */
const SETTINGS: { key: keyof Words["settings"]; section: string; keywords: string; needs?: CapabilityKey }[] = [
  { key: "outputFormat", section: "audio", keywords: "wav mp3 ogg opus output device" },
  { key: "loudness", section: "audio", keywords: "normalise lufs trim silence" },
  {
    key: "assistant",
    section: "generation",
    keywords: "llm assistant enhance rewrite ollama",
    needs: "downloads",
  },
  {
    key: "device",
    section: "generation",
    keywords: "cuda cpu gpu unload minutes vram idle",
    needs: "local_models",
  },
  { key: "artwork", section: "generation", keywords: "cover art image thumbnails", needs: "downloads" },
  {
    key: "endpoints",
    section: "endpoints",
    keywords: "remote audio.cpp custom endpoint api key",
    needs: "custom_endpoints",
  },
  {
    key: "storage",
    section: "storage",
    keywords: "data directory models folder sounds folder disk path",
    needs: "filesystem",
  },
  {
    key: "huggingFace",
    section: "accounts",
    keywords: "hf token gated accounts",
    needs: "downloads",
  },
  {
    key: "telemetry",
    section: "advanced",
    keywords: "otel opentelemetry collector traces advanced",
    needs: "custom_endpoints",
  },
];

/** Pages whose composer is the one `GENERATE_EVENT` reaches. */
function hasComposer(pathname: string): boolean {
  return pathname === "/library/sfx" || pathname === "/library/speech" || pathname === "/console";
}

/**
 * Both builders have a palette of their own, over a page with eight
 * toggleable panels, and they took ⌘K first. Two palettes on one key would
 * open together, so this one stands down while a builder is in front — the
 * header chip is still there for switching profile, which is the part you
 * would miss.
 */
function pageOwnsTheKey(pathname: string): boolean {
  // Settings uses Ctrl/Cmd+K for its own search box.
  return pathname.startsWith("/studio/") || pathname === "/settings";
}

/** What the row for a model offers, by its state. Null when nothing applies
 *  (downloading, or a state the palette should not poke). */
function modelVerb(model: Model, localModels: boolean): "load" | "unload" | null {
  // Only a model with weights here loads into memory, and only on a server
  // that runs models itself.
  if (!localModels || !isDownloadable(model)) return null;
  switch (model.status) {
    case "loaded":
      return "unload";
    case "installed":
      return "load";
    default:
      return null;
  }
}

/** Open the palette from anywhere: the desktop title bar's search button
 *  fires this rather than reaching into the palette's state. */
export const OPEN_COMMAND_PALETTE_EVENT = "mirli:open-command-palette";

export function AppCommandPalette() {
  const text = useText(shellText);
  const t = text.palette;
  const [open, setOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const can = useCan();
  const { data } = useProfiles();
  const activate = useActivateProfile();
  // The sound index is only fetched once the palette has been opened; until
  // then the page's own queries are the ones that should have the network.
  const [everOpened, setEverOpened] = useState(false);
  const { data: sounds } = useSounds({ limit: 25 }, everOpened);
  const { data: stories } = useStories(50);
  const audiobookRows = useAudiobookCommands(everOpened); // [audiobooks:core]
  const { data: voices } = useVoices();
  const { data: models } = useModels();
  const modelAction = useModelAction();
  const cancel = useCancelJob();
  const prompt = useSessionStore((s) => s.settings.prompt);
  const jobId = useSessionStore((s) => s.jobId);
  const running = useSessionStore((s) =>
    Boolean(s.jobId && s.turns.some((t) => t.jobId === s.jobId && t.status === "pending")),
  );
  // A stable empty array, so the memo below is not rebuilt on every render
  // before the first fetch lands.
  const profiles = data?.profiles ?? NO_PROFILES;
  const standDown = pageOwnsTheKey(pathname);

  useEffect(() => {
    if (standDown) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (event.key.toLowerCase() !== "k") return;
      // Firefox and Chrome both give ⌘K to the address bar otherwise.
      event.preventDefault();
      setEverOpened(true);
      setOpen((current) => !current);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [standDown]);

  useEffect(() => {
    const openPalette = (): void => {
      setEverOpened(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, openPalette);
    return () => window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, openPalette);
  }, []);

  const goToSettings = useCallback(
    (section: string) => {
      navigate("/settings");
      // The page mounts on the next frame; the section is scrolled to once
      // it exists, the same way the Settings nav does it.
      window.setTimeout(() => {
        document.getElementById(section)?.scrollIntoView({ behavior: scrollBehavior() });
      }, 120);
    },
    [navigate],
  );

  const commands = useMemo<Command[]>(() => {
    // The English too, so a page can be found by the name its docs use.
    const en = shellText.en.palette;
    const contextual: Command[] = [];
    if (hasComposer(pathname)) {
      if (running && jobId) {
        contextual.push({
          id: "job:cancel",
          label: t.cancelJob,
          detail: t.cancelJobHint,
          keywords: en.cancelJob,
          run: () => cancel.mutate(jobId),
        });
      }
      const words = prompt.trim();
      contextual.push({
        id: "composer:generate",
        label: t.generate,
        keywords: en.generate,
        detail: words ? fmt(t.quoted, { text: `${words.slice(0, 60)}${words.length > 60 ? "…" : ""}` }) : t.emptyBox,
        hint: ["mod", "Enter"],
        disabled: !words,
        run: () => window.dispatchEvent(new Event(GENERATE_EVENT)),
      });
    }

    // Profiles: the one command here with a consequence, and the list is
    // short. A single-profile install shows nothing but "New profile…",
    // which is also how you find out the feature exists.
    const switching: Command[] = profiles.map((profile) => ({
      id: `profile:${profile.id}`,
      label: fmt(t.openProfile, { name: profile.name }),
      group: t.groups.profiles,
      active: profile.active,
      // Shown and refused rather than hidden — a missing row reads as a bug
      // where a checked one reads as an answer.
      disabled: profile.active || activate.isPending,
      run: () => activate.mutate(profile.id),
    }));

    const soundRows: Command[] = (sounds?.items ?? []).map((sound) => ({
      id: `sound:${sound.id}`,
      label: sound.name,
      detail: sound.prompt,
      keywords: `${sound.model} ${sound.tags.join(" ")}`,
      group: t.groups.sounds,
      run: () => navigate(`/sounds/${sound.id}`),
    }));

    const storyRows: Command[] = (stories ?? []).map((story) => ({
      id: `story:${story.id}`,
      label: story.title,
      detail: story.builder === "music" ? text.pages.musicBuilder : text.pages.scriptBuilder,
      keywords: "story studio",
      group: t.groups.stories,
      run: () => navigate(`/studio/${story.builder}/${story.id}`),
    }));

    const voiceRows: Command[] = (voices ?? []).map((voice) => ({
      id: `voice:${voice.id}`,
      label: voice.name,
      detail: voice.kind === "clone" ? t.clonedVoice : t.builtInVoice,
      keywords: "voice speak",
      group: t.groups.voices,
      run: () => navigate("/voice/lab"),
    }));

    const modelRows: Command[] = (models ?? []).map((model) => {
      const verb = modelVerb(model, can.local_models);
      return {
        id: `model:${model.id}`,
        // Downloading is not offered from here: a non-commercial model asks
        // for a licence acknowledgement first, and that lives on Models.
        label: verb ? fmt(verb === "load" ? t.loadModel : t.unloadModel, { name: model.name }) : model.name,
        detail:
          model.status === "not_installed"
            ? t.notInstalled
            : verb === "unload"
              ? t.unloadHint
              : verb === "load"
                ? t.loadHint
                : t.openInModels,
        keywords: `model ${model.category} ${model.status} ${verb ?? ""}`,
        group: t.groups.models,
        disabled: modelAction.load.isPending || modelAction.unload.isPending,
        run: () => {
          if (verb === "load") modelAction.load.mutate(model.id);
          else if (verb === "unload") modelAction.unload.mutate(model.id);
          else navigate("/models");
        },
      };
    });

    // Only rows for settings this server lets its user change.
    const settingRows: Command[] = SETTINGS.filter((row) => !row.needs || can[row.needs]).map(
      (row) => ({
        id: `settings:${row.section}:${row.key}`,
        label: t.settings[row.key],
        detail: t.groups.settings,
        keywords: `settings ${en.settings[row.key]} ${row.keywords}`,
        group: t.groups.settings,
        hidden: true,
        run: () => goToSettings(row.section),
      }),
    );

    return [
      ...contextual,
      // The same door as the sidebar's and the dashboard's: which builder
      // this is for is a question, not an assumption.
      { id: "studio:new", label: t.newSound, keywords: en.newSound, run: () => setPickerOpen(true) },
      { id: "keys", label: t.shortcuts, keywords: en.shortcuts, hint: ["?"], run: () => setKeysOpen(true) },
      ...switching,
      {
        id: "profile:new",
        label: text.profiles.newAction,
        keywords: shellText.en.profiles.newAction,
        group: t.groups.profiles,
        run: () => setManageOpen(true),
      },
      ...PAGES.map((page) => ({
        id: `go:${page.to}`,
        label: t.goTo[page.key],
        keywords: en.goTo[page.key],
        group: t.groups.pages,
        active: pathname === page.to,
        run: () => navigate(page.to),
      })),
      ...soundRows,
      ...storyRows,
      ...audiobookRows, // [audiobooks:core]
      ...voiceRows,
      ...modelRows,
      ...settingRows,
    ];
  }, [
    pathname,
    running,
    jobId,
    prompt,
    cancel,
    profiles,
    activate,
    sounds,
    stories,
    audiobookRows, // [audiobooks:core]
    voices,
    models,
    modelAction,
    navigate,
    goToSettings,
    can,
    text,
    t,
  ]);

  return (
    <>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        commands={commands}
        placeholder={fmt(t.placeholder, { shortcut: `${MOD === "⌘" ? "⌘" : "Ctrl+"}K` })}
      />
      <ProfileManagerDialog open={manageOpen} onOpenChange={setManageOpen} profiles={profiles} />
      <NewStudioDialog open={pickerOpen} onOpenChange={setPickerOpen} />
      <KeyboardCheatsheet open={keysOpen} onOpenChange={setKeysOpen} />
    </>
  );
}
