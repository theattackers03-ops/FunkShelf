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
    raise SystemExit("Could not determine MainActivity package")
package = match.group(1)

plugin = activity.parent / "MediaGalleryPlugin.java"
plugin.write_text(r"""package PACKAGE_NAME;

import android.Manifest;
import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.provider.MediaStore;
import android.net.Uri;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "MediaGallery", permissions = {
    @Permission(alias = "media", strings = {
        Manifest.permission.READ_MEDIA_IMAGES,
        Manifest.permission.READ_MEDIA_VIDEO,
        Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED,
        Manifest.permission.READ_EXTERNAL_STORAGE
    })
})
public class MediaGalleryPlugin extends Plugin {
    @PermissionCallback
    private void mediaPermissionsCallback(PluginCall call) {
        if (getPermissionState("media") == com.getcapacitor.PermissionState.GRANTED) loadMedia(call);
        else call.reject("Photo and video permission was not granted");
    }

    @PermissionCallback
    private void mediaFilePermissionsCallback(PluginCall call) {
        if (getPermissionState("media") == com.getcapacitor.PermissionState.GRANTED) loadMediaFile(call);
        else call.reject("Photo and video permission was not granted");
    }

    @PluginMethod
    public void getMedia(PluginCall call) {
        if (getPermissionState("media") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("media", call, "mediaPermissionsCallback");
            return;
        }
        loadMedia(call);
    }

    @PluginMethod
    public void loadMedia(PluginCall call) {
        String kind = call.getString("kind", "image");
        boolean video = "video".equals(kind);
        Uri collection = video
            ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        String[] projection = {
            MediaStore.MediaColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.DATE_ADDED,
            video ? MediaStore.Video.VideoColumns.BUCKET_DISPLAY_NAME : MediaStore.Images.ImageColumns.BUCKET_DISPLAY_NAME
        };
        JSArray items = new JSArray();
        try (Cursor cursor = getContext().getContentResolver().query(
                collection, projection, null, null, MediaStore.MediaColumns.DATE_ADDED + " DESC")) {
            if (cursor != null) {
                int idCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID);
                int nameCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME);
                int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE);
                int dateCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_ADDED);
                int bucketCol = cursor.getColumnIndex(projection[4]);
                int count = 0;
                while (cursor.moveToNext() && count < 120) {
                    long id = cursor.getLong(idCol);
                    Uri itemUri = ContentUris.withAppendedId(collection, id);
                    String name = cursor.getString(nameCol);
                    String mime = cursor.getString(mimeCol);
                    String bucket = bucketCol >= 0 ? cursor.getString(bucketCol) : "";
                    JSObject item = new JSObject();
                    item.put("id", String.valueOf(id));
                    item.put("name", name == null ? (video ? "video" : "image") : name);
                    item.put("mimeType", mime == null ? (video ? "video/mp4" : "image/jpeg") : mime);
                    item.put("dateAdded", cursor.getLong(dateCol));
                    item.put("bucket", bucket == null || bucket.isEmpty() ? "Camera" : bucket);
                    Bitmap thumb = null;
                    try {
                        if (Build.VERSION.SDK_INT >= 29) {
                            android.util.Size size = new android.util.Size(240, 240);
                            thumb = getContext().getContentResolver().loadThumbnail(itemUri, size, null);
                        } else if (video) {
                            thumb = MediaStore.Video.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Video.Thumbnails.MINI_KIND, null);
                        } else {
                            thumb = MediaStore.Images.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Images.Thumbnails.MINI_KIND, null);
                        }
                        if (thumb != null) {
                            ByteArrayOutputStream out = new ByteArrayOutputStream();
                            thumb.compress(Bitmap.CompressFormat.JPEG, 72, out);
                            item.put("thumbnail", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
                            thumb.recycle();
                        }
                    } catch (Exception ignored) {}
                    item.put("id", String.valueOf(id));
                    items.put(item);
                    count++;
                }
            }
            JSObject result = new JSObject();
            result.put("items", items);
            call.resolve(result);
        } catch (SecurityException error) {
            call.reject("Media permission is required", error);
        } catch (Exception error) {
            call.reject("Could not read device gallery", error);
        }
    }

    @PluginMethod
    public void getMediaFile(PluginCall call) {
        if (getPermissionState("media") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("media", call, "mediaFilePermissionsCallback");
            return;
        }
        loadMediaFile(call);
    }

    @PluginMethod
    public void loadMediaFile(PluginCall call) {
        String idText = call.getString("id");
        boolean video = "video".equals(call.getString("kind", "image"));
        if (idText == null) { call.reject("Media item ID is missing"); return; }
        Uri collection = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        Uri itemUri;
        try { itemUri = ContentUris.withAppendedId(collection, Long.parseLong(idText)); }
        catch (Exception error) { call.reject("Invalid media item ID", error); return; }
        try (InputStream input = getContext().getContentResolver().openInputStream(itemUri);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (input == null) { call.reject("Could not open selected media"); return; }
            byte[] buffer = new byte[16384];
            int read;
            long total = 0;
            while ((read = input.read(buffer)) != -1) {
                total += read;
                if (total > 20L * 1024L * 1024L) { call.reject("Selected media exceeds 20 MB"); return; }
                output.write(buffer, 0, read);
            }
            String mime = getContext().getContentResolver().getType(itemUri);
            JSObject result = new JSObject();
            result.put("base64", Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP));
            result.put("mimeType", mime == null ? (video ? "video/mp4" : "image/jpeg") : mime);
            result.put("name", (video ? "funkshelf-video" : "funkshelf-image") + (video ? ".mp4" : ".jpg"));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not load selected media", error);
        }
    }
}
""".replace("PACKAGE_NAME", package))

if "MediaGalleryPlugin.class" not in source:
    if "import com.getcapacitor.BridgeActivity;" not in source:
        source = source.replace("package " + package + ";", "package " + package + ";\n\nimport com.getcapacitor.BridgeActivity;")
    if "import android.os.Bundle;" not in source:
        source = source.replace("import com.getcapacitor.BridgeActivity;", "import com.getcapacitor.BridgeActivity;\nimport android.os.Bundle;")
    if "public void onCreate(Bundle savedInstanceState)" in source:
        source = re.sub(r"(public void onCreate\(Bundle savedInstanceState\)\s*\{)", r"\1\n        registerPlugin(MediaGalleryPlugin.class);", source, count=1)
    else:
        source = re.sub(r"(public class MainActivity extends BridgeActivity\s*\{)", r"\1\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(MediaGalleryPlugin.class);\n        super.onCreate(savedInstanceState);\n    }", source, count=1)
    if "MediaGalleryPlugin.class" not in source:
        raise SystemExit("Could not register MediaGalleryPlugin")
    activity.write_text(source)

manifest = Path("android/app/src/main/AndroidManifest.xml")
xml = manifest.read_text()
permissions = [
    "android.permission.READ_MEDIA_IMAGES",
    "android.permission.READ_MEDIA_VIDEO",
    "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
    "android.permission.READ_EXTERNAL_STORAGE"
]
for permission in permissions:
    if f'android:name="{permission}"' not in xml:
        xml = xml.replace("<application", f'<uses-permission android:name="{permission}" />\n    <application', 1)
manifest.write_text(xml)
print("Registered FunkShelf native in-app media gallery and Android media permissions.")
