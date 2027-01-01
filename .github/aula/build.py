"""Assemble the F99 Pro edition from the same offline renderer as Ply Mac.

The shipped HTML needs no generator, server, dependencies or network. This
small build entry point keeps the unchanged shell, charts and input handling
in sync without maintaining a second hand-edited copy of the large document.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SOURCE = ROOT / 'ply-mac/index.html'
OUTPUT = ROOT / 'ply-aula/index.html'
# Retain the actual Ply workspace shell, inspectors, and lightweight companion
# workspaces. Do not copy its soundtracks, movies, or unrelated media players.
PARTS = {'fonts', 'icons', 'core', 'primitives', 'studio', 'inspect', 'boot',
         'tokens', 'keyboard', 'git', 'calendar', 'notes', 'tasks', 'trace', 'jsonview', 'glyphs'}
BLOCK = re.compile(r'<(script|style) data-part="([^"]+)">(.*?)</\1>', re.S)


def once(source: str, old: str, new: str) -> str:
    if source.count(old) != 1:
        raise ValueError(f'Ply Mac integration landmark changed: {old[:80]}')
    return source.replace(old, new, 1)


def build() -> str:
    source = SOURCE.read_text(encoding='utf-8')
    # Strip a trailing space in the upstream font notice; keep its text intact.
    source = source.replace('can be bundled, embedded, \n', 'can be bundled, embedded,\n')
    source = once(source, '<title>Ply</title>', '<title>AULA F99 Pro · Ply</title>')
    # The full source includes credits for the original media collection; keep
    # the complete original notice intact, although only a subset is included.
    source = re.sub(r'<script id="footprint" type="application/json">.*?</script>', '', source, count=1, flags=re.S)
    assets = re.compile(r'(<script id="assets" type="application/json">)(.*?)(</script>)', re.S)
    def trim_assets(m):
        keep = {'T5MCCh70zYE', 'pgo7RSO7Cx8', 'U6h1HtAox4I', 'Ca_aL6T_AIw'}
        inventory = {k:v for k,v in json.loads(m[2]).items() if k.startswith(('men-', 'women-')) or k in keep}
        return m[1]+json.dumps(inventory, separators=(',', ':'))+m[3]
    source = assets.sub(trim_assets, source, count=1)
    def part(m):
        element, name, content = m.groups()
        if name not in PARTS:
            return ''
        if element == 'script' and name == 'core':
            content = once(content, "const STORE = solo ? 'ply.4.standalone.' : 'ply.4.'", "const STORE = 'ply.aula.f99pro.1.'")
        if element == 'script' and name == 'keyboard':
            from geometry import transform as geometry
            from finish import transform as finish
            content = finish(geometry(content))
            from studio import transform as studio
            content = studio(content)
            content = once(content, "name: 'Keyboard Stats',", "name: 'AULA F99 Pro',")
            content = once(content, '<div class="kd-live" data-ui="Typing session" hidden></div>', (HERE/'specimen.html').read_text(encoding='utf-8').strip()+'\n        <div class="kd-live" data-ui="Typing session" hidden></div>')
        if element == 'style' and name == 'keyboard':
            content += '\n'+(HERE/'specimen.css').read_text(encoding='utf-8') + '\n' + (HERE/'studio.css').read_text(encoding='utf-8')
        return f'<{element} data-part="{name}">{content}</{element}>'
    return BLOCK.sub(part, source)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if the committed HTML is stale')
    args = parser.parse_args()
    result = build()
    if args.check:
        if OUTPUT.read_bytes() != result.encode():
            sys.exit('Rebuild ply-aula/index.html with python3 -B .github/aula/build.py')
    else:
        OUTPUT.write_text(result, encoding='utf-8')
