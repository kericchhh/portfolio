from .casings import PIPE, VOID
from .casting import cast
from .layout import HEAD_BASE, PLINTH, RACK_TOP
from .solids import CORE, LAMP, MACHINE, Paint, box, tube

STACK = {'x': (-1.12, -.61), 'y': (-.32, .56)}
CROWN = 2.06
FIN = Paint(74, MACHINE)
FRAME = Paint(52, MACHINE)
BLOCK = Paint(36, MACHINE)
CAN = Paint(84, MACHINE)
LIGHT = Paint(255, LAMP, CORE)


def comb(lo, hi, pitch, paint):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    count = round((y1 - y0) / pitch)
    step = (y1 - y0) / count
    return [box((x0, y0 + index * step + step * .28, z0), (x1, y0 + index * step + step * .72, z1), paint) for index in range(count)]


def module(lo, hi):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    parts = [box(lo, (x1 - .09, y1, z1), BLOCK)]
    parts += [box((x1 - .1, y0, z), (x1, y1, z + .03), FRAME) for z in (z0, z1 - .03)]
    return parts + comb((x1 - .1, y0, z0 + .03), (x1 - .012, y1, z1 - .03), .05, FIN)


def platters(center, radius, span):
    x, y = center
    low, high = span
    count = round((high - low) / .085)
    pitch = (high - low) / count
    parts = [tube([(x, y, low), (x, y, high)], radius * .42, FRAME, 10)]
    for index in range(count):
        z = low + index * pitch
        parts.append(tube([(x, y, z), (x, y, z + .042)], radius if index % 6 else radius * 1.06, CAN, 18))
    return parts


def riser(x, y, radius, span):
    low, high = span
    parts = [tube([(x, y, low), (x, y, high)], radius, PIPE, 12)]
    level = low + .24
    while level < high - .1:
        parts.append(tube([(x, y, level), (x, y, level + .045)], radius + .014, FRAME, 12))
        level += .465
    return parts


def stack():
    neck = RACK_TOP + .07
    foot = HEAD_BASE + .16
    parts = [box((STACK['x'][0], -.5, neck), (1.1, .62, HEAD_BASE + .12), VOID), box((.6, -.76, foot - .06), (.97, .6, CROWN), VOID)]
    parts.append(box((.62, -.76, foot - .06), (1.11, .6, foot), FRAME))
    parts += riser(1.04, -.68, .052, (foot, CROWN)) + riser(1.04, -.555, .038, (foot, CROWN))
    tall = (CROWN - foot - .02) / 4
    for level in range(4):
        z = foot + .02 + level * tall
        parts += module((.9, -.475, z), (1.09, .13, z + tall - .035))
        parts.append(box((.95, -.475, z + tall - .035), (1.06, .13, z + tall), VOID))
    parts += [box((.94, .13, foot), (1.06, .225, CROWN), BLOCK), box((1.052, .186, foot + .02), (1.075, .212, CROWN - .03), LIGHT)]
    return parts + platters((.925, .415), .165, (foot + .01, CROWN))


def spine():
    (x0, x1), (y0, y1) = STACK['x'], STACK['y']
    foot = PLINTH + .01
    parts = [box((x0 + .1, y0 + .1, foot), (x1 - .1, y1 - .1, CROWN), VOID)]
    for x, y in ((x1 - .06, y0 + .06), (x0 + .06, y1 - .06), (x1 - .06, y1 - .06)):
        parts += riser(x, y, .045, (foot, CROWN))
    count = 13
    tall = (CROWN - foot) / count
    for level in range(count):
        z = foot + level * tall
        parts.append(box((x0 + .02, y0 + .02, z + .03), (x1 - .13, y0 + .12, z + tall - .03), FRAME if level % 3 else CAN))
        parts.append(box((x0, y0 + .04, z + .05), (x0 + .12, y1 - .16, z + tall - .05), FIN if level % 2 else FRAME))
        parts.append(box((x0 + .2, y1 - .12, z + .04), (x1 - .16, y1, z + tall - .04), FRAME if level % 2 else FIN))
    parts.append(box((x1 - .12, y0 + .2, foot + .1), (x1 - .095, y0 + .22, CROWN - .1), LIGHT))
    return parts


def looms():
    return [tube([(-.66, -.3 + index * .11, HEAD_BASE + .105), (.62, -.3 + index * .11, HEAD_BASE + .105)], .03,
                 PIPE if index % 2 else CAN, 10) for index in range(4)]


def core():
    first, *rest = spine() + stack() + looms()
    return cast(first, rest)
