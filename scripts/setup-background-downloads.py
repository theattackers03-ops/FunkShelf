from pathlib import Path
import re

root = Path("android/app/src/main/java")
activities = list(root.rglob("MainActivity.java"))
if len(activities) != 1:
    raise SystemExit(f"Expected exactly one MainActivity.java, found {len(activities)}")
activity = activities[0]
source = activity.read_text()
match = re.search(r"^package\s+([\w.]+);", source, re.M)
if not match:
    raise SystemExit("Cannot determine Android package")
package = match.group(1)

plugin = activity.parent / "BackgroundDownloadsPlugin.java"
plugin.write_text(f"""package {package};

import android.app.DownloadManager;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import java.io.File;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BackgroundDownloads")
public class BackgroundDownloadsPlugin extends Plugin {{
    @PluginMethod
    public void enqueueDownload(PluginCall call) {{
        String url = call.getString("url");
        String fileName = call.getString("fileName");
        String title = call.getString("title", "FunkShelf download");
        String description = call.getString("description", "Downloading in the background");
        if (url == null || !url.startsWith("https://") || fileName == null || fileName.contains("/") || fileName.contains("\\\\")) {{
            call.reject("A secure download URL and a plain file name are required");
            return;
        }}
        try {{
            File directory = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "FunkShelf/mods");
            if (!directory.exists() && !directory.mkdirs()) {{
                call.reject("Could not create the FunkShelf download folder");
                return;
            }}
            File destination = new File(directory, fileName);
            if (destination.exists() && !destination.delete()) {{
                call.reject("Could not replace the previous mod package");
                return;
            }}
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setTitle(title);
            request.setDescription(description);
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_DOWNLOADS, "FunkShelf/mods/" + fileName);
            long id = manager.enqueue(request);
            JSObject result = new JSObject();
            result.put("downloadId", id);
            result.put("fileName", fileName);
            call.resolve(result);
        }} catch (Exception error) {{
            call.reject("Could not start Android background download", error);
        }}
    }}

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {{
        long id = call.getLong("downloadId", -1L);
        if (id < 0) {{ call.reject("Download ID is missing"); return; }}
        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        try (Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {{
            if (cursor == null || !cursor.moveToFirst()) {{
                call.reject("Android no longer has this download task");
                return;
            }}
            int statusValue = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            String status = "UNKNOWN";
            if (statusValue == DownloadManager.STATUS_PENDING) status = "PENDING";
            else if (statusValue == DownloadManager.STATUS_RUNNING) status = "RUNNING";
            else if (statusValue == DownloadManager.STATUS_PAUSED) status = "PAUSED";
            else if (statusValue == DownloadManager.STATUS_SUCCESSFUL) status = "SUCCESSFUL";
            else if (statusValue == DownloadManager.STATUS_FAILED) status = "FAILED";
            JSObject result = new JSObject();
            result.put("status", status);
            result.put("bytesDownloaded", cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)));
            result.put("totalBytes", cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)));
            result.put("reason", cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)));
            int uriColumn = cursor.getColumnIndex(DownloadManager.COLUMN_LOCAL_URI);
            if (uriColumn >= 0 && !cursor.isNull(uriColumn)) result.put("localUri", cursor.getString(uriColumn));
            call.resolve(result);
        }} catch (Exception error) {{
            call.reject("Could not read Android download status", error);
        }}
    }}
}}
""")

if "import com.getcapacitor.BridgeActivity;" not in source:
    source = source.replace("package " + package + ";", "package " + package + ";\n\nimport com.getcapacitor.BridgeActivity;")
if "import android.os.Bundle;" not in source:
    source = source.replace("import com.getcapacitor.BridgeActivity;", "import com.getcapacitor.BridgeActivity;\nimport android.os.Bundle;")
if "public void onCreate(Bundle savedInstanceState)" in source:
    if "registerPlugin(BackgroundDownloadsPlugin.class);" not in source:
        source = re.sub(r"(public void onCreate\(Bundle savedInstanceState\)\s*\{)", r"\1\n        registerPlugin(BackgroundDownloadsPlugin.class);", source, count=1)
else:
    source = re.sub(
        r"(public class MainActivity extends BridgeActivity\s*\{)",
        r"\1\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(BackgroundDownloadsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }",
        source, count=1
    )
if "registerPlugin(BackgroundDownloadsPlugin.class);" not in source:
    raise SystemExit("Could not register BackgroundDownloadsPlugin")
if source.count("registerPlugin(BackgroundDownloadsPlugin.class);") != 1:
    raise SystemExit("BackgroundDownloadsPlugin must be registered exactly once")
if "public class MainActivity extends BridgeActivity" not in source:
    raise SystemExit("MainActivity is not a Capacitor BridgeActivity")
activity.write_text(source)
plugin_source = plugin.read_text()
required_plugin_markers = [
    '@CapacitorPlugin(name = "BackgroundDownloads")',
    "public class BackgroundDownloadsPlugin extends Plugin",
    "public void enqueueDownload(PluginCall call)",
    "public void getDownloadStatus(PluginCall call)",
]
missing = [marker for marker in required_plugin_markers if marker not in plugin_source]
if missing:
    raise SystemExit("Generated BackgroundDownloads plugin is incomplete: " + ", ".join(missing))
print(f"Registered and verified BackgroundDownloads in {activity}; native DownloadManager plugin source is complete.")
