# NEON ECLIPSE — Production Specification

**Developer credit:** broken_crown_1  
**Target engine:** Friday Night Funkin' V-Slice 0.8.9 (Android target; compatibility pending in-game verification)  
**Status:** production scaffold; not yet a playable release.

## Creative direction
An original cinematic nocturnal rhythm battle in a rain-soaked neon city. The art direction uses deep black/navy foundations, cyan moonlight, restrained lavender and crimson accents. Pixel animation must have clean silhouettes, expressive poses and readable gameplay. All characters, sprites, backgrounds, music, UI, voices and effects must be original or properly licensed.

## Canonical cast
- **LUMA:** male protagonist; short silver-lavender hair, crescent hair clip, midnight streetwear, cyan moonlight accents and crescent microphone. Preserve the exact name LUMA.
- **VESPER:** male masked antagonist; dark coat/angular clothing, crimson/plum signal accents and a distinct microphone.
- Keep these two as the canonical characters throughout all metadata, art, charts and credits. Do not substitute older placeholder character names.

## Story and song flow
The story takes place on a rain-wet rooftop above a futuristic city. LUMA encounters VESPER as a strange signal interrupts the night. The battle escalates from a quiet exchange into a visual/audio signal storm, then resolves with a cinematic outro. Dialogue and cutscenes should be short, purposeful and skippable.

## Character animation requirements
Each character needs:
- Idle dance with multiple frames and smooth return-to-idle transitions.
- Four directional singing animations with distinct poses and clear anticipation/recovery.
- Miss/hurt and recovery animations; no permanent stuck pose after a miss.
- Hey/cheer, intro, transition, defeat/death and victory animations.
- Expression variants and secondary motion for hair, clothing, accessories and microphone.
- Animation timing and offsets verified in-game against the actual Sparrow atlas.

## Stage and visual effects
### Layered environment
- Deep navy star field, large pale moon and soft halo.
- Two cloud layers moving at different parallax speeds.
- Distant and mid-distance neon skyline with restrained animated windows/signage.
- Rooftop fence, vents, antennas, utility objects and wet reflective floor.
- Optional foreground rain and particles, never obscuring receptors, notes or character faces.

### Beat-reactive effects
- Gentle moon-halo breathing and cloud drift throughout the song.
- Rain streaks and puddle reflections with subtle beat response.
- Cyan/crimson rim-light pulses when each character takes a turn.
- Small particles, sparks and signal fragments on selected strong beats and combo milestones.
- Brief glitch distortion at section transitions and a stronger controlled signal burst at the climax.
- Camera follow, restrained beat zoom and short impact shake; no disorienting constant movement.
- Song-end visual payoff and fade into results.

### Accessibility and performance
- Reduced-flash / reduced-effects option.
- Never use rapid full-screen flashing; avoid high-contrast strobing.
- Keep note lanes, receptors, HUD and faces legible at all times.
- Cap particles, use efficient layered textures and profile memory/performance on Android landscape.

## Gameplay and chart design
- Four-lane-per-side chart (eight lanes total) calibrated against the final audio, never placeholder BPM/timestamps.
- Easy, Normal and Hard difficulties only if each is properly authored and tested.
- VESPER opens alone with a four-bar vocal call; LUMA repeats the same melodic phrase as an echo; they alternate call-and-response phrases, then sing together in harmony through the final climax.
- Gradual density curve, rests, readable holds and a challenging but fair climax.
- Distinct feedback for perfect/good/miss, combo milestones and section changes.
- Validate audio offsets, note timing, sustain handling, end events and touch input.

## Music and sound
The working track is **Moonlit Signal**. Compose an original melody, harmony, bass, drums, lyrics (if any), and fictional vocal performances. Do not sample, interpolate, recreate or imitate any identifiable melody, lyrics, recording or vocal cadence from existing songs. Do not clone real singers' voices.
- Export a mastered stereo mix and separate instrumental/vocal stems.
- Add original UI selection/click cues and gameplay feedback sounds.
- Optional per-mod menu preview should use a short approved excerpt of the mod's own track. It belongs to FNF's mod-selection/menu integration only if the exact 0.8.9 API supports it; it is not a FunkShelf feature.
- Ensure previews stop cleanly when another mod is selected or gameplay begins.

## Presentation
- Original title/intro presentation, short story scenes, transitions and credits.
- Cohesive pause, retry, results and end-of-song screens where supported by V-Slice.
- Clear settings for effects intensity and reduced flashes.
- Consistent typography, iconography and sound design.

## Build and release gates
1. Finish and export original character Sparrow atlases and stage/UI assets.
2. Compose, record and export the original track and sound effects.
3. Implement V-Slice song metadata, chart, stage, scripts and supported presentation hooks.
4. Verify every path and metadata field against the exact FNF V-Slice 0.8.9 build.
5. Play every chart from start to finish and fix all animation/audio/gameplay issues.
6. Test Android landscape controls, safe areas, memory and performance on multiple screen ratios.
7. Publish only after rights review and successful testing.

## Current limitations
This specification is a production plan, not a finished mod. The current repository scaffold does not yet contain final character atlases, finished music/vocals, final chart data, all stage assets or verified in-game integration. Do not describe it as complete until those release gates pass.
