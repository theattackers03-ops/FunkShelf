from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from xml.etree.ElementTree import Element, SubElement, ElementTree
from pathlib import Path
import math, random

ROOT = Path("mods/NEON_ECLIPSE/images/effects")
ROOT.mkdir(parents=True, exist_ok=True)
random.seed(8808)
CELL = 256
FRAMES = 8

def sheet(name, painter):
    out = Image.new("RGBA", (CELL * FRAMES, CELL), (0, 0, 0, 0))
    for frame in range(FRAMES):
        cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        painter(ImageDraw.Draw(cell), frame)
        out.alpha_composite(cell, (frame * CELL, 0))
    image_path = ROOT / name
    out.save(image_path)
    prefix = {
        "rain_loop_strip.png": "rain",
        "cyan_motes_strip.png": "mote",
        "vesper_signal_strip.png": "signal",
        "moon_halo_strip.png": "halo",
        "signal_glitch_strip.png": "glitch",
    }.get(name, Path(name).stem)
    atlas = Element("TextureAtlas", imagePath=image_path.name)
    for frame in range(FRAMES):
        SubElement(
            atlas, "SubTexture",
            name=f"{prefix}{frame:04d}",
            x=str(frame * CELL), y="0",
            width=str(CELL), height=str(CELL),
            frameX="0", frameY="0",
            frameWidth=str(CELL), frameHeight=str(CELL)
        )
    ElementTree(atlas).write(image_path.with_suffix(".xml"), encoding="utf-8", xml_declaration=True)

# Fine diagonal rain streaks. Eight cells form a seamless looping strip.
def rain(draw, frame):
    for i in range(46):
        # Exact 8-frame tile period keeps the loop seamless.
        x = (i * 71 + frame * 32) % CELL
        y = (i * 113 + frame * 32) % CELL
        length = 10 + (i % 5) * 5
        alpha = 45 + (i % 4) * 15
        draw.line((x, y, x - 8, y + length),
                  fill=(104, 210, 245, alpha), width=1 if i % 3 else 2)
sheet("rain_loop_strip.png", rain)

# Soft cyan motes and tiny stars for phrase accents.
def cyan_particles(draw, frame):
    for i in range(22):
        phase = frame / FRAMES * math.tau + i * 2.399
        x = 128 + math.cos(phase) * (25 + (i % 6) * 13)
        y = 128 + math.sin(phase * 1.2) * (18 + (i % 5) * 15)
        r = 1 + (i % 3)
        draw.ellipse((x-r, y-r, x+r, y+r),
                     fill=(85, 225, 255, 100 + (i % 4) * 35))
sheet("cyan_motes_strip.png", cyan_particles)

# Crimson/pink signal fragments for VESPER's phrases.
def signal_fragments(draw, frame):
    for i in range(18):
        x = (i * 53 + frame * 19) % CELL
        y = (i * 97 + frame * 11) % CELL
        w = 5 + (i % 5) * 5
        h = 2 + (i % 3)
        alpha = 70 + (i % 4) * 35
        draw.rectangle((x, y, x+w, y+h),
                       fill=(245, 55 + (i % 3) * 20, 135, alpha))
sheet("vesper_signal_strip.png", signal_fragments)

# A restrained moon halo pulse, designed as an additive/alpha overlay.
def moon_halo(draw, frame):
    strength = 0.55 + 0.45 * math.sin(frame / FRAMES * math.tau)
    for radius, base in ((94, 12), (72, 18), (50, 24)):
        alpha = int(base * strength)
        draw.ellipse((128-radius, 128-radius, 128+radius, 128+radius),
                     fill=(72, 190, 255, alpha))
sheet("moon_halo_strip.png", moon_halo)

# A subtle short glitch sweep, never a full-screen flash.
def glitch(draw, frame):
    y = (frame * 29 + 18) % CELL
    for j in range(5):
        x = (frame * 37 + j * 61) % (CELL - 36)
        width = 12 + ((j * 17 + frame * 7) % 32)
        draw.rectangle((x, y + j * 9, x + width, y + j * 9 + 2),
                       fill=(90, 220, 255, 115 if j % 2 else 75))
        draw.rectangle((x + 3, y + j * 9 + 3, x + width - 2, y + j * 9 + 4),
                       fill=(235, 65, 150, 65))
sheet("signal_glitch_strip.png", glitch)

print("Generated five original 8-frame VFX strips in", ROOT)
