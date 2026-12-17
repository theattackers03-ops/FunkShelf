# NEON ECLIPSE — Character Design Sheets

**Artist/developer credit:** broken_crown_1  
**Target:** FNF 0.8.8 V-Slice  
**Status:** visual specification; sprite art not yet produced

## Player — broken_crown_1
- Silhouette: compact, energetic streetwear performer with a clear head/torso/leg separation.
- Outfit: oversized near-black hoodie/jacket, dark trousers and high-top shoes.
- Signature: headphones with a small broken-crown emblem; handheld microphone always readable in performance poses.
- Lighting: cool cyan moon rim-light along the camera-facing edge; small violet bounce from the city.
- Face: original expressive pixel-art face; avoid resembling an existing FNF character.
- Personality in animation: confident but introspective; subtle idle bounce, focused singing poses, a brief surprised miss reaction, determined victory pose.
- Required animation states: idle loop, singLEFT, singDOWN, singUP, singRIGHT, miss reactions, hurt, intro, victory and defeat.

## Rival — Red Rival
- Silhouette: slightly taller, angular jacket and strong shoulder shape; clearly distinct from the player's rounded hoodie silhouette.
- Outfit: charcoal/black layered jacket with muted crimson details, dark pants and boots.
- Signature: original microphone with a small red signal-light detail.
- Lighting: muted crimson-violet rim-light; preserve facial readability against the moonlit skyline.
- Face: original design, not based on an existing FNF character.
- Personality in animation: reserved and controlled; deliberate idle movement, sharper singing poses, restrained defeat and confident victory.
- Required animation states: idle loop, singLEFT, singDOWN, singUP, singRIGHT, miss/hurt, intro, victory and defeat.

## Shared pixel-art constraints
- Use a consistent pixel grid and outline thickness for both characters.
- Keep the microphone, hands, shoes and headphone emblem inside each frame's safe bounds.
- Keep feet aligned to a shared stage baseline.
- Create transparent PNG source frames and preserve editable layers.
- Decide final atlas dimensions only after testing one idle pose in the target engine.
- Use original art only; do not trace or extract sprites from other mods.

## Delivery checklist
- [ ] Player front/idle concept approved.
- [ ] Rival front/idle concept approved.
- [ ] Directional pose thumbnails for both characters.
- [ ] Transparent frame exports.
- [ ] Animation manifest matching the exact 0.8.8 schema.
- [ ] In-engine pivot and scale test.
- [ ] Mobile landscape readability test.

This sheet describes the designs; it does not claim that finished sprite atlases exist.