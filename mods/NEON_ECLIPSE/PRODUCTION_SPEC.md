# NEON ECLIPSE — Production Specification

**Developer credit:** broken_crown_1  
**Target engine:** Friday Night Funkin' 0.8.8 (V-Slice)  
**Status:** pre-production; not yet a playable mod.

## Creative direction
An original cyberpunk rhythm battle set in a rain-soaked digital city. The visual target is polished, expressive pixel animation with strong silhouettes and readable poses. It may take broad quality cues from polished pixel-art rhythm mods, but all characters, sprites, backgrounds, music, lyrics, UI, and effects must be newly created.

## Cast
- **broken_crown_1 (player):** black streetwear, cyan-blue edge light, headphones bearing a small crown mark, handheld microphone. Expressive confident stance; four directional singing poses, idle dance, miss/hurt, death, and victory states.
- **Red Rival:** original red-and-black silhouette, sharp angular jacket, deep/rough fictional voice, four directional singing poses, idle, miss/hurt, defeat and victory states.

## Stage and presentation
- Animated futuristic city at night, layered parallax skyline, rain, neon signage, drifting particles and reflective floor.
- Camera follows the active singer; restrained zooms and shake on strong beats.
- Glitch intensity increases during the song, but note lanes and characters must remain readable.
- Original FunkShelf-styled pause, results, retry, and HUD elements. Do not reuse copyrighted game UI artwork.

## Gameplay and animation requirements
- Four-lane chart with clear hit windows and calibrated scroll speed.
- Character idle dance and directional singing animations must sync to the chart.
- Include sing, miss/hurt, transition, death, retry, and victory states.
- Death sequence: brief digital fracture, controlled pixel disintegration, stage fade, original sound cue, then a custom retry screen. Keep flashes optional/reduced for accessibility.
- Mobile landscape first: large touch targets, safe margins, no clipped HUD, responsive scaling and performance-friendly particles.

## Audio and rights
The final track must be a newly composed and recorded work: original melody, arrangement, lyrics, instrumental stems, and fictional vocal performances. Do not sample, remix, reproduce, or imitate the recording or identifiable melody/lyrics of “Moonlight” by XXXTENTACION. A broad dark, nocturnal, melodic-rap mood is acceptable. Do not clone or imitate any real singer's voice. Obtain written permissions for any third-party material before distribution.

## Build and release gates
1. Finish original character concept art and create correctly sliced sprite atlases with documented frame names.
2. Record original vocals and produce instrumental + vocal stems.
3. Implement the V-Slice song metadata, chart, stage, scripts, and custom UI against the exact 0.8.8 format.
4. Validate every asset path and metadata file.
5. Test in FNF 0.8.8 on desktop, then test Android landscape touch controls and multiple screen ratios.
6. Publish only after rights review and a successful playable build.

## Current limitations
This specification is not a mod package and does not claim compatibility. No playable ZIP, completed sprite atlas, finished audio, or verified 0.8.8 build exists yet.

## Moonlit visual direction — inspired by the broad mood of “Moonlight”
The stage should evoke a dreamy, lonely, nocturnal atmosphere without copying the song's recording, melody, lyrics, vocal cadence, or recognizable arrangement.

- Place a large luminous full moon high in the background as the main visual focal point.
- Use layered indigo and midnight-blue clouds, distant stars, and a futuristic city skyline with restrained cyan and violet window lights.
- Set the battle on a rain-wet rooftop or elevated platform; reflections should shimmer subtly with the beat.
- Add slow cloud drift, sparse falling rain, a few floating light particles, and gentle moon-halo pulses. Keep motion calm during verses and let the skyline/glitch accents intensify only at the climax.
- Use moonlight as a cool rim light on both characters: cyan-blue on broken_crown_1 and muted crimson-violet on Red Rival.
- Keep the moon visible and unobstructed during gameplay; avoid bright flashes or visual clutter over the note lanes.
- The emotional direction is wistful, late-night, atmospheric, and melodic, while all music and story content remain original.
