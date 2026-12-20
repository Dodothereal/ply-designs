"""Download a tagged public release to a fresh directory, then verify it locally."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import re
import shutil
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

from release import BUNDLE, CHECKS, ITEMS, run


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag", help="Release tag, e.g. v1.0.0")
    parser.add_argument("folder", type=Path, help="New local directory")
    args = parser.parse_args()
    if not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", args.tag):
        parser.error("Expected a release tag in the form v1.0.0")
    url = "https://github.com/Dodothereal/ply-designs/releases/download/" + args.tag
    dest = args.folder.resolve()
    dest.mkdir(parents=True, exist_ok=False)
    names = [CHECKS, BUNDLE] + [
        item[k] for item in ITEMS for k in ("file", "kit") if k in item
    ]

    def fetch(name):
        for attempt in range(3):
            try:
                with urlopen(url + "/" + name, timeout=90) as reply:
                    # A partial transfer should never look like a complete file.
                    part = dest / f".{name}.{attempt}.part"
                    with part.open("xb") as output:
                        shutil.copyfileobj(reply, output)
                    length = reply.headers.get("Content-Length")
                    if length and part.stat().st_size != int(length):
                        raise URLError("Incomplete download of " + name)
                    part.rename(dest / name)
                    return
            except (URLError, TimeoutError, ConnectionError):
                if attempt == 2:
                    raise
                time.sleep(2**attempt)

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(fetch, names))
    run(dest, check=True)


if __name__ == "__main__":
    main()
