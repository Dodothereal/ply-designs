"""Build the Ply Mac and Ply Trackpad editions from the original 2.0 HTML."""
import argparse
from pathlib import Path
import re
import hashlib
import sys

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
OUTPUT=ROOT/'ply-mac/index.html'
TRACKPAD=ROOT/'ply-trackpad/index.html'
EXPECTED='d74031707fc802b0f05cc197d43cc368592337a73b5f51a58843ecb165416212'

def build(source):
    sys.path.insert(0, str(HERE.parent))
    from trackpad.build import install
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
    return install(pattern.sub(part,source))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',required=True,type=Path,help='Original Ply Mac 2.0 HTML at eb2bd56')
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    base=a.base.read_bytes()
    if hashlib.sha256(base).hexdigest()!=EXPECTED:
        p.error('Use the original Ply Mac HTML at commit eb2bd56, not the integrated product.')
    mac=re.sub(r'[ \t]+$', '', build(base.decode('utf-8')), flags=re.MULTILINE)
    from trackpad.build import trackpad_edition
    for path, html in ((OUTPUT, mac), (TRACKPAD, trackpad_edition(mac))):
        out=html.encode('utf-8')
        if a.check:
            if path.read_bytes()!=out: raise SystemExit(f'Integrated HTML differs in {path}.')
        else:
            path.parent.mkdir(exist_ok=True)
            path.write_bytes(out)
