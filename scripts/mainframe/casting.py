from random import Random

import bmesh
import bpy
from mathutils import Matrix, Vector

from .solids import EDGE, LAMP, MACHINE, ROUGH, Paint, Solid, merge, solid

BEVEL = .015
GRID = .24
WEAR = 2
paints = []


def index_of(paint):
    if paint not in paints:
        paints.append(paint)
    return paints.index(paint)


def to_bmesh(item):
    mesh = bmesh.new()
    vertices = [mesh.verts.new(vertex) for vertex in item.vertices]
    for face, paint in zip(item.faces, item.paints):
        mesh.faces.new([vertices[index] for index in face]).material_index = index_of(paint)
    mesh.normal_update()
    return mesh


def to_solid(mesh):
    mesh.verts.index_update()
    vertices = [tuple(vertex.co) for vertex in mesh.verts]
    faces = [tuple(vertex.index for vertex in face.verts) for face in mesh.faces]
    result = Solid(vertices, faces, [paints[face.material_index] for face in mesh.faces])
    mesh.free()
    return result


def to_object(item):
    data = bpy.data.meshes.new('solid')
    data.from_pydata(item.vertices, [], item.faces)
    layer = data.attributes.new('paint', 'INT', 'FACE')
    layer.data.foreach_set('value', [index_of(paint) for paint in item.paints])
    data.update()
    part = bpy.data.objects.new('solid', data)
    bpy.context.collection.objects.link(part)
    return part


def bounds(item):
    return [(min(values) - .0005, max(values) + .0005) for values in zip(*item.vertices)]


def apart(a, b):
    return any(hi < low or high < lo for (lo, hi), (low, high) in zip(a, b))


def batches(solids):
    groups = []
    for item in solids:
        extent = bounds(item)
        group = next((g for g in groups if all(apart(extent, other) for other, _ in g)), None)
        if group is None:
            group = []
            groups.append(group)
        group.append((extent, item))
    return [merge(item for _, item in group) for group in groups]


def carve(solids, cuts=()):
    first, *rest = solids
    part = to_object(first)
    tools = [('UNION', item) for item in batches(rest)] + [('DIFFERENCE', item) for item in batches(cuts)]
    helpers = []
    for operation, item in tools:
        helpers.append(to_object(item))
        boolean = part.modifiers.new(operation, 'BOOLEAN')
        boolean.object, boolean.operation, boolean.solver = helpers[-1], operation, 'MANIFOLD'
    data = bpy.data.meshes.new_from_object(part.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    layer = data.attributes['paint'].data
    result = Solid([tuple(vertex.co) for vertex in data.vertices], [tuple(face.vertices) for face in data.polygons],
                   [paints[layer[index].value] for index in range(len(data.polygons))])
    for helper in [part, *helpers]:
        bpy.data.meshes.remove(helper.data)
    bpy.data.meshes.remove(data)
    return result


def is_rounded(edge):
    if len(edge.link_faces) != 2 or not edge.is_convex or edge.calc_face_angle() < .5:
        return False
    if all(paints[face.material_index].smooth for face in edge.link_faces):
        return False
    low, high = sorted(paints[face.material_index].tone for face in edge.link_faces)
    finishes = {paints[face.material_index].finish for face in edge.link_faces}
    return low > 20 and high - low < 30 and not finishes & {LAMP, ROUGH}


def bevel(item, width):
    mesh = to_bmesh(item)
    bmesh.ops.remove_doubles(mesh, verts=mesh.verts[:], dist=.0004)
    bmesh.ops.dissolve_limit(mesh, angle_limit=.01, verts=mesh.verts[:], edges=mesh.edges[:], delimit={'MATERIAL'})
    edges = [edge for edge in mesh.edges if is_rounded(edge)]
    tones = [max(paints[face.material_index].tone for face in edge.link_faces) for edge in edges]
    if not edges:
        return to_solid(mesh)
    worn = index_of(Paint(min(255, round(max(set(tones), key=tones.count) * 1.12)), EDGE))
    bmesh.ops.bevel(mesh, geom=edges, offset=width, offset_type='OFFSET', segments=1, profile=.5,
                    affect='EDGES', clamp_overlap=False, material=worn)
    bmesh.ops.dissolve_degenerate(mesh, dist=.0002, edges=mesh.edges[:])
    return to_solid(mesh)


def chip(center, size, random):
    mesh = bmesh.new()
    bmesh.ops.create_icosphere(mesh, subdivisions=1, radius=1)
    axis = Vector([random.uniform(-1, 1) for _ in range(3)]).normalized()
    turn = Matrix.Rotation(random.uniform(0, 6.28), 3, axis)
    vertices = [tuple(Vector(center) + turn @ Vector([c * s * random.uniform(.75, 1.2) for c, s in zip(vertex.co, size)]))
                for vertex in mesh.verts]
    faces = [tuple(vertex.index for vertex in face.verts) for face in mesh.faces]
    mesh.free()
    return vertices, faces


def chips(lines, tone):
    random = Random(f'{WEAR}{lines}')
    pieces = []
    for start, stop, count in lines:
        for slot in random.sample(range(16), count):
            along = (slot + random.uniform(.25, .75)) / 16
            center = [a + (b - a) * along for a, b in zip(start, stop)]
            small = random.uniform(.018, .04)
            size = [small + (random.uniform(.02, .07) if a != b else 0) for a, b in zip(start, stop)]
            pieces.append(solid(*chip(center, size, random), Paint(tone, ROUGH)))
    return pieces


def cut_positions(values, step):
    ordered = sorted(values)
    cuts = []
    for low, high in zip(ordered, ordered[1:]):
        parts = int((high - low) / step)
        cuts += [low + (high - low) * (part + 1) / (parts + 1) for part in range(parts)]
    return cuts


def dice(item, step=GRID):
    mesh = to_bmesh(item)
    for axis in range(3):
        normal = Vector([float(axis == other) for other in range(3)])
        for position in cut_positions({round(vertex.co[axis], 3) for vertex in mesh.verts}, step):
            faces = []
            for face in mesh.faces:
                values = [vertex.co[axis] for vertex in face.verts]
                if min(values) < position - .01 and max(values) > position + .01 and face.calc_area() > step * step * .6:
                    if paints[face.material_index].finish not in (LAMP, MACHINE):
                        faces.append(face)
            if not faces:
                continue
            edges = {edge for face in faces for edge in face.edges}
            vertices = {vertex for face in faces for vertex in face.verts}
            bmesh.ops.bisect_plane(mesh, geom=[*vertices, *edges, *faces], plane_co=normal * position, plane_no=normal, dist=.0001)
    for _ in range(2):
        bmesh.ops.triangulate(mesh, faces=mesh.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
        bmesh.ops.dissolve_degenerate(mesh, dist=.0001, edges=mesh.edges[:])
    bmesh.ops.triangulate(mesh, faces=mesh.faces[:])
    return to_solid(mesh)


def cast(item, loose=(), lines=(), width=BEVEL):
    body = bevel(item, width)
    if lines:
        body = carve([body], chips(lines, 112))
    extras = [bevel(extra, min(width, .007)) for extra in loose]
    return dice(merge([body, *extras]))
