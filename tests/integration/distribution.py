"""Validate built ZIP contents, runtime isolation, and optional local installation."""
from pathlib import Path
from zipfile import ZipFile
import argparse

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
