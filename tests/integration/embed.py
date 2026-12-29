"""Build a standalone host and load the packaged files in TOC order."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2]
version = (root/'VERSION').read_text().strip()
library = root/'dist'/f'SoaringUI-{version}.zip'
sample = root/'examples'/'SoaringStarter'

with TemporaryDirectory() as folder:
    work = Path(folder)
    addon = work/sample.name
    shutil.copytree(sample,addon)
    tool = work/'embed.py'
    shutil.copyfile(root/'scripts'/'embed.py',tool)
    output = work/'test.zip'

    def build(*flags, source=library, error=None):
        result = subprocess.run([sys.executable,tool,addon,'--library',source,'--output',output,*flags],
                                cwd=work,capture_output=True,text=True)
        if error:
            assert result.returncode and error in result.stderr, result.stderr
        else:
            assert result.returncode == 0, result.stderr

    build()
    lock = addon/'SoaringUI.lock'
    lock.unlink()
    build(error='SoaringUI.lock')
    build('--pin')
    assert lock.read_bytes() == (sample/lock.name).read_bytes()
    assert sorted(f.name for f in addon.iterdir()) == ['Main.lua','SoaringStarter.toc','SoaringUI.lock']
    (addon/'.env').write_text('private')
    build()
    original = output.read_bytes()
    build()
    assert output.read_bytes() == original
    altered = work/'altered.zip'
    with ZipFile(library) as src, ZipFile(altered,'w') as dest:
        for name in src.namelist():
            dest.writestr(name,src.read(name)+(b'\n' if name.endswith('.lua') else b''))
    build(source=altered,error='SoaringUI.lock')
    assert output.read_bytes()==original
    with ZipFile(output) as z:
        assert z.testzip() is None
        assert len(z.namelist()) == 12
        assert all(n.startswith('SoaringStarter/Libs/SoaringUI/') or
                   n in ('SoaringStarter/Main.lua','SoaringStarter/SoaringStarter.toc') for n in z.namelist())
        z.extractall(work/'installed')
    subprocess.run([os.getenv('LUA','lua'),'-',work/'installed'/sample.name],cwd=root,check=True,
                   text=True,input=r"""
local frames=dofile('tests/lua/mock.lua')
local ns={}
for line in io.lines(arg[1]..'/SoaringStarter.toc') do
    if line:match('%.lua$') then
        assert(loadfile(arg[1]..'/'..line:gsub('\\','/')))('SoaringStarter',ns)
    end
end
assert(ns.SoaringUI and not ns.DS)
assert(ns.SoaringUI.media.refresh=='Interface\\AddOns\\SoaringStarter\\Libs\\SoaringUI\\Refresh.tga')
local win,button,status,header
for _,f in ipairs(frames) do
    if f.dragButton and f.close then header=f end
    if f:GetText()=='准备就绪' then status=f end
    if f.name=='SoaringStarterWindow' then win=f end
    if f.caption and f.caption:GetText()=='记录一次' then button=f end
end
assert(not win:IsShown())
SlashCmdList.SOARINGSTARTER()
assert(win:IsShown())
assert(header:GetParent()==win.body and button.point[3]==-header:GetHeight()-16)
header:OnDragStart()
assert(win.moving)
header:OnDragStop()
assert(not win.moving)
button:OnClick()
assert(status:GetText()=='已记录 1 次')
SlashCmdList.SOARINGSTARTER()
assert(not win:IsShown())
""")
print('PASS standalone addon, pinned dependency, TOC, media paths and starter interactions')
