"""Validate built ZIP contents, runtime isolation, and optional local installation."""
from pathlib import Path
from zipfile import ZipFile
import argparse
from hashlib import sha256
import json
import subprocess
import sys
from tempfile import TemporaryDirectory

root=Path(__file__).resolve().parents[2]
dist=root/'dist'
version=(root/'VERSION').read_text().strip()
parser=argparse.ArgumentParser()
parser.add_argument('--installed',type=Path,help='Path to the installed SoaringUIGallery folder')
args=parser.parse_args()
files={'SoaringUI.lua','LICENSE','Phosphor-LICENSE.txt'}|{p.name for p in (root/'src/assets/icons').glob('*.tga')}
for name in ('SoaringUI','SoaringUIGallery'):
    is_gallery=name=='SoaringUIGallery'
    if is_gallery:
        files.update(('Gallery.lua','Samples.lua','SoaringUIGallery.toc'))
    with ZipFile(dist/f'{name}-{version}.zip') as z:
        assert z.testzip() is None
        assert sorted(z.namelist())==sorted(name+'/'+f for f in files)
        for f in files:
            data=z.read(name+'/'+f)
            assert data==(dist/name/f).read_bytes()
            if f=='SoaringUI.lua':
                assert data==(dist/'SoaringUI'/f).read_bytes()
                assert b'SlashCmdList' not in data and b'ns.samples' not in data
            if is_gallery and args.installed:
                assert data==(args.installed/f).read_bytes(),f
        if is_gallery:
            toc=z.read(name+'/SoaringUIGallery.toc').decode().splitlines()
            assert [s for s in toc if s.endswith('.lua')]==['SoaringUI.lua','Samples.lua','Gallery.lua']
            assert '## Version: '+version in toc
    print('PASS',name,version,len(files),'files')
if args.installed:
    print('PASS installed Gallery matches ZIP')

# Verify each release artifact without consulting tracked files outside the ZIP.
sums = dist/f'SoaringUI-{version}-SHA256SUMS.txt'
archives = [f'{name}-{version}.zip' for name in ('SoaringUI','SoaringUI-Source','SoaringUIGallery')]
checksums = {name: sha256((dist/name).read_bytes()).hexdigest() for name in archives}
assert sums.read_text().splitlines() == [f'{value}  {name}' for name, value in checksums.items()]
with TemporaryDirectory() as tmp:
    with ZipFile(dist/archives[1]) as z:
        assert z.testzip() is None
        assert len(set(z.namelist())) == len(z.namelist())
        for name in z.namelist():
            path = Path(name)
            assert path.parts[0]=='SoaringUI' and '..' not in path.parts
            assert not set(path.parts).intersection({'.git','.env','.next','node_modules','__pycache__','dist','.backups'})
            assert z.read(name)==(root/path.relative_to('SoaringUI')).read_bytes()
        z.extractall(tmp)
    source=Path(tmp)/'SoaringUI'
    for path in ('website/package.json', 'website/package-lock.json', 'examples/SoaringStarter/SoaringUI.lock'):
        assert json.loads((source/path).read_text())['version']==version, path
    assert '## Version: '+version in (source/'examples/SoaringStarter/SoaringStarter.toc').read_text()
    assert (source/'scripts/soaringui.py').is_file()
    assert (source/'skills/wow-addon-ui/SKILL.md').is_file()
    subprocess.run([sys.executable, 'scripts/build.py'], cwd=source, check=True, stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, 'scripts/embed.py', 'examples/SoaringStarter'],
                   cwd=source, check=True, stdout=subprocess.DEVNULL)
    for name, value in checksums.items():
        assert sha256((source/'dist'/name).read_bytes()).hexdigest()==value, name
print('PASS release checksums, source-only rebuild and byte-identical library, Gallery and source ZIPs')
