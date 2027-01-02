/**
 * The file beside an exported variation set that makes an engine play it at
 * random. docs/EXPORT-PRESETS.md has each format's source, and what each engine
 * can't do.
 *
 * Godot reads a resource as text. Unity's own Audio Random Container can't be
 * made from outside (its class is internal, its file undocumented), so Unity
 * gets a component. Unreal has no text format for a Sound Cue, so it gets an
 * editor script that imports the files and makes one.
 */

import { ModelError } from "../errors.js";
import type { VariationSet } from "../variations/store.js";
import type { SoundFormat } from "./presets.js";

export const ENGINES = ["godot", "unity", "unreal"] as const;
export type Engine = (typeof ENGINES)[number];

/** A Random node in a Sound Cue takes this many. */
const UNREAL_MAX_SOUNDS = 32;

export type SetPlayback = Pick<VariationSet, "id" | "name" | "mode" | "pitch_semitones" | "volume_db">;

/** The engine a built-in preset is for, or null. */
export function engineOfPreset(presetId: string | undefined): Engine | null {
  return ENGINES.find((e) => presetId === e || presetId === `${e}-music`) ?? null;
}

/** Throws when the engine can't take this export. Call before writing it. */
export function checkEngine(engine: Engine, format: SoundFormat, sounds: number): void {
  if (format === "opus" && engine !== "unreal") {
    throw new ModelError(`${engine === "godot" ? "Godot" : "Unity"} doesn't import Opus files. Pick WAV, OGG or MP3.`);
  }
  if (engine === "unreal" && sounds > UNREAL_MAX_SOUNDS) {
    throw new ModelError(`An Unreal Sound Cue picks from up to ${UNREAL_MAX_SOUNDS} sounds. This export has ${sounds}.`);
  }
}

/** What the engine's file leaves for the user to set up. */
export function engineNotes(engine: Engine, set: SetPlayback): string[] {
  if (engine === "godot" && set.volume_db) {
    return [
      `Godot moves the volume up as well as down. Set Volume dB on the player to -${number(set.volume_db)} so that the loudest play can't clip.`,
    ];
  }
  if (engine !== "unreal") return [];
  return [
    ...(set.pitch_semitones || set.volume_db
      ? ["The Sound Cue has no random pitch or volume. Add a Modulator node to it in Unreal."]
      : []),
    ...(set.mode === "sequence" ? ["The Sound Cue plays the sounds at random, not in order."] : []),
  ];
}

/** The set's name as an identifier, which C# classes and Unreal assets need,
 *  with part of its id: two sets can have one name, and an engine stops at two
 *  classes of one name or writes one set's sounds over the other's. */
function identifier({ id, name }: SetPlayback): string {
  const words = name.normalize("NFKD").replace(/['’\u0300-\u036f]/g, "").match(/[A-Za-z0-9]+/g) ?? [];
  const joined = words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join("").slice(0, 60);
  return `${/^[A-Za-z]/.test(joined) ? joined : `Sound${joined}`}_${id.slice(0, 6)}`;
}

const number = (v: number): string => String(Math.round(v * 10000) / 10000);
/** With a decimal point, as Godot writes a float. */
const float = (v: number): string => (Number.isInteger(v) ? `${v}.0` : number(v));

const GODOT_MODE = { shuffle: 0, random: 1, sequence: 2 } as const;

/** `files` are names with none of `" \ /` in them; see `fileNames`. */
function godot(set: SetPlayback, files: string[]): string {
  return [
    '[gd_resource type="AudioStreamRandomizer" format=3]',
    "",
    ...files.map((f, i) => `[ext_resource type="AudioStream" path="${f}" id="${i + 1}"]`),
    "",
    "[resource]",
    `playback_mode = ${GODOT_MODE[set.mode]}`,
    // A multiplier: `random_pitch_semitones` is only in 4.6 and later.
    `random_pitch = ${float(2 ** (set.pitch_semitones / 12))}`,
    `random_volume_offset_db = ${float(set.volume_db)}`,
    // Before the streams, which are refused past the count.
    `streams_count = ${files.length}`,
    ...files.flatMap((_, i) => [`stream_${i}/stream = ExtResource("${i + 1}")`, `stream_${i}/weight = 1.0`]),
    "",
  ].join("\n");
}

const UNITY_ORDER = { shuffle: "NoRepeats", random: "Random", sequence: "InOrder" } as const;

function unity(set: SetPlayback, className: string): string {
  return `using UnityEngine;

// Made by Mirli. Add this to a GameObject, drag the exported clips into Clips,
// and call Play().
[RequireComponent(typeof(AudioSource))]
public class ${className} : MonoBehaviour
{
    public enum Order { NoRepeats, Random, InOrder }

    public AudioClip[] clips;
    public Order order = Order.${UNITY_ORDER[set.mode]};
    [Range(0f, 12f)] public float pitchSemitones = ${number(set.pitch_semitones)}f;
    [Range(0f, 12f)] public float volumeDb = ${number(set.volume_db)}f;

    AudioSource source;
    int last = -1;

    void Awake()
    {
        source = GetComponent<AudioSource>();
    }

    public void Play()
    {
        if (clips == null || clips.Length == 0) return;
        last = Next();
        source.pitch = Mathf.Pow(2f, UnityEngine.Random.Range(-pitchSemitones, pitchSemitones) / 12f);
        // As wide as plus or minus volumeDb, but never louder than the clip: a
        // scale above 1 can clip.
        float volume = Mathf.Pow(10f, UnityEngine.Random.Range(-2f * volumeDb, 0f) / 20f);
        source.PlayOneShot(clips[last], volume);
    }

    int Next()
    {
        if (order == Order.InOrder) return (last + 1) % clips.Length;
        if (order == Order.Random || clips.Length == 1 || last < 0 || last >= clips.Length)
        {
            return UnityEngine.Random.Range(0, clips.Length);
        }
        int index = UnityEngine.Random.Range(0, clips.Length - 1);
        return index >= last ? index + 1 : index;
    }
}
`;
}

/** JSON's strings are also Python's. */
const py = (v: string | string[]): string => JSON.stringify(v);

function unreal(set: SetPlayback, files: string[], name: string): string {
  return `# Made by Mirli. Imports these sounds and makes a Sound Cue that plays one at
# random. Turn on the Python Editor Script Plugin, then run this from
# File > Execute Python Script.
import os
import unreal

NAME = ${py(name)}
DEST = ${py(`/Game/Audio/${name}`)}
FILES = ${py(files)}

here = os.path.dirname(os.path.abspath(__file__))
tools = unreal.AssetToolsHelpers.get_asset_tools()

tasks = []
for name in FILES:
    task = unreal.AssetImportTask()
    task.filename = os.path.join(here, name)
    task.destination_path = DEST
    task.automated = True
    task.replace_existing = True
    task.save = True
    tasks.append(task)
tools.import_asset_tasks(tasks)

waves = {}
for task in tasks:
    for path in task.imported_object_paths:
        asset = unreal.load_asset(path)
        if isinstance(asset, unreal.SoundWave):
            waves[asset.get_path_name()] = asset
if len(waves) != len(FILES):
    raise RuntimeError("Imported %d of %d files" % (len(waves), len(FILES)))

cue_name = NAME + "_Cue"
cue_path = DEST + "/" + cue_name
if unreal.EditorAssetLibrary.does_asset_exist(cue_path):
    unreal.log_warning(cue_path + " already exists and was left unchanged")
else:
    factory = unreal.SoundCueFactoryNew()
    factory.set_editor_property("initial_sound_waves", list(waves.values()))
    factory.set_editor_property("edit_after_new", False)
    cue = tools.create_asset(cue_name, DEST, unreal.SoundCue, factory)
    if cue is None:
        raise RuntimeError("Could not create " + cue_path)
${
  // On by default: every sound plays before one comes round again.
  set.mode === "random"
    ? `    node = cue.get_editor_property("first_node")
    if isinstance(node, unreal.SoundNodeRandom):
        node.set_editor_property("randomize_without_replacement", False)
`
    : ""
}    unreal.EditorAssetLibrary.save_loaded_asset(cue)
    unreal.log("Created " + cue_path)
`;
}

/** The file to put beside the sounds. `stem` is the set's name as the preset
 *  writes file names. */
export function engineFile(engine: Engine, set: SetPlayback, files: string[], stem: string): { name: string; text: string } {
  const id = identifier(set);
  if (engine === "godot") return { name: `${stem}.tres`, text: godot(set, files) };
  // Named after the set, so that two exported sets don't define one class twice.
  if (engine === "unity") return { name: `${id}Player.cs`, text: unity(set, `${id}Player`) };
  return { name: `import_${id}.py`, text: unreal(set, files, id) };
}
