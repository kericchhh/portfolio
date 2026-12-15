from .casings import JOINT, VOID
from .casting import carve, cast
from .core import STACK
from .layout import DUCT_TOP, HEAD_BASE, HEAD_TOP, LIFT, SIGHT
from .solids import LAMP, LEVEL, MACHINE, PANEL, SLOT, SMOOTH, Paint, box, niche

FACE = Paint(102, LEVEL)
BODY = Paint(94, PANEL)
REVEAL = Paint(78, SMOOTH)
PAPER = Paint(138, SMOOTH)
GLASS = Paint(26, MACHINE)

X0, X1, FRONT = -2.08, 1.17, -1.54
REACH, DROP = .2, .27
HOLE, DEPTH = (-1.72, .74, .82, 2.11), .5


def splay():
    return .03, DEPTH * SIGHT[0], .04, (DEPTH + REACH) * SIGHT[1]


def screen_quad():
    (x0, x1, z0, z1), (left, right, bottom, top) = HOLE, splay()
    return (x0 + left, x1 - right, z0 + bottom, z1 - top), FRONT + DEPTH - .012


def display():
    (x0, x1, z0, z1), y = screen_quad()
    glass = box((x0 + .004, y + .003, z0 + .004), (x1 - .004, y + .17, z1 - .004), GLASS)
    ribs = [box((x0 + .2 + index * .2, y + .16, z0 + .15), (x0 + .26 + index * .2, y + .21, z1 - .15), GLASS) for index in range(9)]
    return cast(glass, ribs)


def cavities():
    (cx0, cx1), (cy0, cy1) = STACK['x'], STACK['y']
    return [box((.56, -.8, HEAD_BASE - .1), (X1 + .1, .64, 2.12), VOID),
            box((cx0 - .06, cy0 - .06, HEAD_BASE - .1), (cx1 + .06, cy1 + .06, 2.12), VOID),
            box((cx0 - .06, -.56, HEAD_BASE - .1), (X1 + .1, .68, HEAD_BASE + .16), VOID)]


def roof():
    vents = [box((X0 + .5, -.12 + i * .15, HEAD_TOP - .30), (X1 - .5, -.05 + i * .15, HEAD_TOP), VOID) for i in range(5)]
    return vents + [box((X0 + .07, FRONT - REACH + .07, HEAD_TOP - .035), (X1 - .07, -.37, HEAD_TOP + .1), FACE)]


def head():
    solids = [box((X0, FRONT, HEAD_BASE), (X1, -.3, HEAD_TOP), FACE),
              box((X0, FRONT - REACH, HEAD_TOP - DROP), (X1, -.3, HEAD_TOP), FACE),
              box((X0 + .25, -.4, HEAD_BASE + .14), (X1, .82, HEAD_TOP - .16), BODY),
              box((X0 + .6, .76, HEAD_BASE + .3), (.42, 1.38, HEAD_TOP - .42), BODY),
              box((-.55, 1.04, DUCT_TOP + .005), (.23, 1.35, HEAD_BASE + .34), REVEAL)]
    slot = box((-1.72, FRONT - .1, .5), (-.2, -.34, .6), VOID)
    grilles = [box((X0 + .85, 1.12, .664 + i * LIFT / 2), (.17, 1.5, .791 + i * LIFT / 2), VOID) for i in range(5)]
    louvres = [box((X0 + .15, -.2 + i * .17, .9), (X0 + .4, -.1 + i * .17, 1.9), VOID) for i in range(5)]
    (x0, x1, z0, z1), y = screen_quad()
    tray = box((x0, y - .1, z0), (x1, y + .24, z1), VOID)
    cuts = [niche(HOLE, FRONT, DEPTH, (*splay(), REVEAL)), slot, tray] + cavities() + roof() + grilles + louvres
    top, brow = HEAD_TOP, FRONT - REACH
    edges = [((X0, brow, top), (X1, brow, top), 5), ((X0, brow, top - DROP), (X1, brow, top - DROP), 5),
             ((X0, brow, top), (X0, -.3, top), 2), ((X0, FRONT, HEAD_BASE), (X1, FRONT, HEAD_BASE), 5),
             ((X1, FRONT, HEAD_BASE), (X1, FRONT, 2.1), 3), ((X0, FRONT, HEAD_BASE), (X0, FRONT, 2.1), 3)]
    return cast(carve(solids, cuts), lines=edges, width=.018)


def card():
    lines = [box((-1.55, -.58 - i * .14, .574), (-1.55 + length, -.565 - i * .14, .6), JOINT)
             for i, length in enumerate((.9, 1.15, .7, 1.2, 1.0, .5))]
    slab = carve([box((-1.69, FRONT + .04, .525), (-.23, -.4, .58), PAPER)],
                 lines + [box((-1.66, FRONT, .545), (-.26, FRONT + .052, .56), VOID)])
    glow = box((-1.66, FRONT + .046, .545), (-.26, FRONT + .06, .56), Paint(255, LAMP, SLOT))
    return cast(slab, [glow], width=.006)
