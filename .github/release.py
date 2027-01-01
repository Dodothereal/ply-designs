"""Build or verify the exact standalone files on GitHub Releases using Python 3.10+."""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path
from trackpad.build import trackpad_edition

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ITEMS = json.loads((HERE / "catalog.json").read_text(encoding="utf-8"))
KIT = {
    "index.html",
    "app.webmanifest",
    "sw.js",
    "server.mjs",
    "README.md",
    "icon-180.png",
    "icon-192.png",
    "icon-512.png",
}
BUNDLE = "Ply-Designs.zip"
CHECKS = "SHA256SUMS.txt"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def script(html, name):
    marker = b'id="' + name.encode() + b'">'
    require(html.count(marker) == 1, "Missing or duplicate data block " + name)
    return html.split(marker, 1)[1].split(b"</script>", 1)[0]


def check_public(raw, name):
    text = raw.decode("utf-8")
    require(text.lower().startswith("<!doctype html>"), name + " is missing a doctype")
    require(text.rstrip().endswith("</html>"), "Incomplete document " + name)
    require(
        not re.search(r"""<script\b[^>]*\bid\s*=\s*["']?t3-usage\b""", text, re.I),
        "Private usage snapshot in " + name,
    )
    for value in (
        "/Users/",
        "/home/",
        "/Volumes/",
        "/private/tmp/",
        "file:///",
        "usage.json.gz",
    ):
        require(value not in text, "Unexpected machine-specific data in " + name)


def installer(raw):
    # Reconstruct the same file as More -> Install on devices. Both editions
    # share their media with the archive, so it is present only once in Git.
    info = json.loads(script(raw, "meta"))
    prefix, suffix = (base64.b64decode(chunk, validate=True) for chunk in info["kit"])
    blob = prefix + script(raw, "media") + suffix
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        require(sorted(z.namelist()) == sorted(KIT), "Unexpected app kit files")
        require(z.testzip() is None, "Corrupt app kit")
        inner = z.read("index.html")
        check_public(inner, "app kit")
        config = json.loads(script(inner, "meta"))
        require(config["app"] and config["build"] == info["build"], "Wrong kit edition")
        require(digest(inner)[:16].encode() in z.read("sw.js"), "Stale offline cache")
    return blob


def read_inputs():
    files = {}
    top = {
        p.name
        for p in ROOT.iterdir()
        if p.is_dir() and not p.name.startswith(".") and (p / "index.html").exists()
    }
    require(
        top == {item["folder"] for item in ITEMS},
        "Register every root template in catalog.json",
    )
    for item in ITEMS:
        key, name = item["folder"], item["file"]
        require(
            re.fullmatch(r"[a-z][a-z0-9-]*", key)
            and re.fullmatch(r"[A-Za-z][A-Za-z0-9-]*\.html", name),
            "Invalid project path",
        )
        require(name not in files, "Duplicate download " + name)
        base = ROOT / key
        html = (base / "index.html").read_bytes()
        check_public(html, name)
        for path in ("preview.webp", "demo.mp4"):
            with (base / path).open("rb") as stream:
                marker = stream.read(12)
            require(
                b"ftyp" in marker if path.endswith("mp4") else b"WEBP" in marker,
                "Bad recording or preview in " + key,
            )
        files[name] = html
        if "kit" in item:
            require(item["kit"] == name[:-5] + "-app.zip", "Invalid kit name")
            files[item["kit"]] = installer(html)
    require(
        trackpad_edition(files["Ply-Mac.html"].decode("utf-8")).encode("utf-8")
        == files["Ply-Trackpad.html"],
        "Ply Mac and Ply Trackpad are out of sync. Rebuild both with .github/aula/integrate.py.",
    )
    return files


def write(path, raw):
    with path.open("xb") as stream:
        stream.write(raw)


def bundle(htmls):
    result = io.BytesIO()
    with zipfile.ZipFile(result, "w") as z:
        for name, data in sorted(htmls.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 20, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
    return result.getvalue()


def run(dest, check):
    inputs = read_inputs()
    htmls = {name: raw for name, raw in inputs.items() if name.endswith(".html")}
    contents = {**htmls, "CREDITS.md": (ROOT / "CREDITS.md").read_bytes()}
    if not check:
        dest.mkdir(parents=True, exist_ok=False)
        inputs[BUNDLE] = bundle(contents)
        for name, data in inputs.items():
            write(dest / name, data)
        sums = "".join(
            digest(raw) + "  " + name + "\n" for name, raw in sorted(inputs.items())
        )
        write(dest / CHECKS, sums.encode())
    else:
        # Deflate can differ between zlib versions. Check all uncompressed
        # entries against this checkout, plus the published archive digest.
        inputs[BUNDLE] = (dest / BUNDLE).read_bytes()
    wanted = {name: digest(data) for name, data in inputs.items()}
    lines = (dest / CHECKS).read_text(encoding="ascii").splitlines()
    actual = {name: value for value, name in (line.split("  ", 1) for line in lines)}
    require(
        len(lines) == len(wanted) and actual == wanted,
        "Published manifest differs from this checkout",
    )
    for name, value in wanted.items():
        require(
            digest((dest / name).read_bytes()) == value, "Download mismatch " + name
        )
        print(value[:16], name)
    with zipfile.ZipFile(dest / BUNDLE) as z:
        require(sorted(z.namelist()) == sorted(contents), "Wrong ZIP contents")
        for name, data in contents.items():
            require(z.read(name) == data, "Bundle mismatch " + name)
    # Limit extracted paths to the known set checked by installer().
    for item in ITEMS:
        if "kit" not in item:
            continue
        folder = dest / "kits" / item["folder"]
        folder.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(dest / item["kit"]) as z:
            for name in sorted(KIT):
                target = folder / name
                if target.exists():
                    require(
                        target.read_bytes() == z.read(name),
                        "Use a fresh extraction folder",
                    )
                else:
                    write(target, z.read(name))
    print(
        "Verified",
        len(htmls),
        "single-file apps, their installers and the combined download",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "folder", type=Path, help="New output path or downloaded asset directory"
    )
    parser.add_argument(
        "--check", action="store_true", help="Verify a release downloaded to the folder"
    )
    args = parser.parse_args()
    run(args.folder.resolve(), args.check)
