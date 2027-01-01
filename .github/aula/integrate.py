"""Recreate the integrated F99 Pro patch from the original Ply Mac 2.0 HTML.

The result is the actual existing standalone ply-mac/index.html, not an
additional template. --base takes the known pre-integration source. No remote
assets are fetched. Do not overwrite later manual edits unintentionally.
"""
import argparse
from pathlib import Path
import re
import hashlib

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
OUTPUT=ROOT/'ply-mac/index.html'
EXPECTED='d74031707fc802b0f05cc197d43cc368592337a73b5f51a58843ecb165416212'

def build(source):
    from integrated_device import transform as device
    from integrated_geometry import transform as geometry
    from integrated_finish import transform as finish
    pattern=re.compile(r'<(script|style) data-part="keyboard">(.*?)</\1>',re.S)
    matches=list(pattern.finditer(source))
    if len(matches)!=2 or {m[1] for m in matches}!={'script','style'}:
        raise ValueError("Expected the one original Ply Mac keyboard script and style.")
    def part(m):
        tag, content=m.groups()
        if tag=='script': content=finish(geometry(device(content)))
        else: content += '\n'+(HERE/'integrated-device.css').read_text(encoding='utf-8')
        return f'<{tag} data-part="keyboard">{content}</{tag}>'
    return pattern.sub(part,source)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',required=True,type=Path,help='Original Ply Mac 2.0 HTML at eb2bd56')
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    base=a.base.read_bytes()
    if hashlib.sha256(base).hexdigest()!=EXPECTED:
        p.error('Use the original Ply Mac HTML at commit eb2bd56, not the integrated product.')
    out=build(base.decode('utf-8')).encode('utf-8')
    if a.check:
        if OUTPUT.read_bytes()!=out: raise SystemExit('Integrated HTML differs from this exact patch.')
    else: OUTPUT.write_bytes(out)
