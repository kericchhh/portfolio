from math import radians

import bpy

from .baking import illuminate, occlude
from .layout import NEIGHBOURS, OPENINGS
from .solids import LAMP, SECTIONS, merge

SINK = -.02


def albedo(tone):
    value = tone / 255
    linear = ((value + .055) / 1.055) ** 2.4 if value > .04045 else value / 12.92
    return linear ** .5


def light(paint, spills):
    spill, layer = max(spills, default=(0, 0))
    if paint.finish == LAMP:
        spill, layer = 1, paint.layer
    reach = round(31 * spill ** .5)
    return (layer * 32 + reach) / 255 if reach else 0


def encode(model, solids):
    glow = [illuminate(model, solids, layer) for layer in range(len(OPENINGS))]
    colors = []
    for number, (name, item) in enumerate(model.items()):
        shelter = occlude(item, solids[name], [solids[other] for other in NEIGHBOURS.get(name, ())])
        corners = [paint for paint in item.paints for _ in range(3)]
        for corner, paint in enumerate(corners):
            spills = [(values[name][corner], layer) for layer, values in enumerate(glow)]
            colors += [albedo(paint.tone), round(shelter[corner] * 63) / 255, light(paint, spills), (paint.finish * 32 + number) / 255]
    return colors


def build(name, item):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, y, z + SINK) for x, y, z in item.vertices], [], item.faces)
    mesh.update()
    mesh.set_sharp_from_angle(angle=radians(40))
    mesh.polygons.foreach_set('use_smooth', [paint.smooth for paint in item.paints])
    part = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(part)
    return part


def add_screen(quad):
    (x0, x1, z0, z1), y = quad
    mesh = bpy.data.meshes.new('Screen')
    z0, z1 = z0 + SINK, z1 + SINK
    mesh.from_pydata([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [], [(0, 1, 2, 3)])
    layer = mesh.uv_layers.new(name='UVMap')
    for loop, uv in zip(layer.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = uv
    part = bpy.data.objects.new('Screen', mesh)
    bpy.context.collection.objects.link(part)
    part['width'], part['height'] = x1 - x0, z1 - z0


def write(parts, colors, quad, target):
    whole = build('Mainframe', merge(parts.values()))
    layer = whole.data.color_attributes.new(name='COLOR_0', type='FLOAT_COLOR', domain='CORNER')
    layer.data.foreach_set('color', colors)
    whole['parts'] = list(parts)
    whole['layers'] = list(SECTIONS)
    add_screen(quad)
    bpy.ops.export_scene.gltf(filepath=str(target), export_materials='NONE', export_extras=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=True)
