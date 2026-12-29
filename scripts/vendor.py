"""Read-only compatibility alias. Use soaringui.py upgrade PROJECT for changes."""
import argparse
from build import ROOT
from soaringui import addon_dir, check

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('addon', choices=['RallyCall', 'LootBook'])
    args = parser.parse_args()
    project = ROOT.parent / args.addon
    try:
        check(project, addon_dir(project, None))
    except (ValueError, OSError) as error:
        parser.error(str(error))
