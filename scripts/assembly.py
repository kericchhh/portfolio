import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy

from mainframe import casings, core, head, movable, structure
from mainframe.baking import cull
from mainframe.export import encode, write
from mainframe.layout import BLADES, DRAWER_LEVELS


def build():
    parts = {
        'Chassis': structure.chassis(),
        'Base': structure.base(),
        'CasingLeft': casings.casing_left(),
        'CasingRight': casings.casing_right(),
        'Head': head.head(),
        'Display': head.display(),
        'Keyboard': movable.keyboard(),
        'Card': head.card(),
        'Core': core.core(),
    }
    parts |= {f'Blade{index + 1}': movable.blade(index) for index in range(BLADES)}
    parts |= {f'Drawer{index + 1}': movable.drawer(index) for index in range(len(DRAWER_LEVELS))}
    return parts


bpy.ops.wm.read_factory_settings(use_empty=True)
solids = build()
anchored = {'Chassis': [solids['Core']], 'Core': [solids['Chassis']]}
model = {name: cull(item, anchored.get(name, ())) for name, item in solids.items()}
for name, item in model.items():
    print(f'{name:12}{len(solids[name].faces):7} triangles, {len(item.faces):6} visible')
print(f'{"total":12}{sum(len(item.faces) for item in solids.values()):7} triangles, {sum(len(item.faces) for item in model.values()):6} visible')
write(model, encode(model, solids), head.screen_quad(), Path.cwd() / 'assembly-raw.glb')
