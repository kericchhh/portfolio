from math import cos, sin, tau
from typing import NamedTuple

from mathutils import Matrix, Vector

MACHINE, SMOOTH, UPRIGHT, LEVEL, PANEL, EDGE, LAMP, ROUGH = range(8)
SECTIONS = ('blades', 'drawers', 'core', 'keyboard', 'slot')
BLADES, DRAWERS, CORE, KEYBOARD, SLOT, EXPANDED = range(len(SECTIONS) + 1)


class Paint(NamedTuple):
    tone: int
    finish: int = SMOOTH
    layer: int = 0
    smooth: bool = False


class Solid(NamedTuple):
    vertices: list
    faces: list
    paints: list


def solid(vertices, faces, paint):
    return Solid(vertices, faces, [paint] * len(faces))


def merge(solids):
    vertices, faces, paints = [], [], []
    for item in solids:
        start = len(vertices)
        vertices += item.vertices
        faces += [tuple(index + start for index in face) for face in item.faces]
        paints += item.paints
    return Solid(vertices, faces, paints)


def prism(points, span, axis, paint):
    place = {'x': lambda u, v, n: (n, u, v), 'y': lambda u, v, n: (u, n, v), 'z': lambda u, v, n: (u, v, n)}[axis]
    count = len(points)
    vertices = [place(u, v, n) for n in span for u, v in points]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    faces += [(j, (j + 1) % count, (j + 1) % count + count, j + count) for j in range(count)]
    return solid(vertices, [face[::-1] for face in faces] if axis == 'y' else faces, paint)


def box(lo, hi, paint):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    return prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], (z0, z1), 'z', paint)


def frustum(lo, hi, inset, paint):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    loops = [((x0, y0), (x1, y0), (x1, y1), (x0, y1), z0),
             ((x0 + inset, y0 + inset), (x1 - inset, y0 + inset), (x1 - inset, y1 - inset), (x0 + inset, y1 - inset), z1)]
    vertices = [(x, y, loop[4]) for loop in loops for x, y in loop[:4]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(j, (j + 1) % 4, (j + 1) % 4 + 4, j + 4) for j in range(4)]
    return solid(vertices, faces, paint)


def collar(lo, hi, depth, paint):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    outer = [(x0 - .1, y0 - .1), (x1 + .1, y0 - .1), (x1 + .1, y1 + .1), (x0 - .1, y1 + .1)]
    inner = [(x0 + depth, y0 + depth), (x1 - depth, y0 + depth), (x1 - depth, y1 - depth), (x0 + depth, y1 - depth)]
    vertices = [(x, y, z) for z in (z0, z1) for loop in (outer, inner) for x, y in loop]
    faces = []
    for j in range(4):
        k = (j + 1) % 4
        faces += [(j, 4 + j, 4 + k, k), (8 + j, 8 + k, 12 + k, 12 + j), (j, k, 8 + k, 8 + j), (4 + k, 4 + j, 12 + j, 12 + k)]
    return solid(vertices, faces, paint)


def niche(hole, front, depth, splay):
    (x0, x1, z0, z1), (left, right, bottom, top, paint) = hole, splay
    inner = (x0 + left, x1 - right, z0 + bottom, z1 - top)
    loops = [(hole, front - .1), (hole, front), (inner, front + depth)]
    vertices = [(x, y, z) for (a, b, c, d), y in loops for x, z in ((a, c), (b, c), (b, d), (a, d))]
    faces = [(0, 1, 2, 3), (11, 10, 9, 8)]
    faces += [(s + (j + 1) % 4, s + j, s + j + 4, s + (j + 1) % 4 + 4) for s in (0, 4) for j in range(4)]
    return solid(vertices, faces, paint)


def tube(path, radius, paint, sides=10):
    points = [Vector(point) for point in path]
    headings = [(b - a).normalized() for a, b in zip(points, points[1:])]
    tangents = [headings[0]] + [(a + b).normalized() for a, b in zip(headings, headings[1:])] + [headings[-1]]
    side = headings[0].orthogonal().normalized()
    vertices = []
    for index, (point, tangent) in enumerate(zip(points, tangents)):
        heading = headings[max(0, index - 1)]
        side = (side - heading * side.dot(heading)).normalized()
        for step in range(sides):
            spoke = Matrix.Rotation(tau * step / sides, 3, heading) @ side * radius
            vertices.append(tuple(point + spoke - heading * (spoke.dot(tangent) / heading.dot(tangent))))
    count = len(points)
    faces = [tuple(reversed(range(sides))), tuple(range(sides * (count - 1), sides * count))]
    for level in range(count - 1):
        for j in range(sides):
            a, b = level * sides + j, level * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    return Solid(vertices, faces, [paint] * 2 + [paint._replace(smooth=True)] * (len(faces) - 2))
