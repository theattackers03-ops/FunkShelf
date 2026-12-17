# NEON ECLIPSE — Production Progress

**Developer credit:** broken_crown_1  
**Target:** Friday Night Funkin' V-Slice v0.8.9 (mobile playtest); compatibility remains unverified until tested in the actual game build.  
**Delivery format:** ZIP mod folder for installation inside the game's mods directory (not an APK).

## Current status
Structured V-Slice production package with original generated art/audio, character atlases, a call-and-response chart, timed camera events and animated stage ambience. Package build is currently blocked because GitHub Actions jobs fail before a runner starts; gameplay compatibility remains unverified.

## Completed
- [x] Added creator attribution, an explicit no-redistribution-without-written-permission notice, and a per-file SHA-256 provenance manifest to each CI package.
- [x] Updated the public-facing project title to **NEON ECLIPSE: Moonlit Signal** to distinguish this project from other uses of the shorter phrase.
- [x] Core production specification and original nocturnal visual direction.
- [x] LUMA and VESPER character design/animation blueprints.
- [x] Procedural Moonlit Rooftop background generator (sky, moon, clouds, city, rooftop).
- [x] Added a layered cyan/blue/violet aurora veil, rooftop puddle glints and an eight-frame ambient firefly strip; the firefly strip now has Sparrow XML and is integrated as a looping animated stage prop.
- [x] Procedural original VFX strip generator (rain, cyan motes, VESPER signal fragments, moon halo, signal glitch).
- [x] Added original LUMA/VESPER Sparrow atlases and Freeplay icons, with directional, miss, hold/end, intro, recovery, cheer, victory and defeat animation prefixes.
- [x] Added an original 110 BPM instrumental, distinct wordless LUMA/VESPER formant-synth vocal stems, three call-and-response 8-lane charts, timed camera/character events, V-Slice metadata, Story Mode level, title art and Freeplay album art.
- [x] Updated CI packaging to generate and validate character atlases, all PNG assets, Sparrow frame bounds, generated audio/chart files, song/level references and Freeplay album assets.
- [x] Added FFmpeg installation to the CI runner after the first audio build exposed that the runner image did not include the encoder.
- [x] Production plans for original music, chart, effects, accessibility and Android performance.
- [x] Read-only inspection of the Box-stored 17 Bucks candidate archive and documented a comparable V-Slice folder architecture/presentation checklist.
- [x] JSON scaffolds and ZIP packaging workflow.

## Reference-inspired architecture
Use separate data layers for characters, levels, songs, stages and Freeplay album; original icons/album art; focused character/stage/song scripts; optional shader; original instrumental/vocal files; optional skippable intro video; and shared original menu/gameplay sounds. See `17_BUCKS_REFERENCE_BUILD_ARCHITECTURE.md`.

The reference is organizational/technical inspiration only. No 17 Bucks code, assets, chart, audio, video, characters or designs are to be copied.


- [x] Strengthened CI validation to verify every character animation prefix has matching Sparrow atlas frames, both character icons exist, and every Moonlit Rooftop stage prop resolves to a generated PNG.

## FunkShelf Box storage integration
- [x] Created the dedicated Box destination folder under `FunkShelf Mods/03 - Updated for FNF 0.8.9/NEON ECLIPSE - Moonlit Signal`.
- [x] Added Box file/folder/provider references to the Supabase mod record schema; Supabase remains metadata/auth only for new packages.
- [x] Deployed the authenticated `box-storage` Edge Function with Box connection check, chunked upload-session operations, and short-lived download URL creation.
- [x] Updated FunkShelf admin package uploads to target Box and FunkShelf downloads to resolve Box file IDs; retained Supabase Storage as a compatibility fallback for older packages.
- [ ] Run an authenticated Box connection/upload test from the updated Android app and verify the service account has Editor access to the Box library.
- [ ] Upload the first verified NEON ECLIPSE ZIP to its dedicated Box folder after the package workflow succeeds and the build is reviewed.

## Remaining work
### Characters
- [ ] Review the generated procedural LUMA/VESPER sprites in-game; improve any rough poses and tune pivots/offsets based on the user's playtest.
- [x] Generated idle, four sing directions, player miss, hey/cheer, defeat and victory atlas frames.
- [ ] Intro/recover frames, expression polish, secondary motion, correct offsets and health-icon alignment.
- [ ] Expression changes, secondary motion, correct offsets and health icons.

### Stage and VFX
- [x] Generate five static Moonlit Rooftop background layers.
- [x] Generate five original eight-frame transparent VFX strips.
- [x] Integrate an animated firefly strip and chart-synced camera focus/zoom events using documented V-Slice data events. Stage movement/shader accents remain optional polish.
- [ ] Add reduced-effects mode and validate note/HUD readability and mobile performance.

### Song and gameplay
- [x] Generate original wordless per-character LUMA/VESPER formant-synth vocal stems as `Voices-luma.ogg` and `Voices-vesper.ogg` (not recorded human singing).
- [ ] Listen to and refine the instrumental/vocal balance in FNF 0.8.9; optional recorded lyrical performances remain a separate creative production task.
- [x] Establish a 110 BPM beat grid and generate draft chart timestamps from it.
- [x] Add initial V-Slice song metadata and a visible NEON ECLIPSE Story Mode level.
- [ ] Verify metadata/chart schema and audio playback in the exact FNF 0.8.9 build; refine charts by playtesting.
- [x] Add original Freeplay album assets and album metadata.
- [x] Add chart-synced camera/character presentation events; gameplay hit sounds remain the game's native feedback.
- [ ] Test every difficulty from start to finish (the current chart output is a generated draft, not yet playtested).

### Presentation
- [x] Original Freeplay album cover/title and LUMA/VESPER character icons generated.
- [x] Intro, climax and ending character animation moments are timed in the chart. A skippable cinematic cutscene and custom results/pause presentation remain optional future polish.
- [ ] Implement and test the game-side mod selector highlight preview and selection sound in exact FNF 0.8.9. Requirements and release gate are documented in `MOD_SELECTOR_INTEGRATION.md`; the native selector hook is not yet verified.

### Release
- [ ] Validate all paths, metadata, atlases, scripts, shaders and media in FNF v0.8.9; separately confirm stable v0.8.9 compatibility.
- [ ] Test Android landscape touch, performance, memory and reduced-flash behavior.
- [ ] Rights review.
- [ ] Only then package final ZIP and place it in Box's agreed mod-library workflow.

## Build infrastructure blocker\nThe latest package jobs are failing before a GitHub-hosted runner is assigned (`runner_id = 0`, no steps/log archive). This is not a mod validation failure. Re-run packaging once GitHub Actions can start a runner; do not publish the old Box ZIP as the updated build.\n\n## Release rule
A generated art asset or successful ZIP packaging run is not a playable release. Do not announce completion until the mod loads in FNF 0.8.9 and every chart has been playtested successfully.
