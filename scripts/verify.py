"""Build and verify SoaringUI. Add --hosts to exercise local sibling addons too."""
import argparse
import os
import subprocess
import sys

from integration import ROOT, host_options, host_python, lua51, verify_hosts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hosts', action='store_true', help='Also verify RallyCall and LootBook')
    host_options(parser.add_argument_group('Paths for --hosts'))
    args = parser.parse_args()
    python = host_python(args) if args.hosts else None
    with lua51(python) as lua:
        def run(*cmd):
            subprocess.run(cmd, cwd=ROOT, check=True, env={**os.environ, 'LUA': lua})

        run(sys.executable, 'scripts/build.py')
        run('node', 'tests/integration/examples.cjs')
        for name in ['api', 'run', 'motion', 'interactions', 'overlays', 'lists', 'patterns']:
            run(lua, f'tests/lua/{name}.lua')
        for name in ['distribution', 'embed', 'selective', 'cli', 'hosts']:
            run(sys.executable, f'tests/integration/{name}.py')
        if args.hosts:
            verify_hosts(args, python, lua)


if __name__ == '__main__':
    main()
