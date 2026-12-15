from .casting import carve, cast
from .layout import FOOT, LEDGE, LIFT, RACK_TOP, SHAFT_TOP, TOWER_TOP, WING_TOP
from .solids import CORE, LAMP, MACHINE, PANEL, SMOOTH, UPRIGHT, Paint, box, collar, prism, tube

BOARDED = Paint(101, UPRIGHT)
RIBBED = Paint(96, SMOOTH)
PANELLED = Paint(88, PANEL)
JOINT = Paint(30, SMOOTH)
VOID = Paint(12, MACHINE)
STEEL = Paint(44, MACHINE)
PIPE = Paint(100, MACHINE)
DUCT = Paint(128, MACHINE)
LIGHT = Paint(255, LAMP, CORE)

LEFT, RIGHT = -1.42, -.70
WALL, FRONT, REAR = (1.20, 1.66), -.92, 1.70
STEP, CUT = .24, .27


def lifts(lo, hi, depth=.032):
    levels = [LEDGE + index * LIFT for index in range(-2, 9)]
    return [collar((lo[0], lo[1], z - .011), (hi[0], hi[1], z + .011), depth, JOINT)
            for z in levels if lo[2] + .05 < z < hi[2] - .05]


def poured(lo, hi, paint):
    return carve([box(lo, hi, paint)], lifts(lo, hi))


def strip(lo, hi):
    return box(lo, hi, LIGHT)


def ribs():
    front = [box((LEFT + .08 + i * .105, -.95, FOOT - .1), (LEFT + .12 + i * .105, -.78, RACK_TOP + .2), JOINT) for i in range(6)]
    side = [box((LEFT - .1, -.78 + i * .105, FOOT - .1), (LEFT + .07, -.74 + i * .105, RACK_TOP + .2), JOINT) for i in range(7)]
    return front + side


def lining():
    z0, z1 = FOOT, RACK_TOP + .06
    parts = [box((-1.31, -.35, z0 + .02), (-1.27, .61, z1 - .02), VOID)]
    parts += [tube([(-1.2, y, z0 + .02), (-1.2, y, z1 - .02)], .035, PIPE, 8) for y in (-.2, .02, .4)]
    level = z0 + .08
    while level < z1 - .1:
        parts.append(box((-1.28, -.35, level), (-1.2, .61, level + .05), STEEL))
        level += .15
    return parts


def casing_left():
    z0, z1 = FOOT, RACK_TOP + .06
    front = box((LEFT, -.86, z0), (RIGHT, -.36, z1), RIBBED)
    side = box((LEFT, -.5, z0), (-1.3, .9, z1), BOARDED)
    back = poured((LEFT, .62, z0), (RIGHT, 1.7, z1), BOARDED)
    inner = prism([(-.69, -.74), (-.6, -.74), (-.6, -.3), (-1.08, -.3)], (z0 - .1, z1 + .1), 'z', VOID)
    joints = [box((LEFT - .1, -.13, z - .011), (LEFT + .032, .95, z + .011), JOINT)
              for z in (LEDGE + index * LIFT for index in range(-2, 3)) if z0 + .05 < z < z1 - .05]
    slot = box((LEFT - .1, .28, z0 + .16), (LEFT + .08, .42, z1 - .12), VOID)
    vents = [box((-1.30 + i * .1, 1.6, -1.6), (-1.26 + i * .1, 1.8, -.1), VOID) for i in range(5)]
    roof = box((LEFT + .06, .72, z1 - .05), (RIGHT - .06, 1.62, z1 + .1), JOINT)
    groove = box((RIGHT - .012, -.822, z0 + .1), (RIGHT + .1, -.788, z1 - .06), VOID)
    body = carve([front, side, back], ribs() + [inner, slot, roof, groove] + joints + vents)
    glow = strip((RIGHT - .02, -.822, z0 + .1), (RIGHT - .006, -.788, z1 - .06))
    edges = [((LEFT, -.86, z0), (LEFT, -.86, z1), 3), ((LEFT, 1.7, z0), (LEFT, 1.7, z1), 5), ((LEFT, .62, z1), (LEFT, 1.7, z1), 3)]
    return cast(body, [glow] + lining(), edges)


def slits():
    (_, x1), gap = WALL, LIFT / 4
    upper = [LEDGE + (index + .5) * gap for index in range(28)]
    lower = [-1.86 + index * gap for index in range(8)]
    return [box((x1 - .30, 1.0, z - .026), (x1 + .1, 1.46, z + .026), VOID) for z in upper + lower if z < WING_TOP - .1]


def casing_right():
    (x0, x1), z0 = WALL, FOOT
    tower = poured((x0, FRONT, LEDGE - .06), (x1, STEP, TOWER_TOP), BOARDED)
    wing = poured((x0, STEP - .1, LEDGE - .06), (x1 - .07, REAR, WING_TOP), PANELLED)
    block = box((x0, FRONT, z0), (x1, REAR, LEDGE - .03), PANELLED)
    shaft = poured((.5, 1.04, z0), (x0 + .1, REAR, SHAFT_TOP), BOARDED)
    bay = box((x0 - .1, -.75, -2.02), (x1 + .1, .81, -.98), VOID)
    cut = box((x0 + .13, STEP, LEDGE), (x1 + .1, STEP + CUT, WING_TOP + .01), VOID)
    roofs = [box((x0 + .05, FRONT + .05, TOWER_TOP - .1), (x1 - .05, STEP - .05, TOWER_TOP + .1), JOINT),
             box((x0 + .05, STEP + CUT + .06, WING_TOP - .08), (x1 - .12, REAR - .05, WING_TOP + .1), JOINT)]
    ports = [box((.62 + i * .2, 1.6, z), (.74 + i * .2, 1.8, z + .12), VOID) for i in range(3) for z in (-1.7, -1.5, -1.3)]
    body = carve([tower, wing, block, shaft], slits() + [bay, cut] + roofs + ports)
    bridges = [box((x0 + .1, STEP - .02, LEDGE + k * LIFT - .04), (x1 - .17, STEP + CUT + .02, LEDGE + k * LIFT + .04), RIBBED) for k in range(1, 7)]
    glow = [strip((x1 - .14, STEP + CUT - .01, LEDGE + .06), (x1 - .115, STEP + CUT + .002, WING_TOP - .12)),
            strip((x0 - .004, -.3, .5), (x0 + .01, -.28, 2.0))]
    edges = [((x1, FRONT, LEDGE), (x1, FRONT, TOWER_TOP), 8), ((x0, FRONT, TOWER_TOP), (x1, FRONT, TOWER_TOP), 2),
             ((x1, FRONT, TOWER_TOP), (x1, STEP, TOWER_TOP), 3), ((x1, REAR, z0), (x1, REAR, LEDGE - .03), 3),
             ((x1 - .07, REAR, LEDGE), (x1 - .07, REAR, WING_TOP), 4)]
    return cast(body, glow + bridges, edges)
