from pathlib import Path
import re

java_root = Path("android/app/src/main/java")
activities = list(java_root.rglob("MainActivity.java"))
if len(activities) != 1:
    raise SystemExit(f"Expected exactly one MainActivity.java, found {len(activities)}")
activity = activities[0]
source = activity.read_text()
match = re.search(r"^package\s+([\w.]+);", source, re.M)
if not match:
    raise SystemExit("Cannot determine MainActivity package")
package = match.group(1)

plugins = [
    "WifiSettingsPlugin",
    "ApkInstallerPlugin",
    "MediaGalleryPlugin",
    "BackgroundDownloadsPlugin",
    "LauncherIconPlugin",
]
missing = [name for name in plugins if not (activity.parent / f"{name}.java").is_file()]
if missing:
    raise SystemExit("Native plugin source files missing: " + ", ".join(missing))

lines = [f"package {package};", "", "import android.os.Bundle;", "import com.getcapacitor.BridgeActivity;", "", "public class MainActivity extends BridgeActivity {", "    @Override", "    public void onCreate(Bundle savedInstanceState) {"]
for name in plugins:
    lines.append(f"        registerPlugin({name}.class);")
lines.extend(["        super.onCreate(savedInstanceState);", "    }", "}"])
activity.write_text("\n".join(lines) + "\n")

verified = activity.read_text()
for name in plugins:
    if verified.count(f"registerPlugin({name}.class);") != 1:
        raise SystemExit(f"{name} must be registered exactly once")
print("Registered all five local Capacitor plugins together in MainActivity: " + ", ".join(plugins))
