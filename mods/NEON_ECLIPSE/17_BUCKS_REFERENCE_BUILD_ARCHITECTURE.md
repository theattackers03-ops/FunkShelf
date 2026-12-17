# NEON ECLIPSE — V-Slice Build Architecture (17 Bucks reference)

**Reference inspected:** the Box candidate archive `17_Bucks_Miss_Me_candidate_FNF_0.8.8.zip` (read-only).  
**Target:** FNF 0.8.8 V-Slice.  
**Purpose:** adopt comparable project organization and presentation depth, not reuse its assets, code, music, video, charts, or characters.

## Structural patterns to adopt

The reference mod is more than a character/stage pair. It uses distinct V-Slice content layers:
- `data/characters/` for character definitions.
- `data/levels/` for level/story/freeplay grouping.
- `data/songs/<song-id>/` for chart and song metadata.
- `data/stages/` for stage definitions.
- `data/ui/freeplay/albums/` and `images/freeplay/albumRoll/` for Freeplay album presentation.
- `images/icons/` and `images/freeplay/icons/` for character/freeplay icon assets.
- `scripts/characters/`, `scripts/stages/`, `scripts/songs/` for focused HScript behavior.
- `scripts/shaders/` and `shaders/` for custom shader behavior.
- `songs/<song-id>/` for instrumental and vocal stems.
- `videos/videos/` for an original intro/cutscene when used.
- `shared/music/` and `shared/sounds/` for original shared game audio.

NEON ECLIPSE should follow this separation and naming discipline, with all content original.

## Planned NEON ECLIPSE layout

```
mods/NEON_ECLIPSE/
  _polymod_meta.json
  data/
    characters/luma.json
    characters/vesper.json
    levels/neon-eclipse.json
    songs/moonlit-signal/moonlit-signal-metadata.json
    songs/moonlit-signal/moonlit-signal-chart.json
    stages/moonlit-rooftop.json
    ui/freeplay/albums/neon-eclipse-moonlit-signal.json
  images/
    icons/icon-luma.png
    icons/icon-vesper.png
    freeplay/albumRoll/neon-eclipse-cover.png
    freeplay/albumRoll/neon-eclipse-title.png (+ atlas XML if needed)
    effects/ (generated original VFX strips)
  characters/
    luma/ (final original Sparrow atlas PNG/XML)
    vesper/ (final original Sparrow atlas PNG/XML)
  stages/moonlit_rooftop/ (five generated original layers)
  scripts/
    characters/luma.hxc
    characters/vesper.hxc
    stages/MoonlitRooftop.hxc
    songs/MoonlitSignal.hxc
    shaders/NeonEclipseShader.hxc
  shaders/neon-eclipse.frag
  songs/moonlit-signal/Inst.ogg
  songs/moonlit-signal/Voices-luma.ogg
  videos/videos/neon-eclipse-intro.mp4 (optional, original)
  shared/music/ (original game-over/menu music if required)
  shared/sounds/ (original selection/gameplay feedback sounds)
  tools/
    generate_stage_art.py
    generate_vfx.py
```

## Implementation conventions

1. **Song metadata owns the canonical song identity.** Keep song ID, display title, artist/composer credit, charter credit, divisions, offsets, BPM/time changes, difficulty names/ratings, player/opponent IDs, stage, note style, album ID, and preview window in one schema-valid metadata file.
2. **Chart is authored from final audio.** Never fabricate BPM, note timestamps, preview bounds, or difficulty ratings. Build the chart only after the final master and beat grid exist.
3. **Level and Freeplay album are separate presentation layers.** Give the level a proper NEON ECLIPSE title/visibility/background/song list and give the album its own original cover and title art.
4. **Stage scripts own stage/camera behavior.** Use small, named functions for parallax, safe camera accents, ambient loops, phrase-specific accents and cleanup. Do not blindly copy another mod's stage code.
5. **Song scripts own beat/step story moments.** Use a documented beat/step event table tied to the final chart, with explicit reset behavior on retry, pause/resume and destroy. No invented step numbers before the audio/chart are final.
6. **Shaders are optional and guarded.** Keep a clean non-shader fallback, avoid full-screen strobe, and disable expensive effects on low-performance/mobile settings.
7. **Cutscenes are optional and original.** A short skippable intro can add polish, but gameplay must remain accessible if video decoding fails or the player skips.
8. **Character definitions must match real atlas prefixes.** Do not ship JSON animation prefixes until the final Sparrow atlases and XML have been exported and validated.
9. **Mobile is a first-class target.** Preserve HUD/receptors, avoid unnecessary camera/HUD hiding, test touch controls and constrain texture/shader cost.
10. **Game menu preview/click cues** are a separate game-side integration task. Implement only if a supported FNF 0.8.8 hook is confirmed; never confuse this with the FunkShelf app.

## Originality boundary
Do not copy or redistribute the reference mod's code, shaders, images, videos, audio, charts, names, character designs, or other assets. Learn from its folder organization and the fact it integrates character/stage/song scripts, shader, album/freeplay art, icons, sound, music and optional video.

## Current blockers
- Final LUMA/VESPER atlases and XML.
- Final original Moonlit Signal instrumental/vocal recordings.
- Final chart and schema-validated song/level metadata.
- Engine-version verification for animated stage props, script events, shader loading and menu preview hooks.
- Full game launch/playthrough on FNF 0.8.8, including Android landscape testing.
