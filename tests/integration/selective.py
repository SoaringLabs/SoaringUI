"""Check standalone modules, dependency closure, asset pruning and pinned packaging."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'scripts'))
import build as build_mod
from build import DIST, RESERVED, VERSION, render
from components import BASE, COMPONENTS, DEPENDENCIES, TEXTURES, resolve
from embed import package, runtime

assert {p.stem for p in (ROOT/'src/lua').glob('*.lua')} == set(BASE) | set(DEPENDENCIES)
assert {p.name for p in (ROOT/'src/assets/icons').glob('*.tga')} == set(TEXTURES.values())
full = DIST/f'SoaringUI-{VERSION}.zip'
reserved_snapshots = {
    DIST/f'{name}-{VERSION}.zip': (DIST/f'{name}-{VERSION}.zip').read_bytes()
    for name in RESERVED if (DIST/f'{name}-{VERSION}.zip').exists()
}
assert full in reserved_snapshots

with TemporaryDirectory() as folder:
    work = Path(folder)
    lua = work/'SoaringUI.lua'
    lua_bin = os.getenv('LUA', 'lua')
    for name in sorted(COMPONENTS):
        parts, icons = resolve([name], [])
        code = render(parts, icons)
        assert set(re.findall(r'DS\.create(\w+)', code)) == COMPONENTS.intersection(parts), name
        lua.write_text(code, encoding='utf-8')
        subprocess.run([lua_bin, 'tests/lua/individual.lua', lua, name],
                       cwd=ROOT, check=True)
    print('PASS', len(COMPONENTS), 'isolated Lua constructors')

    config = work/'SoaringUI.json'
    target = work/'custom.zip'

    def run_cli(*args, error=None):
        result = subprocess.run([sys.executable, ROOT/'scripts/build.py', *args],
                                cwd=work, capture_output=True, text=True)
        if error:
            assert result.returncode and error in result.stderr, result.stderr
        else:
            assert result.returncode == 0 and 'bytes' in result.stdout, result.stderr
        return result

    def build_cfg(data, error=None, out=target):
        config.write_text(json.dumps(data), encoding='utf-8')
        return run_cli('--config', config, '--output', out, error=error)

    minimal = json.loads((ROOT/'examples/configs/Minimal.json').read_text(encoding='utf-8'))
    build_cfg(minimal)
    files, lock = runtime(target)
    assert set(files) == {'Media.lua','LICENSE','Phosphor-LICENSE.txt','Refresh.tga','SoaringUI.lua'}
    assert b'GearSix.tga' not in files['SoaringUI.lua']
    assert len(files['SoaringUI.lua']) < len(runtime(full)[0]['SoaringUI.lua'])

    # Duplicate/reordered components yield the exact same lock.
    build_cfg(dict(minimal, components=['Dialog','Button','Dialog']))
    assert runtime(target)[1] == lock

    # UTF-8 BOM is accepted and produces the identical runtime.
    config.write_bytes(b'\xef\xbb\xbf' + json.dumps(minimal).encode('utf-8'))
    run_cli('--config', config, '--output', target)
    assert runtime(target)[1] == lock

    for recipe in sorted((ROOT/'examples/patterns').glob('*.json')):
        build_cfg(json.loads(recipe.read_text(encoding='utf-8')))
        lua.write_bytes(runtime(target)[0]['SoaringUI.lua'])
        subprocess.run([lua_bin, 'tests/lua/patterns.lua', lua, recipe.stem], cwd=ROOT, check=True)
    hosts = []
    for profile in ['RallyCall', 'LootBook']:
        build_cfg(json.loads((ROOT/'examples/configs'/f'{profile}.json').read_text(encoding='utf-8')))
        path = work/f'{profile}.lua'
        path.write_bytes(runtime(target)[0]['SoaringUI.lua'])
        hosts.append(path)
    subprocess.run([lua_bin, 'tests/lua/coexist.lua', *hosts, VERSION, VERSION, 'LootBook'],
                   cwd=ROOT, check=True)

    saved = target.read_bytes()

    # Schema errors, malformed JSON (with and without BOM), invalid UTF-8 and CLI misuse never overwrite target.
    for key, value in [('components',['_Escape']), ('icons',['bad']), ('version','unknown'),
                       ('components','Button'), ('icons',[1]), ('typo',[])]:
        build_cfg(dict(minimal, **{key:value}), 'version' if key=='typo' else key)
        assert target.read_bytes() == saved
    build_cfg({'version': VERSION}, 'components')
    assert target.read_bytes() == saved

    for raw in (b'{not json', b'\xef\xbb\xbf{not json', b'[]', b'\xff\xfe'):
        config.write_bytes(raw)
        result = subprocess.run([sys.executable, ROOT/'scripts/build.py', '--config', config,
                                 '--output', target], cwd=work, capture_output=True, text=True)
        assert result.returncode and result.stderr.strip()
        assert target.read_bytes() == saved

    run_cli('--config', work/'missing.json', '--output', target, error='missing.json')
    assert target.read_bytes() == saved

    config.write_text(json.dumps(minimal), encoding='utf-8')
    run_cli('--output', target, error='--output requires --config')
    run_cli('--runtime-only', '--output', target, error='--output requires --config')
    run_cli('--runtime-only', '--config', config, error='not allowed with argument')
    run_cli('--config', config, '--runtime-only', '--output', target, error='not allowed with argument')
    not_zip = work/'custom.txt'
    run_cli('--config', config, '--output', not_zip, error='separate .zip output')
    assert not not_zip.exists()
    dir_zip = work/'dir.zip'
    dir_zip.mkdir()
    run_cli('--config', config, '--output', dir_zip, error='separate .zip output')
    assert target.read_bytes() == saved

    # Config self-overwrite (exact, case variant, symlink, hardlink) is rejected without modifying config.
    cfg_zip = work/'SoaringUI.zip'
    cfg_bytes = json.dumps(minimal).encode('utf-8')
    cfg_zip.write_bytes(cfg_bytes)
    cfg_symlink = work/'cfg-alias.zip'
    cfg_symlink.symlink_to(cfg_zip)
    cfg_hardlink = work/'cfg-hard.zip'
    os.link(cfg_zip, cfg_hardlink)
    for bad_out in (cfg_zip, work/'soaringui.zip', cfg_symlink, cfg_hardlink):
        run_cli('--config', cfg_zip, '--output', bad_out, error='separate .zip output')
    assert cfg_zip.read_bytes() == cfg_bytes

    # Reserved dist archives (exact, case variants, directory case variant, symlink dir/file aliases).
    dist_alias = work/'dist-alias'
    dist_alias.symlink_to(DIST)
    full_alias = work/'full-alias.zip'
    full_alias.symlink_to(full)
    for bad_out in (
        DIST/f'SoaringUI-{VERSION}.zip',
        DIST/f'soaringui-{VERSION}.zip',
        DIST/f'SOARINGUIGALLERY-{VERSION}.ZIP',
        DIST/f'soaringui-source-{VERSION}.zip',
        ROOT/'DIST'/f'soaringui-{VERSION}.zip',
        dist_alias/f'SoaringUI-{VERSION}.zip',
        dist_alias/f'soaringuigallery-{VERSION}.zip',
        dist_alias/f'SOARINGUI-SOURCE-{VERSION}.ZIP',
        full_alias,
    ):
        run_cli('--config', config, '--output', bad_out, error='separate from the full build')

    # Non-existent reserved targets and hardlinks tested against an isolated fake DIST without touching dist/.
    fake_dist = work/'fake-dist'
    original_dist = build_mod.DIST
    try:
        build_mod.DIST = fake_dist
        for missing_out in (
            fake_dist/f'soaringui-{VERSION}.zip',
            work/'FAKE-DIST'/f'SoaringUIGallery-{VERSION}.zip',
        ):
            try:
                build_mod.build_custom(config, missing_out)
            except ValueError as error:
                assert 'separate from the full build' in str(error)
            else:
                raise AssertionError(f'Accepted reserved output {missing_out}')
        assert not fake_dist.exists()

        fake_dist.mkdir()
        fake_full = fake_dist/f'SoaringUI-{VERSION}.zip'
        fake_full.write_bytes(b'sentinel')
        hard_full = work/'hard-full.zip'
        os.link(fake_full, hard_full)
        fake_alias = work/'fake-alias'
        fake_alias.symlink_to(fake_dist)
        for bad_out in (
            hard_full,
            fake_alias/f'soaringui-source-{VERSION}.zip',
            fake_alias/f'SOARINGUIGALLERY-{VERSION}.ZIP',
        ):
            try:
                build_mod.build_custom(config, bad_out)
            except ValueError as error:
                assert 'separate from the full build' in str(error)
            else:
                raise AssertionError(f'Accepted reserved output {bad_out}')
        assert fake_full.read_bytes() == b'sentinel'

        # dist/custom/SoaringUI-{VERSION}.zip remains allowed even with the same filename.
        custom_same_name = fake_dist/'custom'/f'SoaringUI-{VERSION}.zip'
        build_mod.build_custom(config, custom_same_name)
        assert runtime(custom_same_name)[1] == lock
    finally:
        build_mod.DIST = original_dist

    # Default output path (dist/custom/SoaringUI-{VERSION}.zip) works and restores prior state.
    custom_dir = DIST/'custom'
    default_out = custom_dir/f'SoaringUI-{VERSION}.zip'
    had_custom_dir = custom_dir.exists()
    default_backup = default_out.read_bytes() if default_out.exists() else None
    try:
        res = run_cli('--config', config)
        assert str(default_out) in res.stdout
        assert runtime(default_out)[1] == lock
        run_cli('--config', config, '--output', dist_alias/'custom'/f'SoaringUI-{VERSION}.zip')
        assert runtime(default_out)[1] == lock
    finally:
        if default_backup is not None:
            default_out.write_bytes(default_backup)
        elif default_out.exists():
            default_out.unlink()
        if not had_custom_dir and custom_dir.exists():
            custom_dir.rmdir()

    # Empty components list prints '-' and produces a base-only runtime that loads cleanly in Lua.
    empty_res = build_cfg({'version': VERSION, 'components': []})
    assert 'Components: -' in empty_res.stdout
    assert 'Added dependencies: -' in empty_res.stdout
    assert 'Textures: -' in empty_res.stdout
    empty_files, _ = runtime(target)
    assert set(empty_files) == {'Media.lua', 'LICENSE', 'Phosphor-LICENSE.txt', 'SoaringUI.lua'}
    assert not re.findall(rb'DS\.create\w+', empty_files['SoaringUI.lua'])
    lua.write_bytes(empty_files['SoaringUI.lua'])
    subprocess.run([lua_bin, '-', lua, VERSION], cwd=ROOT, check=True, text=True, input="""
dofile("tests/lua/mock.lua")
local ns = {}
assert(loadfile(arg[1]))("BaseOnly", ns)
assert(ns.SoaringUI.version == arg[2])
assert(not ns.SoaringUI.createButton and ns.SoaringUI.addDivider)
local line = ns.SoaringUI.addDivider(UIParent, "HORIZONTAL", {length=40})
assert(line:GetWidth() == 40)
""")
    empty_icon_res = build_cfg({'version': VERSION, 'components': [], 'icons': ['refresh']})
    assert 'Components: -' in empty_icon_res.stdout
    assert 'Textures: refresh' in empty_icon_res.stdout
    assert {f for f in runtime(target)[0] if f.endswith('.tga')} == {'Refresh.tga'}

    # Automatic built-in texture inclusion for Dialog (none), Logo, MinimapButton and Header.
    build_cfg({'version': VERSION, 'components': ['Dialog']})
    assert not any(f.endswith('.tga') for f in runtime(target)[0])
    logo_res = build_cfg({'version': VERSION, 'components': ['Logo']})
    assert 'Textures: usersThree' in logo_res.stdout
    assert {f for f in runtime(target)[0] if f.endswith('.tga')} == {'UsersThree.tga'}
    mini_res = build_cfg({'version': VERSION, 'components': ['MinimapButton']})
    assert 'Added dependencies: Logo, Surface' in mini_res.stdout
    assert 'Textures: usersThree' in mini_res.stdout
    assert {f for f in runtime(target)[0] if f.endswith('.tga')} == {'UsersThree.tga'}
    build_cfg({'version': VERSION, 'components': ['Window','Header','Bar','Button','Text']})
    assert {f for f in runtime(target)[0] if f.endswith('.tga')} == {'GearSix.tga','UsersThree.tga'}

    addon = work/'SoaringStarter'
    shutil.copytree(ROOT/'examples'/addon.name, addon)
    output = work/'addon.zip'
    package(addon, target, output, pin=True)
    package(addon, target, output)
    with ZipFile(output) as archive:
        assert not any(n.endswith('Refresh.tga') for n in archive.namelist())
    build_cfg(json.loads((ROOT/'examples/configs/RallyCall.json').read_text(encoding='utf-8')))
    assert b'function DS.createTable(' not in runtime(target)[0]['SoaringUI.lua']
    try:
        package(addon, target, output)
    except SystemExit as error:
        assert 'SoaringUI.lock' in str(error)
    else:
        raise AssertionError('Accepted a different component set')

    for path, content in reserved_snapshots.items():
        assert path.read_bytes() == content, path
print('PASS custom ZIP, dependency order, textures, BOM, empty list, guards, CLI, lock and full build isolation')
