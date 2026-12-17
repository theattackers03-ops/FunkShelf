# LUMA — Male Character Animation Blueprint

**Character name:** LUMA (name retained)  
**Gender/design:** boy / masculine redesign of the former female concept  
**Target:** FNF 0.8.8 V-Slice  
**Status:** animation blueprint only; no finished sprite atlas yet.

## Locked visual identity
- Young male performer with a masculine face and body silhouette.
- Short, tousled silver-lavender hair and a small cyan crescent hair clip.
- Oversized midnight-blue/black street jacket, layered streetwear trousers and high-top shoes.
- Cyan and pale-violet moon rim lighting.
- Crescent-grille microphone.
- No skirt, dress, feminine body silhouette or female-coded outfit.
- Keep the name LUMA unchanged.

## Animation key poses
- idle: relaxed stance, gentle shoulder bounce, hair tips and jacket hem move subtly.
- singLEFT: upper body leans left; microphone hand and face remain readable.
- singDOWN: knees bend slightly; microphone lowered without hiding the face.
- singUP: chin and microphone lift toward the moon; jacket hem follows through.
- singRIGHT: torso turns right; crescent clip remains visible.
- miss variants: brief loss of balance and dimmed cyan glow, no exaggerated injury.
- victory: confident half-smile, microphone raised, small crescent light accent.
- defeat: shoulders lower and moon glow fades.
- intro: looks toward the full moon, then turns toward the rival.

## Sprite production rules
- Draw all frames from scratch as original art.
- Use a consistent canvas size, pivot, outline weight and pixel scale.
- Keep feet aligned to a shared baseline across all animations.
- Export transparent PNG frames first; pack into an atlas only after the target engine's atlas format is confirmed.
- Do not use the concept poster as a sprite sheet.
- Do not guess animation prefix names or metadata fields; verify against the installed FNF 0.8.8 V-Slice example assets before implementation.

## Acceptance checklist
- [ ] Masculine silhouette is clear in idle and all four singing poses.
- [ ] Name LUMA is unchanged in all metadata and credits.
- [ ] No female-coded outfit elements remain.
- [ ] Microphone, hands, shoes and hair ornament stay inside frame bounds.
- [ ] Atlas and animation metadata load in FNF 0.8.8 without warnings.
