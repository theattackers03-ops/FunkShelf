# NEON ECLIPSE — Production Progress

**Developer credit:** broken_crown_1  
**Target:** Friday Night Funkin' 0.8.8 (V-Slice)  
**Delivery format:** ZIP mod folder for installation inside the game's mods directory (not an APK).

## Current status
The project is a structured V-Slice production scaffold. It is not yet a playable or complete release. The next phase is full asset production, gameplay implementation, and in-game validation.

## Completed
- [x] Core production specification and original nocturnal visual direction.
- [x] Original character direction and animation blueprints for LUMA and VESPER.
- [x] Moonlit Rooftop art direction, scene assembly plan and asset export checklist.
- [x] Original music production brief for Moonlit Signal.
- [x] Chart planning document.
- [x] V-Slice mod metadata and character/stage JSON scaffolds.
- [x] README documenting required assets and release gates.
- [x] JSON syntax validation and automated ZIP packaging workflow.

## Locked creative direction
- **LUMA:** male character; short silver-lavender hair, midnight streetwear, cyan moonlight accents and crescent microphone.
- **VESPER:** male masked antagonist; dark angular outfit with crimson/plum signal accents.
- **Stage:** rain-wet rooftop above a neon city, large moon, drifting clouds, reflective surfaces and layered depth.
- **Music:** fully original electronic/night-time rhythm battle; no sampling or imitation of existing recordings or melodies.

## Full-mod feature checklist
### Characters and animation
- [ ] Final original Sparrow atlases (PNG/XML) for LUMA and VESPER.
- [ ] Idle dance with varied transitions; four directional sing poses per character.
- [ ] Miss/hurt, recover, hey/cheer, transition, intro, defeat and victory animations.
- [ ] Facial/expression variants and secondary motion (hair, clothing, accessories).
- [ ] Character-specific hit reactions and synchronized animation timing.

### Stage, effects and camera
- [ ] Exported multi-layer Moonlit Rooftop background with parallax.
- [ ] Animated clouds, rain, moon halo, skyline lights and rooftop reflections.
- [ ] Beat-synced particles, signal glitches, neon pulses and restrained screen-space effects.
- [ ] Camera follow, subtle beat zooms and carefully limited impact shake.
- [ ] Special climax transition and end-of-song visual payoff.
- [ ] Effects intensity setting, reduced-flash mode and clear note-lane visibility.
- [ ] Performance budget and memory checks for Android landscape.

### Music and gameplay
- [ ] Original finished instrumental and distinct fictional vocal stems.
- [ ] Final BPM, beat grid, song duration and audio metadata measured from the master.
- [ ] Complete chart(s) authored against the final audio, with fair Easy/Normal/Hard difficulty.
- [ ] Call-and-response sections, readable patterns, holds, rests and a tested climax.
- [ ] Accurate note-hit, combo, miss and section-transition feedback.
- [ ] Full playthrough and timing calibration.

### Presentation and polish
- [ ] Custom intro/title presentation and story dialogue/cutscenes where supported.
- [ ] Custom pause, retry, results and song-end presentation that remains readable.
- [ ] Original menu selection/click sound and per-mod music preview integration, if the target FNF 0.8.8 menu/mod-loading API permits it. This is a game-menu integration task, not a FunkShelf feature.
- [ ] Credits, accessibility options and clear attribution for every external asset.
- [ ] Android touch/layout checks across screen ratios.

## Still required before a playable release
- [ ] Produce all character, stage, UI, sound and music assets.
- [ ] Implement final V-Slice song/level metadata, chart, scripts and supported presentation hooks.
- [ ] Verify exact API/schema compatibility in FNF 0.8.8.
- [ ] Load the mod in the target game, fix errors and play every chart to completion.
- [ ] Test Android landscape controls/performance.
- [ ] Package and publish only after rights review and successful testing.

## ZIP packaging
Workflow: `.github/workflows/package-neon-eclipse.yml`. The generated archive is a development scaffold until all required assets and gameplay files exist and pass in-game testing.

## Release rule
Do not announce completion or provide a release ZIP as a finished playable mod until every referenced asset exists, the mod loads and plays successfully in FNF 0.8.8, and mobile testing passes.
