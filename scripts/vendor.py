"""Pin a tested build in either existing consumer without changing its TOC."""
import argparse
from hashlib import sha256
from pathlib import Path
from build import ROOT, DIST, VERSION

targets = {'RallyCall':ROOT.parent/'RallyCall','LootBook':ROOT.parent/'LootBook/addon/LootBook'}
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('addon',choices=targets)
parser.add_argument('--replace-sha256',help='Replace only the exact reviewed input. Keep its local backup.')
args=parser.parse_args()
directory=targets[args.addon]
target=directory/'DesignSystem.lua'
content=target.read_bytes()
source=(DIST/'SoaringUI/SoaringUI.lua').read_bytes()
assert source.startswith(f'-- SoaringUI {VERSION} |'.encode()), 'Build the library first'
for asset in (ROOT/'src/assets/icons').glob('*.tga'):
    if asset.read_bytes()!=(directory/asset.name).read_bytes():
        raise SystemExit(f'Asset mismatch: {asset.name}')
digest=sha256(content).hexdigest()
if content==source:
    print(args.addon,VERSION,'verified',digest)
elif args.replace_sha256!=digest:
    raise SystemExit(f'{target} differs. Review before updating. Current SHA256 {digest}')
else:
    backup=ROOT/'.backups'/args.addon/(digest+'.lua')
    backup.parent.mkdir(parents=True,exist_ok=True)
    backup.write_bytes(content)
    if target.read_bytes()!=content:
        raise SystemExit('File changed during update')
    tmp=target.with_suffix('.lua.soaring-tmp')
    with tmp.open('xb') as f:
        f.write(source)
    tmp.replace(target)
    print('Pinned',target,VERSION,'backup',backup)
