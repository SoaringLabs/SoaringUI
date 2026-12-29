"""Package an addon with a pinned SoaringUI runtime, without copying it into source."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'Libs/SoaringUI/'
MEDIA = b'local _, ns = ...\nns.SoaringMediaPath = "Libs\\\\SoaringUI\\\\"\n'
EXTENSIONS = {'.toc', '.lua', '.xml', '.tga', '.blp', '.ogg', '.mp3', '.wav', '.ttf', '.otf'}


def zipfile_entry(name):
    # embed.py also ships as a standalone file without the build module.
    entry = ZipInfo(name)
    entry.create_system = 3
    entry.external_attr = 0o100644 << 16
    return entry


def runtime(path):
    with ZipFile(path) as archive:
        names = archive.namelist()
        required = {'SoaringUI.lua', 'LICENSE', 'Phosphor-LICENSE.txt'}
        files = {}
        for entry in names:
            name = entry.removeprefix('SoaringUI/')
            if (entry == name or name in files or
                    (name not in required and not re.fullmatch(r'[A-Za-z0-9_-]+\.tga', name))):
                raise SystemExit(f'Unexpected library entry: {entry}')
            files[name] = archive.read(entry)
        if not required.issubset(files):
            raise SystemExit('Incomplete runtime ZIP')
    match = re.match(rb'-- SoaringUI ([0-9A-Za-z.+-]+) \|', files['SoaringUI.lua'])
    if not match:
        raise SystemExit('Unidentified SoaringUI version')
    for icon in re.findall(rb'mediaRoot \.\. "([\w-]+\.tga)"', files['SoaringUI.lua']):
        if icon != b'RallyCall.tga' and icon.decode() not in files:
            raise SystemExit(f'Missing texture: {icon.decode()}')
    files['Media.lua'] = MEDIA
    # Ignore archive timestamps. Pin the actual installed bytes, including the loader.
    hashes = {name: sha256(data).hexdigest() for name, data in sorted(files.items())}
    lock = {'version': match[1].decode(), 'sha256': hashes}
    return files, lock


def package(addon, library, output, pin=False):
    toc = addon / (addon.name + '.toc')
    if not toc.is_file() or toc.is_symlink():
        raise SystemExit(f'Expected addon TOC: {toc}')
    paths = [line.strip().replace(chr(92), '/') for line in toc.read_text(encoding='utf-8-sig').splitlines()
             if line.strip() and not line.lstrip().startswith('#')]
    if paths[:2] != [PREFIX+'Media.lua', PREFIX+'SoaringUI.lua']:
        raise SystemExit('Load Libs/SoaringUI/Media.lua and Libs/SoaringUI/SoaringUI.lua first in the TOC')
    if (addon / PREFIX).exists() or (addon / 'SoaringUI.lua').exists():
        raise SystemExit('Existing embedded library detected. Use a clean addon source folder.')
    files, lock = runtime(library)
    lockfile = addon / 'SoaringUI.lock'
    if lockfile.is_symlink():
        raise SystemExit('Refusing a linked lock file')
    if not pin and (not lockfile.exists() or json.loads(lockfile.read_text()) != lock):
        raise SystemExit('Missing or different SoaringUI.lock. Review the runtime, then use --pin to accept it.')
    entries = {PREFIX+name: data for name, data in files.items()}
    for path in sorted(addon.rglob('*')):
        relative = path.relative_to(addon)
        if any(part.startswith('.') or part in ('node_modules','dist','tests') for part in relative.parts):
            continue
        if path.is_symlink():
            raise SystemExit(f'Unsupported link: {relative}')
        if path.is_file() and (path.suffix.lower() in EXTENSIONS or path.name.startswith(('LICENSE','COPYING'))):
            entries[relative.as_posix()] = path.read_bytes()
    for name in paths:
        if name not in entries or paths.count(name) != 1:
            raise SystemExit(f'Missing or duplicate TOC entry: {name}')
    if output.suffix.lower() != '.zip' or output.resolve() == library.resolve():
        raise SystemExit('Choose a distinct output ZIP')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as folder:
        staged = Path(folder) / output.name
        with ZipFile(staged, 'w', ZIP_DEFLATED) as archive:
            for name, data in entries.items():
                entry = zipfile_entry(addon.name+'/'+name)
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
        if pin:
            lockfile.write_text(json.dumps(lock, indent=2)+'\n')
        staged.replace(output)
    print(f'{output}  (SoaringUI {lock["version"]})')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('addon', type=Path, help='Installable source folder with a matching .toc')
    parser.add_argument('--library', type=Path, help='SoaringUI runtime ZIP')
    parser.add_argument('--output', type=Path, help='Output ZIP, defaults to dist/<addon>.zip')
    parser.add_argument('--pin', action='store_true', help='Write or replace the addon version lock')
    args = parser.parse_args()
    source = args.addon.resolve()
    library = args.library or ROOT/'dist'/('SoaringUI-'+(ROOT/'VERSION').read_text().strip()+'.zip')
    package(source, library, args.output or ROOT/'dist'/(source.name+'.zip'), args.pin)
