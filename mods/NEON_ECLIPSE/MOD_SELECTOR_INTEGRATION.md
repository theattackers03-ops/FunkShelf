# NEON ECLIPSE — FNF In-Game Mod Selector Integration

## Required behavior (game-side, not FunkShelf)
The project owner requested these behaviors inside Friday Night Funkin itself:
1. A distinct original sound plays when the player confirms/selects a mod.
2. While the player highlights a mod in the in-game mod selector, that mod's own approved music excerpt previews before the mod is opened.
3. Moving the highlight to another mod stops the previous preview immediately and starts the newly highlighted mod's preview.
4. Leaving the selector, opening gameplay, pausing, or returning to another menu stops all previews and prevents overlapping audio.

## Current technical status
- NEON ECLIPSE is a Polymod/V-Slice content mod targeting FNF 0.8.8.
- V-Slice supports mod-provided JSON data, songs, stages, levels and HScript modules.
- A normal content mod can define its own song preview in Freeplay metadata. That is not the same thing as intercepting the game's installed-mod selector.
- No verified FNF 0.8.8 public callback has yet been confirmed for native mod-selector highlight changes, selected-mod identity, or selector confirmation.
- Do not implement this by changing the FunkShelf Android app. The requested feature belongs in FNF.
- Do not add a dependency on an unrelated menu-skin mod or copy another mod's code.

## Source research update
The current upstream V-Slice source exposes `PolymodHandler.getAllMods()` (installed mods, including disabled ones) and `getEnabledMods()` (enabled mods). The scripted `Module` lifecycle exposes state-change callbacks, but the documented module callback set does not show a native mod-selector hover/confirm event. Freeplay's `onSongSelected` callback is for song capsules, not for the installed-mod list.

This suggests a custom mod-browser screen may be feasible as a scripted menu, but it does **not** yet prove that a regular module can read each individual mod's private preview audio path or safely replace the built-in Mods screen. The upstream `main` source is not a substitute for testing the exact 0.8.8 Android build. Keep this feature pending until the runtime APIs and asset-path isolation are confirmed.

## Implementation plan
1. Inspect the exact FNF 0.8.8 source/build and confirm the mod menu state, its selection callbacks, mod registry API, and audio lifecycle.
2. If supported HScript hooks exist, implement a separate game-side module that reads only installed/enabled mod metadata and approved preview audio.
3. If the native selector exposes no supported hooks, prototype a custom in-game selector screen through V-Slice HScript and verify whether the loader safely exposes installed mod entries. If not, the feature requires a controlled engine fork rather than a standalone content mod.
4. Use a short preview window from each mod's own track. Stop/release the prior audio channel before starting another; also stop on confirm, back, state switch, pause, or app background.
5. Keep all click/preview sounds original or properly licensed.

## Acceptance tests
- Highlighting a mod starts its preview without opening the mod.
- Rapidly moving across several entries never overlaps previews.
- Selecting a mod plays one distinct confirmation cue.
- Back/exit/gameplay transition stops preview audio.
- Empty/missing/unsupported preview audio fails silently and does not crash.
- Keyboard/controller and Android touch input both work.
- No preview sound starts while another state owns audio focus.

## Release gate
This feature remains **not implemented and not verified** until it passes the acceptance tests in the exact FNF 0.8.8 build. A regular mod ZIP build passing CI does not prove this menu integration works.
