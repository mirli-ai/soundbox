/**
 * The short list of real renders the marketing pages let you play: one next to
 * each place a page talks about a kind of sound.
 *
 * Three origins. `catalogue` entries are copied from the SFX catalogue and link
 * to their page there. `voices` entries are copied from the clips on `/voices`
 * (content/voices/clips.ts). `render` entries were made for these pages, and
 * `site/public/examples/renders.json` records how: the model, the exact
 * prompt (and lyrics, or the text read), the seed, which take of how many was
 * kept, and its loudness. Every file under `site/public/examples/` is
 * level-matched to -18 LUFS with a -1.5 dBTP ceiling, so no player is
 * suddenly louder than the last. `scripts/check-examples.ts` fails if an entry
 * drifts from its catalogue or its manifest record.
 */

export interface Example {
  origin: "catalogue" | "voices" | "render";
  kind: "sfx" | "music" | "voice";
  title: string;
  /** What was typed to make it. Absent for a voice clip, which has `text`. */
  prompt?: string;
  /** The lyric sheet a song was sung from. */
  lyrics?: string;
  /** The words a voice clip reads. */
  text?: string;
  /** Model id, as in the models catalogue. */
  model: string;
  /** Path under `site/public/`. */
  file: string;
  /** The page on this site with the full sample, when there is one. */
  page?: string;
}

export const EXAMPLES = {
  "door-heavy-vault": {
    origin: "catalogue",
    kind: "sfx",
    title: "Vault door",
    prompt: "heavy steel vault door, mechanism unlocking with deep bolts retracting and a slow massive swing",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/door-heavy-vault.mp3",
    page: "/sfx/door/door-heavy-vault",
  },
  "laser-plasma-bolt": {
    origin: "catalogue",
    kind: "sfx",
    title: "Plasma bolt",
    prompt: "plasma bolt firing, thick electric discharge with a downward pitch sweep and a crackling tail, medium space",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/laser-plasma-bolt.mp3",
    page: "/sfx/laser/laser-plasma-bolt",
  },
  "gameover-sad-trombone": {
    origin: "catalogue",
    kind: "sfx",
    title: "Sad trombone",
    prompt: "comedic sad trombone wah wah wah, four descending muted brass notes, dry",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/gameover-sad-trombone.mp3",
    page: "/sfx/game-over/gameover-sad-trombone",
  },
  "chip-impact": {
    origin: "render",
    kind: "sfx",
    title: "Crate drop",
    prompt: "heavy wooden crate dropping onto a concrete floor, close mic, dry room",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-impact.mp3",
  },
  "chip-footsteps": {
    origin: "render",
    kind: "sfx",
    title: "Boots on gravel",
    prompt: "boots on wet gravel, slow steady pace, outdoors at night",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-footsteps.mp3",
  },
  "chip-machinery": {
    origin: "render",
    kind: "sfx",
    title: "Freight lift",
    prompt: "old freight lift motor starting under load, metal cable strain, echoing shaft",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-machinery.mp3",
  },
  "chip-ambience": {
    origin: "render",
    kind: "sfx",
    title: "Rain on a tin roof",
    prompt: "rain on a tin roof, distant thunder, steady wind through trees",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-ambience.mp3",
  },
  "chip-ui": {
    origin: "render",
    kind: "sfx",
    title: "Button clicks",
    prompt: "three small plastic button clicks in a row, tight and dry, no reverb",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-ui.mp3",
  },
  "chip-whoosh": {
    origin: "render",
    kind: "sfx",
    title: "Blade swing",
    prompt: "heavy steel blade swinging fast past the microphone, turbulent air",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/chip-whoosh.mp3",
  },
  "coin-chime": {
    origin: "render",
    kind: "sfx",
    title: "Coin pickup",
    prompt: "bright two-note rising coin pickup chime with a short metallic sparkle tail, clean and dry",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/coin-chime.mp3",
  },
  "song-own-machine": {
    origin: "render",
    kind: "music",
    title: "Own Machine",
    prompt: "upbeat indie pop, jangly electric guitars, tight live drums, warm bass, bright female lead vocal, catchy singalong chorus, major key, 118 BPM",
    lyrics: "[verse]\nTyped a little sentence, then I hit the key\nOut came a thunderstorm, just for me\nNo meter ticking, no cloud in the sky\nIt's all running here on my own machine tonight\n\n[chorus]\nPlay it again, play it loud\nNobody's watching, nobody's around\nEvery sound I dreamed up\nCame right out of the speakers now",
    model: "audiocpp-ace-step",
    file: "/examples/song-own-machine.mp3",
  },
  "inst-lofi": {
    origin: "render",
    kind: "music",
    title: "Lo-fi beat",
    prompt: "warm lo-fi hip hop beat, dusty vinyl crackle, mellow Rhodes chords, soft boom-bap drums, round upright bass, laid-back 82 BPM",
    model: "audiocpp-stable-audio-3-small-music",
    file: "/examples/inst-lofi.mp3",
  },
  "inst-trailer": {
    origin: "render",
    kind: "music",
    title: "Trailer build",
    prompt: "cinematic hybrid trailer build, low string ostinato, big taiko drums, brass swells rising to a hit, tense and heroic, 100 BPM",
    model: "audiocpp-stable-audio-3-small-music",
    file: "/examples/inst-trailer.mp3",
  },
  "voice-intro": {
    origin: "render",
    kind: "voice",
    title: "Mirli in 13 seconds",
    text: "Describe a sound, and get a file on your disk. Write some lyrics and get a song. Clone a voice from a short clip. It all runs on your own machine, with no account and no credits.",
    model: "audiocpp-chatterbox",
    file: "/examples/voice-intro.mp3",
  },
  "audiobook-carol": {
    origin: "render",
    kind: "voice",
    title: "A Christmas Carol, Stave One",
    text: "“A merry Christmas, uncle! God save you!” cried a cheerful voice. It was the voice of Scrooge’s nephew, who came upon him so quickly that this was the first intimation he had of his approach.\n\n“Bah! Humbug!”\n\nHe had so heated himself with rapid walking in the fog and frost, this nephew of Scrooge’s, that he was all in a glow; his face was ruddy and handsome; his eyes sparkled, and his breath smoked again.\n\n“Christmas a humbug, uncle! You don’t mean that, I am sure?”\n\n“I do! Merry Christmas! What right have you to be merry? What reason have you to be merry? You’re poor enough.”\n\n“Come, then. What right have you to be dismal? What reason have you to be morose? You’re rich enough.”\n\nScrooge, having no better answer ready on the spur of the moment, said, “Bah!” again; and followed it up with “Humbug!”\n\n“Don’t be cross, uncle!”\n\n“What else can I be when I live in such a world of fools as this? Merry Christmas! Out upon merry Christmas! What’s Christmastime to you but a time for paying bills without money; a time for finding yourself a year older, and not an hour richer; a time for balancing your books, and having every item in ’em through a round dozen of months presented dead against you? If I could work my will every idiot who goes about with ‘Merry Christmas’ on his lips should be boiled with his own pudding, and buried with a stake of holly through his heart. He should!”\n\n“Uncle!” pleaded the nephew.\n\n“Nephew! Keep Christmas in your own way, and let me keep it in mine.”\n\n“Keep it! But you don’t keep it.”\n\n“Let me leave it alone, then. Much good may it do you! Much good it has ever done you!”\n\n“There are many things from which I might have derived good, by which I have not profited, I dare say. Christmas among the rest. But I am sure I have always thought of Christmastime, when it has come round—apart from the veneration due to its sacred name and origin, if anything belonging to it can be apart from that—as a good time; a kind, forgiving, charitable, pleasant time; the only time I know of, in the long calendar of the year, when men and women seem by one consent to open their shut-up hearts freely, and to think of people below them as if they really were fellow-passengers to the grave, and not another race of creatures bound on other journeys. And therefore, uncle, though it has never put a scrap of gold or silver in my pocket, I believe that it has done me good and will do me good; and I say, God bless it!”\n\nThe clerk in the tank involuntarily applauded. Becoming immediately sensible of the impropriety, he poked the fire, and extinguished the last frail spark forever.\n\n“Let me hear another sound from you and you’ll keep your Christmas by losing your situation! You’re quite a powerful speaker, sir,” he added, turning to his nephew. “I wonder you don’t go into Parliament.”",
    model: "audiocpp-voxcpm2",
    file: "/examples/audiobook-carol.mp3",
  },
  "voice-narrator-carol": {
    origin: "render",
    kind: "voice",
    title: "A Christmas Carol, narrated",
    text: "He had so heated himself with rapid walking in the fog and frost, this nephew of Scrooge’s, that he was all in a glow; his face was ruddy and handsome; his eyes sparkled, and his breath smoked again.",
    model: "audiocpp-voxcpm2",
    file: "/examples/voice-narrator-carol.mp3",
  },
  "game-chest-open": {
    origin: "catalogue",
    kind: "sfx",
    title: "Treasure chest",
    prompt: "heavy wooden treasure chest lid creaking open with an iron latch release, stone room reverb",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/game-chest-open.mp3",
    page: "/sfx/video-game/game-chest-open",
  },
  "8bit-item-get": {
    origin: "catalogue",
    kind: "sfx",
    title: "Item get",
    prompt: "8-bit item acquired jingle, four rising square wave notes ending on a held high note, bright major key, dry",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/8bit-item-get.mp3",
    page: "/sfx/8bit/8bit-item-get",
  },
  "retro-extra-life": {
    origin: "catalogue",
    kind: "sfx",
    title: "Extra life",
    prompt: "retro arcade extra life jingle, rapid ascending square wave run of six notes, bright, dry",
    model: "audiocpp-stable-audio-3-sfx",
    file: "/examples/retro-extra-life.mp3",
    page: "/sfx/retro-game/retro-extra-life",
  },
  "nes-title-screen-theme": {
    origin: "catalogue",
    kind: "music",
    title: "NES title screen theme",
    prompt: "NES-style 8-bit title screen theme, bold square wave lead synth fanfare opening into a looping pulse wave melody, triangle wave bass synth, noise-channel snare hits, heroic major key, seamless loop",
    model: "audiocpp-ace-step-xl-turbo",
    file: "/examples/nes-title-screen-theme.mp3",
    page: "/sfx/8bit-music/nes-title-screen-theme",
  },
  "8bit-shop-menu-loop": {
    origin: "catalogue",
    kind: "music",
    title: "Shop menu loop",
    prompt: "8-bit shop menu background loop, gentle square wave lead synth melody, soft triangle wave bass synth, sparse noise-channel percussion, relaxed mid-tempo major key, seamless loop",
    model: "audiocpp-ace-step-xl-turbo",
    file: "/examples/8bit-shop-menu-loop.mp3",
    page: "/sfx/8bit-music/8bit-shop-menu-loop",
  },
  "8bit-boss-theme-loop": {
    origin: "catalogue",
    kind: "music",
    title: "Boss theme loop",
    prompt: "8-bit boss battle theme, driving square wave bass synth, fast arpeggiated pulse wave lead synth, noise-channel drum machine on the offbeat, tense minor key, 140 BPM, seamless loop",
    model: "audiocpp-ace-step-xl-turbo",
    file: "/examples/8bit-boss-theme-loop.mp3",
    page: "/sfx/8bit/8bit-boss-theme-loop",
  },
  "quest-giver": {
    origin: "voices",
    kind: "voice",
    title: "Quest giver",
    text: "You came all this way for the key? Then find the river first. Follow the lanterns, and whatever you do, don't stop for anything that calls your name.",
    model: "audiocpp-chatterbox",
    file: "/examples/quest-giver.mp3",
    page: "/voices",
  },
  "ship-computer": {
    origin: "voices",
    kind: "voice",
    title: "Ship's computer",
    text: "Hull breach on deck four. Sealing the doors in ten seconds. I'd move quickly, if I were you.",
    model: "audiocpp-chatterbox-turbo",
    file: "/examples/ship-computer.mp3",
    page: "/voices",
  },
  "arena-announcer": {
    origin: "voices",
    kind: "voice",
    title: "Arena announcer",
    text: "Ladies and gentlemen! In the blue corner, undefeated in forty rounds, the one, the only, the Iron Kettle!",
    model: "audiocpp-chatterbox",
    file: "/examples/arena-announcer.mp3",
    page: "/voices",
  },
} as const satisfies Record<string, Example>;

export type ExampleId = keyof typeof EXAMPLES;

/** The render shown on each model's card and page. Models with no render in
 *  the catalogues (MiniMax, the stem splitters) have no entry, and show no
 *  player. */
const BY_MODEL: Record<string, ExampleId> = {
  "audiocpp-stable-audio-3-sfx": "door-heavy-vault",
  "audiocpp-stable-audio-3-small-music": "inst-lofi",
  "audiocpp-ace-step": "song-own-machine",
  "audiocpp-chatterbox": "voice-intro",
};

export function exampleForModel(catalogId: string): ExampleId | undefined {
  return BY_MODEL[catalogId];
}
