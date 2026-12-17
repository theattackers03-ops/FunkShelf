# Moonlit Rooftop — NEON ECLIPSE

**Target:** FNF 0.8.9 V-Slice  
**Status:** art direction and layout spec; implementation pending  
**Credit:** broken_crown_1

## Composition
- The full moon is the dominant focal point, high in the sky and slightly right of center.
- A layered midnight-blue skyline sits in the middle distance. Keep its tallest silhouettes away from the characters' heads.
- The playable rooftop occupies the lower third, with wet tiles and restrained cyan/violet reflections.
- A chain-link safety fence, rooftop utility sheds, antennae, vents, cables and a distant crown-shaped neon sign establish the location.
- Keep the moon and skyline readable during gameplay; note lanes and character silhouettes always take priority.

## Palette and lighting
- Sky: deep navy, indigo and muted violet.
- Moon: pale ice-blue and lavender with a soft halo, never pure white clipping.
- Player rim light: cyan.
- Rival rim light: muted crimson with violet shadow.
- City windows: sparse cyan and magenta accents; avoid a uniformly saturated background.

## Layer plan (back to front)
1. Distant star field.
2. Slow parallax cloud bank.
3. Moon and halo.
4. Far skyline silhouettes.
5. Mid skyline, windows and crown sign.
6. Rooftop structures and fence.
7. Wet floor/reflection layer.
8. Rain and sparse foreground particles.

## Animation plan
- Clouds drift slowly from right to left.
- Rain falls diagonally at low density.
- Moon halo gently breathes over several seconds.
- Floor highlights shimmer subtly; do not pulse on every note.
- At the song climax, add a small increase in rain and distant sign flicker, not a full-screen flash.
- Provide a reduced-effects mode: static clouds, no sign flicker, lower particle count.

## Camera and gameplay readability
- Use a wide landscape composition with safe margins for mobile.
- Keep both characters grounded on the same rooftop plane.
- Use restrained camera follow and small beat accents only.
- Never place bright particles or foreground rain over note receptors or chart lanes.

## Asset checklist
- [ ] Background sky and moon layer.
- [ ] Cloud strip with transparent background.
- [ ] Far skyline layer.
- [ ] Mid skyline and crown sign layer.
- [ ] Rooftop foreground layer.
- [ ] Rain particle texture / emitter.
- [ ] Optional floor reflection overlay.
- [ ] In-engine parallax, camera and mobile readability test.

This document is a production specification, not a completed engine stage or playable asset package.