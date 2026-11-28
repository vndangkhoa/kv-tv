#!/usr/bin/env python3
"""
Patch an official unmodified XBMC Foundation Kodi Android APK into a zero-setup
KV-TV Pre-Configured APK:
  - Auto-enables plugin.video.kvnetflix (plus skin.bingie & dependencies when
    --bingie-dir is provided) in assets/system/addon-manifest.xml
  - Bundles addons/plugin.video.kvnetflix under assets/addons/plugin.video.kvnetflix/
  - When --bingie-dir is provided (Kodi 21 Omega):
      * Bundles authentic Netflix Bingie skin (skin.bingie) + 24 dependencies
      * Sets lookandfeel.skin default to skin.bingie in assets/system/settings/settings.xml
      * Skips Bingie first-run wizards (1101/1102) and disables AutoYoutubeTrailer
      * Wires Spotlight, Home, Movie Hub, TV Show Hub, New Hub, and Bingie Search to
        plugin://plugin.video.kvnetflix/
  - Applies Netflix Obsidian Red (#E50914) fallback palette & Home rows to skin.estuary
  - Adds assets/system/advancedsettings.xml for smooth 64 MB HLS buffer tuning
  - Preserves original ZIP compression types (e.g. uncompressed resources.arsc)
    and strips old META-INF signatures ready for zipalign + apksigner.
"""

import argparse
import os
import re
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

BINGIE_PATH_OVERRIDES = {
    "DefSpotlightWidgetContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases&amp;widget=1",
    "DefSpotlightMovieHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies&amp;widget=1",
    "DefSpotlightTVShowHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series&amp;widget=1",
    "DefSpotlightNewHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases&amp;widget=1",
    "DefWidgetName": "KV-Netflix · Phim Mới (New Releases)",
    "DefWidgetContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases",
    "DefWidget1Name": "KV-Netflix · Phim Lẻ 4K (Top Movies)",
    "DefWidget1Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies",
    "DefWidget2Name": "KV-Netflix · Phim Bộ (Featured Series)",
    "DefWidget2Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series",
    "DefWidget3Name": "KV-Netflix · Hành Động (Action)",
    "DefWidget3Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hanh-dong&amp;label=Action",
    "DefWidget4Name": "KV-Netflix · Hoạt Hình / Anime",
    "DefWidget4Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hoat-hinh&amp;label=Anime",
    "DefWidget5Name": "KV-Netflix · Khoa Học Viễn Tưởng (Sci-Fi)",
    "DefWidget5Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=khoa-hoc-vien-tuong&amp;label=Sci-Fi",
    "DefMovieHubName": "Phim Lẻ 4K (Top Movies)",
    "DefMovieHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies",
    "DefMovieHub1Name": "Hành Động (Action)",
    "DefMovieHub1Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hanh-dong&amp;label=Action",
    "DefMovieHub2Name": "Kinh Dị (Horror)",
    "DefMovieHub2Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=kinh-di&amp;label=Horror",
    "DefTVShowHubName": "Phim Bộ Mới (Featured Series)",
    "DefTVShowHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series",
    "DefTVShowHub1Name": "Cổ Trang",
    "DefTVShowHub1Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=co-trang&amp;label=Co+Trang",
    "DefTVShowHub2Name": "Tình Cảm (Romance)",
    "DefTVShowHub2Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=lang-man&amp;label=Romance",
    "DefNewHubName": "Phim Mới Cập Nhật",
    "DefNewHubContent": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases",
    "DefNewHub1Name": "Phim Lẻ 4K",
    "DefNewHub1Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies",
    "DefNewHub2Name": "Phim Bộ Hot",
    "DefNewHub2Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series",
    "DefNewHub3Name": "Hoạt Hình / Anime",
    "DefNewHub3Content": "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hoat-hinh&amp;label=Anime",
    "DefSomethingHubName": "KV-Netflix · Thể Loại",
    "DefSomethingHubContent": "plugin://plugin.video.kvnetflix/?action=genres",
}

TBM_HOME_WIDGET_OVERRIDES = [
    ("", "KV-Netflix · Phim Mới (New Releases)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases"),
    (".1", "KV-Netflix · Phim Lẻ 4K (Top Movies)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies"),
    (".2", "KV-Netflix · Phim Bộ (Featured Series)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series"),
    (".3", "KV-Netflix · Hành Động (Action)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hanh-dong&amp;label=Action"),
    (".4", "KV-Netflix · Hoạt Hình / Anime", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hoat-hinh&amp;label=Anime"),
    (".5", "KV-Netflix · Khoa Học Viễn Tưởng (Sci-Fi)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=khoa-hoc-vien-tuong&amp;label=Sci-Fi"),
    (".6", "KV-Netflix · Kinh Dị (Horror)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=kinh-di&amp;label=Horror"),
    (".7", "KV-Netflix · Thể Loại (Genres)", "plugin://plugin.video.kvnetflix/?action=genres"),
]

TBM_HUB_OVERRIDES = {
    "bingiehub-movies-510": ("Phim Lẻ 4K (Top Movies)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies"),
    "bingiehub-movies-520": ("Hành Động (Action)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hanh-dong&amp;label=Action"),
    "bingiehub-movies-530": ("Kinh Dị (Horror)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=kinh-di&amp;label=Horror"),
    "bingiehub-movies-540": ("Khoa Học Viễn Tưởng (Sci-Fi)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=khoa-hoc-vien-tuong&amp;label=Sci-Fi"),
    "bingiehub-tvshows-510": ("Phim Bộ Mới (Featured Series)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series"),
    "bingiehub-tvshows-520": ("Cổ Trang", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=co-trang&amp;label=Co+Trang"),
    "bingiehub-tvshows-530": ("Tình Cảm (Romance)", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=lang-man&amp;label=Romance"),
    "bingiehub-tvshows-540": ("Hoạt Hình / Anime", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=hoat-hinh&amp;label=Anime"),
    "bingiehub-new-510": ("Phim Mới Cập Nhật", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases"),
    "bingiehub-new-520": ("Phim Lẻ 4K", "plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies"),
}

TBM_SPOTLIGHT_VARIABLE = """<variable name="BingieHomeSpotlightWidgetContent">
        <!-- home -->
        <value condition="Window.IsActive(Home) + !String.IsEmpty(Skin.String(spotlighthome.path))">$INFO[Skin.String(spotlighthome.path)]</value>
        <value condition="Window.IsActive(Home)">plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases&amp;widget=1</value>
        <!-- movies hub -->
        <value condition="Window.IsActive(1111) + !String.IsEmpty(Skin.String(spotlightmovies.path))">$INFO[Skin.String(spotlightmovies.path)]</value>
        <value condition="Window.IsActive(1111)">plugin://plugin.video.kvnetflix/?action=catalog&amp;category=movies&amp;label=Top+Movies&amp;widget=1</value>
        <!-- tvshows hub -->
        <value condition="Window.IsActive(1110) + !String.IsEmpty(Skin.String(spotlighttvshows.path))">$INFO[Skin.String(spotlighttvshows.path)]</value>
        <value condition="Window.IsActive(1110)">plugin://plugin.video.kvnetflix/?action=catalog&amp;category=series&amp;label=Featured+Series&amp;widget=1</value>
        <!-- new hub -->
        <value condition="Window.IsActive(1112) + !String.IsEmpty(Skin.String(spotlightnew.path))">$INFO[Skin.String(spotlightnew.path)]</value>
        <value condition="Window.IsActive(1112)">plugin://plugin.video.kvnetflix/?action=catalog&amp;category=home&amp;label=New+Releases&amp;widget=1</value>
        <!-- my hub -->
        <value condition="Window.IsActive(1113) + !String.IsEmpty(Skin.String(spotlightmyhub.path))">$INFO[Skin.String(spotlightmyhub.path)]</value>
        <value condition="Window.IsActive(1113)"/>
        <!-- pvr hub -->
        <value condition="Window.IsActive(1116) + !String.IsEmpty(Skin.String(spotlightpvr.path))">$INFO[Skin.String(spotlightpvr.path)]</value>
        <value condition="Window.IsActive(1116)"/>
        <!-- container screens -->
        <value condition="$EXP[IsBingieListsActive]"/>
    </variable>"""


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


def patch_addon_manifest(raw_xml: str, extra_addons: list[str]) -> bytes:
    if "</addons>" not in raw_xml:
        raise RuntimeError("addon-manifest.xml missing </addons> tag")
    existing = set(re.findall(r"<addon(?:\s[^>]*)?>([^<]+)</addon>", raw_xml))
    to_add = [aid for aid in extra_addons if aid not in existing]
    if to_add:
        insert_block = "".join(f"  <addon>{aid}</addon>\n" for aid in to_add)
        raw_xml = raw_xml.replace("</addons>", insert_block + "</addons>", 1)
    ET.fromstring(raw_xml)
    return raw_xml.encode("utf-8")


def patch_settings_xml(raw_xml: str, target_skin: str) -> bytes:
    pattern = re.compile(
        r'(<setting\s+id="lookandfeel\.skin"[^>]*>.*?<default>)skin\.estuary(</default>)',
        re.S,
    )
    patched, count = pattern.subn(rf"\g<1>{target_skin}\g<2>", raw_xml, count=1)
    if count != 1:
        raise RuntimeError("settings.xml: failed to replace lookandfeel.skin default")
    ET.fromstring(patched)
    return patched.encode("utf-8")


def patch_home_xml(raw_xml: str) -> bytes:
    if 'id="4500"' not in raw_xml:
        anchor_group = '<control type="group" id="5000">'
        if anchor_group not in raw_xml:
            raise RuntimeError('Home.xml missing <control type="group" id="5000">')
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


def patch_bingie_file(rel_path: str, data: bytes) -> bytes:
    if rel_path == "skin.bingie/1080i/IncludesDefaultSkinSettings.xml":
        txt = data.decode("utf-8")
        trailer_old = 'Skin.SetString(AutoYoutubeTrailer,true)'
        if trailer_old not in txt:
            raise RuntimeError(f"{rel_path} missing {trailer_old}")
        txt = txt.replace(trailer_old, 'Skin.SetString(AutoYoutubeTrailer,false)', 1)
        marker = '<onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(HomeMenuDefaults46)</onload>'
        if marker not in txt:
            raise RuntimeError(f"{rel_path} missing HomeMenuDefaults46 marker")
        startup_skip = (
            '\t<onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(BingieFirstStartupDone)</onload>\n'
            '\t<onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(BingieSecondStartupDone)</onload>\n'
            f"\t{marker}"
        )
        txt = txt.replace(marker, startup_skip, 1)
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.bingie/1080i/Includes.xml":
        txt = data.decode("utf-8")
        pattern = re.compile(r'<expression name="IsFirstRun">.*?</expression>', re.S)
        txt, count = pattern.subn('<expression name="IsFirstRun">false</expression>', txt, count=1)
        if count != 1:
            raise RuntimeError(f"{rel_path} missing IsFirstRun expression")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.bingie/1080i/IncludesVariables.xml":
        txt = data.decode("utf-8")
        pattern = re.compile(r'<variable name="StartUpWindow">.*?</variable>', re.S)
        replacement = (
            '<variable name="StartUpWindow">\n'
            '        <value>$INFO[System.StartupWindow]</value>\n'
            '    </variable>'
        )
        txt, count = pattern.subn(replacement, txt, count=1)
        if count != 1:
            raise RuntimeError(f"{rel_path} missing StartUpWindow variable")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.bingie/1080i/IncludesPaths.xml":
        txt = data.decode("utf-8")
        for var_name, val in BINGIE_PATH_OVERRIDES.items():
            pattern = re.compile(rf'<variable name="{re.escape(var_name)}">.*?</variable>', re.S)
            repl = (
                f'<variable name="{var_name}">\n'
                f'        <value>{val}</value>\n'
                f'    </variable>'
            )
            txt, count = pattern.subn(repl, txt, count=1)
            if count != 1:
                raise RuntimeError(f"{rel_path} missing variable {var_name}")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.bingie/1080i/IncludesBingieSearch.xml":
        txt = data.decode("utf-8")
        for var_name in ("SearchTMDBAll", "SearchTMDBMovies"):
            pattern = re.compile(rf'<variable name="{var_name}">.*?</variable>', re.S)
            repl = (
                f'<variable name="{var_name}">\n'
                '        <value condition="!String.IsEmpty(Control.GetLabel(987)) + !String.IsEmpty(Skin.String(CustomSearchTerm))">'
                'plugin://plugin.video.kvnetflix/?action=search&amp;q=</value>\n'
                '    </variable>'
            )
            txt, count = pattern.subn(repl, txt, count=1)
            if count != 1:
                raise RuntimeError(f"{rel_path} missing variable {var_name}")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.bingie/shortcuts/mainmenu.DATA.xml":
        txt = data.decode("utf-8")
        home_marker = "<action>ActivateWindow(home,return)</action>\n\t</shortcut>"
        kv_shortcut = (
            "\t<!-- KV-Netflix Direct -->\n"
            "\t<shortcut>\n"
            "\t\t<label>KV-Netflix</label>\n"
            "\t\t<label2 />\n"
            "\t\t<icon>shortcuts/clapperboard.png</icon>\n"
            "\t\t<thumb />\n"
            "\t\t<action>ActivateWindow(Videos,plugin://plugin.video.kvnetflix/,return)</action>\n"
            "\t</shortcut>"
        )
        if "plugin://plugin.video.kvnetflix/" not in txt:
            if home_marker in txt:
                txt = txt.replace(home_marker, f"{home_marker}\n\n{kv_shortcut}", 1)
            else:
                txt = txt.replace("</shortcuts>", f"{kv_shortcut}\n\n</shortcuts>", 1)
        ET.fromstring(txt)
        return txt.encode("utf-8")

    return data


def patch_tbm_file(rel_path: str, data: bytes) -> bytes:
    if rel_path == "skin.titan.bingie.mod/xml/IncludesDefaultSkinSettings.xml":
        txt = data.decode("utf-8")
        trailer_old = "Skin.SetString(AutoYoutubeTrailer,true)"
        if trailer_old not in txt:
            raise RuntimeError(f"{rel_path} missing {trailer_old}")
        txt = txt.replace(trailer_old, "Skin.SetString(AutoYoutubeTrailer,false)", 1)
        marker = '<onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(HomeMenuDefaults46)</onload>'
        if marker not in txt:
            raise RuntimeError(f"{rel_path} missing HomeMenuDefaults46 marker")
        inject = (
            '        <onload condition="String.IsEmpty(Skin.String(HomeLayout))">Skin.SetString(HomeLayout,bingie)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetString(HomeLayout,bingie)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetString(HomeLayout.label,[UPPERCASE]Bingie[/UPPERCASE])</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetString(widgetstyle,poster)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetString(widgetstyle.label,Poster)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(ShowAllWidgets)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(BingieFirstStartupDone)</onload>\n'
            '        <onload condition="!Skin.HasSetting(HomeMenuDefaults46)">Skin.SetBool(BingieSecondStartupDone)</onload>\n'
            f"        {marker}"
        )
        txt = txt.replace(marker, inject, 1)
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/xml/Includes.xml":
        txt = data.decode("utf-8")
        pattern = re.compile(r'<expression name="IsFirstRun">.*?</expression>', re.S)
        txt, count = pattern.subn('<expression name="IsFirstRun">false</expression>', txt, count=1)
        if count != 1:
            raise RuntimeError(f"{rel_path} missing IsFirstRun expression")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/xml/IncludesVariables.xml":
        txt = data.decode("utf-8")
        pattern = re.compile(r'<variable name="StartUpWindow">.*?</variable>', re.S)
        replacement = (
            '<variable name="StartUpWindow">\n'
            "        <value>$INFO[System.StartupWindow]</value>\n"
            "    </variable>"
        )
        ET.fromstring(replacement)
        txt, count = pattern.subn(replacement, txt, count=1)
        if count != 1:
            raise RuntimeError(f"{rel_path} missing StartUpWindow variable")
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/xml/IncludesBingie.xml":
        txt = data.decode("utf-8")
        ET.fromstring(TBM_SPOTLIGHT_VARIABLE)
        pattern = re.compile(r'<variable name="BingieHomeSpotlightWidgetContent">.*?</variable>', re.S)
        txt, count = pattern.subn(TBM_SPOTLIGHT_VARIABLE, txt, count=1)
        if count != 1:
            raise RuntimeError(f"{rel_path} missing BingieHomeSpotlightWidgetContent variable")
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/shortcuts/overrides.xml":
        txt = data.decode("utf-8")
        for suffix, name_val, path_val in TBM_HOME_WIDGET_OVERRIDES:
            for prop, val in ((f"widgetPath{suffix}", path_val), (f"widgetName{suffix}", name_val)):
                pattern = re.compile(
                    rf'(<propertydefault\s+defaultID="10000"\s+property="{re.escape(prop)}"[^>]*>).*?(</propertydefault>)',
                    re.S,
                )
                txt, count = pattern.subn(rf"\g<1>{val}\g<2>", txt, count=1)
                if count != 1:
                    raise RuntimeError(f"{rel_path} missing propertydefault {prop}")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/xml/IncludesDefaultSkinHubs.xml":
        txt = data.decode("utf-8")
        for key, (lbl, path_val) in TBM_HUB_OVERRIDES.items():
            lbl_pat = re.compile(rf"(<onload>Skin\.SetString\({re.escape(key)}\.label,\s*).*?(\)</onload>)")
            txt, c1 = lbl_pat.subn(rf"\g<1>{lbl}\g<2>", txt, count=1)
            path_pat = re.compile(rf"(<onload>Skin\.SetString\({re.escape(key)}\.path,\s*).*?(\)</onload>)")
            txt, c2 = path_pat.subn(rf"\g<1>{path_val}\g<2>", txt, count=1)
            if c1 != 1 or c2 != 1:
                raise RuntimeError(f"{rel_path} missing hub widget {key} ({c1}, {c2})")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/xml/IncludesBingieSearch.xml":
        txt = data.decode("utf-8")
        for var_name in ("SearchTMDBMovies", "SearchTMDBShows"):
            pattern = re.compile(rf'<variable name="{var_name}">.*?</variable>', re.S)
            repl = (
                f'<variable name="{var_name}">\n'
                '        <value condition="!String.IsEmpty(Skin.String(CustomSearchTerm))">'
                "plugin://plugin.video.kvnetflix/?action=search&amp;q=$INFO[Skin.String(CustomSearchTerm)]</value>\n"
                "    </variable>"
            )
            txt, count = pattern.subn(repl, txt, count=1)
            if count != 1:
                raise RuntimeError(f"{rel_path} missing variable {var_name}")
        ET.fromstring(txt)
        return txt.encode("utf-8")

    if rel_path == "skin.titan.bingie.mod/shortcuts/mainmenu.DATA.xml":
        txt = data.decode("utf-8")
        home_marker = "<action>ActivateWindow(home,return)</action>\n\t</shortcut>"
        kv_shortcut = (
            "\t<!-- KV-Netflix Direct -->\n"
            "\t<shortcut>\n"
            "\t\t<label>KV-Netflix</label>\n"
            "\t\t<label2>KV-Netflix</label2>\n"
            "\t\t<icon>shortcuts/clapperboard.png</icon>\n"
            "\t\t<thumb />\n"
            "\t\t<action>ActivateWindow(Videos,plugin://plugin.video.kvnetflix/,return)</action>\n"
            "\t</shortcut>"
        )
        if "plugin://plugin.video.kvnetflix/" not in txt:
            if home_marker in txt:
                txt = txt.replace(home_marker, f"{home_marker}\n\n{kv_shortcut}", 1)
            else:
                txt = txt.replace("</shortcuts>", f"{kv_shortcut}\n\n</shortcuts>", 1)
        ET.fromstring(txt)
        return txt.encode("utf-8")

    return data


def main() -> int:
    parser = argparse.ArgumentParser(description="Patch Kodi Android APK with KV-Netflix and optional Bingie skin.")
    parser.add_argument("in_apk", help="Input stock Kodi APK path")
    parser.add_argument("out_apk", help="Output unsigned APK path")
    parser.add_argument("addon_dir", help="Path to plugin.video.kvnetflix directory")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--bingie-dir", default=None, help="Directory containing skin.bingie + dependency addons (Omega)")
    group.add_argument("--titan-bingie-dir", default=None, help="Directory containing skin.titan.bingie.mod + dependency addons (Matrix)")
    args = parser.parse_args()

    if not os.path.isfile(args.in_apk):
        raise FileNotFoundError(args.in_apk)
    if not os.path.isdir(args.addon_dir):
        raise FileNotFoundError(args.addon_dir)

    extra_dir = args.bingie_dir or args.titan_bingie_dir
    target_skin = "skin.bingie" if args.bingie_dir else ("skin.titan.bingie.mod" if args.titan_bingie_dir else None)
    patcher_fn = patch_bingie_file if args.bingie_dir else patch_tbm_file

    extra_addons: list[str] = []
    extra_prefixes: tuple[str, ...] = ()
    if extra_dir:
        if not os.path.isdir(extra_dir):
            raise FileNotFoundError(extra_dir)
        extra_addons = sorted(
            d for d in os.listdir(extra_dir)
            if os.path.isfile(os.path.join(extra_dir, d, "addon.xml"))
        )
        if target_skin not in extra_addons:
            raise RuntimeError(f"Directory {extra_dir} does not contain {target_skin}")
        extra_prefixes = tuple(f"assets/addons/{aid}/" for aid in extra_addons)

    manifest_addons = ["plugin.video.kvnetflix"] + [a for a in extra_addons if a != "plugin.video.kvnetflix"]

    ET.fromstring(NETFLIX_COLORS_XML)
    ET.fromstring(ADVANCED_SETTINGS_XML)

    seen_entries = set()
    with zipfile.ZipFile(args.in_apk, "r") as zin, zipfile.ZipFile(args.out_apk, "w") as zout:
        has_adv = False
        for info in zin.infolist():
            name = info.filename
            if is_old_signature_entry(name):
                continue
            if name.startswith("assets/addons/plugin.video.kvnetflix/"):
                continue
            if extra_prefixes and name.startswith(extra_prefixes):
                continue

            data = zin.read(name)
            if name == "assets/system/addon-manifest.xml":
                data = patch_addon_manifest(data.decode("utf-8"), manifest_addons)
            elif target_skin and name == "assets/system/settings/settings.xml":
                data = patch_settings_xml(data.decode("utf-8"), target_skin)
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

        for root, dirs, files in os.walk(args.addon_dir):
            dirs.sort()
            files.sort()
            for fname in files:
                full = os.path.join(root, fname)
                rel = os.path.relpath(full, args.addon_dir).replace("\\", "/")
                arcname = f"assets/addons/plugin.video.kvnetflix/{rel}"
                if arcname not in seen_entries:
                    with open(full, "rb") as f:
                        zout.writestr(arcname, f.read(), compress_type=zipfile.ZIP_DEFLATED)
                    seen_entries.add(arcname)

        if extra_dir:
            for aid in extra_addons:
                aid_dir = os.path.join(extra_dir, aid)
                for root, dirs, files in os.walk(aid_dir):
                    dirs.sort()
                    files.sort()
                    for fname in files:
                        full = os.path.join(root, fname)
                        rel_inside = os.path.relpath(full, extra_dir).replace("\\", "/")
                        arcname = f"assets/addons/{rel_inside}"
                        if arcname not in seen_entries:
                            with open(full, "rb") as f:
                                data = patcher_fn(rel_inside, f.read())
                            zout.writestr(arcname, data, compress_type=zipfile.ZIP_DEFLATED)
                            seen_entries.add(arcname)

    print(f"Patched {args.in_apk} -> {args.out_apk} ({os.path.getsize(args.out_apk)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
