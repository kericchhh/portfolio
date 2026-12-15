from collections import defaultdict
from math import cos, exp, pi, radians, sin, sqrt

from mathutils import Vector
from mathutils.bvhtree import BVHTree

from .layout import OPENINGS
from .solids import LAMP, Solid, merge

RAYS = 56
REACH = 1.5
SPILL = 1.3


def hemisphere(count):
    directions = []
    for index in range(count):
        height = sqrt(1 - (index + .5) / count)
        angle = index * 2.399963
        spread = sqrt(1 - height * height)
        directions.append(Vector((spread * cos(angle), spread * sin(angle), height)))
    return directions


def oriented(normal, directions):
    side = normal.orthogonal().normalized()
    other = normal.cross(side)
    return [side * d.x + other * d.y + normal * d.z for d in directions]


def tree_of(solids):
    item = merge(solids)
    return BVHTree.FromPolygons([Vector(vertex) for vertex in item.vertices], item.faces) if item.faces else None


def openness(tree, origin, rays):
    total = 0
    for ray in rays:
        distance = tree.ray_cast(origin, ray, REACH)[3]
        total += 1 if distance is None else sqrt(distance / REACH)
    return total / len(rays)


def corners(item):
    points = [Vector(vertex) for vertex in item.vertices]
    for face, paint in zip(item.faces, item.paints):
        a, b, c = (points[index] for index in face)
        normal = (b - a).cross(c - a).normalized()
        yield face, paint, normal, (a + b + c) / 3


def sightlines():
    tilts, yaws = (-15, 0, 15, 30, 45), range(0, 360, 10)
    return [Vector((sin(yaw) * cos(tilt), -cos(yaw) * cos(tilt), sin(tilt)))
            for tilt in map(radians, tilts) for yaw in map(radians, yaws)]


def samples(a, b, c):
    steps = max(2, min(7, int(max((b - a).length, (c - b).length, (a - c).length) / .05)))
    for i in range(steps):
        for j in range(steps - i):
            u, v = (i + 1 / 3) / steps, (j + 1 / 3) / steps
            yield a + (b - a) * u + (c - a) * v


def cull(item, companions=()):
    tree, lines, kept = tree_of([item, *companions]), sightlines(), []
    points = [Vector(vertex) for vertex in item.vertices]
    for index, (face, _, normal, _) in enumerate(corners(item)):
        open_lines = [line for line in lines if line.dot(normal) > .01]
        origins = [point + normal * .0015 for point in samples(*(points[corner] for corner in face))]
        if any(tree.ray_cast(origin, line)[3] is None for line in open_lines for origin in origins):
            kept.append(index)
    return compact(item, kept)


def compact(item, kept):
    used = sorted({corner for index in kept for corner in item.faces[index]})
    moved_to = {corner: place for place, corner in enumerate(used)}
    return Solid([item.vertices[corner] for corner in used],
                 [tuple(moved_to[corner] for corner in item.faces[index]) for index in kept],
                 [item.paints[index] for index in kept])


def occlude(item, solid, neighbours, floor=.42):
    directions = hemisphere(RAYS)
    own, others = tree_of([solid]), tree_of(neighbours) if neighbours else None
    fans, known, result = {}, {}, []
    for face, _, normal, center in corners(item):
        key = tuple(round(value, 2) for value in normal)
        rays = fans.setdefault(key, oriented(normal, directions))
        for index in face:
            place = (index, key)
            if place not in known:
                point = Vector(item.vertices[index])
                origin = point + normal * .004 + (center - point) * min(.2, .012 / max(.001, (center - point).length))
                value = openness(own, origin, rays)
                if others:
                    value *= floor + (1 - floor) * openness(others, origin, rays)
                known[place] = value
            result.append(known[place])
    return result


def lamps(parts):
    found = defaultdict(list)
    for name, item in parts.items():
        for face, paint in zip(item.faces, item.paints):
            if paint.finish != LAMP:
                continue
            points = [Vector(item.vertices[index]) for index in face]
            normal = (points[1] - points[0]).cross(points[2] - points[0])
            if normal.length < 1e-7:
                continue
            area = normal.length / 2
            found[paint.layer].append((name, sum(points, Vector()) / 3, normal.normalized(), area))
    return found


def shift(item, offset):
    if not offset:
        return item
    return item._replace(vertices=[tuple(a + b for a, b in zip(vertex, offset)) for vertex in item.vertices])


def gather(tree, origin, normal, sources):
    total = 0
    for center, facing, area in sources:
        path = center - origin
        distance = path.length
        if distance > SPILL or distance < .002:
            continue
        ray = path / distance
        arriving, leaving = normal.dot(ray), -facing.dot(ray)
        if arriving <= 0 or leaving <= 0:
            continue
        if tree.ray_cast(origin, ray, distance - .004)[3] is None:
            total += arriving * leaving * area / (pi * distance * distance + area)
    return total


def illuminate(model, solids, layer):
    offsets = OPENINGS[layer]
    sources = [source[1:] for source in lamps({name: shift(item, offsets.get(name)) for name, item in solids.items()})[layer]]
    tree = tree_of([shift(item, offsets.get(name)) for name, item in solids.items()])
    result = {}
    for name, item in model.items():
        placed, known, values = shift(item, offsets.get(name)), {}, []
        for face, _, normal, center in corners(placed):
            key = tuple(round(value, 2) for value in normal)
            for index in face:
                if (index, key) not in known:
                    point = Vector(placed.vertices[index])
                    origin = point + normal * .003 + (center - point) * .02
                    near = [source for source in sources if (source[0] - origin).length_squared < SPILL * SPILL]
                    known[index, key] = 1 - exp(-9 * gather(tree, origin, normal, near)) if near else 0
                values.append(known[index, key])
        result[name] = values
    return result
