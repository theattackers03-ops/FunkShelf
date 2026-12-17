# NEON ECLIPSE — Production Progress

**Developer credit:** broken_crown_1  
**Target:** Friday Night Funkin' 0.8.8 (V-Slice)  
**Delivery format:** ZIP mod folder for installation inside the game's mods directory (not an APK).

## Current status
Structured V-Slice mod scaffold created. Automated ZIP packaging is configured, but the current archive is a development scaffold, not a playable release.

## Completed
- [x] Core production specification and Moonlight-inspired original visual direction.
- [x] Original character roster: LUMA (boy; name retained) and VESPER (boy villain).
- [x] Character design sheets and animation blueprints for both characters.
- [x] Moonlit Rooftop art direction, scene assembly plan and asset export checklist.
- [x] Original music production brief for Moonlit Signal.
- [x] Chart planning document.
- [x] V-Slice mod metadata file.
- [x] V-Slice character JSON definitions for LUMA and VESPER.
- [x] V-Slice Moonlit Rooftop stage JSON scaffold.
- [x] Project README documenting required assets and release gates.
- [x] JSON syntax validation of the metadata, character definitions and stage scaffold.
- [x] GitHub Actions workflow to validate JSON and package the mod folder as a ZIP artifact.

## Locked design
LUMA is a boy with short silver-lavender hair, midnight streetwear, cyan moonlight accents and a crescent microphone. VESPER remains the masked male villain with dark angular clothing and crimson signal details. The stage is a rain-wet rooftop under a large full moon above a neon city. The song “Moonlit Signal” must be fully original and must not copy or sample the reference song.

## Still required before a playable release
- [ ] Draw and export original LUMA and VESPER Sparrow PNG/XML atlases.
- [ ] Export the five stage PNG layers referenced by the stage JSON.
- [ ] Verify character atlas prefixes and offsets in the actual game.
- [ ] Compose and export the original instrumental and vocal OGG stems.
- [ ] Create song metadata, chart and level listing in the FNF 0.8.8 Chart Editor.
- [ ] Verify the exact API/schema compatibility in FNF 0.8.8.
- [ ] Load the mod in-game, fix errors and play the full song.
- [ ] Test Android landscape controls/performance.
- [ ] Package and publish only after rights review and successful testing.

## ZIP packaging
Workflow: `.github/workflows/package-neon-eclipse.yml`  
Trigger: push to the mod folder or manual workflow dispatch.  
Artifact name: `NEON_ECLIPSE-0.1.0-VSlice-scaffold`  
The workflow ZIP preserves the `mods/NEON_ECLIPSE/` folder structure. It is explicitly a scaffold archive until all assets and gameplay files are complete.

## Release rule
Do not announce completion or provide a release ZIP until every referenced image/audio/chart file exists and the mod loads and plays successfully in FNF 0.8.8.
