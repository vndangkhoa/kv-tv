#!/usr/bin/env python3
"""
Download and extract the complete 25-addon closure for skin.bingie (v2.0.2, Kodi 21 Omega)
while replacing the 63.86 MB resource.images.studios.coloured pack with a ~400-byte stub
so single-ABI APKs remain slim (~95-100 MB).
"""

import gzip
import os
import shutil
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

BINGIE_REPO_BASE = "https://matke-84.github.io/repository.bingie/omega"
KODI_REPO_BASE = "https://mirrors.kodi.tv/addons/omega"

BINGIE_REPO_ADDONS = [
    "skin.bingie",
    "plugin.video.tmdb.bingie.helper",
    "script.bingie.widgets",
    "script.bingie.toolbox",
    "script.bingie.helper",
    "plugin.program.autocompletion",
    "script.module.bingie",
]

KODI_REPO_ADDONS = [
    "script.skinshortcuts",
    "script.module.requests",
    "script.module.urllib3",
    "script.module.certifi",
    "script.module.chardet",
    "script.module.idna",
    "script.module.beautifulsoup4",
    "script.module.soupsieve",
    "script.module.simplecache",
    "script.module.simpleeval",
    "script.module.simplejson",
    "script.module.addon.signals",
    "script.module.autocompletion",
    "script.module.infotagger",
    "script.module.qrcode",
    "script.module.six",
    "script.module.unidecode",
]

STUB_STUDIOS_ADDON_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<addon id="resource.images.studios.coloured" name="Studio Icons - Coloured (Slim Stub)" version="1.0.0012" provider-name="KV-TV">
  <requires>
    <import addon="kodi.resource" version="1.0.0"/>
  </requires>
  <extension point="kodi.resource.images" compile="false" type="studios" />
  <extension point="xbmc.addon.metadata">
    <summary lang="en_GB">Lightweight stub to satisfy skin.bingie without 64 MB studio icons bloat.</summary>
    <platform>all</platform>
  </extension>
</addon>
"""

BUILTIN_ADDONS = {
    "xbmc.addon",
    "xbmc.core",
    "xbmc.gui",
    "xbmc.json",
    "xbmc.metadata",
    "xbmc.python",
    "xbmc.webinterface",
    "kodi.resource",
    "script.module.pil",
    "script.module.pycryptodome",
}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "KV-TV-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def fetch_repo_versions(base_url: str) -> dict:
    try:
        raw = gzip.decompress(fetch_bytes(f"{base_url}/addons.xml.gz"))
    except Exception:
        raw = fetch_bytes(f"{base_url}/addons.xml")
    root = ET.fromstring(raw)
    versions = {}
    for addon in root.findall("addon"):
        aid = addon.attrib.get("id")
        ver = addon.attrib.get("version")
        if aid and ver:
            versions[aid] = ver
    return versions


def download_and_extract(addon_id: str, version: str, base_url: str, dest_dir: str, cache_dir: str) -> None:
    zip_name = f"{addon_id}-{version}.zip"
    zip_path = os.path.join(cache_dir, zip_name)
    url = f"{base_url}/{addon_id}/{zip_name}"
    if not os.path.isfile(zip_path) or os.path.getsize(zip_path) == 0:
        print(f"Downloading {addon_id} v{version} ...", flush=True)
        data = fetch_bytes(url)
        with open(zip_path, "wb") as f:
            f.write(data)
    else:
        print(f"Using cached {zip_name}", flush=True)

    target_addon_dir = os.path.join(dest_dir, addon_id)
    if os.path.isdir(target_addon_dir):
        shutil.rmtree(target_addon_dir)

    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(dest_dir)

    if not os.path.isfile(os.path.join(target_addon_dir, "addon.xml")):
        raise RuntimeError(f"Extracted {zip_name} did not produce {target_addon_dir}/addon.xml")


def verify_dependencies(dest_dir: str) -> None:
    bundled = {
        d for d in os.listdir(dest_dir)
        if os.path.isfile(os.path.join(dest_dir, d, "addon.xml"))
    }
    available = bundled | BUILTIN_ADDONS
    missing = []
    for aid in sorted(bundled):
        tree = ET.parse(os.path.join(dest_dir, aid, "addon.xml"))
        for imp in tree.findall("./requires/import"):
            dep = imp.attrib.get("addon")
            optional = imp.attrib.get("optional", "false").lower() == "true"
            if dep and not optional and dep not in available and not dep.startswith("kodi.binary."):
                missing.append((aid, dep))
    if missing:
        details = ", ".join(f"{a} -> {d}" for a, d in missing)
        raise RuntimeError(f"Missing required dependencies: {details}")
    print(f"Verified {len(bundled)} addons in {dest_dir}; 0 missing dependencies.", flush=True)


def main() -> int:
    if len(sys.argv) != 2:
        print(f"Usage: {sys.argv[0]} <output_addons_dir>", file=sys.stderr)
        return 2

    out_dir = os.path.abspath(sys.argv[1])
    cache_dir = os.path.join(os.path.dirname(out_dir), "bingie-zips")
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(cache_dir, exist_ok=True)

    bingie_versions = fetch_repo_versions(BINGIE_REPO_BASE)
    kodi_versions = fetch_repo_versions(KODI_REPO_BASE)

    for aid in BINGIE_REPO_ADDONS:
        ver = bingie_versions.get(aid)
        if not ver:
            raise RuntimeError(f"{aid} not found in {BINGIE_REPO_BASE}")
        download_and_extract(aid, ver, BINGIE_REPO_BASE, out_dir, cache_dir)

    for aid in KODI_REPO_ADDONS:
        ver = kodi_versions.get(aid)
        if not ver:
            raise RuntimeError(f"{aid} not found in {KODI_REPO_BASE}")
        download_and_extract(aid, ver, KODI_REPO_BASE, out_dir, cache_dir)

    stub_dir = os.path.join(out_dir, "resource.images.studios.coloured")
    if os.path.isdir(stub_dir):
        shutil.rmtree(stub_dir)
    os.makedirs(stub_dir, exist_ok=True)
    ET.fromstring(STUB_STUDIOS_ADDON_XML)
    with open(os.path.join(stub_dir, "addon.xml"), "w", encoding="utf-8") as f:
        f.write(STUB_STUDIOS_ADDON_XML)

    verify_dependencies(out_dir)
    return 0


if __name__ == "__main__":
    sys.exit(main())
