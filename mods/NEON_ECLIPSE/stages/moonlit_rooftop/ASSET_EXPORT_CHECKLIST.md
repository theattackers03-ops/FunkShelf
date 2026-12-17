# Moonlit Rooftop — Asset Export Checklist

**Target:** FNF 0.8.8 V-Slice  
**Status:** pipeline checklist; engine-ready stage assets pending.

## Separate source layers
- [ ] Sky gradient / star field.
- [ ] Moon disc and halo.
- [ ] Cloud strips with transparency.
- [ ] Far skyline.
- [ ] Mid skyline and neon crown sign.
- [ ] Rooftop structures and fence.
- [ ] Foreground rooftop tiles.
- [ ] Rain particle texture.
- [ ] Optional puddle reflection overlay.

## Export rules
- Preserve layered editable source files.
- Export transparent PNGs for layers that need parallax.
- Keep all layers at a shared canvas size and origin.
- Avoid baked-in rain if the game will render rain separately.
- Keep the moon unobstructed by character sprites and gameplay HUD.
- Optimize image dimensions and particle counts for Android performance.

## In-engine integration gate
- Confirm the exact stage JSON/script schema for FNF 0.8.8.
- Verify every referenced asset path and filename case.
- Set parallax factors only after testing camera movement.
- Test stage composition at wide and narrow landscape aspect ratios.
- Confirm no background element obscures notes or character silhouettes.
- Provide reduced-effects settings for rain, particles and flicker.

No game-ready stage implementation is claimed until these assets are exported and loaded successfully in the target engine.