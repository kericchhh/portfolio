from math import cos, radians, tan

YAW, TILT = radians(34), radians(16)
SIGHT = (tan(YAW), tan(TILT) / cos(YAW))

GROUND, PLINTH = -2.36, -2.04
FOOT = PLINTH + .03
DRAWER_LEVELS = [(-2.01, -1.65), (-1.62, -1.30), (-1.27, -.99)]
LEDGE, LIFT = -.90, .465
RACK_BASE, RACK_TOP, BLADES = -.87, .22, 8
HEAD_BASE, HEAD_TOP = .32, 2.38
DUCT_TOP = .465
TOWER_TOP, WING_TOP, SHAFT_TOP = 2.82, 2.34, 1.80

OPENINGS = [
    {'Blade2': (0, -1.05, 0), 'Blade5': (0, -1.45, 0), 'Blade7': (0, -.68, 0)},
    {'Drawer1': (1.2, 0, 0), 'Drawer2': (.8, 0, 0), 'Drawer3': (.4, 0, 0)},
    {'CasingLeft': (-.85, 0, 0), 'CasingRight': (1, 0, 0)},
    {'Keyboard': (0, -.72, 0)},
    {'Card': (0, -.9, 0)},
    {f'Blade{index + 1}': (0, -1.7 + .17 * index, 0) for index in range(BLADES)},
]

NEIGHBOURS = {
    'Base': ['Chassis', 'CasingLeft', 'CasingRight', 'Keyboard'],
    'Keyboard': ['Chassis', 'Head'],
    'CasingLeft': ['Head', 'Base'],
    'CasingRight': ['Head', 'Base'],
    'Chassis': ['Head', 'Base', 'Keyboard'],
    'Head': ['Chassis'],
    **{f'Blade{index + 1}': ['Head', 'Chassis'] for index in range(BLADES)},
}
