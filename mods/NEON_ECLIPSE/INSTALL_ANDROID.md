# Installing NEON ECLIPSE on Android (development build)

> This is a development build. It has passed automated packaging checks, but it has not yet been launched and playtested in the exact FNF 0.8.9 Android build.

1. Download the GitHub Actions artifact named `NEON_ECLIPSE-0.1.0-dev-build` from the repository's Actions run.
2. Extract the ZIP.
3. Open the extracted folders until you see the single `NEON_ECLIPSE` mod folder (the build ZIP includes a `mods/` parent folder).
4. In Friday Night Funkin, use the game's **Open Data Folder** option if available. Find or create its `mods` folder.
5. Copy the whole `NEON_ECLIPSE` folder into that `mods` folder. Do not copy only the files inside it.
6. Restart or reload the game, open the in-game Mods screen, and enable NEON ECLIPSE if the build requires mods to be enabled.
7. Check whether the NEON ECLIPSE level/song appears. If it does not, do not delete other mod files; capture the game's error/log screen so the issue can be diagnosed.

## Important
- Do not rename `_polymod_meta.json` or the internal `NEON_ECLIPSE` folder.
- This package contains only NEON ECLIPSE content; it does not include the Friday Night Funkin game.
- Do not treat a successful ZIP build as proof of in-game compatibility.
- Moonlit Signal includes an original instrumental and separate synthesized wordless `Voices-luma.ogg` and `Voices-vesper.ogg` vocal stems. It is not a recorded human performance; audio balance still needs in-game listening and refinement.
- The native mod-selector hover preview and selection sound are still pending; see `MOD_SELECTOR_INTEGRATION.md`.
