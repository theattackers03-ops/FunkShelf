#!/usr/bin/env python3
"""Static regression checks for FunkShelf push notification routes and icon artwork."""
from pathlib import Path
import re

app = Path("src/App.tsx").read_text(encoding="utf-8")
social = Path("src/SocialHub.tsx").read_text(encoding="utf-8")
calls = Path("src/LiveKitCallPanel.tsx").read_text(encoding="utf-8")
edge = Path("supabase/functions/send-push-notification/index.ts").read_text(encoding="utf-8")
icon_export = Path("scripts/publish-notification-icons.py").read_text(encoding="utf-8")
required_kinds = ["messages", "friend_request", "new_mod", "app_updates", "announcements", "points", "bug_report", "test", "token_topup", "call_invitation"]
allowed_match = re.search(r'if \(!\[(.*?)\]\.includes\(kind \?\? ""\)\)', edge, re.S)
if not allowed_match:
    raise SystemExit("Could not locate the explicit Edge Function notification allowlist")
allowed_kinds = set(re.findall(r'"([a-z_]+)"', allowed_match.group(1)))
for kind in required_kinds:
    if kind not in allowed_kinds:
        raise SystemExit(f"Edge Function notification allowlist rejects kind: {kind}")
for fragment, label in [
    ('kind:"messages"', "message trigger"),
    ('kind:"friend_request"', "friend request trigger"),
    ('kind:"new_mod"', "new mod trigger"),
    ('kind:"points"', "points trigger"),
    ('kind:"announcements"', "announcement trigger"),
    ('kind:"bug_report"', "bug report trigger"),
    ('kind:"test"', "test notification trigger"),
    ('kind:"token_topup"', "manual voucher top-up notification trigger"),
]:
    if fragment not in app + social:
        raise SystemExit(f"Missing {label}")
if 'kind === "app_updates"' not in edge:
    raise SystemExit("Missing app update notification route")
if 'kind === "token_topup"' not in edge:
    raise SystemExit("Manual voucher top-up route is missing")
if 'kind === "call_invitation"' not in edge or "invitation.caller_id !== user.id" not in edge:
    raise SystemExit("Incoming call notifications must validate the caller and invitation")
if 'kind:"call_invitation"' not in calls or "call_id:invite.id" not in calls:
    raise SystemExit("Outgoing calls are not sending authenticated push invitations")
if 'data.kind==="call_invitation"' not in app:
    raise SystemExit("Tapping an incoming call push does not open the caller chat")
for preference in ["app_updates", "new_mods", "messages", "friend_requests", "announcements", "points"]:
    if preference not in edge:
        raise SystemExit(f"Missing server preference gate: {preference}")
if "user_icon_preferences" not in edge or "android: { priority: \"HIGH\"" not in edge:
    raise SystemExit("Recipient launcher icon lookup or Android high-priority delivery missing")
if "image: imageUrl" not in edge:
    raise SystemExit("FCM background notification image is not configured")
if "largeIcon" not in app or "selectedIcon" not in app:
    raise SystemExit("Foreground notifications do not use the selected launcher icon")
if icon_export.count('"fs-') < 48:
    raise SystemExit("Notification icon publisher does not list all 48 launcher icons")
if len(re.findall(r'"fs-[a-z0-9-]+"', icon_export)) != 48:
    raise SystemExit("Notification icon publisher mapping must contain exactly 48 icon IDs")
for fragment, label in [
    ("window.setInterval(()=>{void check();},60_000)", "60-second in-app update polling"),
    ("appStateChange", "update check after app resume"),
    ("function dismissUpdatePrompt()", "persistent update prompt dismissal"),
    ('"fs-update-dismissed-"', "per-version update dismissal key"),
]:
    if fragment not in app:
        raise SystemExit(f"Missing {label}")
# Redistribution must be explicitly approved before a mod is shown or downloaded.
box_gateway = Path("supabase/functions/box-storage/index.ts").read_text(encoding="utf-8")
if 'redistribution_approved' not in app or 'name="redistribution_approved"' not in app:
    raise SystemExit("Admin mod upload is missing its explicit redistribution approval control")
if '.eq("redistribution_approved",true)' not in app:
    raise SystemExit("Mod library query does not filter unapproved packages")
if '.eq("redistribution_approved", true)' not in box_gateway or 'approved for redistribution' not in box_gateway:
    raise SystemExit("Box download gateway does not enforce redistribution approval")
migration_files = list(Path("supabase/migrations").glob("*gate_mod_downloads_on_redistribution_approval.sql"))
if not migration_files or "redistribution_approved = true" not in migration_files[0].read_text(encoding="utf-8"):
    raise SystemExit("Database download RPC does not require explicit redistribution approval")

if "x-funkshelf-github-oidc" not in edge:
    raise SystemExit("Update publisher OIDC header is not allowed by the push function CORS policy")
if "verifyGithubActionsPublisher" not in edge or "githubOidcToken" not in edge:
    raise SystemExit("Update publisher OIDC verification is missing")
workflow = Path(".github/workflows/publish-updates.yml").read_text(encoding="utf-8")
for fragment, label in [
    ('"apikey: sb_publishable_', "Supabase API key header"),
    ("x-funkshelf-github-oidc: $oidc_token", "GitHub OIDC publisher header"),
    ("refusing to publish without an update notification", "strict update notification failure"),
]:
    if fragment not in workflow:
        raise SystemExit(f"Missing {label}")
print("Notification allowlist and call-invitation auth verified; top-up, call, message, update routes, six preferences, recipient FCM artwork, and 48 launcher icons verified.")
