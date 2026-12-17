# NEON ECLIPSE

An original Friday Night Funkin' V-Slice mod project.

## Credits
- **Developer / project creator:** broken_crown_1
- **Mod title:** NEON ECLIPSE
- **Target game:** Friday Night Funkin' 0.8.8 (V-Slice)
- **Original characters:** LUMA and VESPER
- **Original song concept:** Moonlit Signal

The credit line identifies the project developer. Any third-party references used for learning mod construction are not represented as original work.

## Current contents
- `_polymod_meta.json` — mod metadata and developer credit.
- `data/characters/luma.json` and `vesper.json` — V-Slice character definitions.
- `data/stages/moonlit_rooftop.json` — Moonlit Rooftop stage layout.
- `tools/generate_stage_art.py` — generates five original PNG layers for the rooftop scene.
- `tools/generate_vfx.py` — generates five original animated VFX strips.
- `tools/generate_characters.py` — generates original pixel-art Sparrow atlases/XML for LUMA and VESPER, plus their Freeplay icons.
- `tools/generate_song.py` — synthesizes the original instrumental, generates Easy/Normal/Hard charts on the same 110 BPM grid, and creates Story Mode and Freeplay album art.
- `characters/`, `stages/`, `audio/`, `gameplay/` — production specifications and animation/audio/chart plans.

## Stage art
The packaging workflow generates the sky, moon, clouds, city skyline, and rooftop layers into `images/stages/moonlit_rooftop/`, five original VFX strips into `images/effects/`, LUMA/VESPER character atlases and XML into `images/characters/`, character icons into `images/icons/`, and original Story Mode title art. It also synthesizes an original instrumental track and creates three draft charts from the same 110 BPM grid. These are original procedural assets made for this project.

## Character direction
- **LUMA:** a boy with short silver-lavender hair, midnight streetwear, cyan moonlight accents, and a crescent microphone. Keep the name LUMA.
- **VESPER:** masked male antagonist, dark angular outfit, magenta/crimson signal accents, and a red signal microphone.

Both designs must remain original and must not trace or reuse existing FNF character art.

## Song direction
**Moonlit Signal** is an original dreamy nocturnal electronic rhythm battle. It may use a broad atmospheric mood reference, but must not sample, interpolate, or recreate an existing song titled “Moonlight”.

## Development status
This repository currently contains a structured mod scaffold and a generator for the stage PNG layers. It is **not yet confirmed playable**. The final character Sparrow PNG/XML atlases, song audio, final chart/level metadata, and in-game validation are still required before calling it a finished playable release.

## Build and package
GitHub Actions validates JSON, generates the five stage layers, and packages the mod folder into a ZIP artifact. The artifact is a development build until all missing assets are added and the mod passes a full playthrough in the exact FNF 0.8.8 build.
