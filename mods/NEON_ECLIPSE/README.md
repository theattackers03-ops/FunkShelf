# NEON ECLIPSE

Original Friday Night Funkin' V-Slice mod project by **broken_crown_1**.

## Target
FNF 0.8.8 / V-Slice. The mod metadata is set to API version 0.8.8; it still must be loaded and tested against the exact game build before release.

## Included structure
- _polymod_meta.json — mod metadata.
- data/characters/luma.json — LUMA character definition (male redesign; name retained).
- data/characters/vesper.json — VESPER character definition (male villain).
- data/stages/moonlit_rooftop.json — Moonlit Rooftop stage layout scaffold.
- characters/, stages/, audio/, gameplay/ — production documentation and asset plans.

## Required assets still missing
The Sparrow PNG/XML files for LUMA and VESPER are not included yet. Stage PNG layers are also missing. The instrumental, vocal stems, final chart and level metadata are not included. Therefore this is a structured development scaffold, not yet a playable mod.

## Character art rules
LUMA is a boy with short silver-lavender hair, midnight streetwear and cyan moonlight accents. Keep the name LUMA. VESPER remains the masked male villain with dark angular clothing and crimson signal details. Both are original designs; do not reuse or trace existing FNF characters.

## Song
Working title: Moonlit Signal. Compose a fully original song with a dreamy nocturnal mood. Do not sample, interpolate, or recreate any existing song titled Moonlight.

## Build checklist
1. Add original transparent sprite frames and valid Sparrow PNG/XML atlases.
2. Add all stage PNG layers referenced in the stage JSON.
3. Compose and export Inst.ogg and character vocal OGG files.
4. Create song metadata, chart and level listing using the Chart Editor for the exact game build.
5. Test in FNF 0.8.8, fix missing assets/JSON errors, and play the full song.
6. Package only after a clean load and full playthrough.
