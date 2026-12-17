# NEON ECLIPSE: Moonlit Signal

An original Friday Night Funkin' V-Slice mod project.

## Credits
- **Developer / project creator:** broken_crown_1
- **Mod title:** NEON ECLIPSE: Moonlit Signal
- **Target game:** Friday Night Funkin' v0.8.9 (mobile playtest; Dec 2026). Stable compatibility remains v0.8.9 until tested.
- **Original characters:** LUMA and VESPER
- **Original song concept:** Moonlit Signal

The credit line identifies the project developer. Any third-party references used for learning mod construction are not represented as original work.

## Rights and redistribution
See RIGHTS_AND_ANTI_REUPLOAD.md and NOTICE.txt. Do not re-upload, mirror, repackage, or redistribute original project materials without prior written permission from the relevant rights holder(s). Each CI ZIP includes PROVENANCE.json with SHA-256 hashes for integrity/provenance checks. Hashes identify exact file contents; they do not make a ZIP impossible to copy or independently prove copyright ownership.

## Current contents
- `_polymod_meta.json` — mod metadata and developer credit.
- `data/characters/luma.json` and `vesper.json` — V-Slice character definitions.
- `data/stages/moonlit_rooftop.json` — Moonlit Rooftop stage layout.
- `tools/generate_stage_art.py` — generates five original PNG layers for the rooftop scene.
- `tools/generate_vfx.py` — generates five original animated VFX strips.
- `tools/generate_ambience.py` — generates the aurora veil, rooftop puddle reflections, and ambient firefly strip.
- `tools/generate_characters.py` — generates original pixel-art Sparrow atlases/XML for LUMA and VESPER, including directional holds/ends, misses, intro and recovery poses, plus their Freeplay icons.
- `tools/generate_song.py` — synthesizes the original instrumental and separate wordless `Voices-luma.ogg` and `Voices-vesper.ogg` formant-synth vocal stems, generates Easy/Normal/Hard call-and-response charts across both character sides, plus timed camera/character events on the same 110 BPM grid, and creates Story Mode and Freeplay album art. The vocal stems are synthesized vowel singing, not recorded human vocals.
- `characters/`, `stages/`, `audio/`, `gameplay/` — production specifications and animation/audio/chart plans.

## Stage art
The packaging workflow generates the sky, moon, clouds, city skyline, and rooftop layers into `images/stages/moonlit_rooftop/`, five original VFX strips plus the aurora veil, rooftop puddle reflections, and an eight-frame animated firefly Sparrow prop into `images/effects/`, LUMA/VESPER character atlases and XML into `images/characters/`, character icons into `images/icons/`, and original Story Mode title art. It also synthesizes an original instrumental track and creates three draft charts from the same 110 BPM grid. These are original procedural assets made for this project.

## Character direction
- **LUMA:** a boy with short silver-lavender hair, midnight streetwear, cyan moonlight accents, and a crescent microphone. Keep the name LUMA.
- **VESPER:** masked male antagonist, dark angular outfit, magenta/crimson signal accents, and a red signal microphone.

Both designs must remain original and must not trace or reuse existing FNF character art.

## Song direction
**Moonlit Signal** is an original dreamy nocturnal electronic rhythm battle. It may use a broad atmospheric mood reference, but must not sample, interpolate, or recreate an existing song titled “Moonlight”.

## Development status
This repository contains generated development assets and a draft instrumental/chart package. It is **not yet confirmed playable**. Automated packaging is currently blocked by GitHub Actions jobs failing before runner assignment; the previous Box ZIP is not the updated build. In-game validation on FNF v0.8.9 (and a separate stable v0.8.9 check), playtesting, animation polish, and remaining selector integration work are still required before calling it a finished playable release.

## Build and package
GitHub Actions validates JSON, generates the five stage layers, and packages the mod folder into a ZIP artifact. The artifact is a development build until all missing assets are added and the mod passes a full playthrough in the exact FNF v0.8.9 build.
