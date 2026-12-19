#!/usr/bin/env python3
from pathlib import Path
import re
import xml.etree.ElementTree as ET

APP_ID = "com.funkshelf.app"
ICONS = [
("fs-boyfriend","Sparkles"),("fs-girlfriend","Heart"),("fs-green-cap","Gamepad2"),("fs-red-rival","Flame"),
("fs-helmet","Shield"),("fs-purple-beast","Ghost"),("fs-skeleton","Skull"),("fs-cyber-dj","Bot"),
("fs-glass","Sparkles"),("fs-neon-boyfriend","Sparkles"),("fs-pink-star","Heart"),("fs-green-rhythm","Gamepad2"),
("fs-red-beat","Flame"),("fs-shadow-rap","Skull"),("fs-cosmic-dj","Bot"),("fs-gold-mic","Mic2"),
("fs-atom","Atom"),("fs-aurora","Orbit"),("fs-award","Award"),("fs-bird","Bird"),
("fs-book","BookOpen"),("fs-bot","Bot"),("fs-camera","Camera"),("fs-cat","Cat"),
("fs-code","Code2"),("fs-crown","Crown"),("fs-diamond","Gem"),("fs-disc","Disc3"),
("fs-drum","Drum"),("fs-flame","Flame"),("fs-gamepad","Gamepad2"),("fs-gem","Gem"),
("fs-heart","Heart"),("fs-headphones","Headphones"),("fs-infinity","Infinity"),("fs-medal","Medal"),
("fs-mic","Mic2"),("fs-monitor","Monitor"),("fs-moonstar","MoonStar"),("fs-music","Music2"),
("fs-nebula","Orbit"),("fs-orbit","Orbit"),("fs-palette","Palette"),("fs-party","PartyPopper"),
("fs-paw","PawPrint"),("fs-piano","Piano"),("fs-pulse","Zap"),("fs-puzzle","Puzzle")
]
PALETTES = ["#1467D8","#D946A5","#159B65","#E43D35","#52627A","#7C3AED","#334155","#08A6B5",
"#B8DFFF","#168BFF","#F472B6","#22C55E","#EF4444","#4338CA","#06B6D4","#D4A017"]
# Simple, bold white silhouettes designed for square launcher artwork.
GLYPHS = {
"Sparkles":"M54 12 L62 42 L92 54 L62 66 L54 96 L46 66 L16 54 L46 42 Z M82 12 L87 27 L102 32 L87 37 L82 52 L77 37 L62 32 L77 27 Z",
"Gamepad2":"M26 40 Q18 40 14 52 L8 76 Q5 91 18 91 Q25 91 33 79 L75 79 Q83 91 91 91 Q104 91 100 76 L94 52 Q90 40 82 40 Z M30 49 V69 M19 59 H41 M72 54 H73 M84 65 H85",
"Headphones":"M18 58 V48 C18 22 36 10 54 10 C72 10 90 22 90 48 V58 M18 55 H30 V88 H20 Q14 88 14 80 V64 Q14 55 18 55 M90 55 H78 V88 H88 Q94 88 94 80 V64 Q94 55 90 55",
"Crown":"M12 78 L18 32 L40 54 L54 18 L68 54 L90 32 L96 78 Z M16 86 H92 V94 H16 Z",
"Flame":"M56 8 C62 31 91 37 86 68 C83 91 67 101 49 96 C22 89 16 65 32 44 C34 62 45 64 48 50 C51 35 44 23 56 8 Z",
"Ghost":"M20 88 V47 C20 25 35 12 54 12 C73 12 88 25 88 47 V92 L72 80 L56 92 L40 80 Z M39 49 H40 M67 49 H68",
"Star":"M54 8 L66 40 L100 42 L74 64 L82 97 L54 79 L26 97 L34 64 L8 42 L42 40 Z",
"Heart":"M54 92 L16 56 C-2 30 28 8 54 34 C80 8 110 30 92 56 Z",
"Skull":"M54 12 C28 12 17 30 19 55 C20 70 30 77 38 80 V94 H70 V80 C79 76 89 68 89 54 C91 30 79 12 54 12 Z M37 48 A7 7 0 1 0 37 62 A7 7 0 1 0 37 48 M71 48 A7 7 0 1 0 71 62 A7 7 0 1 0 71 48",
"Disc3":"M54 10 A44 44 0 1 0 54 98 A44 44 0 1 0 54 10 M54 43 A11 11 0 1 0 54 65 A11 11 0 1 0 54 43",
"Radio":"M16 30 H92 V88 H16 Z M24 20 L82 8 M28 44 H80 M28 56 H80 M28 68 H60",
"Trophy":"M28 14 H80 V43 C80 66 68 78 54 78 C40 78 28 66 28 43 Z M28 26 H12 V40 C12 55 21 61 34 61 M80 26 H96 V40 C96 55 87 61 74 61 M54 78 V92 M34 94 H74",
"Rocket":"M54 8 C78 22 82 52 66 76 L54 90 L42 76 C26 52 30 22 54 8 Z M42 66 L20 78 L30 48 M66 66 L88 78 L78 48 M54 32 A8 8 0 1 0 54 48 A8 8 0 1 0 54 32",
"Zap":"M60 6 L20 60 H48 L42 102 L88 44 H58 Z",
"Shield":"M54 8 L92 22 V54 C92 78 76 92 54 102 C32 92 16 78 16 54 V22 Z M34 55 L48 69 L76 39",
"Music2":"M66 12 V72 C66 87 54 96 40 92 C26 88 28 70 42 65 C50 62 57 64 62 68 V24 L92 16 V64",
"Orbit":"M54 54 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M10 54 C20 10 90 10 98 54 C90 98 20 98 10 54 M20 20 L88 88",
"Atom":"M54 54 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M10 54 C20 18 88 18 98 54 C88 90 20 90 10 54 M54 10 C90 20 90 88 54 98 C18 88 18 20 54 10",
"Gem":"M12 34 L30 12 H78 L96 34 L54 96 Z M12 34 H96 M30 12 L42 34 L54 96 L66 34 L78 12",
"MoonStar":"M72 12 C42 18 34 56 52 78 C62 90 78 92 90 82 C74 104 34 96 20 68 C4 34 32 4 72 12 Z M80 20 L85 34 L100 38 L85 42 L80 56 L75 42 L60 38 L75 34 Z",
"SunMedium":"M54 22 A32 32 0 1 0 54 86 A32 32 0 1 0 54 22 M54 6 V14 M54 94 V102 M6 54 H14 M94 54 H102 M20 20 L26 26 M82 82 L88 88 M88 20 L82 26 M26 82 L20 88",
"Cat":"M18 42 L14 12 L40 28 Q54 20 68 28 L94 12 L90 44 C96 76 78 94 54 94 C30 94 12 76 18 42 Z M38 55 H40 M68 55 H70",
"Bird":"M12 62 C30 60 34 30 58 26 C76 22 88 34 96 42 C78 42 68 54 60 68 C48 88 28 90 12 80 C28 80 38 72 42 62 Z",
"PawPrint":"M54 50 C30 50 22 80 38 90 C48 96 60 96 70 90 C86 80 78 50 54 50 Z M22 18 A10 13 0 1 0 22 44 A10 13 0 1 0 22 18 M48 10 A10 13 0 1 0 48 36 A10 13 0 1 0 48 10 M78 18 A10 13 0 1 0 78 44 A10 13 0 1 0 78 18",
"WandSparkles":"M18 86 L74 30 L88 44 L32 100 Z M74 12 L80 28 L96 34 L80 40 L74 56 L68 40 L52 34 L68 28 Z",
"Target":"M54 10 A44 44 0 1 0 54 98 A44 44 0 1 0 54 10 M54 30 A24 24 0 1 0 54 78 A24 24 0 1 0 54 30 M54 46 A8 8 0 1 0 54 62 A8 8 0 1 0 54 46",
"Medal":"M28 8 H48 L54 36 L60 8 H80 L72 54 L54 66 L36 54 Z M54 50 A20 20 0 1 0 54 90 A20 20 0 1 0 54 50",
"Award":"M54 10 L66 34 L92 38 L73 57 L78 84 L54 72 L30 84 L35 57 L16 38 L42 34 Z",
"BookOpen":"M10 20 Q32 10 54 28 Q76 10 98 20 V88 Q76 78 54 94 Q32 78 10 88 Z M54 28 V94",
"Monitor":"M12 16 H96 V76 H12 Z M42 76 V90 M28 94 H80",
"Cpu":"M26 26 H82 V82 H26 Z M38 38 H70 V70 H38 Z M40 8 V24 M54 8 V24 M68 8 V24 M40 84 V100 M54 84 V100 M68 84 V100 M8 40 H24 M8 54 H24 M8 68 H24 M84 40 H100 M84 54 H100 M84 68 H100",
"Bot":"M54 10 V24 M48 10 H60 M20 34 H88 V82 H20 Z M38 54 H40 M68 54 H70 M40 70 H68",
"Guitar":"M64 12 L82 30 L60 52 C74 70 56 96 32 94 C8 92 8 62 30 54 C40 50 48 52 54 58 L76 36 L58 18 Z",
"Drum":"M18 38 H90 V82 Q54 104 18 82 Z M18 38 L54 12 L90 38 M54 12 V82",
"Piano":"M14 20 H94 V88 H14 Z M30 20 V60 H42 V20 M58 20 V60 H70 V20 M30 60 H42 M58 60 H70",
"Mic2":"M40 12 A14 14 0 1 0 68 12 V54 A14 14 0 1 0 40 54 Z M24 46 V54 A30 30 0 0 0 84 54 V46 M54 84 V100 M38 100 H70",
"Camera":"M12 32 H34 L42 20 H66 L74 32 H96 V88 H12 Z M54 42 A16 16 0 1 0 54 74 A16 16 0 1 0 54 42",
"Palette":"M54 10 C28 10 10 28 10 52 C10 78 32 96 58 96 H68 C78 96 82 82 74 74 C66 66 72 58 84 58 C100 58 100 40 90 28 C82 16 68 10 54 10 Z M34 38 H35 M52 28 H53 M70 40 H71",
"Code2":"M38 28 L12 54 L38 80 M70 28 L96 54 L70 80 M62 18 L46 90",
"Puzzle":"M18 18 H44 C40 36 68 36 64 18 H90 V44 C72 40 72 68 90 64 V90 H64 C68 72 40 72 44 90 H18 V64 C36 68 36 40 18 44 Z",
"PartyPopper":"M18 78 L82 14 L96 96 Z M30 20 L18 8 M54 10 V2 M90 28 L102 20 M92 56 H106",
"Snowflake":"M54 8 V100 M14 30 L94 78 M14 78 L94 30 M54 8 L42 22 M54 8 L66 22 M54 100 L42 86 M54 100 L66 86",
"Infinity":"M54 54 C34 22 8 34 12 56 C16 82 40 78 54 54 C68 30 92 26 98 50 C104 76 76 88 54 54 Z",
"Diamond":"M12 34 L30 12 H78 L96 34 L54 96 Z M12 34 H96 M30 12 L42 34 L54 96 L66 34 L78 12",
"Swords":"M18 12 L88 82 M12 18 L82 88 M72 12 L12 72 M88 18 L18 88 M8 8 L30 12 L12 30 Z M78 78 L100 82 L82 100 Z"
}
ET.register_namespace("android", "http://schemas.android.com/apk/res/android")
A = "{http://schemas.android.com/apk/res/android}"
manifest = Path("android/app/src/main/AndroidManifest.xml")
tree = ET.parse(manifest)
root = tree.getroot()
app = root.find("application")
if app is None:
    raise SystemExit("Android application node missing")
for alias in list(app.findall("activity-alias")):
    if (alias.get(A+"name") or "").endswith(tuple(["Launcher"+x[0].replace("-","").title() for x in ICONS])) or (alias.get(A+"name") or "").split(".")[-1].startswith("Launcher"):
        app.remove(alias)
for activity in app.findall("activity"):
    for filt in list(activity.findall("intent-filter")):
        actions = [x.get(A+"name") for x in filt.findall("action")]
        cats = [x.get(A+"name") for x in filt.findall("category")]
        if "android.intent.action.MAIN" in actions and "android.intent.category.LAUNCHER" in cats:
            activity.remove(filt)
drawable = Path("android/app/src/main/res/drawable")
drawable.mkdir(parents=True, exist_ok=True)
for old in drawable.glob("fs_launcher_*.xml"):
    old.unlink()
for idx, (icon_id, glyph) in enumerate(ICONS):
    color = PALETTES[idx % len(PALETTES)]
    resname = "fs_launcher_" + icon_id.replace("-", "_")
    path = GLYPHS.get(glyph, GLYPHS["Sparkles"])
    # Square artwork: full-bleed color, subtle geometric corner accents, and a bold central glyph.
    xml = f'''<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="{color}" android:pathData="M0,0h108v108h-108z"/>
    <path android:fillColor="#22FFFFFF" android:pathData="M0,0h108v9h-108z M0,99h108v9h-108z"/>
    <path android:fillColor="#22FFFFFF" android:pathData="M0,0 L30,0 L0,30 Z M108,108 L78,108 L108,78 Z"/>
    <path android:fillColor="#FFFFFFFF" android:strokeColor="#FFFFFFFF" android:strokeWidth="1" android:strokeLineJoin="round" android:pathData="{path}"/>
    </vector>'''
    (drawable / (resname + ".xml")).write_text(xml)
# Android component alias class names must match the Java plugin's mapping.
def pascal(s):
    return "".join(part[:1].upper()+part[1:] for part in re.split(r"[^A-Za-z0-9]+", s) if part)
for idx, (icon_id, glyph) in enumerate(ICONS):
    alias = "Launcher" + pascal(icon_id)
    resname = "fs_launcher_" + icon_id.replace("-", "_")
    el = ET.Element("activity-alias", {
        A+"name": "."+alias,
        A+"targetActivity": ".MainActivity",
        A+"icon": "@mipmap/"+resname,
        A+"label": "FunkShelf",
        A+"exported": "true",
        A+"enabled": "true" if idx == 0 else "false"
    })
    filt = ET.SubElement(el, "intent-filter")
    ET.SubElement(filt, "action", {A+"name":"android.intent.action.MAIN"})
    ET.SubElement(filt, "category", {A+"name":"android.intent.category.LAUNCHER"})
    app.append(el)
ET.indent(tree, space="    ")
tree.write(manifest, encoding="utf-8", xml_declaration=True)

# Add a Capacitor native bridge that swaps launcher aliases without reinstalling the app.
java_dir = Path("android/app/src/main/java") / Path(*APP_ID.split("."))
java_dir.mkdir(parents=True, exist_ok=True)
ids_java = ",\n".join('        "'+x[0]+'"' for x in ICONS)
plugin = f'''package {APP_ID};

import android.content.ComponentName;
import android.content.pm.PackageManager;
import android.os.Build;
import java.util.ArrayList;
import java.util.List;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

@CapacitorPlugin(name = "LauncherIcon")
public class LauncherIconPlugin extends Plugin {{
    private static final Set<String> ICONS = new HashSet<>(Arrays.asList(
{ids_java}
    ));

    private String componentSuffix(String id) {{
        StringBuilder out = new StringBuilder();
        for (String part : id.split("[^A-Za-z0-9]+")) {{
            if (!part.isEmpty()) out.append(Character.toUpperCase(part.charAt(0))).append(part.substring(1));
        }}
        return out.toString();
    }}

    @PluginMethod
    public void setIcon(PluginCall call) {{
        String iconId = call.getString("iconId");
        if (iconId == null || !ICONS.contains(iconId)) {{
            call.reject("Unknown launcher icon");
            return;
        }}
        PackageManager pm = getContext().getPackageManager();
        String pkg = getContext().getPackageName();
        try {{
            String selected = pkg + ".Launcher" + componentSuffix(iconId);
            // Avoid re-toggling Android launcher aliases when this icon is already active.
            // Repeated package-component changes can make some launchers refresh or animate the icon.
            if (pm.getComponentEnabledSetting(new ComponentName(pkg, selected))
                    == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {{
                JSObject result = new JSObject();
                result.put("iconId", iconId);
                call.resolve(result);
                return;
            }}
            if (Build.VERSION.SDK_INT >= 33) {{
                List<PackageManager.ComponentEnabledSetting> changes = new ArrayList<>();
                for (String id : ICONS) {{
                    String cls = pkg + ".Launcher" + componentSuffix(id);
                    int state = id.equals(iconId)
                        ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                        : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
                    changes.add(new PackageManager.ComponentEnabledSetting(
                        new ComponentName(pkg, cls), state, PackageManager.DONT_KILL_APP));
                }}
                pm.setComponentEnabledSettings(changes);
            }} else {{
                // Older Android versions: disable other aliases first, then enable the chosen one.
                for (String id : ICONS) {{
                    if (id.equals(iconId)) continue;
                    String cls = pkg + ".Launcher" + componentSuffix(id);
                    pm.setComponentEnabledSetting(new ComponentName(pkg, cls),
                        PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
                }}
                pm.setComponentEnabledSetting(new ComponentName(pkg, selected),
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            }}
            JSObject result = new JSObject();
            result.put("iconId", iconId);
            call.resolve(result);
        }} catch (Exception e) {{
            call.reject("Could not change launcher icon: " + e.getMessage(), e);
        }}
    }}
}}
'''
(java_dir / "LauncherIconPlugin.java").write_text(plugin)
# Register the native plugin on the generated Capacitor MainActivity.
main = java_dir / "MainActivity.java"
if not main.exists():
    candidates = list(Path("android/app/src/main/java").rglob("MainActivity.java"))
    if not candidates:
        raise SystemExit("Capacitor MainActivity.java not found")
    main = candidates[0]
pkg = re.search(r"package\s+([\w.]+);", main.read_text()).group(1)
main.write_text(f'''package {pkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
        registerPlugin(LauncherIconPlugin.class);
        registerPlugin(ApkInstallerPlugin.class);
        super.onCreate(savedInstanceState);
    }}
}}
''')
print(f"Configured {len(ICONS)} new square character launcher icons and native icon switcher.")


# Original Friday-night rhythm-battle character artwork. Each six-icon set has a distinct character.
# Artwork is original fan-style illustration, not copied game assets.
ART_ACCENTS = ["#38E8FF", "#F9A8D4", "#FDE047", "#FDA4AF", "#94A3B8", "#C4B5FD", "#E5E7EB", "#67E8F9", "#DCEBFF", "#60A5FA", "#FB7185", "#4ADE80", "#F87171", "#A78BFA", "#22D3EE", "#FBBF24"]
SKIN = "#F6C7A8"
CHARACTERS = [
    # blue-haired microphone singer
    ("M18 44 L10 17 L32 29 L39 6 L54 27 L70 7 L74 29 L98 17 L88 52 L72 44 L56 52 L42 43 L28 51Z", "#F6C7A8", "M30 78 Q54 62 78 78 L91 108 H17Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # pink-haired stage singer with a bow
    ("M18 44 Q7 17 30 22 L25 8 L48 27 L58 5 L68 29 L94 22 L88 53 L73 45 L56 52 L42 43 L28 51Z", "#F8BBD0", "M28 78 Q54 62 80 78 L94 108 H14Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # green-capped street rapper
    ("M20 34 L22 13 H80 L84 35 L100 40 L98 48 H13 L7 42Z", "#F3C7A5", "M28 78 Q54 63 80 78 L94 108 H14Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # fiery red-haired rival
    ("M18 46 L6 29 L30 31 L22 6 L48 28 L58 3 L67 30 L98 15 L88 54 L72 45 L56 52 L42 43 L28 51Z", "#EAB38E", "M28 78 Q54 63 80 78 L94 108 H14Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # helmeted stage fighter
    ("M17 48 Q12 9 54 8 Q96 9 91 48 L82 35 H26Z", "#E9BFA6", "M25 78 Q54 62 83 78 L96 108 H12Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # purple horned monster singer
    ("M19 43 L8 9 L36 25 L54 4 L72 25 L100 9 L88 54 L72 44 L56 52 L42 43 L28 51Z", "#C99AE8", "M25 78 Q54 62 83 78 L96 108 H12Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # spooky skull performer
    ("M18 42 L14 12 L38 26 L54 5 L70 26 L94 12 L90 48Z", "#E8EAF2", "M25 78 Q54 62 83 78 L96 108 H12Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # cyber robot DJ
    ("M20 24 L30 8 H78 L88 24 V48 H20Z", "#C9E7F5", "M24 78 Q54 62 84 78 L98 108 H10Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    # additional original rhythm-battle performers
    ("M16 45 L5 20 L30 30 L26 5 L51 27 L72 4 L75 31 L101 18 L88 55 L70 44 L54 53 L40 43 L25 53Z", "#E9B99B", "M25 78 Q54 62 83 78 L96 108 H12Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M18 42 L8 10 L36 27 L54 3 L72 27 L100 10 L88 54 L72 45 L56 52 L42 43 L28 51Z", "#F1C7A8", "M26 78 Q54 62 82 78 L95 108 H13Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M15 45 L22 9 L43 27 L58 5 L69 28 L94 14 L88 55 L70 44 L54 53 L40 43 L25 53Z", "#D9A47E", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M17 48 L7 18 L34 29 L42 4 L58 27 L81 7 L77 32 L100 24 L89 56 L70 45 L54 53 L40 43 L26 53Z", "#F3C7A5", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M16 43 L12 11 L36 27 L54 2 L72 27 L96 11 L90 54 L72 45 L56 53 L42 43 L27 52Z", "#C99576", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M17 42 L4 22 L31 29 L29 5 L53 27 L77 5 L74 30 L102 18 L89 55 L71 45 L55 53 L40 43 L27 52Z", "#EBC1A5", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M18 46 L12 14 L35 28 L54 6 L73 28 L96 14 L89 56 L72 45 L56 53 L42 43 L27 52Z", "#B98062", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z"),
    ("M17 44 L8 16 L32 29 L42 4 L57 27 L77 8 L76 31 L100 18 L89 56 L71 45 L55 53 L40 43 L26 52Z", "#E9C3A7", "M24 78 Q54 62 84 78 L97 108 H11Z", "M80 72 L91 59", "M84 50 Q84 43 91 44 Q98 46 95 54 L89 60Z")
]
for folder in [Path("public/launcher-icons"), Path("dist/launcher-icons"), Path("android/app/src/main/assets/public/launcher-icons")]:
    if folder.exists():
        for old in folder.glob("*.svg"):
            old.unlink()
for idx, (icon_id, glyph) in enumerate(ICONS):
    bg = PALETTES[idx % len(PALETTES)]
    accent = ART_ACCENTS[idx % len(ART_ACCENTS)]
    hair, skin, shirt, arm, mic = CHARACTERS[idx % len(CHARACTERS)]
    kind = idx % len(CHARACTERS)
    eyes = "#111827" if kind != 6 else "#8B5CF6"
    extra = ""
    if kind == 1:
        extra = '<path d="M27 28 L12 17 L31 12 L39 26Z" fill="#FDE047" stroke="#171126" stroke-width="2"/>'
    elif kind == 2:
        extra = '<path d="M18 28 H84 Q92 30 99 39 H14Z" fill="#22C55E" stroke="#171126" stroke-width="2"/>'
    elif kind == 4:
        extra = '<path d="M25 34 H83 L78 43 H30Z" fill="#334155"/><path d="M35 24 H73" stroke="#FDE047" stroke-width="4"/>'
    elif kind == 5:
        extra = '<path d="M31 28 L22 7 L43 22 M67 22 L88 7 L77 30" fill="#A78BFA" stroke="#171126" stroke-width="2.5"/>'
    elif kind == 6:
        extra = '<path d="M40 62 L48 67 L54 62 L60 67 L68 62" fill="none" stroke="#171126" stroke-width="2"/>'
    elif kind == 7:
        extra = '<rect x="35" y="42" width="38" height="20" rx="5" fill="#17213B"/><path d="M42 51 H48 M60 51 H66" stroke="#38E8FF" stroke-width="3"/>'
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{bg}"/><stop offset="1" stop-color="#10091F"/></linearGradient><radialGradient id="r"><stop stop-color="{accent}" stop-opacity=".95"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient></defs>
<rect width="108" height="108" rx="17" fill="url(#g)"/><circle cx="84" cy="20" r="48" fill="url(#r)"/>
<path d="M0 84 L108 53 V108 H0Z" fill="#080713" opacity=".48"/>
<path d="M9 72 H21 M15 66 V78 M88 24 H100 M94 18 V30" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
<path d="M20 55 Q17 24 43 19 Q70 11 86 36 L84 72 L23 73Z" fill="#151126" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
<path d="{hair}" fill="{accent}" stroke="#171126" stroke-width="2" stroke-linejoin="round"/>
{extra}
<ellipse cx="54" cy="53" rx="20" ry="24" fill="{skin}" stroke="#171126" stroke-width="2.5"/>
<path d="M35 47 Q42 40 49 47 L47 53 H36Z M59 47 Q67 40 74 47 L72 53 H61Z" fill="{eyes}"/>
<circle cx="43" cy="49" r="2" fill="#fff"/><circle cx="66" cy="49" r="2" fill="#fff"/>
<path d="M48 66 Q55 71 62 65" fill="none" stroke="#8B294A" stroke-width="2.4" stroke-linecap="round"/>
<path d="{shirt}" fill="{accent}" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
<path d="{arm}" stroke="{skin}" stroke-width="7" stroke-linecap="round"/>
<rect x="84" y="51" width="7" height="19" rx="3.5" transform="rotate(38 87 60)" fill="#D7E2F5" stroke="#171126" stroke-width="1.8"/>
<path d="{mic}" fill="#D7E2F5" stroke="#171126" stroke-width="1.8"/>
<path d="M17 92 L24 85 L31 92 M77 92 L84 85 L91 92" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
<text x="54" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="900" letter-spacing="1.3" fill="#fff" stroke="#171126" stroke-width=".8" paint-order="stroke">FS</text>
</svg>'''
    if icon_id == "fs-glass":
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".96"/><stop offset=".48" stop-color="#B8DFFF" stop-opacity=".5"/><stop offset="1" stop-color="#3676B6" stop-opacity=".82"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs><rect width="108" height="108" rx="23" fill="#10182C"/><rect x="7" y="7" width="94" height="94" rx="21" fill="url(#g)" stroke="#FFFFFF" stroke-width="2.5" stroke-opacity=".95"/><path d="M12 44 Q18 12 49 12 H80 Q97 14 97 31 V40 Q62 27 12 57Z" fill="url(#s)"/><path d="M18 76 Q54 94 90 72" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-opacity=".65"/><text x="54" y="66" text-anchor="middle" font-family="Arial,sans-serif" font-size="35" font-weight="900" letter-spacing="-3" fill="#FFFFFF" stroke="#315C89" stroke-width="1.5" paint-order="stroke">FS</text><path d="M18 18h10 M18 18v10 M90 80v10 M80 90h10" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>"""
    if idx >= 16:
        glyph_path = GLYPHS.get(glyph, GLYPHS["Sparkles"])
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{bg}"/><stop offset="1" stop-color="#10091F"/></linearGradient><radialGradient id="r"><stop stop-color="{accent}" stop-opacity=".8"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient></defs>
<rect width="108" height="108" rx="18" fill="url(#g)"/><circle cx="84" cy="20" r="48" fill="url(#r)"/>
<path d="M0 84 L108 53 V108 H0Z" fill="#080713" opacity=".45"/>
<path d="M15 15 H93 V93 H15Z" fill="none" stroke="#FFFFFF" stroke-opacity=".18" stroke-width="2"/>
<path d="{glyph_path}" transform="translate(4 4) scale(.92)" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
<text x="54" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="900" letter-spacing="1.3" fill="#fff" stroke="#171126" stroke-width=".8" paint-order="stroke">FS</text>
</svg>'''
    public_icon = Path("public/launcher-icons") / (icon_id + ".svg")
    public_icon.parent.mkdir(parents=True, exist_ok=True)
    public_icon.write_text(svg)
    dist_icon = Path("dist/launcher-icons") / (icon_id + ".svg")
    dist_icon.parent.mkdir(parents=True, exist_ok=True)
    dist_icon.write_text(svg)
    native_web_icon = Path("android/app/src/main/assets/public/launcher-icons") / (icon_id + ".svg")
    native_web_icon.parent.mkdir(parents=True, exist_ok=True)
    native_web_icon.write_text(svg)
    # Android's native launcher resource mirrors the same character silhouette.
    vector = f'''<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
<path android:fillColor="{bg}" android:pathData="M0,0h108v108h-108z"/>
<path android:fillColor="#48080913" android:pathData="M0,84 L108,53 V108 H0Z"/>
<path android:fillColor="{accent}" android:pathData="{hair}"/>
<path android:fillColor="{skin}" android:pathData="M34,53 C34,22 74,22 74,53 L71,67 C67,83 41,83 37,67Z"/>
<path android:fillColor="{eyes}" android:pathData="M36,47 L49,47 L47,53 H36Z M59,47 L72,47 L72,53 H61Z"/>
<path android:fillColor="#FFFFFF" android:pathData="M41,48h4v4h-4z M64,48h4v4h-4z"/>
<path android:fillColor="#8B294A" android:pathData="M48,66 Q55,71 62,65 L60,70 Q54,74 49,70Z"/>
<path android:fillColor="{accent}" android:pathData="{shirt}"/>
<path android:fillColor="#D7E2F5" android:pathData="M84,51h7v19h-7z M84,45h12v10h-12z"/>
<path android:fillColor="#FFFFFFFF" android:pathData="M34,92h12v3h-8v2h7v3h-7v3h-4z"/>
<path android:fillColor="#FFFFFFFF" android:pathData="M76,92c-8,0 -10,7 -3,9l5,1c3,1 2,3 -1,3h-9v3h10c8,0 10,-7 2,-9l-5,-1c-3,-1 -2,-3 1,-3h8v-3z"/>
</vector>'''
    if idx >= 16:
        glyph_path = GLYPHS.get(glyph, GLYPHS["Sparkles"])
        vector = f'''<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
<path android:fillColor="{bg}" android:pathData="M0,0h108v108h-108z"/>
<path android:fillColor="#48080913" android:pathData="M0,84 L108,53 V108 H0Z"/>
<path android:fillColor="#FFFFFFFF" android:pathData="{glyph_path}"/>
</vector>'''
    if icon_id == "fs-glass":
        vector = """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#10182C" android:pathData="M0,0h108v108h-108z"/><path android:fillColor="#B8DFFF" android:fillAlpha="0.75" android:pathData="M7,7h94v94h-94z"/><path android:fillColor="#FFFFFF" android:fillAlpha="0.5" android:pathData="M10,10h88v28h-88z"/><path android:fillColor="#FFFFFF" android:pathData="M28,42h11v4h-7v4h6v4h-6v5h-4z M57,42h23v4h-9v19h-5v-19h-9z"/><path android:fillColor="#FFFFFF" android:fillAlpha="0.8" android:pathData="M17,76 Q54,93 91,74 L91,79 Q54,98 17,81z"/></vector>"""
    (drawable / ("fs_launcher_" + icon_id.replace("-", "_") + ".xml")).write_text(vector)


# Replace placeholder/vector artwork with the exact 48 square PNG designs supplied in the icon archive.
import shutil
source_dir = Path("assets/launcher-icon-source")
if not source_dir.is_dir():
    raise SystemExit("Missing assets/launcher-icon-source. Extract FunkShelf-48-launcher-icons.zip before running this script.")
icon_ids = ["fs-boyfriend","fs-girlfriend","fs-green-cap","fs-red-rival","fs-helmet","fs-purple-beast","fs-skeleton","fs-cyber-dj","fs-glass","fs-neon-boyfriend","fs-pink-star","fs-green-rhythm","fs-red-beat","fs-shadow-rap","fs-cosmic-dj","fs-gold-mic","fs-atom","fs-aurora","fs-award","fs-bird","fs-book","fs-bot","fs-camera","fs-cat","fs-code","fs-crown","fs-diamond","fs-disc","fs-drum","fs-flame","fs-gamepad","fs-gem","fs-heart","fs-headphones","fs-infinity","fs-medal","fs-mic","fs-monitor","fs-moonstar","fs-music","fs-nebula","fs-orbit","fs-palette","fs-party","fs-paw","fs-piano","fs-pulse","fs-puzzle"]
if len(icon_ids) != len(ICONS):
    raise SystemExit("Launcher icon mapping count does not match the native icon catalog.")
public_png = Path("public/launcher-icons")
dist_png = Path("dist/launcher-icons")
native_png = Path("android/app/src/main/assets/public/launcher-icons")
drawable_nodpi = Path("android/app/src/main/res/drawable-nodpi")
for folder in (public_png, dist_png, native_png, drawable_nodpi):
    folder.mkdir(parents=True, exist_ok=True)
for number, icon_id in enumerate(icon_ids, start=1):
    source = source_dir / f"fs_launcher_{number:02d}.png"
    if not source.is_file():
        raise SystemExit(f"Missing supplied launcher image: {source}")
    resource = "fs_launcher_" + icon_id.replace("-", "_")
    shutil.copy2(source, public_png / f"{icon_id}.png")
    shutil.copy2(source, dist_png / f"{icon_id}.png")
    shutil.copy2(source, native_png / f"{icon_id}.png")
    shutil.copy2(source, drawable_nodpi / f"{resource}.png")
    (drawable / f"{resource}.xml").unlink(missing_ok=True)

# Supply legacy and adaptive resources for Android launchers, including OEM launchers.
mipmap_nodpi = Path("android/app/src/main/res/mipmap-nodpi")
mipmap_adaptive = Path("android/app/src/main/res/mipmap-anydpi-v26")
mipmap_nodpi.mkdir(parents=True, exist_ok=True)
mipmap_adaptive.mkdir(parents=True, exist_ok=True)
for number, icon_id in enumerate(icon_ids, start=1):
    resource = "fs_launcher_" + icon_id.replace("-", "_")
    image = source_dir / f"fs_launcher_{number:02d}.png"
    shutil.copy2(image, mipmap_nodpi / f"{resource}.png")
    # Keep adaptive foreground artwork inside Android's central safe area.
    safe_foreground = drawable / f"{resource}_foreground.xml"
    safe_foreground.write_text(
        '<inset xmlns:android="http://schemas.android.com/apk/res/android" '
        f'android:drawable="@drawable/{resource}" '
        'android:insetLeft="20dp" android:insetTop="20dp" '
        'android:insetRight="20dp" android:insetBottom="20dp"/>',
        encoding="utf-8"
    )
    adaptive = (
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">'
        '<background android:drawable="@color/fs_launcher_background"/>'
        f'<foreground android:drawable="@drawable/{resource}_foreground"/>'
        '</adaptive-icon>'
    )
    (mipmap_adaptive / f"{resource}.xml").write_text(adaptive, encoding="utf-8")
print("Installed all 48 supplied FunkShelf launcher PNG designs and adaptive icon resources.")


# Brand the actual Android install icon (not just the in-app icon shop previews).
from pathlib import Path
res = Path("android/app/src/main/res")
brand = res / "drawable" / "fs_launcher_brand.xml"
brand.parent.mkdir(parents=True, exist_ok=True)
brand.write_text("""<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
<group android:scaleX="0.70" android:scaleY="0.70" android:pivotX="54" android:pivotY="54">
<path android:fillColor="#FFD52A" android:pathData="M16,39 L23,17 L39,31 L54,7 L69,31 L85,17 L92,39 L85,45 L23,45 Z"/>
<path android:fillColor="#FFF18A" android:pathData="M23,36 L27,23 L40,36 L54,13 L68,36 L81,23 L85,36 Z"/>
<path android:fillColor="#F000FF" android:pathData="M19,55 L19,49 L49,49 L49,59 L31,59 L31,67 L46,67 L46,77 L31,77 L31,91 L19,91 Z"/>
<path android:fillColor="#FFFFFF" android:pathData="M88,51 L88,60 L69,60 Q65,60 65,63 Q65,66 71,67 L80,70 Q91,73 91,82 Q91,91 78,91 L58,91 L58,82 L78,82 Q81,82 81,80 Q81,78 76,77 L66,74 Q54,70 54,62 Q54,51 69,51 Z"/>
</group>
</vector>
""", encoding="utf-8")
colors = res / "values" / "fs_launcher_colors.xml"
colors.parent.mkdir(parents=True, exist_ok=True)
colors.write_text('<resources><color name="fs_launcher_background">#090014</color></resources>', encoding="utf-8")
legacy = res / "mipmap-anydpi"
legacy.mkdir(parents=True, exist_ok=True)
legacy_xml = """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="48dp" android:height="48dp" android:viewportWidth="108" android:viewportHeight="108">
<path android:fillColor="#090014" android:pathData="M0,0h108v108h-108z"/>
<path android:fillColor="#8B00FF" android:pathData="M5,5h98v98h-98z"/>
<path android:fillColor="#090014" android:pathData="M12,12h84v84h-84z"/>
<group android:scaleX="0.70" android:scaleY="0.70" android:pivotX="54" android:pivotY="54">
<path android:fillColor="#FFD52A" android:pathData="M16,39 L23,17 L39,31 L54,7 L69,31 L85,17 L92,39 L85,45 L23,45 Z"/>
<path android:fillColor="#F000FF" android:pathData="M19,55 L19,49 L49,49 L49,59 L31,59 L31,67 L46,67 L46,77 L31,77 L31,91 L19,91 Z"/>
<path android:fillColor="#FFFFFF" android:pathData="M88,51 L88,60 L69,60 Q65,60 65,63 Q65,66 71,67 L80,70 Q91,73 91,82 Q91,91 78,91 L58,91 L58,82 L78,82 Q81,82 81,80 Q81,78 76,77 L66,74 Q54,70 54,62 Q54,51 69,51 Z"/>
</group>
</vector>
"""
for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
    (legacy / name).write_text(legacy_xml, encoding="utf-8")
adaptive = res / "mipmap-anydpi-v26"
adaptive.mkdir(parents=True, exist_ok=True)
adaptive_xml = """<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/fs_launcher_background"/><foreground android:drawable="@drawable/fs_launcher_brand"/></adaptive-icon>"""
for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
    (adaptive / name).write_text(adaptive_xml, encoding="utf-8")
print("Installed branded FS/crown app icon for Android installs.")
