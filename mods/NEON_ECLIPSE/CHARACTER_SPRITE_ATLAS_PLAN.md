# NEON ECLIPSE — Character Sprite Atlas Plan

**Developer credit:** broken_crown_1  
**Target:** Friday Night Funkin' 0.8.8 (V-Slice)  
**Status:** production blueprint; no finished sprite atlas is included yet.

## Visual rules
- Original pixel-art designs only. Do not trace, edit, or reuse sprites from another FNF mod.
- Use a consistent pixel scale, outline weight, palette logic, and light direction across both characters.
- Player accent: cyan/blue rim light over black streetwear; headphones carry a small crown emblem; microphone is visible in performance poses.
- Rival accent: crimson/red light over a charcoal/black angular jacket; silhouette should read clearly against the city stage.
- Keep faces, hands, microphones, and feet inside each frame's safe bounds. Avoid effects that obscure note-reading.

## Atlas production settings
- Work at a consistent logical character scale; choose final canvas dimensions after a first idle-pose mockup is tested in-engine.
- Export transparent PNG atlases with a matching frame/animation definition in the exact format accepted by FNF 0.8.8 V-Slice.
- Keep source layers and a frame-name manifest. Never flatten the only editable source.
- Use separate atlases for the player and rival so each can be optimized independently.
- Confirm pivots/offsets in-engine; do not assume both characters share the same origin.

## Required animation groups — both characters
| Group | Required poses / behavior |
|---|---|
| idle | readable looping dance; neutral anticipation and recovery |
| singLEFT | directional singing pose, mouth/torso variation |
| singDOWN | directional singing pose, mouth/torso variation |
| singUP | directional singing pose, mouth/torso variation |
| singRIGHT | directional singing pose, mouth/torso variation |
| miss | distinct missed-note reaction for each direction |
| hurt | short hit reaction; return cleanly to idle |
| transition | intro / battle-start pose |
| victory | clear end-of-song win pose |
| defeat | defeated pose before results / game-over handling |

## Animation quality checks
1. Silhouette remains recognizable at phone-screen scale.
2. Feet and body do not drift between idle frames.
3. Singing poses point clearly in the intended direction.
4. Mouth and upper-body movement feel synchronized without excessive jitter.
5. No frame clips the microphone, headphones, crown emblem, hands, or shoes.
6. Test on dark and bright stage backgrounds.
7. Keep a reduced-effects option for flashes and screen shake.

## Frame naming convention
Use stable names in the animation manifest, such as:
- player_idle_000, player_idle_001
- player_singLEFT_000
- rival_singUP_000
- player_missLEFT_000
- rival_victory_000

The final naming syntax must be adapted to the actual V-Slice character definition schema for version 0.8.8 before packaging.

## Delivery gate
This plan is not itself a sprite sheet and does not claim to be engine-ready. The next art milestone is one clean idle-pose concept for each character, followed by a small directional-pose test. Only after confirming scale, pivots, and V-Slice atlas syntax should the complete animation set be produced.