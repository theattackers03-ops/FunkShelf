# Moonlit Rooftop — Scene Assembly Plan

**Target:** FNF 0.8.8 V-Slice  
**Status:** implementation plan; exported scene layers pending.

## Layer stack (back to front)
1. Deep navy night sky with sparse stars.
2. Oversized pale lavender full moon and soft halo.
3. Two transparent cloud strips with different parallax speeds.
4. Far skyline silhouettes.
5. Mid skyline with sparse cyan windows and a distant crown-shaped sign.
6. Rooftop fence, vents, antennae and utility boxes.
7. Wet rooftop floor with restrained cyan/violet reflections.
8. Optional rain and foreground particles, kept away from note receptors.

## Composition
- Keep the moon high and slightly right of center.
- Reserve the central lower third for the two performers.
- Keep bright skyline details away from character faces.
- Use wide landscape safe margins for phones.
- Avoid excessive purple saturation; retain black/navy depth and bright cyan accents.

## Motion
- Clouds drift slowly at two parallax speeds.
- Rain falls diagonally at low density.
- Moon halo breathes very gently.
- Distant crown sign flickers only at selected musical transitions.
- No full-screen flashing; include reduced-effects settings.

## Build and validation
- Export every layer as a separate PNG at matching canvas dimensions and origin.
- Keep editable source layers.
- Verify the exact 0.8.8 stage loading mechanism and asset path conventions before writing engine metadata.
- Test on narrow and wide landscape aspect ratios.
- Confirm the stage never obscures notes, receptors, health UI or character silhouettes.
- Profile particle count and texture memory on Android.
