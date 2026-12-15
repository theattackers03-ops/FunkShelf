from pathlib import Path
import re

root = Path("android/app/src/main/java")
activities = list(root.rglob("MainActivity.java"))
if len(activities) != 1:
    raise SystemExit(f"Expected one MainActivity.java, found {len(activities)}")
activity = activities[0]
source = activity.read_text()
match = re.search(r"^package\s+([\w.]+);", source, re.M)
if not match:
    raise SystemExit("Cannot determine Android package")
package = match.group(1)

plugin = activity.parent / "ApkInstallerPlugin.java"
plugin.write_text(f"""package {package};

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.File;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {{
    @PluginMethod
    public void installApk(PluginCall call) {{
        try {{
            String fileUri = call.getString("fileUri");
            if (fileUri == null || fileUri.isEmpty()) {{
                call.reject("APK URI is missing");
                return;
            }}
            File apk = new File(Uri.parse(fileUri).getPath());
            if (!apk.exists()) {{
                call.reject("Downloaded APK does not exist");
                return;
            }}
            if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {{
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
                settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(settings);
                JSObject result = new JSObject();
                result.put("permissionRequired", true);
                call.resolve(result);
                return;
            }}
            if (!apk.isFile() || !apk.canRead() || apk.length() < 1024 * 1024) {{
                call.reject("Downloaded APK is not readable or is incomplete");
                return;
            }}
            Uri contentUri = FileProvider.getUriForFile(getContext(),
                getContext().getPackageName() + ".fileprovider", apk.getCanonicalFile());
            Intent intent = new Intent(Intent.ACTION_INSTALL_PACKAGE);
            intent.setData(contentUri);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            intent.setClipData(android.content.ClipData.newRawUri("FunkShelf update", contentUri));
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("permissionRequired", false);
            call.resolve(result);
        }} catch (Exception error) {{
            call.reject("Could not open Android package installer", error);
        }}
    }}
}}
""")

# Capacitor local plugins must be registered before BridgeActivity.onCreate().
# Replace any previous registration lines first, then add both local plugins exactly once.
source = source.replace("        registerPlugin(WifiSettingsPlugin.class);\\n", "")
source = source.replace("        registerPlugin(ApkInstallerPlugin.class);\\n", "")
if "import com.getcapacitor.BridgeActivity;" not in source:
    source = source.replace("package " + package + ";", "package " + package + ";\\n\\nimport com.getcapacitor.BridgeActivity;")
if "import android.os.Bundle;" not in source:
    source = source.replace("import com.getcapacitor.BridgeActivity;", "import com.getcapacitor.BridgeActivity;\\nimport android.os.Bundle;")
registration = """    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WifiSettingsPlugin.class);
        registerPlugin(ApkInstallerPlugin.class);
        super.onCreate(savedInstanceState);
    }"""
if "public void onCreate(Bundle savedInstanceState)" in source:
    source = re.sub(
        r"    @Override\\s+public void onCreate\\(Bundle savedInstanceState\\)\\s*\\{.*?\\n    \\}",
        registration,
        source,
        count=1,
        flags=re.S
    )
else:
    source = re.sub(
        r"(public class MainActivity extends BridgeActivity\\s*\\{)",
        r"\\1\\n" + registration,
        source,
        count=1
    )
if "registerPlugin(ApkInstallerPlugin.class);" not in source or "registerPlugin(WifiSettingsPlugin.class);" not in source:
    raise SystemExit("Could not register both local Capacitor plugins in MainActivity")
activity.write_text(source)
print("Verified local Android plugins are registered in MainActivity before super.onCreate().")

manifest = Path("android/app/src/main/AndroidManifest.xml")
xml = manifest.read_text()

# Android 8+ requires this manifest permission before the user can allow
# FunkShelf to request APK installs from its own app settings page.
install_permission = '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />'
if install_permission not in xml:
    xml = xml.replace("<application", install_permission + "\n    <application", 1)

if "funkshelf_file_paths" not in xml:
    provider = """
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/funkshelf_file_paths" />
        </provider>
"""
    xml = xml.replace("</application>", provider + "\n    </application>")
manifest.write_text(xml)

resources = Path("android/app/src/main/res/xml")
resources.mkdir(parents=True, exist_ok=True)
(resources / "funkshelf_file_paths.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="funkshelf_updates" path="." />
</paths>
""")
print("Added native Android APK installer")
