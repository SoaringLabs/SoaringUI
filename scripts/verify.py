"""Build and verify SoaringUI. Add --hosts to exercise local sibling addons too."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def lua51():
    candidates = [os.environ['LUA']] if 'LUA' in os.environ else ['lua5.1', 'lua51', 'lua']
    for candidate in candidates:
        path = shutil.which(candidate)
        if path and not subprocess.run([path, '-e', 'assert(_VERSION=="Lua 5.1")'],
                                       capture_output=True).returncode:
            return str(Path(path).absolute())
    raise SystemExit('Lua 5.1 required. Set LUA to a Lua 5.1 executable.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hosts', action='store_true', help='Also verify RallyCall and LootBook')
    args = parser.parse_args()
    lua = lua51()

    def run(*args):
        subprocess.run(args, cwd=ROOT, check=True, env={**os.environ, 'LUA': lua})

    run(sys.executable, 'scripts/build.py')
    run('node', 'tests/integration/examples.cjs')
    for name in ['api', 'run', 'motion', 'overlays', 'lists', 'patterns']:
        run(lua, f'tests/lua/{name}.lua')
    for name in ['distribution', 'embed', 'selective', 'cli']:
        run(sys.executable, f'tests/integration/{name}.py')
    if args.hosts:
        run(sys.executable, 'scripts/integration.py')


if __name__ == '__main__':
    main()
