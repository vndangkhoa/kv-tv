#!/usr/bin/env python3
"""
Patch an official unmodified XBMC Foundation Kodi Android APK into a zero-setup
KV-TV Pre-Configured APK:
  - Auto-enables plugin.video.kvnetflix in assets/system/addon-manifest.xml
  - Bundles addons/plugin.video.kvnetflix under assets/addons/plugin.video.kvnetflix/
  - Applies Netflix Obsidian Red (#E50914) color palette to skin.estuary
  - Injects live KV-Netflix 4K Poster Home Screen widgets & top menu items into
    skin.estuary/xml/Home.xml (focused by default on first boot)
  - Adds assets/system/advancedsettings.xml for smooth 64 MB HLS buffer tuning
  - Preserves original ZIP compression types (e.g. uncompressed resources.arsc)
    and strips old META-INF signatures ready for zipalign + apksigner.
"""

import os
import sys
import xml.etree.ElementTree as ET
import zipfile


NETFLIX_COLORS_XML = """<?xml version="1.0" encoding="UTF-8"?>
<colors>
\t<color name="primary_background">FF0B0D12</color>
\t<color name="secondary_background">44E50914</color>
\t<color name="dialog_tint">FF14161D</color>
\t<color name="background">FF000000</color>
\t<color name="bg_image">FF181818</color>
\t<color name="bg_overlay">55000000</color>
\t<color name="black">FF000000</color>
\t<color name="white">FFF5F5F5</color>
\t<color name="grey">FFA8A8B3</color>
\t<color name="blue">FFE50914</color>
\t<color name="red">FFE50914</color>
\t<color name="button_focus">FFE50914</color>
\t<color name="button_alt_focus">99E50914</color>
\t<color name="text_shadow">33000000</color>
\t<color name="border_alpha">60FFFFFF</color>
\t<color name="disabled">40FFFFFF</color>
\t<color name="selected">FFE50914</color>
\t<color name="invalid">FFFF2E2E</color>
</colors>
"""

ADVANCED_SETTINGS_XML = """<advancedsettings>
  <cache>
    <buffermode>1</buffermode>
    <memorysize>67108864</memorysize>
    <readfactor>4</readfactor>
  </cache>
</advancedsettings>
"""

KVNETFLIX_WIDGET_GROUP = """\t\t\t\t<control type="group" id="4500">
\t\t\t\t\t<visible>String.IsEqual(Container(9000).ListItem.Property(id),kvnetflix)</visible>
\t\t\t\t\t<include content="Visible_Right_Delayed">
\t\t\t\t\t\t<param name="id" value="kvnetflix"/>
\t\t\t\t\t</include>
\t\t\t\t\t<control type="grouplist" id="4501">
\t\t\t\t\t\t<include>WidgetGroupListCommon</include>
\t\t\t\t\t\t<pagecontrol>4510</pagecontrol>
\t\t\t\t\t\t<include content="WidgetListPoster">
\t\t\t\t\t\t\t<param name="content_path" value="plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases"/>
\t\t\t\t\t\t\t<param name="widget_header" value="KV-Netflix · Phim Mới (New Releases)"/>
\t\t\t\t\t\t\t<param name="widget_target" value="videos"/>
\t\t\t\t\t\t\t<param name="list_id" value="4511"/>
\t\t\t\t\t\t</include>
\t\t\t\t\t\t<include content="WidgetListPoster">
\t\t\t\t\t\t\t<param name="content_path" value="plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies"/>
\t\t\t\t\t\t\t<param name="widget_header" value="KV-Netflix · Phim Lẻ 4K (Top Movies)"/>
\t\t\t\t\t\t\t<param name="widget_target" value="videos"/>
\t\t\t\t\t\t\t<param name="list_id" value="4512"/>
\t\t\t\t\t\t</include>
\t\t\t\t\t\t<include content="WidgetListPoster">
\t\t\t\t\t\t\t<param name="content_path" value="plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series"/>
\t\t\t\t\t\t\t<param name="widget_header" value="KV-Netflix · Phim Bộ (Featured Series)"/>
\t\t\t\t\t\t\t<param name="widget_target" value="videos"/>
\t\t\t\t\t\t\t<param name="list_id" value="4513"/>
\t\t\t\t\t\t</include>
\t\t\t\t\t\t<include content="WidgetListSquare">
\t\t\t\t\t\t\t<param name="content_path" value="plugin://plugin.video.kvnetflix/?action=genres"/>
\t\t\t\t\t\t\t<param name="widget_header" value="KV-Netflix · Thể Loại (Genres)"/>
\t\t\t\t\t\t\t<param name="widget_target" value="videos"/>
\t\t\t\t\t\t\t<param name="list_id" value="4514"/>
\t\t\t\t\t\t</include>
\t\t\t\t\t</control>
\t\t\t\t\t<include content="ImageWidget" condition="Skin.HasSetting(show_pro_mode) + !ControlGroup(4501).HasFocus">
\t\t\t\t\t\t<param name="text_label" value="KV-Netflix 4K"/>
\t\t\t\t\t</include>
\t\t\t\t</control>
"""

KVNETFLIX_MENU_ITEMS = """\t\t\t\t\t\t<item>
\t\t\t\t\t\t\t<label>KV-Netflix</label>
\t\t\t\t\t\t\t<onclick>ActivateWindow(Videos,plugin://plugin.video.kvnetflix/,return)</onclick>
\t\t\t\t\t\t\t<property name="menu_id">$NUMBER[4500]</property>
\t\t\t\t\t\t\t<thumb>icons/sidemenu/movies.png</thumb>
\t\t\t\t\t\t\t<property name="id">kvnetflix</property>
\t\t\t\t\t\t</item>
\t\t\t\t\t\t<item>
\t\t\t\t\t\t\t<label>Tìm Phim (KV-Netflix)</label>
\t\t\t\t\t\t\t<onclick>ActivateWindow(Videos,plugin://plugin.video.kvnetflix/?action=search_prompt,return)</onclick>
\t\t\t\t\t\t\t<property name="menu_id">$NUMBER[4500]</property>
\t\t\t\t\t\t\t<thumb>icons/sidemenu/search.png</thumb>
\t\t\t\t\t\t\t<property name="id">kvnetflix</property>
\t\t\t\t\t\t</item>
"""


def is_old_signature_entry(name: str) -> bool:
    if not name.startswith("META-INF/"):
        return False
    base = name[len("META-INF/"):]
    if "/" in base:
        return False
    upper = base.upper()
    return (
        upper == "MANIFEST.MF"
        or upper.endswith(".SF")
        or upper.endswith(".RSA")
        or upper.endswith(".DSA")
        or upper.endswith(".EC")
    )


def patch_addon_manifest(raw_xml: str) -> bytes:
    if "plugin.video.kvnetflix" not in raw_xml:
        if "</addons>" not in raw_xml:
            raise RuntimeError("addon-manifest.xml missing </addons> tag")
        raw_xml = raw_xml.replace(
            "</addons>",
            "  <addon>plugin.video.kvnetflix</addon>\n</addons>",
            1,
        )
    ET.fromstring(raw_xml)
    return raw_xml.encode("utf-8")


def patch_home_xml(raw_xml: str) -> bytes:
    if 'id="4500"' not in raw_xml:
        anchor_group = '<control type="group" id="5000">'
        if anchor_group not in raw_xml:
            raise RuntimeError("Home.xml missing <control type=\"group\" id=\"5000\">")
        raw_xml = raw_xml.replace(
            anchor_group,
            KVNETFLIX_WIDGET_GROUP.lstrip("\t") + "\n\t\t\t\t" + anchor_group,
            1,
        )

    if 'Property(id),kvnetflix' not in raw_xml or '<property name="id">kvnetflix</property>' not in raw_xml:
        menu_pos = raw_xml.find('id="9000"')
        if menu_pos == -1:
            raise RuntimeError('Home.xml missing id="9000"')
        content_tag = "<content>"
        content_pos = raw_xml.find(content_tag, menu_pos)
        if content_pos == -1:
            raise RuntimeError("Home.xml missing <content> inside container 9000")
        insert_at = content_pos + len(content_tag)
        raw_xml = raw_xml[:insert_at] + "\n" + KVNETFLIX_MENU_ITEMS + raw_xml[insert_at:]

    ET.fromstring(raw_xml)
    return raw_xml.encode("utf-8")


def main() -> int:
    if len(sys.argv) != 4:
        print(f"Usage: {sys.argv[0]} <input_stock_apk> <output_unsigned_apk> <addon_dir>", file=sys.stderr)
        return 2

    in_apk, out_apk, addon_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    if not os.path.isfile(in_apk):
        raise FileNotFoundError(in_apk)
    if not os.path.isdir(addon_dir):
        raise FileNotFoundError(addon_dir)

    ET.fromstring(NETFLIX_COLORS_XML)
    ET.fromstring(ADVANCED_SETTINGS_XML)

    seen_entries = set()
    with zipfile.ZipFile(in_apk, "r") as zin, zipfile.ZipFile(out_apk, "w") as zout:
        has_adv = False
        for info in zin.infolist():
            name = info.filename
            if is_old_signature_entry(name):
                continue
            if name.startswith("assets/addons/plugin.video.kvnetflix/"):
                continue

            data = zin.read(name)
            if name == "assets/system/addon-manifest.xml":
                data = patch_addon_manifest(data.decode("utf-8"))
            elif name == "assets/addons/skin.estuary/colors/defaults.xml":
                data = NETFLIX_COLORS_XML.encode("utf-8")
            elif name == "assets/addons/skin.estuary/xml/Home.xml":
                data = patch_home_xml(data.decode("utf-8"))
            elif name == "assets/system/advancedsettings.xml":
                data = ADVANCED_SETTINGS_XML.encode("utf-8")
                has_adv = True

            out_info = zipfile.ZipInfo(filename=name, date_time=info.date_time)
            out_info.compress_type = info.compress_type
            out_info.external_attr = info.external_attr
            zout.writestr(out_info, data, compress_type=info.compress_type)
            seen_entries.add(name)

        if not has_adv:
            zout.writestr(
                "assets/system/advancedsettings.xml",
                ADVANCED_SETTINGS_XML.encode("utf-8"),
                compress_type=zipfile.ZIP_DEFLATED,
            )

        for root, dirs, files in os.walk(addon_dir):
            dirs.sort()
            files.sort()
            for fname in files:
                full = os.path.join(root, fname)
                rel = os.path.relpath(full, addon_dir).replace("\\", "/")
                arcname = f"assets/addons/plugin.video.kvnetflix/{rel}"
                if arcname not in seen_entries:
                    with open(full, "rb") as f:
                        zout.writestr(arcname, f.read(), compress_type=zipfile.ZIP_DEFLATED)

    print(f"Patched {in_apk} -> {out_apk} ({os.path.getsize(out_apk)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
