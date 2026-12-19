#!/usr/bin/env python3
"""Static regression checks for FunkShelf push notification routes and icon artwork."""
from pathlib import Path
import re

app = Path("src/App.tsx").read_text(encoding="utf-8")
social = Path("src/SocialHub.tsx").read_text(encoding="utf-8")
edge = Path("supabase/functions/send-push-notification/index.ts").read_text(encoding="utf-8")
icon_export = Path("scripts/publish-notification-icons.py").read_text(encoding="utf-8")
required_kinds = ["messages", "friend_request", "new_mod", "app_updates", "announcements", "points", "bug_report", "test", "token_topup"]
for kind in required_kinds:
    if f'"{kind}"' not in edge:
        raise SystemExit(f"Edge Function does not accept notification kind: {kind}")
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
print("Notification routes, six user preferences, recipient-specific FCM artwork, manual voucher top-up notifications, and 48 icon assets verified.")
