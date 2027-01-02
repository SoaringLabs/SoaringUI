"""Exercise both real addon suites with a candidate runtime in disposable copies."""
import argparse
from contextlib import contextmanager
from hashlib import sha256
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from build import ROOT, VERSION, render
from components import read_config, resolve, validate_config
from soaringui import fingerprint, inspect_lock, load

LOOTBOOK_DATA = {
    'Data.lua': 'output/Data.lua', 'Sets.lua': 'data/t1-sets.lua',
    'Crafting.lua': 'output/Crafting.lua', 'Reputation.lua': 'output/Reputation.lua',
    'PvP.lua': 'output/PvP.lua',
}
INPUTS = (*LOOTBOOK_DATA.values(), 'output/evidence.csv')


def host_options(parser):
    parser.add_argument('--rallycall', type=Path, default=ROOT.parent/'RallyCall')
    parser.add_argument('--lootbook', type=Path, default=ROOT.parent/'LootBook')
    parser.add_argument('--lootbook-inputs', type=Path, help='LootBook root with offline data (defaults to --lootbook)')
    parser.add_argument('--python', type=Path, help='Python with lupa.lua51 (default: .venv under the data root)')


def host_python(args):
    data = args.lootbook_inputs or args.lootbook
    missing = [p for p in INPUTS if not (data/p).is_file()]
    if missing:
        raise SystemExit(f'Missing offline LootBook inputs in {data}: {", ".join(missing)}. '
                         'Pass --lootbook-inputs with a prepared LootBook root.')
    # Keep the venv symlink. Resolving it would drop the virtual environment.
    python = (args.python or data/'.venv/bin/python').absolute()
    if not os.access(python, os.X_OK) or not python.is_file():
        raise SystemExit(f'Missing {python}. Pass --python with a Python environment containing lupa.lua51.')
    probe = subprocess.run([python, '-c', 'from lupa.lua51 import LuaRuntime'], capture_output=True)
    if probe.returncode:
        raise SystemExit(f'{python} cannot import lupa.lua51. Select a compatible environment with --python.')
    return python


@contextmanager
def lua51(python=None):
    candidates = [os.environ['LUA']] if 'LUA' in os.environ else ['lua5.1', 'lua51', 'lua']
    for candidate in candidates:
        path = shutil.which(candidate)
        if path and not subprocess.run([path, '-e', 'assert(_VERSION=="Lua 5.1")'],
                                       capture_output=True).returncode:
            yield str(Path(path).absolute())
            return
    # The host suite already needs Lua 5.1 via Lupa. Allow a POSIX host run
    # without installing a second interpreter, but never ignore an explicit LUA.
    if python and 'LUA' not in os.environ and os.name == 'posix':
        with TemporaryDirectory(prefix='soaring-lua-') as tmp:
            wrapper = Path(tmp)/'lua51'
            command = shlex.join([str(python), '-I', str(ROOT/'tests/integration/lua51.py')])
            wrapper.write_text(f'#!/bin/sh\nexec {command} "$@"\n', encoding='utf-8')
            wrapper.chmod(0o700)
            subprocess.run([wrapper, '-e', 'assert(_VERSION=="Lua 5.1")'], check=True)
            yield str(wrapper)
            return
    raise SystemExit('Lua 5.1 required. Set LUA to a Lua 5.1 executable.')


def copy_inputs(source, target, paths):
    source = source.resolve()
    for path in paths:
        src = source/path
        if not src.is_file() or src.resolve() != src:
            raise ValueError(f'Expected a regular, unlinked host input: {src}')
        dest = target/path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)


def copy_host(name, source, target):
    # Do not copy archives, backups, account data, research or virtual environments.
    paths = ['SoaringUI.json', 'SoaringUI.lock']
    if name == 'RallyCall':
        paths += ['LICENSE', 'Phosphor-LICENSE.txt', 'tools/dev/LocalePreview.lua',
                  'tools/RallyCallLab/Lab.lua', 'tools/RallyCallLab/Panel.lua']
        patterns = ['*.lua', '*.xml', '*.toc', '*.blp', '*.tga', 'Locales/*.lua',
                    'tests/*.lua', 'tests/test_package.py', 'scripts/*.py']
    else:
        paths += ['tools/test.py', 'tools/soaring_ui.py', 'data/boss-order.tsv', 'data/boss-triggers.tsv']
        patterns = ['tools/test_*.lua', 'addon/LootBook/*.lua', 'addon/LootBook/*.toc',
                    'addon/LootBook/*.tga', 'addon/LootBook/Bindings.xml', 'addon/LootBook/LICENSE',
                    'addon/LootBook/*-LICENSE.txt', 'addon/LootBook/CREDITS.txt']
    for pattern in patterns:
        paths.extend(p.relative_to(source) for p in source.glob(pattern) if p.is_file())
    copy_inputs(source, target, paths)


def check_selection(name, spec, reference):
    # Compare direct selections. Resolving dependencies would hide missing entries.
    host = validate_config(spec, spec.get('version'))
    example = validate_config(reference, VERSION)
    for key, actual, documented in zip(('components', 'icons'), host, example):
        missing, extra = set(actual)-set(documented), set(documented)-set(actual)
        if missing or extra:
            raise ValueError(f'examples/configs/{name}.json {key} differ from the host: '
                             f'missing {sorted(missing)}, extra {sorted(extra)}')


def check_host(name, target, addon):
    spec = load(target/'SoaringUI.json')
    check_selection(name, spec, load(ROOT/'examples/configs'/f'{name}.json'))
    lock = inspect_lock(target/'SoaringUI.lock')
    if lock['version'] != spec.get('version') or lock['config'] != fingerprint(spec):
        raise ValueError(f'{name} manifest does not match its lock before upgrade')
    for filename, digest in lock['files'].items():
        file = addon/filename
        if filename == 'SoaringUI.lua' and not file.exists():
            continue  # RallyCall generates its runtime on a fresh checkout.
        if not file.is_file() or sha256(file.read_bytes()).hexdigest() != digest:
            raise ValueError(f'{name} {filename} does not match its lock before upgrade')
    return spec['version']


def expect_version(test, old_version):
    # Only change the release literal in the scratch copy. Fail if the guard changes.
    old = f'SoaringUI.version=="{old_version}"'
    code = test.read_text(encoding='utf-8')
    if code.count(old) != 1:
        raise ValueError(f'Review the version assertion in {test}')
    if old_version != VERSION:
        print(f'  Temporary version assertion: {old_version} -> {VERSION} ({test.name})', flush=True)
        test.write_text(code.replace(old, f'SoaringUI.version=="{VERSION}"'), encoding='utf-8')


def check_package(archive, name, hashes, destination):
    with ZipFile(archive) as package:
        names = package.namelist()
        if any(not f.startswith(name + '/') or '..' in Path(f).parts for f in names):
            raise ValueError(f'Unexpected addon path in {archive}')
        if len(names) != len(set(names)):
            raise ValueError(f'Duplicate files in {archive}')
        for filename, digest in hashes.items():
            if sha256(package.read(name + '/' + filename)).hexdigest() != digest:
                raise ValueError(f'Unexpected {filename} in {archive}')
        package.extractall(destination)
    return destination/name


def exercise(name, source, target, python, lua):
    rally = name == 'RallyCall'
    addon = target if rally else target/'addon/LootBook'
    copy_host(name, source, target)
    version = check_host(name, target, addon)
    expect_version(target/('tests/run.lua' if rally else 'tools/test.py'), version)

    def run(*cmd):
        subprocess.run(cmd, cwd=target, check=True, env={**os.environ, 'LC_ALL': 'C', 'LUA': lua})

    runtime = addon/'SoaringUI.lua'
    if runtime.is_file():
        shutil.copyfile(runtime, target.parent/(name+'-previous.lua'))
    run(sys.executable, ROOT/'scripts/soaringui.py', 'upgrade', target, '--pin')
    parts, icons = resolve(*read_config(target/'SoaringUI.json', VERSION))
    expected = render(parts, icons).encode('utf-8')
    pinned = (target/'SoaringUI.lock').read_bytes()
    hashes = json.loads(pinned)['files']
    if runtime.read_bytes() != expected or hashes['SoaringUI.lua'] != sha256(expected).hexdigest():
        raise ValueError(f'{name} did not load the selected candidate')
    # Simulate a fresh checkout. The native builder must reconstruct the runtime without repinning.
    runtime.unlink()
    run(sys.executable, 'scripts/soaring_ui.py' if rally else 'tools/soaring_ui.py', ROOT)
    if runtime.read_bytes() != expected or (target/'SoaringUI.lock').read_bytes() != pinned:
        raise ValueError(f'{name} failed to reproduce the pinned runtime with its own builder')
    print(f'PASS {name} selection, original lock and native rebuild without repinning', flush=True)
    if rally:
        run(lua, 'tests/run.lua')
        run(lua, 'tests/run.lua', '.', 'perf')
        run(sys.executable, 'tests/test_package.py')
        for mode, directory, flags in [('release', 'dist', []), ('preview', 'dist/dev', ['--dev'])]:
            run(sys.executable, 'scripts/package.py', *flags)
            archive, = (target/directory).glob('*.zip')
            package = check_package(archive, name, hashes, target/mode)
            run(lua, 'tests/run.lua', package, mode)
    else:
        for filename, path in LOOTBOOK_DATA.items():
            hashes[filename] = sha256((target/path).read_bytes()).hexdigest()
        run(python, 'tools/test.py')
        check_package(target/'output/LootBook.zip', name, hashes, target/'release')
    if (target/'SoaringUI.lock').read_bytes() != pinned:
        raise ValueError(f'{name} changed its lock during packaging')
    print(f'PASS {name} {VERSION} in test and packaged addon: {hashes["SoaringUI.lua"]}', flush=True)
    return target/'release'/name/'SoaringUI.lua', version


def verify_hosts(args, python, lua):
    data = args.lootbook_inputs or args.lootbook
    with TemporaryDirectory(prefix='soaring-hosts-') as tmp:
        work = Path(tmp)
        copy_inputs(data, work/'LootBook', INPUTS)
        candidates, previous = {}, {}
        for name, source in [('RallyCall', args.rallycall), ('LootBook', args.lootbook)]:
            print(f'Testing {name} from {source}', flush=True)
            candidates[name], previous[name] = exercise(name, source, work/name, python, lua)
        for first, second in [('RallyCall', 'LootBook'), ('LootBook', 'RallyCall')]:
            pairs = [(candidates[first], candidates[second], VERSION, VERSION)]
            for host in (first, second):
                old = work/(host+'-previous.lua')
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
    parser = argparse.ArgumentParser(description=__doc__)
    host_options(parser)
    args = parser.parse_args()
    python = host_python(args)
    with lua51(python) as lua:
        verify_hosts(args, python, lua)
