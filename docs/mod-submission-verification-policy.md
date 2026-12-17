# FunkShelf mod-submission verification policy

No community submission is published automatically.

## Required at submission
- Creator-authorized download URL.
- Original mod page or creator's official page/repository.
- License URL or verifiable written redistribution permission.
- Submitter attestation that they created the work or have permission from every relevant rights holder, and have credited contributors.

The attestation is a declaration, not proof.

## Moderator verification checklist
1. Open the source page and verify the mod name, creator identity, release history, and download source.
2. Compare the submitter's account/name with the creator's public profile or repository history. If they differ, request a verifiable explanation (team member, publisher, or authorized representative).
3. Check the license terms for redistribution and modification. Do not assume that a download link, public availability, or credit alone grants permission.
4. If there is no license allowing redistribution, request written permission from the original creator/rightsholders. Keep the evidence link or message with the review record.
5. Inspect credits and identify third-party music, art, characters, charts, code, and samples. Verify permission for each component where needed.
6. Inspect the ZIP safely: expected file structure, metadata, engine/API compatibility, malware or suspicious scripts, and whether the package matches the submitted source.
7. Test the mod on its stated engine/version and platform. Do not claim FNF 0.8.8 compatibility without a successful test.
8. Only after all checks pass may an administrator publish the package. If evidence is missing or conflicting, keep it pending or request changes; reject clear impersonation or unauthorized redistribution.
9. Preserve the original submitted package and review evidence. Do not overwrite or delete original files without explicit authorization.
10. If an author or rights holder disputes a listing, unpublish/disable access while investigating and honor valid takedown requests.

## Hosting architecture constraint
Do not upload mod ZIP binaries to Supabase Storage. Store mod packages in the approved Box workflow and integrate a secure download bridge before enabling public in-app downloads. Supabase may store metadata and the Box reference, but never Box credentials or long-lived access tokens in the Android app.

## Publication gate
A mod is publishable only when all are true:
- Creator identity or authorized publisher verified.
- Redistribution permission/license verified for the complete package.
- Credits and third-party asset rights checked.
- ZIP safety and integrity checks passed.
- Engine/version compatibility tested.
- Package hosted through the approved Box-backed download path.
