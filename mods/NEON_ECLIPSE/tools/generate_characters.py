from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, ElementTree
from PIL import Image, ImageDraw
import math

ROOT = Path("mods/NEON_ECLIPSE")
OUT = ROOT / "images" / "characters"
ICONS = ROOT / "images" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
ICONS.mkdir(parents=True, exist_ok=True)
W, H, SCALE = 128, 160, 2
COLS = 5

# Each pose is drawn from original geometric pixel-art shapes. Frames share a
# fixed pivot and canvas so the exported Sparrow atlas remains stable.
def draw_character(kind, anim, frame):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    vesper = kind == "vesper"
    base_anim = anim
    if anim.endswith("miss"):
        base_anim = anim[:-4]
    motion = (-2, 0, 2)[frame % 3]
    bob = [0, 1, 0, -1][frame % 4] if base_anim == "idle" else 0
    lean = -5 if base_anim == "singLEFT" else (5 if base_anim == "singRIGHT" else 0)
    crouch = 5 if base_anim == "singDOWN" else 0
    lift = -5 if base_anim == "singUP" else 0
    if base_anim in ("singLEFT", "singRIGHT", "singUP", "singDOWN"):
        bob += motion
    if anim.endswith("miss"):
        bob += 4
    if anim == "defeat": bob += 4
    if anim == "victory": lift -= 3
    if anim == "cheer": lift -= 7
    if anim == "intro": lift -= (2, 5, 1)[frame % 3]
    if anim == "recover": bob += (4, 0)[frame % 2]
    cx = 64 + lean
    # Ground shadow and shoes.
    d.ellipse((30, 143, 100, 153), fill=(4, 7, 18, 150))
    leg = (28, 37, 65, 78) if not vesper else (35, 31, 58, 70)
    d.rectangle((cx-17, 112+crouch, cx-5, 143), fill=(18, 23, 42, 255))
    d.rectangle((cx+5, 112+crouch, cx+17, 143), fill=(18, 23, 42, 255))
    d.rectangle((cx-22, 139, cx-3, 149), fill=(7, 11, 25, 255))
    d.rectangle((cx+2, 139, cx+23, 149), fill=(7, 11, 25, 255))
    d.rectangle((cx-20, 140, cx-5, 143), fill=(50, 205, 235, 255) if not vesper else (225, 48, 112, 255))
    d.rectangle((cx+4, 140, cx+19, 143), fill=(50, 205, 235, 255) if not vesper else (225, 48, 112, 255))
    # Torso, coat and accent piping.
    top = 65 + bob + crouch + lift
    if vesper:
        # Split coat tails and angular shoulders give VESPER a distinct rival silhouette.
        d.polygon([(cx-18, top+18), (cx-8, top+28), (cx-25, 133), (cx-34, 125)],
                  fill=(28, 18, 39, 255), outline=(10, 10, 24, 255))
        d.polygon([(cx+14, top+18), (cx+20, top+25), (cx+35, 128), (cx+24, 135)],
                  fill=(31, 17, 39, 255), outline=(10, 10, 24, 255))
    d.polygon([(cx-19, top), (cx+18, top), (cx+25, 116), (cx-23, 116)],
              fill=(13, 24, 48, 255) if not vesper else (20, 17, 34, 255))
    d.polygon([(cx-19, top+4), (cx-4, top+12), (cx-10, 113), (cx-25, 116)],
              fill=(26, 48, 78, 255) if not vesper else (42, 24, 53, 255))
    d.line((cx+12, top+5, cx+18, 112), fill=(65, 218, 245, 255) if not vesper else (235, 55, 128, 255), width=3)
    d.rectangle((cx-5, top+10, cx+5, 104), fill=(20, 34, 58, 255))
    if vesper:
        d.polygon([(cx-16, top+3), (cx-4, top+17), (cx+2, top+4)], fill=(45, 28, 55, 255))
        d.polygon([(cx+4, top+4), (cx+15, top+2), (cx+20, top+18)], fill=(47, 25, 55, 255))
        d.line((cx-9, top+31, cx+11, top+31), fill=(225, 48, 112, 255), width=2)
        d.rectangle((cx+7, top+52, cx+16, top+66), fill=(49, 24, 55, 255))
        d.rectangle((cx+9, top+54, cx+14, top+58), fill=(245, 70, 138, 255))
    else:
        d.line((cx, top+13, cx, 109), fill=(86, 190, 220, 255), width=2)
        d.rectangle((cx-16, top+47, cx-7, top+60), fill=(19, 39, 67, 255), outline=(60, 183, 215, 255))
        d.rectangle((cx+8, top+44, cx+17, top+57), fill=(19, 39, 67, 255), outline=(60, 183, 215, 255))
        d.arc((cx-8, top+4, cx+9, top+22), 180, 355, fill=(175, 187, 216, 255), width=2)
    # Head and neck.
    head_y = 31 + bob + crouch + lift
    d.rectangle((cx-14, head_y+27, cx+13, head_y+34), fill=(205, 164, 151, 255))
    d.rounded_rectangle((cx-19, head_y, cx+19, head_y+34), radius=5,
                        fill=(219, 184, 170, 255), outline=(13, 15, 30, 255), width=2)
    # Hair silhouette.
    hair = (151, 151, 184, 255) if not vesper else (25, 22, 39, 255)
    d.polygon([(cx-20, head_y+12), (cx-18, head_y-5), (cx-7, head_y-10),
               (cx+4, head_y-8), (cx+17, head_y-2), (cx+21, head_y+12),
               (cx+12, head_y+8), (cx+4, head_y+2), (cx-5, head_y+10)],
              fill=hair, outline=(10, 13, 27, 255))
    if vesper:
        # Jagged dark hair points add a sharper rival silhouette.
        d.polygon([(cx-19, head_y+8), (cx-27, head_y-2), (cx-13, head_y+1),
                   (cx-6, head_y-12), (cx+1, head_y-3), (cx+13, head_y-10),
                   (cx+21, head_y+4), (cx+17, head_y+13)],
                  fill=(25, 22, 39, 255), outline=(9, 10, 24, 255))
        d.polygon([(cx-20, head_y+17), (cx-8, head_y+12), (cx+18, head_y+15),
                   (cx+19, head_y+28), (cx-18, head_y+28)],
                  fill=(29, 22, 43, 255))
        d.rectangle((cx-12, head_y+18, cx+12, head_y+22), fill=(190, 45, 105, 255))
        d.rectangle((cx-8, head_y+19, cx-2, head_y+20), fill=(255, 85, 145, 255))
        d.rectangle((cx+3, head_y+19, cx+9, head_y+20), fill=(255, 85, 145, 255))
        d.line((cx-15, head_y+27, cx+15, head_y+27), fill=(105, 34, 74, 255), width=2)
    else:
        d.polygon([(cx-17, head_y+3), (cx-7, head_y-5), (cx+2, head_y-3),
                   (cx+14, head_y+2), (cx+8, head_y+8), (cx-4, head_y+5)],
                  fill=(187, 181, 211, 255))
        d.arc((cx+6, head_y-7, cx+21, head_y+8), 190, 520, fill=(74, 221, 247, 255), width=3)
        d.rectangle((cx+8, head_y-7, cx+13, head_y-2), fill=(80, 225, 248, 255))
        d.line((cx-15, head_y+4, cx-5, head_y-1), fill=(215, 211, 235, 255), width=2)
        d.line((cx-12, head_y+9, cx-3, head_y+4), fill=(215, 211, 235, 255), width=2)
    # Eyes, expression and face details.
    eye = (30, 48, 75, 255)
    d.rectangle((cx-10, head_y+17, cx-5, head_y+19), fill=eye)
    d.rectangle((cx+5, head_y+17, cx+10, head_y+19), fill=eye)
    d.line((cx-3, head_y+26, cx+4, head_y+26), fill=(128, 72, 85, 255), width=1)
    # Arms and microphone are adjusted per singing direction.
    mic_x, mic_y = cx+27, top+30
    if base_anim == "singLEFT": mic_x, mic_y = cx-31, top+24
    elif base_anim == "singUP": mic_x, mic_y = cx+22, top-5
    elif base_anim == "singDOWN": mic_x, mic_y = cx+25, top+47
    elif base_anim == "singRIGHT": mic_x, mic_y = cx+34, top+24
    elif anim == "defeat": mic_x, mic_y = cx+27, top+46
    elif anim == "victory": mic_x, mic_y = cx+30, top-1
    elif anim == "hey": mic_x, mic_y = cx+30, top-13
    elif anim == "cheer": mic_x, mic_y = cx+34, top-9
    d.line((cx + (14 if mic_x > cx else -14), top+28, mic_x, mic_y),
           fill=(205, 164, 151, 255), width=8)
    d.line((cx + (14 if mic_x > cx else -14), top+28, mic_x, mic_y),
           fill=(35, 46, 69, 255), width=3)
    d.rectangle((mic_x-4, mic_y-9, mic_x+4, mic_y+8),
                fill=(17, 24, 43, 255), outline=(75, 218, 245, 255) if not vesper else (240, 55, 128, 255), width=2)
    d.ellipse((mic_x-5, mic_y-12, mic_x+5, mic_y-5),
              fill=(78, 220, 245, 255) if not vesper else (245, 62, 135, 255))
    return im

def make_atlas(kind):
    prefix = "LUMA" if kind == "luma" else "VESPER"
    groups = [
        ("idle", f"{prefix} Idle", 4),
        ("singLEFT", f"{prefix} Left", 3),
        ("singDOWN", f"{prefix} Down", 3),
        ("singUP", f"{prefix} Up", 3),
        ("singRIGHT", f"{prefix} Right", 3),
    ]
    groups += [
        ("singLEFTmiss", f"{prefix} Left Miss", 3),
        ("singDOWNmiss", f"{prefix} Down Miss", 3),
        ("singUPmiss", f"{prefix} Up Miss", 3),
        ("singRIGHTmiss", f"{prefix} Right Miss", 3),
    ]
    groups += [
        ("intro", f"{prefix} Intro", 3),
        ("recover", f"{prefix} Recover", 2),
        ("hey", f"{prefix} Hey", 2),
        ("cheer", f"{prefix} Cheer", 2),
        ("victory", f"{prefix} Victory", 2),
        ("defeat", f"{prefix} Defeat", 2),
    ]
    frames = []
    for anim, frame_prefix, count in groups:
        for i in range(count):
            frames.append((anim, frame_prefix, i, draw_character(kind, anim, i)))
    rows = math.ceil(len(frames) / COLS)
    atlas = Image.new("RGBA", (COLS * W, rows * H), (0, 0, 0, 0))
    xml = Element("TextureAtlas", imagePath=f"{kind}.png")
    for idx, (anim, frame_prefix, i, frame) in enumerate(frames):
        x, y = (idx % COLS) * W, (idx // COLS) * H
        atlas.alpha_composite(frame, (x, y))
        SubElement(xml, "SubTexture", name=f"{frame_prefix}{i:04d}",
                   x=str(x), y=str(y), width=str(W), height=str(H),
                   frameX="0", frameY="0", frameWidth=str(W), frameHeight=str(H))
    atlas.resize((atlas.width*SCALE, atlas.height*SCALE), Image.Resampling.NEAREST).save(OUT / f"{kind}.png")
    # XML coordinates are scaled with the PNG.
    for node in xml.findall("SubTexture"):
        for key in ("x", "y", "width", "height", "frameWidth", "frameHeight"):
            node.set(key, str(int(node.get(key)) * SCALE))
    ElementTree(xml).write(OUT / f"{kind}.xml", encoding="utf-8", xml_declaration=True)
    print(f"Generated {kind} atlas: {len(frames)} frames")

def make_icon(kind):
    name = "LUMA" if kind == "luma" else "VESPER"
    icon = Image.new("RGBA", (256, 256), (7, 12, 29, 255))
    d = ImageDraw.Draw(icon)
    accent = (70, 220, 247, 255) if kind == "luma" else (240, 55, 130, 255)
    d.rounded_rectangle((10, 10, 246, 246), radius=42, outline=accent, width=8)
    d.ellipse((65, 38, 191, 164), fill=(18, 29, 54, 255), outline=accent, width=5)
    d.ellipse((90, 60, 166, 136), fill=(204, 219, 242, 255) if kind == "luma" else (36, 29, 49, 255))
    d.rectangle((103, 93, 116, 99), fill=(25, 44, 68, 255))
    d.rectangle((140, 93, 153, 99), fill=(25, 44, 68, 255))
    d.text((58, 184), name, fill=(240, 246, 255, 255), stroke_width=1, stroke_fill=accent)
    icon.save(ICONS / f"icon-{kind}.png")

for character in ("luma", "vesper"):
    make_atlas(character)
    make_icon(character)
