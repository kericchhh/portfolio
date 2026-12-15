from math import cos, sin, tau
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces, shades = [], [], []


def solid(loops, tone):
    offset = len(vertices)
    count = len(loops[0])
    for loop in loops:
        vertices.extend(loop)
    faces.append(tuple(reversed(range(offset, offset + count))))
    for _ in loops[1:]:
        for j in range(count):
            a, b = offset + j, offset + (j + 1) % count
            faces.append((a, b, b + count, a + count))
        offset += count
    faces.append(tuple(range(offset, offset + count)))
    shades.extend([tone] * (len(faces) - len(shades)))


def box(center, size, gray, bevel=0):
    x, y, z = center
    w, d, h = [n / 2 for n in size]
    loops = []
    steps = [(-h, 0), (h, 0)]
    if bevel:
        steps = [(-h, bevel), (-h + bevel, 0), (h - bevel, 0), (h, bevel)]
    for level, inset in steps:
        u, v, b = w - inset, d - inset, bevel
        corners = [(-u, -v), (u, -v), (u, v), (-u, v)]
        if b:
            corners = [(-u+b,-v),(u-b,-v),(u,-v+b),(u,v-b),
                       (u-b,v),(-u+b,v),(-u,v-b),(-u,-v+b)]
        loops.append([(x + i, y + j, z + level) for i, j in corners])
    solid(loops, gray)


def rod(center, radius, height, gray):
    x, y, z = center
    angles = [tau*i/12 for i in range(12)]
    solid([[(x+radius*cos(a), y+radius*sin(a), z+dz) for a in angles]
           for dz in [-height/2, height/2]], gray)


def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="COLOR_0", type="BYTE_COLOR", domain="CORNER")
    for polygon, shade in zip(mesh.polygons, shades):
        for index in polygon.loop_indices:
            color.data[index].color_srgb = (shade/255,)*3 + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    vertices.clear()
    shades.clear()
    faces.clear()


def spine():
    box((0,0,0), (.76,.76,5.9), 28, .025)
    for x in [-.48, .48]:
        for y in [-.48,.48]:
            rod((x,y,0),.07,5.86,115)
            for i in range(-3,4):
                rod((x,y,i*.86),.105,.18,60)
    for i in range(-19,20):
        box((0,0,i*.15),(.85,.85,.042),54)
    for side in (-1, 1):
        for j in range(8):
            x = side * (1.01 + j * .078)
            box((x, side * .83, 0), (.027,.028,5.84), 81 + 9 * (j % 3))
    finish('Spine')


def facade(x, y, z, sign):
    front = y + sign*1.585
    box((x,front,z), (3.15,.018,.38), 12)
    box((x+.48,front+sign*.026,z), (2.19,.068,.43), 72, .005)
    for k in range(10):
        box((x-1.54+k*.097,front+sign*.028,z),(.054,.072,.428),86,.003)
    for j in range(3):
        for k in [-1,1]:
            box((x-.48+j*.96,front+sign*.061,z+k*.142),(.014,.003,.014),19)
    for k in range(3):
        box((x+sign*1.584,y+(k-1)*1.046,z),(.016,1.041,.435),65+k*2)


def deck(x,y,z,level):
    box((x,y,z),(3.16,3.16,.5),94,.012)
    for side in (-1,1):
        facade(x,y,z,side)
        for k in range(3):
            box((x+side*1.36,y+(k-1)*.92,z-.258),(.06,.84,.019),24)
    if level < 4:
        box((0,0,z+.31),(1.96,1.96,.115),45,.009)
        box((0,0,z+.46),(1.66,1.66,.196),52,.007)
        box((0,0,z+.636),(1.83,1.83,.112),38,.007)
        for i in [-1,1]:
            for j in [-1,1]:
                rod((i*.68,j*.68,z+.742),.068,.26,100)
                rod((i*.68,j*.68,z+.71),.09,.09,47)
            for k in range(19):
                box((i*.843,.078*(k-9),z+.454),(.055,.027,.161),89)
            for k in range(4):
                box((.35*(k-1.5),i*.835,z+.46),(.31,.025,.165),38+k*4)
    finish('Deck'+str(level))


def satellite(sign):
    z = sign*.47
    x, y = sign*1.97, sign*1.53
    box((x,y,z),(.93,.88,.53),100,.012)
    for k in range(4):
        box((x+(k-1.5)*.23,y-.441,z),(.222,.008,.506),79)
    for side in (-1,1):
        box((x+sign*.463,y+.368*side,z),(.012,.036,.49),43)
    finish('East' if sign > 0 else 'West')


spine()
for index, shift in enumerate([0, .28, -.36, .24, 0]):
    deck(shift,shift*.72,(index-2)*1.075,index)
satellite(1)
satellite(-1)
bpy.ops.export_scene.gltf(filepath=str(Path.cwd() / 'assembly-raw.glb'),
                          export_materials='NONE', export_vertex_color='ACTIVE',
                          export_all_vertex_colors=True)
