from pathlib import Path
import re

root = Path("android/app/src/main/java")
activities = list(root.rglob("MainActivity.java"))
if len(activities) != 1:
    raise SystemExit(f"Expected exactly one MainActivity.java, found {len(activities)}")
activity = activities[0]
source = activity.read_text()
package_match = re.search(r"^package\\s+([\\w.]+);", source, re.M)
if not package_match:
    raise SystemExit("Could not determine MainActivity package")

imports = [
    "import android.graphics.Color;",
    "import android.os.Bundle;",
    "import android.view.View;",
    "import androidx.core.view.WindowCompat;",
]
for item in imports:
    if item not in source:
        source = source.replace("package " + package_match.group(1) + ";",
                                "package " + package_match.group(1) + ";\\n\\n" + item, 1)

if "private void applyFunkShelfSystemBars()" not in source:
    method = """
    private void applyFunkShelfSystemBars() {
        // Keep Android's status/navigation areas on the same dark surface as FunkShelf.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().setStatusBarColor(Color.rgb(5, 2, 13));
        getWindow().setNavigationBarColor(Color.rgb(5, 2, 13));
        getWindow().getDecorView().setSystemUiVisibility(0); // light background flags OFF => white system icons
    }
"""
    source = re.sub(r"(public class MainActivity extends BridgeActivity\\s*\\{)",
                    r"\\1" + method, source, count=1)
if "applyFunkShelfSystemBars();" not in source:
    source = re.sub(r"(super\\.onCreate\\(savedInstanceState\\);)",
                    r"\\1\\n        applyFunkShelfSystemBars();", source, count=1)
if "applyFunkShelfSystemBars();" not in source:
    raise SystemExit("Could not inject system-bar setup into MainActivity.onCreate")
activity.write_text(source)
print("Applied dark FunkShelf status/navigation bars and disabled edge-to-edge contrast overlay")
