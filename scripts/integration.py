"""Exercise the selected runtime in disposable copies of the real addon suites."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from build import ROOT, VERSION, render
from components import read_config, resolve
from verify import lua51


def copy_host(name, source, target):
    # Only copy runtime and test inputs. Never copy account data, .git, virtual
    # environments, local research, backups or prebuilt release archives.
    paths = ['SoaringUI.json', 'SoaringUI.lock']
    if name == 'RallyCall':
        paths += ['LICENSE', 'Phosphor-LICENSE.txt', 'tools/dev/LocalePreview.lua',
                  'tools/RallyCallLab/Lab.lua', 'tools/RallyCallLab/Panel.lua']
        patterns = ['*.lua', '*.xml', '*.toc', '*.blp', '*.tga', 'Locales/*.lua',
                    'tests/*.lua', 'tests/test_package.py', 'scripts/*.py']
    else:
        paths += ['tools/test.py', 'tools/soaring_ui.py', 'community/Community.lua', 'community/evidence.csv',
                  'data/boss-order.tsv', 'data/boss-triggers.tsv']
        patterns = ['addon/LootBook/*']
    for pattern in patterns:
        paths.extend(p.relative_to(source) for p in source.glob(pattern) if p.is_file())
    for path in paths:
        dest = target / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / path, dest)


def expect_version(test, old_version):
    # Both upstream tests explicitly assert their release's exact UI version.
    # Only change that literal in the scratch copy. Fail if the guard changes.
    old = f'SoaringUI.version=="{old_version}"'
    code = test.read_text(encoding='utf-8')
    if code.count(old) != 1:
        raise ValueError(f'Review the version assertion in {test}')
    if old_version != VERSION:
        print(f'  Temporary version assertion: {old_version} -> {VERSION} ({test.name})', flush=True)
        test.write_text(code.replace(old, f'SoaringUI.version=="{VERSION}"'), encoding='utf-8')


def exercise(name, source, target, python, lua):
    rally = name == 'RallyCall'
    addon = target if rally else target / 'addon/LootBook'
    copy_host(name, source, target)
    config = target / 'SoaringUI.json'
    spec = json.loads(config.read_text(encoding='utf-8'))
    expect_version(target / ('tests/run.lua' if rally else 'tools/test.py'), spec['version'])

    def run(*cmd):
        subprocess.run(cmd, cwd=target, check=True, env={**os.environ, 'LC_ALL': 'C'})

    old = addon / 'SoaringUI.lua'
    if old.is_file():
        shutil.copyfile(old, target.parent/(name+'-previous.lua'))
    run(sys.executable, ROOT/'scripts/soaringui.py', 'upgrade', target, '--pin')
    parts, icons = resolve(*read_config(config, VERSION))
    expected = render(parts, icons).encode('utf-8')
    pinned = (target / 'SoaringUI.lock').read_bytes()
    lock = json.loads(pinned)
    runtime = addon / 'SoaringUI.lua'
    if runtime.read_bytes() != expected or lock['files']['SoaringUI.lua'] != sha256(expected).hexdigest():
        raise ValueError(f'{name} did not load the selected candidate')
    # A fresh host checkout omits the generated Lua. Its own packaging workflow
    # must be able to reconstruct it using the shared CLI's lock without --pin.
    runtime.unlink()
    run(sys.executable, 'scripts/soaring_ui.py' if rally else 'tools/soaring_ui.py', ROOT)
    if runtime.read_bytes() != expected or (target / 'SoaringUI.lock').read_bytes() != pinned:
        raise ValueError(f'{name} failed to reproduce the pinned runtime with its own builder')
    print(f'PASS {name} native builder reproduced the candidate without repinning', flush=True)
    if rally:
        run(lua, 'tests/run.lua')
        run(lua, 'tests/run.lua', '.', 'perf')
        run(sys.executable, 'tests/test_package.py')
        run(sys.executable, 'scripts/package.py')
        archive, = (target / 'dist').glob('*.zip')
    else:
        run(python, 'tools/test.py')
        archive = target / 'community/LootBook-community.zip'
    with ZipFile(archive) as package:
        for filename, digest in lock['files'].items():
            if sha256(package.read(name + '/' + filename)).hexdigest() != digest:
                raise ValueError(f'Unexpected {filename} in {archive}')
    print(f'PASS {name} {VERSION} in test and packaged addon: {sha256(expected).hexdigest()}', flush=True)
    return runtime, spec['version']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rallycall', type=Path, default=ROOT.parent/'RallyCall')
    parser.add_argument('--lootbook', type=Path, default=ROOT.parent/'LootBook')
    parser.add_argument('--python', type=Path, help='Python with lupa.lua51 (default: LootBook/.venv)')
    args = parser.parse_args()
    lua = lua51()
    python = args.python or args.lootbook/'.venv/bin/python'
    # Keep the venv symlink; resolving it would drop the virtual environment.
    with TemporaryDirectory(prefix='soaring-hosts-') as tmp:
        candidates, previous = {}, {}
        for name, source in [('RallyCall', args.rallycall), ('LootBook', args.lootbook)]:
            print(f'Testing {name} from {source}', flush=True)
            candidates[name], previous[name] = exercise(name, source, Path(tmp)/name, python.absolute(), lua)
        for first, second in [('RallyCall', 'LootBook'), ('LootBook', 'RallyCall')]:
            pairs = [(candidates[first], candidates[second], VERSION, VERSION)]
            for host in (first, second):
                old = Path(tmp)/(host+'-previous.lua')
                if not old.is_file():
                    print(f'No installed {host} runtime for mixed-version coverage', flush=True)
                elif previous[host] != VERSION:
                    if host == first:
                        pairs.append((old, candidates[second], previous[first], VERSION))
                    else:
                        pairs.append((candidates[first], old, VERSION, previous[second]))
            for a, b, version_a, version_b in pairs:
                subprocess.run([lua, 'tests/lua/coexist.lua',
                                a, b, version_a, version_b, second], cwd=ROOT, check=True)


if __name__ == '__main__':
    main()
