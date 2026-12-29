"""Manage a private, manifest-selected SoaringUI runtime beside an addon's TOC."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from build import ROOT, VERSION, runtime_files
from components import COMPONENTS, TEXTURES, resolve, validate_config

MANIFEST, LOCK, RUNTIME = 'SoaringUI.json', 'SoaringUI.lock', 'SoaringUI.lua'
REQUIRED = {RUNTIME, 'LICENSE', 'Phosphor-LICENSE.txt'}


def digest(data):
    return sha256(data).hexdigest()


def fingerprint(value):
    # Retain the exact direct-host v0.2 lock format, including optional keys.
    return digest(json.dumps(value, sort_keys=True).encode('utf-8'))


def encode(value):
    return (json.dumps(value, indent=2, ensure_ascii=False) + '\n').encode('utf-8')


def read(path):
    if path.is_symlink() or (path.exists() and not path.is_file()):
        raise ValueError(f'Expected a regular file: {path}')
    return path.read_bytes() if path.exists() else None


def load(path):
    data = read(path)
    if data is None:
        raise ValueError(f'Missing {path.name}')
    value = json.loads(data.decode('utf-8-sig'))
    if not isinstance(value, dict):
        raise ValueError(f'Expected an object in {path.name}')
    return value


def inspect_lock(path):
    lock = load(path)
    files = lock.get('files')
    if 'sha256' in lock:
        raise ValueError('This is an embed.py lock. Continue using embed.py for Libs/SoaringUI.')
    if (not isinstance(files, dict) or not REQUIRED <= files.keys() <= REQUIRED.union(TEXTURES.values())
            or not all(isinstance(lock.get(key), str) for key in ('version', 'config', 'revision'))
            or not all(isinstance(h, str) and re.fullmatch('[0-9a-f]{64}', h) for h in files.values())):
        raise ValueError(f'Invalid {LOCK}')
    return lock


def addon_dir(project, relative):
    if relative is not None:
        if relative.is_absolute() or '..' in relative.parts:
            raise ValueError('--addon-dir must be inside the project')
        directory = project/relative
    else:
        candidates = list(project.glob('*.toc')) + list(project.glob('addon/*/*.toc'))
        if len(candidates) != 1:
            raise ValueError('Expected one TOC at the project root or addon/<name>. Use --addon-dir.')
        directory = candidates[0].parent
    if directory.resolve() != directory:
        raise ValueError('Refusing a linked addon directory')
    tocs = list(directory.glob('*.toc'))
    if not tocs:
        raise ValueError(f'Missing TOC in {directory}')
    for toc in tocs:
        entries = [line.strip() for line in read(toc).decode('utf-8-sig').splitlines()]
        if entries.count(RUNTIME) != 1:
            raise ValueError(f'List {RUNTIME} once before the first consumer in {toc.name}')
    return directory


def commit_files(changes):
    """Validate everything before replacing anything. Install the lock last."""
    original = {p: read(p) for p in changes}
    changed = [p for p, data in changes.items() if data != original[p]]
    if not changed:
        return
    with TemporaryDirectory(dir=changed[0].parent) as tmp:
        staged = {}
        for i, path in enumerate(changed):
            staged[path] = Path(tmp)/str(i)
            staged[path].write_bytes(changes[path])
        written = []
        try:
            for path in changed:
                if read(path) != original[path]:
                    raise ValueError(f'Changed during build: {path}')
                staged[path].replace(path)
                written.append(path)
        except (OSError, ValueError):
            restore(written, original, staged)
            raise


def restore(written, original, staged):
    for path in reversed(written):
        if original[path] is None:
            path.unlink()
        else:
            staged[path].write_bytes(original[path])
            staged[path].replace(path)


def initialize(project, starter):
    changes = {project/MANIFEST: encode(dict(version=VERSION,
                components=['Window', 'Header', 'Bar', 'Button', 'Text'], icons=[]))}
    if starter:
        name = project.name
        if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_]*', name):
            raise ValueError('Use an addon name composed of letters, numbers and underscores')
        if project.exists() and any(project.iterdir()):
            raise ValueError('A starter requires a new or empty folder')
        template = ROOT/'examples/SoaringStarter'
        main = (template/'Main.lua').read_text(encoding='utf-8')
        main = main.replace('SoaringStarterWindow', name+'Window').replace('SOARINGSTARTER', name.upper())
        main = main.replace('/suistart', '/'+name.lower()).replace('我的插件', name)
        toc = (template/'SoaringStarter.toc').read_text(encoding='utf-8')
        header = toc.split('Libs', 1)[0].replace('Soaring Starter', name)
        changes.update({project/(name+'.toc'): (header+'SoaringUI.lua\nMain.lua\n').encode(),
                        project/'Main.lua': main.encode('utf-8')})
    if read(project/MANIFEST) is not None or read(project/LOCK) is not None:
        raise ValueError('An integration already exists. Use check or upgrade --dry-run.')
    project.mkdir(parents=True, exist_ok=True)
    commit_files(changes)
    print(f'Created {project/MANIFEST}')
    if not starter:
        print(f'List {RUNTIME} before consumer code in the TOC.')
    print('Review the selection, then run build with --pin.')


def add(project, components, icons):
    if not components and not icons:
        raise ValueError('Specify components or --icons')
    config = load(project/MANIFEST)
    validate_config(config, VERSION)
    for key, additions in [('components', components), ('icons', icons)]:
        if additions:
            config[key] = list(dict.fromkeys(config.get(key, []) + additions))
    validate_config(config, VERSION)
    commit_files({project/MANIFEST: encode(config)})
    print(f'Updated {MANIFEST}. Review upgrade --dry-run before build --pin.')


def revision(hashes):
    # A source ZIP or a locally modified library cannot claim a clean Git revision.
    def git(*args):
        return subprocess.check_output(['git', '-C', ROOT, *args], text=True,
                                       stderr=subprocess.DEVNULL).strip()
    try:
        if Path(git('rev-parse', '--show-toplevel')).resolve() == ROOT and not git(
                'status', '--porcelain', '--', 'src', 'scripts', 'VERSION', 'LICENSE', 'Phosphor-LICENSE.txt'):
            return git('rev-parse', 'HEAD')
    except (OSError, subprocess.CalledProcessError):
        pass
    return 'content:' + fingerprint(hashes)


def selected(config):
    return runtime_files(*resolve(*validate_config(config, VERSION)))


def check(project, addon):
    spec = load(project/MANIFEST)
    lock = inspect_lock(project/LOCK)
    if lock['config'] != fingerprint(spec) or lock['version'] != spec.get('version'):
        raise ValueError(f'{MANIFEST} differs from {LOCK}')
    for name, expected in lock['files'].items():
        data = read(addon/name)
        if data is None or digest(data) != expected:
            raise ValueError(f'Missing or modified {addon/name}')
        if name == RUNTIME and not data.startswith(f"-- SoaringUI {lock['version']} |".encode()):
            raise ValueError(f'Runtime header does not match the version in {LOCK}')
    if lock['version'] == VERSION:
        if {k: digest(v) for k, v in selected(spec).items()} != lock['files']:
            raise ValueError('The current library build differs from the lock. Review upgrade --dry-run.')
    print(f"Verified {addon} against {LOCK} ({lock['version']}, {lock['revision']})")


def build(project, addon, upgrade=False, pin=False, dry_run=False):
    spec = load(project/MANIFEST)
    old = inspect_lock(project/LOCK) if read(project/LOCK) is not None else None
    previous = old['files'] if old else {}
    changes = {}
    if upgrade and spec.get('version') != VERSION:
        current = spec.get('version')
        if not isinstance(current, str) or not re.fullmatch(r'\d+\.\d+\.\d+', current):
            raise ValueError(f'Expected a release version in {MANIFEST}')
        if tuple(map(int, current.split('.'))) > tuple(map(int, VERSION.split('.'))):
            raise ValueError(f'Cannot upgrade from a newer version ({current}) to {VERSION}')
        spec['version'] = VERSION
        changes[project/MANIFEST] = encode(spec)
    parts, icons = resolve(*validate_config(spec, VERSION))
    files = runtime_files(parts, icons)
    hashes = {key: digest(data) for key, data in files.items()}
    config = fingerprint(spec)
    if not (pin or dry_run) and (not old or old['version'] != VERSION
                               or old['config'] != config or old['files'] != hashes):
        raise ValueError(f'Missing or different {LOCK}. Review upgrade --dry-run before using --pin.')
    print(f"SoaringUI {old['version'] if old else 'new'} -> {VERSION} in {addon}")
    extra = sorted(COMPONENTS.intersection(parts).difference(spec['components']))
    print('  requested:', ', '.join(spec['components']) or '-')
    print('  dependencies:', ', '.join(extra) or '-')
    print('  textures:', ', '.join(sorted(icons)) or '-')
    if project/MANIFEST in changes:
        print(f'  update {MANIFEST}')
    for name, data in files.items():
        path = addon/name
        current = read(path)
        if current != data:
            if current is not None and digest(current) != previous.get(name):
                raise ValueError(f'Refusing to overwrite a local change or unrelated file: {path}')
            changes[path] = data
            print(f"  {'add' if current is None else 'update'} {name}  {hashes[name]}")
    for name in sorted(previous.keys() - files.keys()):
        print(f'  no longer required (left on disk): {name}')
    if pin or dry_run:
        lock = dict(version=VERSION, revision=revision(hashes), config=config, files=hashes)
        if old != lock:
            changes[project/LOCK] = encode(lock)
            print(f"  update {LOCK} ({lock['revision']})")
    if dry_run:
        print('Preview only. No files changed.' if changes else 'Already up to date.')
        return
    commit_files(changes)
    check(project, addon)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--version', action='version', version=VERSION)
    cmds = parser.add_subparsers(dest='command', required=True)
    for name, help_text in [
        ('init', 'Create a manifest, optionally scaffold a runnable addon'),
        ('add', 'Extend the component and icon selection'),
        ('check', 'Verify manifest, TOC, installed files and lock without writing'),
        ('build', 'Materialize the pinned runtime beside the TOC'),
        ('upgrade', 'Preview changes to this library version, or accept with --pin'),
    ]:
        cmd = cmds.add_parser(name, help=help_text)
        cmd.add_argument('project', type=Path, help='Directory containing SoaringUI.json')
        if name == 'init':
            cmd.add_argument('--starter', action='store_true', help='Also generate Main.lua and a TOC')
        elif name == 'add':
            cmd.add_argument('components', nargs='*')
            cmd.add_argument('--icons', nargs='+', default=[])
        else:
            cmd.add_argument('--addon-dir', type=Path, help='TOC directory relative to the project')
        if name in ('upgrade', 'build'):
            flags = cmd.add_mutually_exclusive_group()
            flags.add_argument('--pin', action='store_true', help='Accept reviewed changes to the lock')
            flags.add_argument('--dry-run', action='store_true', help='Preview without writing')
    args = parser.parse_args()
    project = args.project.resolve()
    try:
        if args.command == 'init':
            initialize(project, args.starter)
        elif args.command == 'add':
            add(project, args.components, args.icons)
        else:
            addon = addon_dir(project, args.addon_dir)
            if args.command == 'check':
                check(project, addon)
            else:
                upgrade = args.command == 'upgrade'
                build(project, addon, upgrade, args.pin, args.dry_run or (upgrade and not args.pin))
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
