# Moonlit Rooftop — Scene Assembly and Effects Plan

**Target:** FNF 0.8.9 V-Slice  
**Status:** art/implementation plan; final scene exports and in-game verification pending.

## Layer stack (back to front)
1. Deep navy night sky with sparse stars.
2. Oversized pale lavender full moon and soft halo.
3. Two transparent cloud strips with different parallax speeds.
4. Far skyline silhouettes.
5. Mid skyline with restrained cyan windows and a distant crown-shaped sign.
6. Rooftop fence, vents, antennae and utility boxes.
7. Wet rooftop floor with cyan/crimson reflections.
8. Optional foreground rain, small particles and signal fragments, kept away from note receptors.

## Character lighting
- LUMA receives a cool cyan moonlit rim light.
- VESPER receives a muted crimson/plum signal rim light.
- Lighting accents may pulse subtly when the corresponding character sings.
- Never cover faces or reduce sprite silhouette readability.

## Ambient motion
- Clouds drift at two different parallax speeds.
- Rain falls diagonally at low density with occasional foreground droplets.
- Moon halo breathes gently.
- Skyline windows flicker rarely and independently.
- Rooftop reflections shimmer softly; puddle highlights respond to selected beats.
- The distant crown sign flickers at selected story/song transitions only.

## Beat-synced effects
- Small cyan particles on selected LUMA phrases.
- Crimson signal fragments on selected VESPER phrases.
- Brief glitch lines at section transitions, not continuously.
- A stronger but short-lived signal surge at the climax.
- Subtle camera zoom on major musical accents and very limited impact shake.
- End-of-song moon/skyline transition into the results presentation.

## Composition and accessibility
- Keep the moon high and slightly right of center.
- Reserve the central lower third for the performers.
- Keep bright skyline details away from character faces.
- Keep wide landscape safe margins for phones.
- Avoid excessive purple saturation; retain black/navy depth and bright cyan accents.
- No rapid full-screen flashes. Provide reduced-flash/reduced-effects behavior.
- Never obscure note lanes, receptors, HUD or character silhouettes.

## Export and validation
- Export every layer as a separate PNG at matching canvas dimensions and origin.
- Keep editable source layers.
- Verify the exact 0.8.9 stage loading mechanism and asset path conventions before writing engine metadata.
- Test narrow and wide landscape aspect ratios.
- Profile particle count and texture memory on Android.
- Confirm effects do not cause frame drops or interfere with note readability.
