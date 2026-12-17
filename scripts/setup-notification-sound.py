#!/usr/bin/env python3
"""Generate FunkShelf's original short notification chime and configure its Android channel."""
from pathlib import Path
import math
import struct
import wave
import xml.etree.ElementTree as ET

SR = 44100
DURATION = 0.72
OUT = Path("android/app/src/main/res/raw/funkshelf_notify.wav")
OUT.parent.mkdir(parents=True, exist_ok=True)
frames = bytearray()
# Original three-note electronic signature: bright, short, softly rounded.
notes = [(659.25, 0.00, 0.20), (830.61, 0.13, 0.22), (987.77, 0.29, 0.34)]
for i in range(int(SR * DURATION)):
    t = i / SR
    sample = 0.0
    for freq, start, length in notes:
        local = t - start
        if 0 <= local < length:
            attack = min(1.0, local / 0.012)
            decay = math.exp(-5.0 * local / length)
            # Fundamental plus a quiet octave creates a crisp digital bell tone.
            phase = 2.0 * math.pi * freq * local
            tone = math.sin(phase) + 0.18 * math.sin(2.0 * phase)
            sample += 0.24 * attack * decay * tone
    # A tiny soft transient gives the sound a recognizable onset.
    if 0 <= t < 0.025:
        sample += 0.035 * math.sin(2 * math.pi * 1750 * t) * math.exp(-150 * t)
    sample = max(-0.92, min(0.92, sample))
    frames.extend(struct.pack("<h", int(sample * 32767)))
with wave.open(str(OUT), "wb") as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(SR)
    wav.writeframes(frames)

ANDROID_NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ANDROID_NS)
A = "{" + ANDROID_NS + "}"
manifest = Path("android/app/src/main/AndroidManifest.xml")
tree = ET.parse(manifest)
root = tree.getroot()
app = root.find("application")
if app is None:
    raise SystemExit("Android application element missing")
key = "com.google.firebase.messaging.default_notification_channel_id"
for node in list(app.findall("meta-data")):
    if node.get(A + "name") == key:
        app.remove(node)
ET.SubElement(app, "meta-data", {A + "name": key, A + "value": "fs_alerts_v1"})
ET.indent(tree, space="    ")
tree.write(manifest, encoding="utf-8", xml_declaration=True)
print("Generated the original 0.72-second FunkShelf chime and configured fs_alerts_v1.")
