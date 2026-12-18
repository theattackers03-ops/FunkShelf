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
folder = activity.parent

service_source = r'''package __PACKAGE__;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Environment;
import android.os.IBinder;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ConcurrentHashMap;

public class FunkShelfDownloadService extends Service {
    static final class State {
        volatile String status = "PENDING";
        volatile long bytesDownloaded = 0;
        volatile long totalBytes = -1;
        volatile int reason = 0;
    }
    static final ConcurrentHashMap<String, State> TASKS = new ConcurrentHashMap<>();
    private static final String CHANNEL = "fs_mod_downloads";
    private static final int NOTIFICATION_ID = 7401;

    @Override public void onCreate() {
        super.onCreate();
        NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(CHANNEL) == null) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "FunkShelf downloads", NotificationManager.IMPORTANCE_LOW));
        }
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) { stopSelf(startId); return START_NOT_STICKY; }
        final String id = intent.getStringExtra("id");
        final String url = intent.getStringExtra("url");
        final String fileName = intent.getStringExtra("fileName");
        final String title = intent.getStringExtra("title");
        final String description = intent.getStringExtra("description");
        if (id == null || url == null || fileName == null) { stopSelf(startId); return START_NOT_STICKY; }
        final State state = TASKS.computeIfAbsent(id, key -> new State());
        startForegroundNotification(title, description, 0, false);
        new Thread(() -> download(id, url, fileName, title, description, state, startId), "FunkShelfDownload-" + id).start();
        return START_NOT_STICKY;
    }

    private Notification buildNotification(String title, String text, int progress, boolean complete) {
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, CHANNEL)
            : new Notification.Builder(this);
        builder.setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle(title == null ? "FunkShelf download" : title)
            .setContentText(text == null ? "Downloading with FunkShelf" : text)
            .setOnlyAlertOnce(true)
            .setOngoing(!complete)
            .setAutoCancel(complete);
        if (complete) builder.setProgress(0, 0, false);
        else if (progress >= 0) builder.setProgress(100, progress, false);
        return builder.build();
    }

    private void startForegroundNotification(String title, String text, int progress, boolean complete) {
        Notification notification = buildNotification(title, text, progress, complete);
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(NOTIFICATION_ID, notification);
    }

    private void updateNotification(String title, String text, int progress, boolean complete) {
        NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        manager.notify(NOTIFICATION_ID, buildNotification(title, text, progress, complete));
    }

    private void download(String id, String address, String fileName, String title, String description, State state, int startId) {
        HttpURLConnection connection = null;
        FileOutputStream output = null;
        try {
            state.status = "RUNNING";
            URL url = new URL(address);
            connection = (HttpURLConnection)url.openConnection();
            connection.setConnectTimeout(30000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(true);
            connection.connect();
            int response = connection.getResponseCode();
            if (response < 200 || response >= 300) throw new Exception("HTTP " + response);
            state.totalBytes = connection.getContentLengthLong();
            File base = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (base == null) throw new Exception("Download storage is unavailable");
            File directory = new File(base, "FunkShelf/mods");
            if (!directory.exists() && !directory.mkdirs()) throw new Exception("Could not create FunkShelf folder");
            File destination = new File(directory, fileName);
            File temporary = new File(directory, fileName + ".part");
            try (InputStream input = connection.getInputStream()) {
                output = new FileOutputStream(temporary);
                byte[] buffer = new byte[65536];
                int count;
                long lastUpdate = 0;
                while ((count = input.read(buffer)) != -1) {
                    output.write(buffer, 0, count);
                    state.bytesDownloaded += count;
                    long now = System.currentTimeMillis();
                    if (now - lastUpdate > 700) {
                        int percent = state.totalBytes > 0 ? (int)Math.min(100, state.bytesDownloaded * 100 / state.totalBytes) : 0;
                        updateNotification(title, description + (state.totalBytes > 0 ? " • " + percent + "%" : ""), percent, false);
                        lastUpdate = now;
                    }
                }
                output.flush();
            }
            output.close();
            output = null;
            if (destination.exists() && !destination.delete()) throw new Exception("Could not replace previous mod file");
            if (!temporary.renameTo(destination)) throw new Exception("Could not finalize downloaded file");
            state.status = "SUCCESSFUL";
            state.totalBytes = state.bytesDownloaded;
            updateNotification(title, "Download complete • FunkShelf", 100, true);
        } catch (Exception error) {
            state.status = "FAILED";
            state.reason = error.getMessage() == null ? -1 : error.getMessage().hashCode();
            updateNotification(title, "Download failed • " + (error.getMessage() == null ? "Unknown error" : error.getMessage()), -1, true);
        } finally {
            try { if (output != null) output.close(); } catch (Exception ignored) {}
            if (connection != null) connection.disconnect();
            stopForeground(false);
            stopSelf(startId);
        }
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
'''.replace("__PACKAGE__", package)

plugin_source = r'''package __PACKAGE__;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BackgroundDownloads")
public class BackgroundDownloadsPlugin extends Plugin {
    @PluginMethod
    public void enqueueDownload(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName");
        String title = call.getString("title", "FunkShelf download");
        String description = call.getString("description", "Downloading a mod from FunkShelf");
        if (url == null || !url.startsWith("https://") || fileName == null || fileName.contains("/") || fileName.contains("\\")) {
            call.reject("A secure download URL and a plain file name are required");
            return;
        }
        try {
            String id = Long.toString(System.currentTimeMillis()) + Long.toString((long)(Math.random() * 100000));
            FunkShelfDownloadService.TASKS.put(id, new FunkShelfDownloadService.State());
            Intent intent = new Intent(getContext(), FunkShelfDownloadService.class);
            intent.putExtra("id", id);
            intent.putExtra("url", url);
            intent.putExtra("fileName", fileName);
            intent.putExtra("title", title);
            intent.putExtra("description", description);
            if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(intent);
            else getContext().startService(intent);
            JSObject result = new JSObject();
            result.put("downloadId", id);
            result.put("fileName", fileName);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not start FunkShelf background download", error);
        }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        String id = call.getData().optString("downloadId", "");
        if (id.isEmpty()) {
            Object raw = call.getData().opt("downloadId");
            if (raw != null) id = String.valueOf(raw);
        }
        if (id.isEmpty()) { call.reject("Download ID is missing"); return; }
        FunkShelfDownloadService.State state = FunkShelfDownloadService.TASKS.get(id);
        if (state == null) { call.reject("FunkShelf no longer has this download task"); return; }
        JSObject result = new JSObject();
        result.put("status", state.status);
        result.put("bytesDownloaded", state.bytesDownloaded);
        result.put("totalBytes", state.totalBytes);
        result.put("reason", state.reason);
        call.resolve(result);
    }
}
'''.replace("__PACKAGE__", package)

(folder / "FunkShelfDownloadService.java").write_text(service_source)
(folder / "BackgroundDownloadsPlugin.java").write_text(plugin_source)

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
activity.write_text(source)

manifest = Path("android/app/src/main/AndroidManifest.xml")
if not manifest.is_file():
    raise SystemExit("AndroidManifest.xml was not generated")
manifest_source = manifest.read_text()
permissions = [
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_DATA_SYNC",
    "android.permission.POST_NOTIFICATIONS",
]
for permission in permissions:
    if f'android:name="{permission}"' not in manifest_source:
        line = f'    <uses-permission android:name="{permission}" />'
        manifest_source, count = re.subn(r'(<manifest[^>]*>)', lambda m: m.group(1) + "\n" + line, manifest_source, count=1)
        if count != 1:
            raise SystemExit(f"Could not add {permission}")
service_tag = '''        <service
            android:name=".FunkShelfDownloadService"
            android:exported="false"
            android:foregroundServiceType="dataSync" />'''
if "FunkShelfDownloadService" not in manifest_source:
    manifest_source, count = re.subn(r'(</application>)', service_tag + "\n    \\1", manifest_source, count=1)
    if count != 1:
        raise SystemExit("Could not register FunkShelfDownloadService in AndroidManifest.xml")
manifest.write_text(manifest_source)

required = [
    '@CapacitorPlugin(name = "BackgroundDownloads")',
    "public void enqueueDownload(PluginCall call)",
    "public void getDownloadStatus(PluginCall call)",
]
if any(marker not in plugin_source for marker in required):
    raise SystemExit("Generated BackgroundDownloads plugin is incomplete")
if "startForegroundService(intent)" not in plugin_source or "FunkShelfDownloadService.TASKS" not in plugin_source:
    raise SystemExit("Custom FunkShelf download service integration is incomplete")
if "android:foregroundServiceType=\"dataSync\"" not in manifest_source:
    raise SystemExit("Foreground download service manifest declaration is missing")
print("Registered FunkShelf-owned foreground download service, notification channel, progress notification, and status API.")
