"""Build-time dependencies. Private modules supply locals in the same Lua chunk."""
import json
from graphlib import TopologicalSorter

BASE = ('Core', 'Motion', 'Drawing')
DEPENDENCIES = {
    'Surface': (), 'Text': (), 'Icon': (), 'Logo': (),
    'RoleCounts': ('Surface', 'Text'),
    'Button': ('Surface', 'Text', 'Icon'),
    'SlidingSegments': ('Button',),
    'SegmentedControl': ('Surface', 'Text'),
    'SelectTrigger': ('Button',),
    'Scrollbar': ('Surface',),
    'ScrollArea': ('Scrollbar',),
    'OverlayStack': (),
    'Drawer': ('Surface', '_Menu'),
    '_Escape': (),
    '_Menu': ('_Escape',),
    'Popover': ('Surface', '_Menu'),
    'ContextMenu': ('Button', '_Menu'),
    '_Fields': (),
    'TextArea': ('Surface', 'Text', '_Fields'),
    'Input': ('Button', '_Fields'),
    '_Emblem': ('Surface',),
    'MinimapButton': ('Logo', '_Emblem'),
    'Tooltip': ('Surface', 'Text'),
    '_Toggle': ('Surface', 'Text'),
    'Checkbox': ('_Toggle', 'Icon'),
    'Switch': ('_Toggle',),
    'Dropdown': ('SelectTrigger', 'Popover'),
    'Slider': ('Surface', 'Text'),
    'Window': ('Surface',),
    'Dialog': ('Surface', '_Escape'),
    'Toast': ('Surface', 'Text'),
    'Tabs': ('SlidingSegments',),
    'Sidebar': ('Button',),
    'RowPool': (),
    'ListView': ('Button', 'ScrollArea', 'RowPool'),
    'Table': ('ListView',),
    '_Bar': ('Surface',),
    'Bar': ('_Bar',),
    'Header': ('_Bar', 'Button'),
    '_Texture': (),
    '_Atlas': ('_Texture', '_Emblem'),
    'RoleIcon': ('_Atlas',),
    'ClassIcon': ('_Atlas',),
    'ClassText': ('Text',),
    'QualityText': ('Text',),
    'Money': ('Text',),
    'ItemIcon': ('_Texture', '_Emblem'),
}
COMPONENTS = {name for name in DEPENDENCIES if not name.startswith('_')}
TEXTURES = {
    'refresh': 'Refresh.tga', 'usersThree': 'UsersThree.tga',
    'gearSix': 'GearSix.tga', 'xRegular': 'XRegular.tga',
    'plus': 'PlusRegular.tga', 'user': 'User.tga',
}
# Include all optional built-in states, even when the host sets options at runtime.
BUILTINS = {'Header': ('gearSix', 'usersThree'), 'Logo': ('usersThree',)}


def resolve(components, icons):
    selected = set()
    pending = list(components)
    while pending:
        name = pending.pop()
        if name not in selected:
            selected.add(name)
            pending.extend(DEPENDENCIES[name])
    # Stable order across configuration permutations, including shared locals.
    modules = [name for name in TopologicalSorter(DEPENDENCIES).static_order() if name in selected]
    textures = set(icons)
    for name in modules:
        textures.update(BUILTINS.get(name, ()))
    return [*BASE, *modules], textures


def read_config(path, version):
    return validate_config(json.loads(path.read_text(encoding='utf-8-sig')), version)


def validate_config(config, version):
    if not isinstance(config, dict) or set(config) - {'version', 'components', 'icons'}:
        raise ValueError('Expected an object with version, components and optional icons')
    if config.get('version') != version:
        raise ValueError(f'Expected SoaringUI version {version}')
    for key, allowed in [('components', COMPONENTS), ('icons', TEXTURES.keys())]:
        values = config.get(key, [] if key == 'icons' else None)
        if not isinstance(values, list) or not all(isinstance(v, str) for v in values):
            raise ValueError(f'{key} must be an array of names')
        unknown = set(values) - allowed
        if unknown:
            raise ValueError(f'Unknown {key}: {", ".join(sorted(unknown))}')
    return config['components'], config.get('icons', [])
