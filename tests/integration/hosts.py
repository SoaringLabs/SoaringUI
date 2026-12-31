"""Exercise host verifier failures without requiring either private checkout."""
from hashlib import sha256
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'scripts'))

from integration import (INPUTS, VERSION, check_host, check_package, check_selection,
                         copy_host, copy_inputs, expect_version)
from soaringui import encode, fingerprint, load


class Hosts(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.spec = load(ROOT/'examples/configs/LootBook.json')

    def test_selections(self):
        # A host can still be on the previous release. Order has no meaning.
        host = dict(self.spec, version='0.9.0', components=self.spec['components'][::-1])
        check_selection('LootBook', host, self.spec)
        with self.assertRaisesRegex(ValueError, 'missing .*Scrollbar'):
            check_selection('LootBook', host, dict(self.spec, components=[
                part for part in self.spec['components'] if part != 'Scrollbar']))
        with self.assertRaisesRegex(ValueError, 'extra .*gearSix'):
            check_selection('LootBook', host, dict(self.spec, icons=['gearSix']))
        rally = load(ROOT/'examples/configs/RallyCall.json')
        self.assertIn('OverlayStack', rally['components'])
        self.assertIn('RowPool', self.spec['components'])

    def test_dirty_host(self):
        (self.root/'SoaringUI.json').write_bytes(encode(self.spec))
        hashes = {name: sha256(b'original').hexdigest()
                  for name in ['LICENSE', 'Phosphor-LICENSE.txt', 'SoaringUI.lua']}
        for name in ['LICENSE', 'Phosphor-LICENSE.txt']:
            (self.root/name).write_bytes(b'original')
        lock = dict(version=VERSION, revision='test', files=hashes, config=fingerprint(self.spec))
        (self.root/'SoaringUI.lock').write_bytes(encode(lock))
        self.assertEqual(check_host('LootBook', self.root, self.root), VERSION)
        (self.root/'SoaringUI.lua').write_text('edited')
        with self.assertRaisesRegex(ValueError, 'SoaringUI.lua'):
            check_host('LootBook', self.root, self.root)
        (self.root/'SoaringUI.lua').unlink()
        (self.root/'LICENSE').unlink()
        with self.assertRaisesRegex(ValueError, 'LICENSE'):
            check_host('LootBook', self.root, self.root)
        (self.root/'SoaringUI.lock').write_bytes(encode(dict(lock, config='out of date')))
        with self.assertRaisesRegex(ValueError, 'manifest'):
            check_host('LootBook', self.root, self.root)

    def test_offline_inputs(self):
        dest = self.root/'scratch'
        with self.assertRaisesRegex(ValueError, 'Data.lua'):
            copy_inputs(self.root, dest, INPUTS)
        for name in [*INPUTS, 'output/LootBook.zip', 'output/backup.lua']:
            file = self.root/name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text('original')
        copy_inputs(self.root, dest, INPUTS)
        self.assertEqual({str(p.relative_to(dest)) for p in dest.rglob('*') if p.is_file()}, set(INPUTS))
        (dest/INPUTS[0]).write_text('scratch')
        self.assertEqual((self.root/INPUTS[0]).read_text(), 'original')
        (self.root/INPUTS[0]).unlink()
        (self.root/INPUTS[0]).symlink_to('backup.lua')
        with self.assertRaisesRegex(ValueError, 'unlinked'):
            copy_inputs(self.root, dest, INPUTS)

    def test_lootbook_checkout(self):
        # A new test module should travel with the host without a runner edit.
        expected = {'SoaringUI.json', 'SoaringUI.lock', 'tools/test.py', 'tools/soaring_ui.py',
                    'tools/test_scrollbar.lua', 'tools/test_another_view.lua', 'data/boss-order.tsv',
                    'data/boss-triggers.tsv', 'addon/LootBook/LootBook.toc', 'addon/LootBook/Main.lua'}
        for name in expected | {'output/LootBook.zip', 'tools/research.lua', 'community/Community.lua',
                                'addon/LootBook/Main.lua.bak', 'backups/LootBook.lua'}:
            file = self.root/name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text('source')
        dest = self.root/'scratch'
        copy_host('LootBook', self.root, dest)
        self.assertEqual({str(p.relative_to(dest)) for p in dest.rglob('*') if p.is_file()}, expected)

    def test_guard_and_archive(self):
        test = self.root/'guard'
        test.write_text('assert(ns.SoaringUI.version=="0.9.0" and ns.active)')
        expect_version(test, '0.9.0')
        self.assertEqual(test.read_text(), f'assert(ns.SoaringUI.version=="{VERSION}" and ns.active)')
        with self.assertRaisesRegex(ValueError, 'assertion'):
            expect_version(test, '0.9.0')
        archive = self.root/'LootBook.zip'
        with ZipFile(archive, 'w') as package:
            package.writestr('LootBook/Data.lua', b'changed')
        with self.assertRaisesRegex(ValueError, 'Data.lua'):
            check_package(archive, 'LootBook', {'Data.lua': sha256(b'original').hexdigest()}, self.root)


if __name__ == '__main__':
    unittest.main()
