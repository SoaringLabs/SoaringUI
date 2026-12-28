"""Exercise real consumer suites against isolated copies of their working files."""
from pathlib import Path
import tempfile, subprocess, shutil, os
from build import build, ROOT, DIST

build()
with tempfile.TemporaryDirectory() as tmp:
    for name in ['RallyCall','LootBook']:
        src=ROOT.parent/name
        dst=Path(tmp)/name
        dst.mkdir()
        if name=='RallyCall':
            for x in [*src.glob('*.lua'),*src.glob('*.toc'),*src.glob('*.tga'),'Locales','tests']:
                x=src/x
                (shutil.copytree if x.is_dir() else shutil.copyfile)(x,dst/x.name)
            addon=dst
            commands=[[os.getenv('LUA','lua'),'tests/run.lua'],[os.getenv('LUA','lua'),'tests/run.lua','.','perf']]
        else:
            for name in ['addon','community','tools','data']:
                shutil.copytree(src/name,dst/name)
            addon=dst/'addon/LootBook'
            commands=[[src/'.venv/bin/python','tools/test.py']]
        shutil.copyfile(DIST/'SoaringUI/SoaringUI.lua',addon/'DesignSystem.lua')
        legacy_calls = ('createToggleChip(', 'createSearchBox(', 'createEmptyState(', 'createStatusBadge(')
        panel = (addon/'Panel.lua').read_text() if name == 'RallyCall' else ''
        if any(api in panel for api in legacy_calls):
            print('RallyCall: loading optional examples/recipes/LegacyControls.lua in the isolated copy',flush=True)
            with (addon/'DesignSystem.lua').open('a') as runtime:
                runtime.write('\n'+(ROOT/'examples/recipes/LegacyControls.lua').read_text())
        for cmd in commands:
            subprocess.run(cmd,cwd=dst,check=True)
