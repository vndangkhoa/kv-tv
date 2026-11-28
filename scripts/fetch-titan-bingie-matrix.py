#!/usr/bin/env python3
"""
Download and extract the Kodi 19 Matrix closure for skin.titan.bingie.mod (v2.1.1)
while replacing resource.images.studios.coloured (57.8 MB) with a minimal stub
and pruning unused intro MP4s and store screenshots so Kodi 19.5 APKs stay slim.
"""

import glob
import gzip
import os
import re
import shutil
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

TBM_REPO_BASE = "https://raw.githubusercontent.com/AchillesPunks/repository.titan.bingie.mod/matrix"
KODI_REPO_BASE = "https://mirrors.kodi.tv/addons/matrix"

SKIP_ADDONS = {
    "plugin.video.youtube",
    "inputstream.adaptive",
    "resource.images.studios.coloured",
}

STUB_STUDIOS_ADDON_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<addon id="resource.images.studios.coloured" name="Studio Icons - Coloured (Slim Stub)" version="0.0.24" provider-name="KV-TV">
  <requires>
    <import addon="kodi.resource" version="1.0.0"/>
  </requires>
  <extension point="kodi.resource.images" compile="false" type="studios" />
  <extension point="xbmc.addon.metadata">
    <summary lang="en_GB">Lightweight stub to satisfy skin.titan.bingie.mod without 58 MB studio icons bloat.</summary>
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
    "inputstream.adaptive",
}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "KV-TV-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def parse_repo(base_url: str) -> dict:
    try:
        raw = gzip.decompress(fetch_bytes(f"{base_url}/addons.xml.gz"))
    except Exception:
        raw = fetch_bytes(f"{base_url}/addons.xml")
    root = ET.fromstring(raw)
    repo = {}
    for addon in root.findall("addon"):
        aid = addon.attrib.get("id")
        ver = addon.attrib.get("version")
        if aid and ver:
            reqs = [
                (
                    imp.attrib["addon"],
                    imp.attrib.get("optional", "false").lower() == "true",
                )
                for imp in addon.findall("./requires/import")
                if imp.attrib.get("addon")
            ]
            repo[aid] = (ver, reqs)
    return repo


def download_with_fallback(aid: str, sources: list[tuple[str, str]], dest_dir: str, cache_dir: str) -> None:
    target_dir = os.path.join(dest_dir, aid)
    if os.path.isdir(target_dir):
        shutil.rmtree(target_dir)

    last_err = None
    for base_url, ver in sources:
        zip_name = f"{aid}-{ver}.zip"
        zip_path = os.path.join(cache_dir, zip_name)
        url = f"{base_url}/{aid}/{zip_name}"
        try:
            if not os.path.isfile(zip_path) or os.path.getsize(zip_path) == 0:
                print(f"Downloading {aid} v{ver} from {'TBM' if 'github' in base_url else 'Kodi'} ...", flush=True)
                data = fetch_bytes(url)
                with open(zip_path, "wb") as f:
                    f.write(data)
            else:
                print(f"Using cached {zip_name}", flush=True)
            with zipfile.ZipFile(zip_path, "r") as zf:
                zf.extractall(dest_dir)
            if not os.path.isfile(os.path.join(target_dir, "addon.xml")):
                raise RuntimeError(f"Extracted {zip_name} did not produce {target_dir}/addon.xml")
            return
        except Exception as err:
            last_err = err
            if os.path.isfile(zip_path) and os.path.getsize(zip_path) == 0:
                os.remove(zip_path)
            print(f"Fallback note for {url}: {err}", flush=True)

    raise RuntimeError(f"Failed to download {aid}: {last_err}")


def prune_tbm_skin(skin_dir: str) -> None:
    addon_xml_path = os.path.join(skin_dir, "addon.xml")
    with open(addon_xml_path, "r", encoding="utf-8") as f:
        txt = f.read()
    txt, count = re.subn(
        r'<import\s+addon="plugin\.video\.youtube"\s+([^>/]*?)\s*/?>',
        lambda m: (
            f'<import addon="plugin.video.youtube" {m.group(1).strip()}'
            + ("" if "optional=" in m.group(1) else ' optional="true"')
            + "/>"
        ),
        txt,
        count=1,
    )
    if count != 1:
        raise RuntimeError("Failed to mark plugin.video.youtube optional in skin.titan.bingie.mod/addon.xml")
    ET.fromstring(txt)
    with open(addon_xml_path, "w", encoding="utf-8") as f:
        f.write(txt)

    removed_bytes = 0
    for pattern in (
        os.path.join(skin_dir, "extras", "media", "bingie_intro*.mp4"),
        os.path.join(skin_dir, "resources", "screenshot*.jpg"),
    ):
        for path in glob.glob(pattern):
            removed_bytes += os.path.getsize(path)
            os.remove(path)
    print(f"Pruned {removed_bytes / 1024 / 1024:.2f} MB of unused intro MP4s and screenshots.", flush=True)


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
    cache_dir = os.path.join(os.path.dirname(out_dir), "tbm-zips")
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(cache_dir, exist_ok=True)

    tbm_repo = parse_repo(TBM_REPO_BASE)
    kodi_repo = parse_repo(KODI_REPO_BASE)

    closure = {}
    queue = ["skin.titan.bingie.mod"]
    while queue:
        aid = queue.pop(0)
        if aid in closure or aid in BUILTIN_ADDONS or aid.startswith("kodi.binary.") or aid in SKIP_ADDONS:
            continue
        sources = []
        reqs = []
        if aid in tbm_repo:
            ver, reqs = tbm_repo[aid]
            sources.append((TBM_REPO_BASE, ver))
        if aid in kodi_repo:
            kver, kreqs = kodi_repo[aid]
            sources.append((KODI_REPO_BASE, kver))
            if not reqs:
                reqs = kreqs
        if not sources:
            raise RuntimeError(f"Dependency {aid} not found in TBM Matrix or Kodi Matrix repos")
        closure[aid] = sources
        for dep, optional in reqs:
            if optional or dep in SKIP_ADDONS:
                continue
            if dep not in closure and dep not in BUILTIN_ADDONS and not dep.startswith("kodi.binary."):
                queue.append(dep)

    for aid in sorted(closure):
        download_with_fallback(aid, closure[aid], out_dir, cache_dir)

    prune_tbm_skin(os.path.join(out_dir, "skin.titan.bingie.mod"))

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
