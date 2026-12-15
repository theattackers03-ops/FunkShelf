#!/usr/bin/env python3
"""Install a monochrome FS small icon for Android status-bar notifications."""
from pathlib import Path

drawable = Path("android/app/src/main/res/drawable")
drawable.mkdir(parents=True, exist_ok=True)
(drawable / "ic_stat_funkshelf.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M2.5,3 L11,3 L11,5.7 L5.5,5.7 L5.5,9.1 L10.2,9.1 L10.2,11.8 L5.5,11.8 L5.5,20.5 L2.5,20.5 Z M21.5,3 L21.5,5.8 L16,5.8 C14.9,5.8 14.5,6.2 14.5,7 C14.5,7.8 15.1,8.1 16.2,8.5 L18.8,9.4 C21,10.2 22,11.4 22,13.5 C22,16 20.2,17.4 17.3,17.4 L13.2,17.4 L13.2,14.6 L17.3,14.6 C18.4,14.6 18.9,14.2 18.9,13.5 C18.9,12.8 18.4,12.5 17.3,12.1 L14.8,11.2 C12.6,10.4 11.5,9.2 11.5,7 C11.5,4.5 13.2,3 16.1,3 Z" />
</vector>
""", encoding="utf-8")

manifest = Path("android/app/src/main/AndroidManifest.xml")
if not manifest.exists():
    raise SystemExit("AndroidManifest.xml was not generated")
lines = manifest.read_text(encoding="utf-8").splitlines()
name = "com.google.firebase.messaging.default_notification_icon"
lines = [line for line in lines if name not in line]
app_index = next((i for i, line in enumerate(lines) if "<application" in line), None)
if app_index is None:
    raise SystemExit("Could not find Android application element")
lines.insert(app_index + 1, '        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_funkshelf" />')
manifest.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("FS monochrome notification icon configured for Firebase push notifications.")
