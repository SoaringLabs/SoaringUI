"""End-to-end direct embedding in both host layouts, without the host repos."""
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
CLI = ROOT/'scripts/soaringui.py'
VERSION = (ROOT/'VERSION').read_text().strip()


def invoke(*args, error=None):
    proc = subprocess.run([sys.executable, CLI, *args], text=True, capture_output=True)
    if error is None:
        assert proc.returncode == 0, proc.stderr
    else:
        assert proc.returncode != 0 and error in proc.stderr and 'Traceback' not in proc.stderr, proc.stderr
    return proc.stdout


def snapshot(project):
    return {p: (p.read_bytes(), p.stat().st_mtime_ns) for p in project.rglob('*') if p.is_file()}


with TemporaryDirectory() as tmp:
    work = Path(tmp)
    project = work/'MyAddon'
    assert invoke('--version').strip() == VERSION
    invoke('init', project, '--starter')
    invoke('init', project, '--starter', error='empty folder')
    invoke('init', project, error='integration already exists')
    invoke('check', project, error='Missing SoaringUI.lock')
    invoke('build', project, error='--pin')
    untouched = snapshot(project)
    for cmd in [('upgrade',), ('upgrade', '--dry-run'), ('build', '--dry-run')]:
        assert 'Preview only' in invoke(cmd[0], project, *cmd[1:])
        assert snapshot(project) == untouched
    invoke('build', project, '--pin')
    invoke('check', project)
    subprocess.run([os.getenv('LUA', 'lua'), '-', project], cwd=ROOT, check=True, text=True, input="""
local frames = dofile("tests/lua/mock.lua")
local ns = {}
for line in io.lines(arg[1].."/MyAddon.toc") do
    if line:match("%.lua$") then assert(loadfile(arg[1].."/"..line))("MyAddon", ns) end
end
assert(ns.SoaringUI and not ns.DS and not ns.SoaringUI.createDialog)
local win
for _, frame in ipairs(frames) do if frame.name=="MyAddonWindow" then win=frame end end
assert(not win:IsShown() and SLASH_MYADDON1=="/myaddon")
SlashCmdList.MYADDON()
assert(win:IsShown())
""")
    untouched = snapshot(project)
    invoke('build', project)
    invoke('add', project, 'Missing', error='Unknown components')
    invoke('add', project, '--icons', 'Missing', error='Unknown icons')
    assert snapshot(project) == untouched
    invoke('add', project, 'Dialog', 'Dialog', '--icons', 'refresh')
    invoke('check', project, error='differs')
    invoke('build', project, error='--pin')
    invoke('build', project, '--pin')
    assert (project/'Refresh.tga').is_file()
    runtime = project/'SoaringUI.lua'
    original = runtime.read_bytes()
    assert b'function DS.createDialog(' in original
    runtime.unlink()
    invoke('build', project)
    assert runtime.read_bytes() == original
    runtime.write_bytes(original + b'-- local change')
    untouched = snapshot(project)
    invoke('upgrade', project, '--pin', error='local change')
    invoke('build', project, error='local change')
    invoke('check', project, error='modified')
    assert snapshot(project) == untouched
    runtime.write_bytes(original)
    license_path = project/'LICENSE'
    license_path.unlink()
    license_path.symlink_to(runtime)
    invoke('build', project, '--pin', error='regular file')
    assert runtime.read_bytes() == original
    license_path.unlink()
    invoke('build', project)
    invoke('build', project, '--addon-dir', '../unsafe', error='inside the project')
    lock = project/'SoaringUI.lock'
    info = json.loads(lock.read_text())
    info['files']['../file'] = '0'*64
    lock.write_text(json.dumps(info))
    invoke('check', project, error='Invalid SoaringUI.lock')
    lock.write_text('{"version":"1","sha256":{}}')
    invoke('upgrade', project, '--pin', error='embed.py')

    for name in ['RallyCall', 'LootBook']:
        project = work/name
        addon = project if name == 'RallyCall' else project/'addon'/name
        addon.mkdir(parents=True)
        toc = addon/(name+'.toc')
        toc.write_text('SoaringUI.lua\nMain.lua\n')
        config = project/'SoaringUI.json'
        spec = json.loads((ROOT/f'examples/configs/{name}.json').read_text())
        spec['version'] = '0.2.0'
        config.write_text(json.dumps(spec))
        # A direct-host v0.2 fixture uses the original config digest and file map.
        (addon/'SoaringUI.lua').write_bytes(b'-- SoaringUI 0.2.0 | fixture')
        for file in ['LICENSE', 'Phosphor-LICENSE.txt']:
            shutil.copyfile(ROOT/file, addon/file)
        files = {file.name: sha256(file.read_bytes()).hexdigest() for file in addon.iterdir()
                 if file.name in ['SoaringUI.lua', 'LICENSE', 'Phosphor-LICENSE.txt']}
        (project/'SoaringUI.lock').write_text(json.dumps({
            'version': '0.2.0', 'config': sha256(json.dumps(spec, sort_keys=True).encode()).hexdigest(),
            'revision': 'old', 'files': files,
        }))
        invoke('check', project)
        lock = project/'SoaringUI.lock'
        previous = lock.read_bytes()
        previous_lua = (addon/'SoaringUI.lua').read_bytes()
        wrong = b'-- SoaringUI 0.1.0 | fixture'
        (addon/'SoaringUI.lua').write_bytes(wrong)
        info = json.loads(previous)
        info['files']['SoaringUI.lua'] = sha256(wrong).hexdigest()
        lock.write_text(json.dumps(info))
        invoke('check', project, error='Runtime header')
        (addon/'SoaringUI.lua').write_bytes(previous_lua)
        lock.write_bytes(previous)
        config.write_text(json.dumps(dict(spec, version='99.0.0')))
        untouched = snapshot(project)
        invoke('upgrade', project, '--pin', error='newer version')
        assert snapshot(project) == untouched
        config.write_text(json.dumps(spec))
        untouched = snapshot(project)
        invoke('build', project, '--pin', error='version')
        assert f'0.2.0 -> {VERSION}' in invoke('upgrade', project, '--dry-run')
        assert snapshot(project) == untouched
        invoke('upgrade', project, '--pin')
        invoke('check', project, '--addon-dir', addon.relative_to(project))
        invoke('build', project)
        assert f'-- SoaringUI {VERSION} |' in (addon/'SoaringUI.lua').read_text()
        assert json.loads(config.read_text())['version'] == VERSION
        assert not (addon/'DesignSystem.lua').exists()
        toc.write_text('Main.lua\n')
        invoke('check', project, error='List SoaringUI.lua')
print('PASS CLI starter, both host layouts, 0.2 migration, read-only preview, lock, drift and path guards')
