from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math, random

ROOT = Path("mods/NEON_ECLIPSE/images/stages/moonlit_rooftop")
ROOT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720
random.seed(8817)

# A soft aurora veil: layered translucent ribbons with blurred neon bloom.
aurora = Image.new("RGBA", (W, H), (0, 0, 0, 0))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
colors = [(30, 220, 235), (95, 115, 255), (190, 75, 225), (60, 190, 180)]
for band, color in enumerate(colors):
    points = []
    for x in range(-80, W + 100, 16):
        y = 210 + band * 23 + math.sin(x / 155 + band * 1.3) * 48 + math.sin(x / 73 + band) * 13
        points.append((x, y))
    gd.line(points, fill=(*color, 48 if band % 2 == 0 else 36), width=38)
aurora = Image.alpha_composite(aurora, glow.filter(ImageFilter.GaussianBlur(34)))
ad = ImageDraw.Draw(aurora)
for band, color in enumerate(colors):
    points = []
    for x in range(-80, W + 100, 16):
        y = 210 + band * 23 + math.sin(x / 155 + band * 1.3) * 48 + math.sin(x / 73 + band) * 13
        points.append((x, y))
    ad.line(points, fill=(*color, 34), width=12)
    ad.line([(x, y-8) for x, y in points], fill=(*color, 28), width=3)
aurora.save(ROOT / "aurora.png")

# Fine reflections over the rooftop foreground, designed to stay subtle.
glints = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glints)
for i in range(34):
    x = random.randint(20, W-20)
    y = random.randint(590, 710)
    length = random.randint(12, 85)
    col = random.choice([(70, 220, 255, 70), (175, 90, 235, 62), (225, 235, 255, 55)])
    gd.line((x, y, x+length, y-random.randint(0, 3)), fill=col, width=random.choice((1, 2, 3)))
for x, y, r in ((180, 645, 17), (520, 685, 22), (925, 635, 19), (1140, 700, 14)):
    gd.ellipse((x-r, y-r//3, x+r, y+r//3), fill=(65, 205, 255, 32))
glints = Image.alpha_composite(glints, glints.filter(ImageFilter.GaussianBlur(5)))
glints.save(ROOT / "puddle_glints.png")

# An eight-frame ambient strip for optional future scripted use.
CELL, FRAMES = 256, 8
sheet = Image.new("RGBA", (CELL*FRAMES, CELL), (0, 0, 0, 0))
for frame in range(FRAMES):
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    d = ImageDraw.Draw(cell)
    for i in range(18):
        phase = frame / FRAMES * math.tau + i * 2.4
        x = 128 + math.cos(phase) * (24 + (i % 5) * 18)
        y = 128 + math.sin(phase * 1.15) * (20 + (i % 4) * 17)
        r = 1 + (i % 3)
        d.ellipse((x-r, y-r, x+r, y+r), fill=(120, 225, 255, 65 + (i % 4) * 35))
    sheet.alpha_composite(cell, (frame*CELL, 0))
sheet_path = Path("mods/NEON_ECLIPSE/images/effects/ambient_fireflies_strip.png")
sheet_path.parent.mkdir(parents=True, exist_ok=True)
sheet.save(sheet_path)

# Export Sparrow metadata so the ambient strip is a real looping V-Slice prop.
from xml.etree.ElementTree import Element, SubElement, ElementTree
atlas = Element("TextureAtlas", imagePath=sheet_path.name)
for frame in range(FRAMES):
    SubElement(
        atlas, "SubTexture",
        name=f"firefly{frame:04d}",
        x=str(frame * CELL), y="0",
        width=str(CELL), height=str(CELL),
        frameX="0", frameY="0",
        frameWidth=str(CELL), frameHeight=str(CELL)
    )
ElementTree(atlas).write(
    sheet_path.with_suffix(".xml"),
    encoding="utf-8",
    xml_declaration=True
)
print("Generated aurora veil, puddle reflections, and an 8-frame animated firefly Sparrow prop.")
