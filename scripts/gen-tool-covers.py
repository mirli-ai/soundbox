"""Pictures for the app's Tools page: one object per tool, all staged alike.

    python scripts/gen-tool-covers.py prompts <batch.json>   # the prompt list, as {prompt, output}
    python scripts/gen-tool-covers.py encode <dir of PNGs>   # crop, size and write app/src/assets/tools/

The prompts are made from one template so the set reads as a set: the same
table, wall, lens and single amber light as `site/public/art`. Only the object
changes, and it is large enough to recognise on a card 180 px wide. A tool's
file is named after its id in `app/src/lib/tools.ts`.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "app" / "src" / "assets" / "tools"
SIZE = (768, 480)  # 16:10, the card's picture; twice the widest a card gets

STYLE = (
    "Wide 3:2 landscape photograph, full-bleed edge to edge. {subject} "
    "The object is centred, seen straight on from slightly above at close range, and fills about two thirds of the "
    "picture's height. It stands on a plain dark charcoal tabletop in a dim room at dusk, against a plain, softly blurred "
    "dark slate blue-grey wall that falls into shadow at the edges. Soft cool window light from the left draws a clear "
    "bright edge along the object, so its shape stands out from the darker wall. "
    "Exactly one warm amber light in the whole picture: {light}; it casts a soft amber glow on the surfaces next to it. "
    "Palette: warm charcoal, muted slate blue-grey, that one amber and nothing else. "
    "Quiet, minimal, realistic, shallow depth of field, fine film grain, nothing else on the table. "
    "No text, no lettering, no numbers, no logos, no people, no hands, no frame, no border."
)

SUBJECTS = {
    "music": ("A record player with a black vinyl record on it and its tonearm lowered.", "a tiny indicator lamp on its front"),
    "sfx": ("One worn leather boot standing in a shallow wooden tray of gravel, the way a foley artist records footsteps.", "a small out-of-focus lamp behind it"),
    "speech": ("A small 1950s tabletop radio with a cloth speaker grille and a blank round dial.", "the softly glowing dial"),
    "script-builder": ("An empty folding film director's chair with a plain dark canvas back.", "a small out-of-focus stage lamp behind it"),
    "music-builder": ("A reel-to-reel tape machine standing upright with two large metal reels threaded with tape.", "a tiny indicator lamp below the reels"),
    "clone-voice": ("Two identical vintage studio condenser microphones standing side by side on short desk stands.", "a tiny indicator lamp on one of them, the other one unlit"),
    "audiobooks": ("A thick old cloth-bound book standing open and upright, its pages fanned, seen from the page edges so that no print is visible.", "a soft glow from between the pages"),
    "dubbing": ("A vintage 16mm film projector with two reels, seen from its side.", "the warm lamp glowing through its vents"),
    "convert-vocals": ("A plain matte theatre mask with a neutral expression resting upright against a chrome stage microphone.", "a small out-of-focus lamp behind them"),
    "singing-voices": ("A classic 1950s chrome ribbed stage microphone on a stand, close up.", "a small out-of-focus stage lamp behind it"),
    "calls": ("A matte black vintage telephone with its handset resting on the cradle and a plain blank dial.", "a tiny glowing call lamp on its front"),
    "console": ("The front panel of a piece of vintage audio hardware: a brushed dark metal face with one large knob and a row of small knobs.", "one tiny indicator lamp on the panel"),
    "chat": ("A vintage portable typewriter with a blank sheet of paper in it and plain blank round keys.", "a small out-of-focus lamp behind it"),
}

# Adjustments that bring single renders into line with the rest. The phone is
# from an earlier, lighter run. Console, Chat and Singing Voices were rendered
# with local FLUX.1 schnell (Apache-2.0) from shorter versions of the prompts
# above, and it comes out bluer.
GAMMA = {"calls": 1.6, "chat": 1.15, "singing-voices": 1.1}
SATURATION = {"chat": 0.6, "singing-voices": 0.55, "console": 0.45}
# (left, top, right, bottom) as fractions: tighter framing, or a stray window cut off.
CROP = {
    "console": (0.33, 0.4, 0.79, 0.83),
    "audiobooks": (0.13, 0.09, 1.0, 0.91),
    "chat": (0.24, 0.1, 0.94, 0.8),
    "singing-voices": (0.16, 0.06, 0.96, 0.9),
}


def prompts(path: str) -> None:
    batch = [
        {"prompt": STYLE.format(subject=subject, light=light), "output": f"{name}.png"}
        for name, (subject, light) in SUBJECTS.items()
    ]
    Path(path).write_text(json.dumps(batch, indent=2), encoding="utf-8")


def darken(image, gamma: float):
    """Bring one render down to the set's exposure, leaving its highlights alone."""
    return image.point([round(255 * (v / 255) ** gamma) for v in range(256)] * 3)


def encode(src: str) -> None:
    from PIL import Image, ImageEnhance, ImageOps

    OUT.mkdir(parents=True, exist_ok=True)
    for name in SUBJECTS:
        image = Image.open(Path(src) / f"{name}.png").convert("RGB")
        left, top, right, bottom = CROP.get(name, (0, 0, 1, 1))
        image = image.crop((round(left * image.width), round(top * image.height), round(right * image.width), round(bottom * image.height)))
        image = ImageEnhance.Color(image).enhance(SATURATION.get(name, 1.0))
        image = darken(image, GAMMA.get(name, 1.0))
        ImageOps.fit(image, SIZE, Image.LANCZOS).save(OUT / f"{name}.webp", quality=80, method=6)
        print(name, image.size, (OUT / f"{name}.webp").stat().st_size)


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("prompts", "encode"):
        sys.exit(__doc__)
    {"prompts": prompts, "encode": encode}[sys.argv[1]](sys.argv[2])
