from pathlib import Path
import json
import math
import subprocess
import wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("mods/NEON_ECLIPSE")
SONG_ID = "moonlit-signal"
BPM = 110.0
BARS = 64
BEAT = 60.0 / BPM
SR = 22050
DURATION = BARS * 4 * BEAT
SONG_DIR = ROOT / "songs" / SONG_ID
DATA_DIR = ROOT / "data" / "songs" / SONG_ID
TITLE_DIR = ROOT / "images" / "storymenu" / "titles"
SONG_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)
TITLE_DIR.mkdir(parents=True, exist_ok=True)

# Original chord cycle: Dm - Bb - F - C. A new synthesized composition,
# with no samples, borrowed melodies, or third-party recordings.
CHORDS = [
    (146.83, 174.61, 220.00, 261.63),  # Dm7
    (116.54, 146.83, 174.61, 220.00), # Bbmaj7
    (174.61, 220.00, 261.63, 329.63), # Fmaj7
    (130.81, 164.81, 196.00, 246.94), # Cmaj7
]
ROOTS = np.array([c[0] for c in CHORDS], dtype=np.float64)
THIRDS = np.array([c[1] for c in CHORDS], dtype=np.float64)
FIFTHS = np.array([c[2] for c in CHORDS], dtype=np.float64)
SEVENTHS = np.array([c[3] for c in CHORDS], dtype=np.float64)
MELODY = np.array([0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 3, 2, 1, 2, 3, 2])
RATIOS = np.array([1.0, 1.122462, 1.259921, 1.498307])

def synth_block(start, count):
    t = start + np.arange(count, dtype=np.float64) / SR
    beat_pos = t / BEAT
    beat_idx = np.floor(beat_pos).astype(np.int64)
    bar = (beat_idx // 4) % BARS
    chord_id = (bar // 4) % 4
    phase = np.mod(beat_pos, 1.0)
    section = min(bar // 16, 3)
    section_gain = (0.62, 0.76, 0.88, 1.0)[section]
    if bar < 8:
        section_gain *= 0.72 + 0.28 * (bar / 8.0)
    elif bar >= 56:
        section_gain *= max(0.10, 1.0 - ((bar - 56) / 8.0) * 0.90)
    drum_gain = 0.0 if bar < 8 or bar >= 60 else (0.72 if bar < 24 else (0.86 if bar < 40 else 1.0))
    # Slow stereo pad with a gentle moonlit shimmer.
    root = ROOTS[chord_id]
    third = THIRDS[chord_id]
    fifth = FIFTHS[chord_id]
    seventh = SEVENTHS[chord_id]
    breathe = 0.78 + 0.22 * np.sin(2 * np.pi * t / 8.0)
    pad = (np.sin(2*np.pi*root*t) +
           0.65*np.sin(2*np.pi*third*t) +
           0.48*np.sin(2*np.pi*fifth*t) +
           0.22*np.sin(2*np.pi*seventh*t)) * 0.045 * breathe
    # Warm bass pulse, slightly decaying on each beat.
    bass_phase = np.mod(t, BEAT)
    bass_env = np.exp(-bass_phase * 3.4)
    bass = np.sin(2*np.pi*(root/2.0)*t) * bass_env * 0.17
    # Original plucked lead motif on eighth notes.
    eighth = np.floor(beat_pos * 2).astype(np.int64)
    eighth_phase = np.mod(beat_pos * 2, 1.0) * (BEAT/2)
    section_shift = (0, 1, 2, 3)[section]
    motif = (MELODY[np.mod(eighth, len(MELODY))] + section_shift) % len(RATIOS)
    lead_freq = root * RATIOS[motif]
    lead_env = np.exp(-eighth_phase * 10.0)
    lead = (np.sin(2*np.pi*lead_freq*t) +
            0.28*np.sin(2*np.pi*lead_freq*2.01*t)) * lead_env * 0.105
    # A soft high-register bell marks each four-bar phrase boundary.
    bell_env = np.exp(-np.mod(beat_pos, 16.0) * BEAT * 3.0)
    bell = np.sin(2*np.pi*lead_freq*2.0*t) * bell_env * (beat_idx % 16 == 0) * 0.035
    # Kick on beats 1/3, snare on 2/4, and soft eighth-note hats.
    beat_phase = phase * BEAT
    kick_env = np.exp(-beat_phase * 22.0)
    kick = np.sin(2*np.pi*(48 + 75*np.exp(-beat_phase*28))*beat_phase) * kick_env
    kick *= ((beat_idx % 4 == 0) | (beat_idx % 4 == 2)) * 0.28
    snare_env = np.exp(-beat_phase * 17.0)
    noise = np.sin(2*np.pi*(1800 + 400*np.sin(2*np.pi*t*13))*t)
    snare = noise * snare_env * ((beat_idx % 4 == 1) | (beat_idx % 4 == 3)) * 0.075
    hat_phase = np.mod(t, BEAT/2)
    hat_env = np.exp(-hat_phase * 85.0)
    hat = np.sin(2*np.pi*7200*t) * hat_env * 0.018
    mono = (pad + bass + lead + bell + (kick + snare + hat) * drum_gain) * section_gain
    # Soft stereo width; no hard clipping.
    left = mono * (0.96 + 0.04*np.sin(2*np.pi*t*0.13))
    right = mono * (0.96 + 0.04*np.cos(2*np.pi*t*0.11))
    stereo = np.stack((left, right), axis=1)
    return np.clip(stereo, -0.92, 0.92)

wav_path = SONG_DIR / "MoonlitSignal-master.wav"
with wave.open(str(wav_path), "wb") as wav:
    wav.setnchannels(2)
    wav.setsampwidth(2)
    wav.setframerate(SR)
    total = int(DURATION * SR)
    block = SR * 2
    for start in range(0, total, block):
        n = min(block, total-start)
        samples = synth_block(start/SR, n)
        pcm = (samples * 32767).astype("<i2")
        wav.writeframes(pcm.tobytes())

# Convert to game-friendly OGG Vorbis using the runner's ffmpeg.
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", str(wav_path), "-c:a", "libvorbis", "-q:a", "5",
    str(SONG_DIR / "Inst.ogg")
], check=True)
wav_path.unlink()

# Create original wordless LUMA / VESPER formant-synth vocal stems.
# V-Slice expects one Voices-<character>.ogg file for each vocal character.
# These are synthesized vowel performances, not recordings or imitations.
total_samples = int(DURATION * SR)
vocal_luma = np.zeros((total_samples, 2), dtype=np.float32)
vocal_vesper = np.zeros((total_samples, 2), dtype=np.float32)
def add_vocal_note(target, start_s, frequency, vowel, pan, timbre, duration=0.46, vibrato=4.8):
    start = int(start_s * SR)
    count = min(int(duration * SR), total_samples - start)
    if count <= 0:
        return
    tt = np.arange(count, dtype=np.float64) / SR
    env = np.minimum(tt / 0.055, 1.0) * np.minimum((duration - tt) / 0.11, 1.0)
    env = np.clip(env, 0.0, 1.0) ** 0.8
    phase = 2 * np.pi * (frequency * tt + 0.7 * np.sin(2*np.pi*vibrato*tt) / (2*np.pi*vibrato))
    if timbre == "vesper":
        formants = ([(620, 115), (980, 145), (2450, 250)] if vowel == "ah"
                    else [(420, 95), (760, 135), (2200, 230)])
    else:
        formants = ([(900, 135), (1320, 175), (3150, 280)] if vowel == "ah"
                    else [(570, 110), (1040, 150), (2800, 250)])
    tone = np.zeros(count, dtype=np.float64)
    for harmonic in range(1, 24):
        hz = frequency * harmonic
        weight = sum(np.exp(-0.5*((hz-center)/width)**2) for center,width in formants)
        tone += np.sin(phase * harmonic) * weight / (harmonic ** 0.72)
    peak = np.max(np.abs(tone))
    if peak > 1e-9:
        tone = tone / peak
    tone *= env * 0.22
    target[start:start+count, 0] += tone * (1.0-pan) * 0.78
    target[start:start+count, 1] += tone * (1.0+pan) * 0.78

for bar in range(8, 56):
    chord = CHORDS[(bar // 4) % 4]
    phrase = (bar - 8) // 4
    # Dramatic opening: VESPER sings the first four-bar call, LUMA echoes
    # the motif in the next phrase. They trade phrases, then overlap at climax.
    vesper_leads = phrase % 2 == 0
    for beat_in_bar in (0, 2):
        at = (bar * 4 + beat_in_bar) * BEAT + 0.035
        motif_bar = bar - 4 if (not vesper_leads and bar < 40) else bar
        degree = MELODY[(motif_bar * 2 + beat_in_bar) % len(MELODY)]
        base = chord[degree % 4] * (2.0 if bar % 8 < 4 else 1.0)
        vowel = "ah" if beat_in_bar == 0 else "oh"
        if vesper_leads or bar >= 40:
            add_vocal_note(vocal_vesper, at, base * 0.75, vowel, 0.28, "vesper", 0.40)
        if not vesper_leads or bar >= 40:
            # LUMA answers VESPER's opening motif, then joins in harmony at climax.
            harmony = base * (1.0 if bar < 40 else 1.25)
            add_vocal_note(vocal_luma, at + (0.0 if bar >= 40 else 0.045), harmony, "oh" if vowel == "ah" else "ah", -0.28, "luma", 0.43)

def export_vocal(target, filename):
    target = np.clip(target, -0.88, 0.88)
    wav_path = SONG_DIR / (filename + ".wav")
    with wave.open(str(wav_path), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes((target * 32767).astype("<i2").tobytes())
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(wav_path), "-c:a", "libvorbis", "-q:a", "4",
        str(SONG_DIR / (filename + ".ogg"))
    ], check=True)
    wav_path.unlink()

export_vocal(vocal_luma, "Voices-luma")
export_vocal(vocal_vesper, "Voices-vesper")

# Create a deterministic chart whose note times are calculated from the same
# 110 BPM grid used by the composition. No invented audio offsets.
def chart_for(difficulty):
    notes = []
    for bar in range(8, 56):
        # Alternate four-bar call-and-response phrases: LUMA uses lanes 0-3,
        # VESPER uses lanes 4-7, matching the separate vocal stems above.
        phrase = (bar - 8) // 4
        # VESPER opens (lanes 4-7), LUMA answers (0-3); both sing in the climax.
        singer_lane_offset = 4 if phrase % 2 == 0 and bar < 40 else 0
        if difficulty == "easy":
            beats = [0, 2]
        elif difficulty == "normal":
            beats = [0, 1, 2, 3]
        else:
            beats = [0, 0.5, 1.5, 2, 2.5, 3.5]
        for j, beat_in_bar in enumerate(beats):
            absolute_beat = bar * 4 + beat_in_bar
            t_ms = round(absolute_beat * 60000.0 / BPM, 3)
            lane = (bar + j * (1 if difficulty != "hard" else 3)) % 4
            note = {"t": t_ms, "d": int(singer_lane_offset + lane)}
            if difficulty == "hard" and j == 0 and bar % 8 == 4:
                note["l"] = round(60000.0 / BPM * 0.75, 3)
            notes.append(note)
            if bar >= 40:
                harmony_note = dict(note)
                harmony_note["d"] = int(lane + 4 if lane < 4 else lane - 4)
                notes.append(harmony_note)
    return sorted(notes, key=lambda item: item["t"])

def chart_events():
    events = [
        {"t": 0, "e": "PlayAnimation", "v": {"anim": "intro", "force": True, "target": "boyfriend"}},
        {"t": 0, "e": "PlayAnimation", "v": {"anim": "intro", "force": True, "target": "dad"}}
    ]
    for bar in range(8, 56, 4):
        at = round(bar * 4 * 60000.0 / BPM, 3)
        opponent_phrase = (bar // 4) % 2 == 1
        events.append({"t": at, "e": "FocusCamera", "v": {"char": 1 if opponent_phrase else 0}})
        events.append({
            "t": at,
            "e": "ZoomCamera",
            "v": {"duration": 2, "ease": "quadInOut", "zoom": 0.92 if opponent_phrase else 0.88}
        })
    # A short, readable character exchange at the final build-up.
    climax = round(48 * 4 * 60000.0 / BPM, 3)
    events.extend([
        {"t": climax, "e": "PlayAnimation", "v": {"anim": "cheer", "force": True, "target": "boyfriend"}},
        {"t": climax, "e": "PlayAnimation", "v": {"anim": "hey", "force": False, "target": "dad"}}
    ])
    outro = round(56 * 4 * 60000.0 / BPM, 3)
    events.extend([
        {"t": outro, "e": "FocusCamera", "v": {"char": 0}},
        {"t": outro, "e": "ZoomCamera", "v": {"duration": 4, "ease": "quadInOut", "zoom": 0.85}},
        {"t": outro, "e": "PlayAnimation", "v": {"anim": "victory", "force": True, "target": "boyfriend"}},
        {"t": outro, "e": "PlayAnimation", "v": {"anim": "defeat", "force": True, "target": "dad"}}
    ])
    return sorted(events, key=lambda event: event["t"])

chart = {
    "version": "2.0.0",
    "scrollSpeed": {"easy": 1.0, "normal": 1.0, "hard": 1.05},
    "events": chart_events(),
    "notes": {name: chart_for(name) for name in ("easy", "normal", "hard")},
    "generatedBy": "NEON ECLIPSE original procedural composition, call-and-response chart and camera-event generator"
}
(DATA_DIR / f"{SONG_ID}-chart.json").write_text(json.dumps(chart, indent=2), encoding="utf-8")

metadata = {
    "version": "2.2.4",
    "songName": "Moonlit Signal",
    "artist": "NEON ECLIPSE",
    "charter": "broken_crown_1",
    "divisions": 96,
    "looped": False,
    "timeFormat": "ms",
    "timeChanges": [{"t": 0, "bpm": BPM, "n": 4, "d": 4}],
    "generatedBy": "NEON ECLIPSE original procedural composition and chart generator",
    "playData": {
        "songVariations": [],
        "difficulties": ["easy", "normal", "hard"],
        "characters": {
            "player": "luma",
            "girlfriend": "gf",
            "opponent": "vesper",
          "playerVocals": ["luma"],
          "opponentVocals": ["vesper"]
        },
        "stage": "moonlit_rooftop",
        "album": "neon-eclipse",
        "noteStyle": "funkin",
        "ratings": {"easy": 2, "normal": 4, "hard": 6},
        "previewStart": 8000,
        "previewEnd": 23000
    }
}
(DATA_DIR / f"{SONG_ID}-metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")

# Original Story Mode title graphic.
cover = Image.new("RGB", (1024, 512), (5, 10, 28))
d = ImageDraw.Draw(cover)
for r, col in ((190, (16, 50, 84)), (140, (28, 92, 132)), (90, (105, 177, 205))):
    d.ellipse((730-r, 115-r, 730+r, 115+r), fill=col)
d.ellipse((665, 50, 795, 180), fill=(221, 237, 250))
d.polygon([(0,390),(1024,340),(1024,512),(0,512)], fill=(8,13,30))
for x in range(0,1024,60):
    h = 70 + ((x*17) % 150)
    d.rectangle((x,390-h,x+42,390), fill=(12,22,48), outline=(38,105,135))
    d.line((x+8,390-h+15,x+8,390-5), fill=(46,175,215), width=3)
d.line((0,395,1024,345), fill=(60,213,245), width=5)
d.text((55, 210), "NEON ECLIPSE", fill=(235,244,255), stroke_width=2, stroke_fill=(35,185,230))
d.text((60, 275), "MOONLIT SIGNAL", fill=(113,218,245))
cover.save(TITLE_DIR / "neon-eclipse.png")

# Original Freeplay album art and matching title strip.
ALBUM_DIR = ROOT / "images" / "freeplay" / "albumRoll"
ALBUM_DIR.mkdir(parents=True, exist_ok=True)
album = Image.new("RGB", (512, 512), (5, 9, 25))
ad = ImageDraw.Draw(album)
ad.ellipse((110, 42, 410, 342), fill=(16, 54, 90), outline=(80, 210, 240), width=6)
ad.ellipse((190, 82, 330, 222), fill=(221, 237, 250))
ad.polygon([(0, 350), (512, 315), (512, 512), (0, 512)], fill=(8, 13, 30))
for x in range(0, 512, 36):
    h = 45 + ((x*13) % 115)
    ad.rectangle((x, 350-h, x+24, 350), fill=(12, 22, 48), outline=(38, 105, 135))
ad.line((0, 356, 512, 322), fill=(60, 213, 245), width=4)
album.save(ALBUM_DIR / "neon-eclipse-cover.png")
title = Image.new("RGBA", (700, 140), (0, 0, 0, 0))
td = ImageDraw.Draw(title)
td.text((12, 18), "NEON ECLIPSE", fill=(230, 245, 255), stroke_width=2, stroke_fill=(35, 185, 230))
td.text((16, 76), "MOONLIT SIGNAL", fill=(95, 220, 245))
title.save(ALBUM_DIR / "neon-eclipse-title.png")

print(f"Generated original {DURATION:.2f}s Moonlit Signal instrumental, three charts, Story Mode title art and Freeplay album art.")
