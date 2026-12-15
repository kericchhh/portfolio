from .casings import STEEL, VOID
from .casting import carve, cast
from .layout import BLADES as COUNT
from .layout import DRAWER_LEVELS, OPENINGS, PLINTH, RACK_BASE, RACK_TOP
from .solids import BLADES, DRAWERS, EXPANDED, KEYBOARD, LAMP, LEVEL, MACHINE, SMOOTH, Paint, box, frustum, prism

KEY = Paint(104, SMOOTH)
SLAB = Paint(88, LEVEL)
SHELF = Paint(116, SMOOTH)
CHEST = Paint(96, SMOOTH)
FINNED = Paint(58, MACHINE)

LEFT, RIGHT, FRONT, UNDER = -1.78, 1.0, -2.46, -2.19
ROWS, COLUMNS, TREAD, RISE, LIP = 3, 5, .345, .06, .10


def keyboard():
    front, floor = FRONT, UNDER + .36
    back = front + LIP + ROWS * TREAD + .06
    profile = [(front, UNDER), (back, UNDER), (back, floor + (ROWS - 1) * RISE)]
    for row in reversed(range(1, ROWS)):
        y = front + LIP + row * TREAD
        profile += [(y, floor + row * RISE), (y, floor + (row - 1) * RISE)]
    profile += [(front, floor)]
    tongue = box((-1.32, back - .05, UNDER + .02), (.74, -.32, PLINTH - .08), STEEL)
    pitch = (RIGHT - LEFT - .12) / COLUMNS
    keys = []
    for row in range(ROWS):
        spans = [(0, 1), (1, 4), (4, 5)] if row == 0 else [(c, c + 1) for c in range(COLUMNS)]
        y, z = front + LIP + row * TREAD, floor + row * RISE
        keys += [frustum((LEFT + .06 + a * pitch + .024, y + .024, z - .01), (LEFT + .06 + b * pitch - .024, y + TREAD - .024, z + .135), .016, KEY)
                 for a, b in spans]
    groove = box((LEFT + .12, front - .1, UNDER + .17), (RIGHT - .12, front + .03, UNDER + .19), VOID)
    body = carve([prism(profile, (LEFT, RIGHT), 'x', SLAB), tongue], [groove])
    glow = box((LEFT + .12, front + .022, UNDER + .17), (RIGHT - .12, front + .034, UNDER + .19), Paint(255, LAMP, KEYBOARD))
    edges = [((LEFT, front, floor), (RIGHT, front, floor), 6), ((LEFT, front, UNDER), (RIGHT, front, UNDER), 5), ((RIGHT, front, UNDER), (RIGHT, front, floor), 1)]
    return cast(body, [glow] + keys, edges)


def blade(index):
    pitch = (RACK_TOP - RACK_BASE) / COUNT
    z0 = RACK_BASE + index * pitch + .01
    z1 = z0 + pitch - .022
    plate = box((-.56, -.8, z0), (1.16, -.58, z1), SHELF)
    tray = box((-.44, -.6, z0 + .015), (1.04, .76, z1 - .012), SHELF)
    well = box((-.41, -.5, z0 + .035), (1.01, .72, z1 + .1), VOID)
    grip = box((-.48, -.9, z0 + .035), (-.06, -.72, z1 - .035), VOID)
    line = (z0 + z1) / 2
    groove = box((.06, -.9, line - .007), (1.1, -.786, line + .007), VOID)
    fins = [box((-.36 + i * .07, -.44, z0 + .03), (-.335 + i * .07, .2, z1 - .025), FINNED) for i in range(9)]
    blocks = [box((.36, -.42, z0 + .03), (.94, -.1, z1 - .03), STEEL), box((.36, 0, z0 + .03), (.6, .5, z1 - .02), FINNED), box((.68, 0, z0 + .03), (.94, .5, z1 - .035), STEEL)]
    layer = BLADES if f'Blade{index + 1}' in OPENINGS[BLADES] else EXPANDED
    glow = box((.06, -.79, line - .007), (1.1, -.78, line + .007), Paint(255, LAMP, layer))
    return cast(carve([plate, tray], [well, grip, groove]), [glow] + fins + blocks, width=.009)


def drawer(index):
    z0, z1 = DRAWER_LEVELS[index]
    (x0, y0), (x1, y1) = (-.42, -.73), (1.66, .79)
    cavity = box((x0 + .08, y0 + .08, z0 + .08), (x1 - .12, y1 - .08, z1 + .1), VOID)
    grip = box((x1 - .06, y0 + .5, z1 - .12), (x1 + .1, y1 - .5, z1 - .065), VOID)
    line = z0 + .062
    groove = box((x1 - .02, y0 + .08, line - .008), (x1 + .1, y1 - .08, line + .008), VOID)
    plates = [box((x0 + .16 + i * .19, y0 + .14, z0 + .07), (x0 + .24 + i * .19, y1 - .14, z1 - .05 - .03 * (i % 3)), FINNED) for i in range(9)]
    glow = box((x1 - .026, y0 + .08, line - .008), (x1 - .012, y1 - .08, line + .008), Paint(255, LAMP, DRAWERS))
    return cast(carve([box((x0, y0, z0), (x1, y1, z1), CHEST)], [cavity, grip, groove]), [glow] + plates)
