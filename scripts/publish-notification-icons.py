#!/usr/bin/env python3
"""Publish the same 48 launcher PNGs to the download site's public icon path for FCM."""
from pathlib import Path
import shutil

ICON_IDS = [
  "fs-boyfriend",
  "fs-girlfriend",
  "fs-green-cap",
  "fs-red-rival",
  "fs-helmet",
  "fs-purple-beast",
  "fs-skeleton",
  "fs-cyber-dj",
  "fs-glass",
  "fs-neon-boyfriend",
  "fs-pink-star",
  "fs-green-rhythm",
  "fs-red-beat",
  "fs-shadow-rap",
  "fs-cosmic-dj",
  "fs-gold-mic",
  "fs-atom",
  "fs-aurora",
  "fs-award",
  "fs-bird",
  "fs-book",
  "fs-bot",
  "fs-camera",
  "fs-cat",
  "fs-code",
  "fs-crown",
  "fs-diamond",
  "fs-disc",
  "fs-drum",
  "fs-flame",
  "fs-gamepad",
  "fs-gem",
  "fs-heart",
  "fs-headphones",
  "fs-infinity",
  "fs-medal",
  "fs-mic",
  "fs-monitor",
  "fs-moonstar",
  "fs-music",
  "fs-nebula",
  "fs-orbit",
  "fs-palette",
  "fs-party",
  "fs-paw",
  "fs-piano",
  "fs-pulse",
  "fs-puzzle"
]
SOURCE = Path("assets/launcher-icon-source")
DEST = Path("docs/launcher-icons")
if len(ICON_IDS) != 48 or len(set(ICON_IDS)) != 48:
    raise SystemExit("Expected 48 unique launcher icon IDs")
DEST.mkdir(parents=True, exist_ok=True)
for index, icon_id in enumerate(ICON_IDS, start=1):
    source = SOURCE / f"fs_launcher_{index:02d}.png"
    if not source.is_file():
        raise SystemExit(f"Missing launcher icon artwork: {source}")
    shutil.copy2(source, DEST / f"{icon_id}.png")
if len(list(DEST.glob("*.png"))) != 48:
    raise SystemExit("Published launcher icon count does not equal 48")
print("Published all 48 launcher images to docs/launcher-icons for FCM notification cards.")
