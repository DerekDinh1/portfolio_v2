# The camp, modelled to stand on the hillside of the painting (1672 x 941, eye line at y = 560).
import bpy, math, sys, random
from mathutils import Vector
out = sys.argv[sys.argv.index("--") + 1]
W, H, EYE, F = 1672, 941, 560, 1625
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, c, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = 0.95
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    return m
def mesh(name, v, f, m, thick=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    if thick: o.modifiers.new("s", "SOLIDIFY").thickness = thick
    return o
def rod(a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=(a + b) / 2, vertices=10)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m); return o
cream, dark, wood = mat("canvas", (0.62, 0.36, 0.14)), mat("inside", (0.9, 0.5, 0.16), 1.2), mat("wood", (0.16, 0.08, 0.04))
stone, rope, flame = mat("stone", (0.22, 0.22, 0.24)), mat("rope", (0.6, 0.55, 0.42)), mat("flame", (1.0, 0.36, 0.05), 9)
def ground(px, py, eye=3.2):
    y = F * eye / (py - EYE); return Vector(((px - W / 2) / F * y, y, -eye))
# tent: ridge runs away from us, turned a little so one long side shows
T, yaw = ground(1205, 880), math.radians(-32)
def t(x, y, z):
    return tuple(T + Vector((x * math.cos(yaw) - y * math.sin(yaw), x * math.sin(yaw) + y * math.cos(yaw), z)))
w, l, h = 0.95, 2.3, 1.42
sag = lambda k: h - 0.07 * math.sin(k * math.pi)
N = 8
for side in (-1, 1):
    v = []; f = []
    for i in range(N + 1):
        k = i / N
        v += [t(0, k * l, sag(k)), t(side * w * 0.47, k * l, sag(k) * 0.5 - 0.03), t(side * w, k * l, 0)]
    for i in range(N):
        a = i * 3; f += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    mesh("side", v, f, cream, 0.015)
mesh("back", [t(-w, l, 0), t(w, l, 0), t(0, l, h)], [(0, 1, 2)], dark)
mesh("floor", [t(-w, 0, 0.01), t(w, 0, 0.01), t(w, l, 0.01), t(-w, l, 0.01)], [(0, 1, 2, 3)], dark)
mesh("flapL", [t(0, 0, h), t(-w, 0, 0), t(-w * 0.52, -0.12, 0)], [(0, 1, 2)], cream, 0.012)
mesh("flapR", [t(0, 0, h), t(w, 0, 0), t(w * 0.52, -0.12, 0)], [(0, 1, 2)], cream, 0.012)
rod(t(0, -0.02, 0), t(0, -0.02, h + 0.12), 0.022, wood)
for a, b in [((0, 0, h), (0, -1.0, 0)), ((w * 0.5, 0.1, h * 0.5), (w * 1.6, -0.1, 0)), ((w * 0.5, l, h * 0.5), (w * 1.6, l + 0.1, 0)), ((-w * 0.5, 0.1, h * 0.5), (-w * 1.55, -0.1, 0))]:
    rod(t(*a), t(*b), 0.008, rope)
# campfire: ring of stones, leaning logs, three tongues of flame
C = ground(1448, 905); random.seed(4)
for i in range(11):
    a = i / 11 * math.tau
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.1 + random.random() * 0.035, location=C + Vector((math.cos(a) * 0.4, math.sin(a) * 0.4, 0.04)))
    o = bpy.context.object; o.scale = (1.15, 1, 0.75); o.data.materials.append(stone)
for i in range(6):
    a = i / 6 * math.tau + 0.3
    rod(C + Vector((math.cos(a) * 0.32, math.sin(a) * 0.32, 0.03)), C + Vector((-math.cos(a) * 0.05, -math.sin(a) * 0.05, 0.42)), 0.038, wood)
for dx, r, z in ((0, 0.15, 0.62), (-0.1, 0.09, 0.4), (0.11, 0.09, 0.44)):
    bpy.ops.mesh.primitive_cone_add(radius1=r, depth=z, location=C + Vector((dx, 0, 0.12 + z / 2)), vertices=20)
    bpy.context.object.data.materials.append(flame)
rod(C + Vector((0.75, 0.35, 0.12)), C + Vector((1.45, 0.75, 0.12)), 0.12, wood)  # a log to sit on
def light(kind, loc, e, c, size=0.3):
    d = bpy.data.lights.new("l", kind); d.energy = e; d.color = c
    if kind == "POINT": d.shadow_soft_size = size
    o = bpy.data.objects.new("l", d); o.location = loc; sc.collection.objects.link(o); return o
light("POINT", C + Vector((0, 0, 0.6)), 90, (1, 0.48, 0.16))
light("POINT", t(0, 1.1, 0.7), 14, (1, 0.6, 0.25))
moon = light("SUN", (0, 0, 9), 0.9, (0.45, 0.6, 1.0)); moon.rotation_euler = (math.radians(40), math.radians(-30), 0)
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.08, 0.18, 1)
cam = bpy.data.cameras.new("c"); cam.sensor_width = 36; cam.lens = 36 * F / W; cam.shift_y = (EYE - H / 2) / W
co = bpy.data.objects.new("c", cam); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = "CYCLES"; sc.cycles.samples = 64; sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = "Standard"
sc.render.image_settings.color_mode = "RGBA"; sc.render.filepath = out
bpy.ops.render.render(write_still=True)
