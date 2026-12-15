from .casings import DUCT, JOINT, STEEL, VOID, WALL
from .casting import carve, cast
from .layout import DRAWER_LEVELS, DUCT_TOP, FOOT, GROUND, LEDGE, PLINTH, RACK_TOP
from .solids import LEVEL, PANEL, SMOOTH, Paint, box, tube

STONE = Paint(80, LEVEL)
CUBE = Paint(100, PANEL)
RIB = Paint(88, SMOOTH)


def base():
    slab = box((-1.5, -1.22, GROUND + .06), (1.72, 1.78, PLINTH), STONE)
    foot = box((-1.43, -1.14, GROUND), (1.65, 1.71, GROUND + .08), VOID)
    dock = box((-1.42, -1.5, GROUND + .08), (.84, .1, PLINTH - .05), VOID)
    sockets = [box((1.25, -.87, PLINTH - .03), (1.61, 1.65, PLINTH + .1), JOINT),
               box((-1.37, .67, PLINTH - .03), (-.75, 1.65, PLINTH + .1), JOINT),
               box((-1.37, -.81, PLINTH - .03), (-.75, -.41, PLINTH + .1), JOINT),
               box((-.4, .2, PLINTH - .04), (1.0, .7, PLINTH + .1), VOID)]
    edges = [((-1.5, -1.22, PLINTH), (1.72, -1.22, PLINTH), 4), ((1.72, -1.22, PLINTH), (1.72, 1.78, PLINTH), 7),
             ((1.72, -1.22, GROUND), (1.72, -1.22, PLINTH), 1), ((-1.5, 1.78, PLINTH), (1.72, 1.78, PLINTH), 5)]
    return cast(carve([slab, foot], [dock] + sockets), lines=edges)


def ducts():
    parts = [tube([(x, 1.22, DUCT_TOP), (x, 1.22, -1.7)], .085, DUCT, 14) for x in (-.38, -.16, .06)]
    return parts + [box((-.52, 1.10, level), (.2, 1.335, level + .07), STEEL) for level in (-.1, -.9)]


def posts():
    z0, z1 = LEDGE - .02, RACK_TOP + .01
    return [box((x, y, z0), (x + .09, y + .12, z1), STEEL) for x in (-.57, 1.07) for y in (-.55, .62)]


def chassis():
    z0, z1 = FOOT, RACK_TOP + .06
    x0, x1 = -.58, WALL[0] - .03
    solids = [box((x0, -1.2, z0), (x1, -.77, LEDGE), CUBE), box((x0, -1.2, LEDGE - .07), (x1, .9, LEDGE), CUBE),
              box((x0, -.8, RACK_TOP), (x1, .9, z1), RIB), box((x0, .83, z0), (x1, 1.0, z1), RIB),
              box((-.56, .95, z0), (.185, 1.58, -1.64), CUBE)]
    fins = [box((.2 + i * .1, .95, z0 + .1), (.245 + i * .1, 1.5, z1 - .1), RIB) for i in range(3)]
    fins += [box((-.55 + i * .13, .95, z0 + .1), (-.5 + i * .13, 1.08, z1 - .1), RIB) for i in range(6)]
    joints = [box((x0 - .1, -1.3, level + .004), (x1 + .1, -1.13, level + .031), VOID)
              for level in (DRAWER_LEVELS[0][1], DRAWER_LEVELS[1][1])]
    edges = [((x0, -1.2, LEDGE), (x1, -1.2, LEDGE), 6), ((x1, -1.2, z0), (x1, -1.2, LEDGE), 2)]
    return cast(carve(solids + fins, joints), ducts() + posts(), edges)
