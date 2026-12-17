from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import math, random

ROOT = Path("mods/NEON_ECLIPSE/images/stages/moonlit_rooftop")
ROOT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720
random.seed(88)

# Deep blue-violet night sky with stars.
sky = Image.new("RGB", (W, H))
pix = sky.load()
for y in range(H):
    t = y / H
    top, bottom = (7, 10, 31), (20, 18, 55)
    c = tuple(round(top[i] * (1-t) + bottom[i] * t) for i in range(3))
    for x in range(W):
        pix[x, y] = c
d = ImageDraw.Draw(sky)
for _ in range(190):
    x, y = random.randrange(W), random.randrange(510)
    r = random.choice((1, 1, 2))
    d.ellipse((x-r, y-r, x+r, y+r), fill=random.choice(
        ((125, 205, 240), (170, 160, 235), (225, 230, 255))))
sky.save(ROOT / "sky.png")

# Moon and soft cyan halo, transparent outside the glow.
moon = Image.new("RGBA", (W, H), (0, 0, 0, 0))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for radius, alpha in ((190, 8), (155, 12), (125, 18), (105, 28)):
    gd.ellipse((880-radius, 130-radius, 880+radius, 130+radius),
               fill=(95, 205, 255, alpha))
moon = Image.alpha_composite(moon, glow.filter(ImageFilter.GaussianBlur(30)))
md = ImageDraw.Draw(moon)
md.ellipse((780, 30, 980, 230), fill=(210, 232, 255, 255),
           outline=(245, 250, 255, 255), width=4)
for x, y, r in ((830, 90, 16), (905, 65, 11), (930, 150, 22),
                (850, 175, 10), (890, 120, 8)):
    md.ellipse((x-r, y-r, x+r, y+r), fill=(170, 199, 231, 120))
moon.save(ROOT / "moon.png")

# Soft drifting cloud banks.
clouds = Image.new("RGBA", (W, H), (0, 0, 0, 0))
cd = ImageDraw.Draw(clouds)
for bx, by, scale, alpha in ((-100, 250, 1.0, 75), (500, 310, .8, 55),
                             (980, 260, 1.1, 65)):
    for i in range(7):
        x = bx + i * 70 * scale
        y = by + math.sin(i * 1.2) * 18
        rx, ry = 70 * scale, 22 * scale
        cd.ellipse((x-rx, y-ry, x+rx, y+ry), fill=(115, 154, 210, alpha))
clouds.filter(ImageFilter.GaussianBlur(12)).save(ROOT / "clouds.png")

# Distant neon city silhouette with sparse lit windows.
city = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(city)
x = -10
while x < W:
    bw, bh = random.randint(55, 125), random.randint(120, 300)
    y = 500 - bh
    bd.rectangle((x, y, x+bw, 560), fill=(12, 17, 43, 245),
                 outline=(49, 68, 116, 220), width=2)
    for wx in range(x+12, x+bw-8, 18):
        for wy in range(y+18, 545, 24):
            if random.random() < .28:
                bd.rectangle((wx, wy, wx+6, wy+9), fill=random.choice(
                    ((35, 200, 235, 190), (205, 70, 210, 180),
                     (245, 190, 100, 160))))
    x += bw + random.randint(8, 18)
bd.line((0, 505, W, 505), fill=(50, 190, 230, 180), width=3)
city.save(ROOT / "city.png")

# Foreground rooftop with cyan/purple edge light and puddle reflections.
roof = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(roof)
rd.polygon(((0, 560), (W, 560), (W, H), (0, H)), fill=(8, 10, 24, 255))
rd.line((0, 560, W, 560), fill=(50, 205, 235, 230), width=5)
rd.line((0, 575, W, 575), fill=(145, 65, 205, 180), width=2)
for x in range(0, W, 160):
    rd.line((x, 590, x+100, 720), fill=(25, 45, 80, 160), width=2)
rd.line((0, 520, W, 520), fill=(25, 70, 110, 210), width=5)
for x in range(40, W, 120):
    rd.line((x, 520, x, 560), fill=(25, 70, 110, 210), width=4)
for x, y, width in ((160, 630, 150), (480, 675, 200),
                    (900, 620, 170), (1100, 690, 120)):
    rd.ellipse((x, y, x+width, y+10), fill=(20, 120, 160, 95))
roof.save(ROOT / "rooftop.png")
print("Generated five original Moonlit Rooftop stage layers.")
