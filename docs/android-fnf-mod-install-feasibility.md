# Android FNF V-Slice mod installation feasibility

Research date: 2026-12-14  
FunkShelf target: official Friday Night Funkin' Android 0.8.8 / V-Slice

## What FunkShelf can do

- Download authorized ZIP packages through short-lived signed URLs.
- Save downloads in FunkShelf's private persistent app storage.
- Validate and stage packages in a later implementation step.
- Record successful downloads in the user's account.

## Why automatic copying into the official game's folder is blocked

The official game's Android mods directory is inside its app-specific storage, commonly observed as:

`/storage/emulated/0/Android/data/me.funkin.fnf/files/mods/`

The exact path must be confirmed on the target device and game build. The game should be launched once first so it can create its data/mods directory.

Android 11 and newer restrict third-party apps from accessing another app's private external-storage directory. The Storage Access Framework does not grant ordinary apps access to `Android/data` or `Android/obb`; broad "all files" access does not override the restriction. A third-party loader feasibility investigation reports SAF and MANAGE_EXTERNAL_STORAGE both failed to write to FNF's directory, while FNF's own Options > Open Data Folder workflow worked because the game exposes its own document provider.

The official FNF team's August 3, 2026 Mod Menu post documents installation by dragging a mod folder or ZIP onto the game, and explicitly says a website "Click to Install" feature is future work. That is not an available third-party mobile install API today.

## Current practical boundary

Do not implement a fake "Install automatically" button that only copies into FunkShelf's own folder. That does not install a mod into FNF.

A reliable automatic install requires one of:
1. An official FNF import/install API or intent that the game supports.
2. A device-specific, advanced bridge such as Shizuku with wireless-debugging setup; this is not suitable as a default one-tap experience and needs independent security and device testing.
3. A game-provided document-provider flow that FunkShelf can legitimately invoke and write through, if the installed FNF build exposes one to third-party apps.

Until one of these is confirmed on the user's phone, the honest supported flow is download/stage in FunkShelf and explain the official in-game Open Data Folder copy process as a fallback.

## Package validation requirements

- Only V-Slice / Polymod packages for official FNF Mobile; Psych Engine and other engine packages are not interchangeable.
- A normal V-Slice mod folder contains `_polymod_meta.json` at its root.
- Parse `api_version` from metadata and compare it to the exact API version used by the target game build. Do not assume the game version string (for example 0.8.8) equals the Polymod API version.
- Reject ZIP path traversal entries, nested wrapper folders that hide the metadata, malformed metadata, and oversized archives.
- Do not rewrite metadata to force compatibility; a mod may still be broken even if its metadata version matches.
- Only host packages with verified redistribution permission for all included assets.

## References

- Official FNF Mod Menu announcement (2026-08-03): https://funkin.me/blog/2026-08-03/
- FNF Android one-click install feasibility investigation: https://github.com/open4game/fnf-v-slice-mod-loader
- Polymod metadata documentation: https://github.com/FunkinCrew/polymod/blob/master/docs/docs/mod-metadata.markdown
- Official FNF mod metadata guide: https://github.com/FunkinCrew/funkin-modding-docs/blob/main/src/01-fundamentals/01-01-the-metadata-file.md
- Android storage restrictions: https://developer.android.com/about/versions/11/privacy/storage
