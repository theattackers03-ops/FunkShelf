from pathlib import Path
import re

root = Path("android/app/src/main/java")
activities = list(root.rglob("MainActivity.java"))
if len(activities) != 1:
    raise SystemExit(f"Expected exactly one MainActivity.java, found {len(activities)}")
activity = activities[0]
source = activity.read_text()
match = re.search(r"^package\\s+([\\w.]+);", source, re.M)
if not match:
    raise SystemExit("Could not determine MainActivity package")
package = match.group(1)
plugin = activity.parent / "WifiSettingsPlugin.java"
plugin.write_text(f"""package {package};

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.CapacitorPlugin;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.Permission;

@CapacitorPlugin(name = "WifiSettings")
public class WifiSettingsPlugin extends Plugin {{
    @PluginMethod
    public void openWifiSettings(PluginCall call) {{
        try {{
            Intent intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        }} catch (Exception error) {{
            call.reject("Unable to open Wi-Fi settings", error);
        }}
    }}
}}
""")
if "WifiSettingsPlugin.class" not in source:
    if "import com.getcapacitor.BridgeActivity;" not in source:
        source = source.replace("package " + package + ";", "package " + package + ";\\n\\nimport com.getcapacitor.BridgeActivity;")
    if "import android.os.Bundle;" not in source:
        source = source.replace("import com.getcapacitor.BridgeActivity;", "import com.getcapacitor.BridgeActivity;\\nimport android.os.Bundle;")
    source = re.sub(
        r"public class MainActivity extends BridgeActivity\\s*\\{",
        "public class MainActivity extends BridgeActivity {\\n    @Override\\n    public void onCreate(Bundle savedInstanceState) {\\n        registerPlugin(WifiSettingsPlugin.class);\\n        super.onCreate(savedInstanceState);\\n    }",
        source,
        count=1
    )
    if "WifiSettingsPlugin.class" not in source:
        raise SystemExit("Could not register WifiSettingsPlugin in MainActivity")
    activity.write_text(source)
print("Registered native Android Wi-Fi settings action")
