# NEON ECLIPSE — Production Progress

**Developer credit:** broken_crown_1  
**Target:** Friday Night Funkin' 0.8.8 (V-Slice)  
**Delivery format:** ZIP mod folder for installation inside the game's mods directory (not an APK).

## Current status
Production scaffold plus procedural stage and VFX source generators. Not yet a playable or complete release.

## Completed in repository
- [x] Core production specification and original nocturnal visual direction.
- [x] Original character direction and animation blueprints for LUMA and VESPER.
- [x] Moonlit Rooftop procedural background generator (sky, moon, clouds, city, rooftop).
- [x] New procedural VFX generator producing five eight-frame transparent effect strips: rain, cyan motes, VESPER signal fragments, moon halo and signal glitch.
- [x] VFX asset manifest with safety, readability and engine-integration constraints.
- [x] Original music production brief and chart planning.
- [x] V-Slice metadata/character/stage JSON scaffolds and ZIP packaging workflow.

## Locked creative direction
- **LUMA:** male character; short silver-lavender hair, midnight streetwear, cyan moonlight accents and crescent microphone.
- **VESPER:** male masked antagonist; dark angular outfit with crimson/plum signal accents.
- **Stage:** rain-wet rooftop above a neon city, large moon, drifting clouds, reflective surfaces and layered depth.
- **Music:** fully original electronic/night-time rhythm battle; no sampling or imitation of existing recordings or melodies.

## Remaining production work
### Character art and animation
- [ ] Create final original multi-frame Sparrow atlases (PNG/XML) for LUMA and VESPER.
- [ ] Idle dance, four directional sing poses, miss/recover, hey/cheer, intro, defeat and victory animations.
- [ ] Facial expressions, hair/clothing/accessory secondary motion and correct animation offsets.
- [ ] Original health icons and character portrait assets.

### Stage, effects and camera
- [x] Generate five static Moonlit Rooftop background layers.
- [x] Generate five original eight-frame VFX strips.
- [ ] Confirm and implement animated prop/script integration against exact FNF 0.8.8 V-Slice APIs.
- [ ] Wire parallax motion, beat pulses, camera accents, transition effects and reduced-effects setting.
- [ ] Validate note-lane/HUD readability and Android performance.

### Music and gameplay
- [ ] Finish original Moonlit Signal instrumental and fictional vocal stems.
- [ ] Measure final BPM, beat grid, duration and offsets from the mastered audio.
- [ ] Author final V-Slice song/level metadata and calibrated Easy/Normal/Hard charts.
- [ ] Implement original gameplay feedback sounds and section transitions.
- [ ] Play through every chart and calibrate timing.

### Game menus and presentation
- [ ] Verify whether FNF 0.8.8 exposes a supported mod-selection preview/selection-sound hook; implement only through a real supported game-side hook.
- [ ] Original intro/story dialogue, pause/retry/results presentation and credits.
- [ ] Android landscape layout/touch and reduced-flash checks.

## Release gates
- [ ] Every referenced image/audio/chart file exists.
- [ ] All metadata and animation atlases validate against FNF 0.8.8.
- [ ] Mod loads in the target game without errors.
- [ ] Every chart completes from start to finish.
- [ ] Android landscape controls/performance pass.
- [ ] Rights review passes.
- [ ] Final ZIP is uploaded to Box under the agreed mod-library workflow only after validation.

## Important
A generated image strip or a successful ZIP build does not by itself make the mod playable. Do not call the project finished until it loads and plays successfully in FNF 0.8.8.
