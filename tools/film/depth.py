"""Block out the painting as simple 3D shapes and render how near each part of it is.

blender -b --factory-startup -P tools/film/depth.py -- <out.exr>
"""
import bpy, math, sys
from mathutils import Vector

W, H, EYE, F = 1672, 941, 560, 1625
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# grey = 1 / distance, so nearer is brighter and parallax is simply proportional to it
m = bpy.data.materials.new("near"); m.use_nodes = True
n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
cd, inv, em, o = n.new("ShaderNodeCameraData"), n.new("ShaderNodeMath"), n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
inv.operation = "DIVIDE"; inv.inputs[0].default_value = 4.0
l.new(cd.outputs["View Z Depth"], inv.inputs[1]); l.new(inv.outputs[0], em.inputs["Color"]); l.new(em.outputs[0], o.inputs[0])

def at(px, py, d):
    return ((px - W / 2) / F * d, d, (EYE - py) / F * d)
def shape(points, faces=None):
    me = bpy.data.meshes.new("s"); me.from_pydata([at(*p) for p in points], [], faces or [list(range(len(points)))]); me.update()
    ob = bpy.data.objects.new("s", me); sc.collection.objects.link(ob); me.materials.append(m)
def card(line, base, d):
    """an upright cut-out whose top follows `line`"""
    pts = [(x, y, d) for x, y in line]
    k = len(pts); pts += [(x, base, d) for x, _ in line]
    shape(pts, [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)])
E = 60
card([(-E, 360), (180, 350), (430, 325), (530, 312), (700, 360), (940, 420), (W + E, 430)], 700, 420)
card([(-E, 440), (160, 400), (600, 500), (960, 420), (1080, 390), (1270, 410), (1480, 360), (1600, 350), (W + E, 360)], 700, 190)
card([(-E, 560), (600, 540), (880, 560), (1080, 500), (1190, 440), (1330, 435), (1480, 500), (W + E, 430)], 660, 92)
lake = lambda y: 6.0 * F / (y - EYE)
shape([(-E, 618, lake(618)), (W + E, 640, lake(640)), (W + E, 900, lake(900)), (-E, 900, lake(900))])
# the hillside: crest, middle and near edge, each point given its own distance
crest = [(-E, 540, 13), (160, 520, 14), (400, 610, 17), (640, 685, 20), (830, 745, 21), (1100, 788, 20), (1330, 818, 18), (W + E, 868, 16)]
middle = [(-E, 760, 6.2), (160, 760, 6.4), (400, 790, 7.2), (640, 820, 8.6), (830, 850, 9.6), (1100, 870, 11), (1330, 885, 11.5), (W + E, 905, 11.5)]
near = [(-E, H + E, 4.0), (160, H + E, 4.1), (400, H + E, 4.4), (640, H + E, 5.2), (830, H + E, 6), (1100, H + E, 7), (1330, H + E, 7.6), (W + E, H + E, 7.6)]
rows = [crest, middle, near]; k = len(crest)
shape([p for r in rows for p in r], [(r * k + i, r * k + i + 1, (r + 1) * k + i + 1, (r + 1) * k + i) for r in range(2) for i in range(k - 1)])
card([(390, 560), (440, 500), (500, 490), (580, 545), (622, 610), (625, 660)], 700, 22)
card([(160, 420), (250, 400), (360, 460), (400, 540)], 620, 30)
# the great tree: trunk, then the bough reaching out towards us
shape([(-E, -E, 7.5), (290, -E, 7.5), (200, 260, 7.5), (172, 400, 7.5), (160, 520, 7.6), (285, 700, 7.6), (-E, 640, 7.6)])
shape([(-E, -E, 7.4), (960, -E, 5.6), (930, 80, 5.6), (740, 215, 6), (640, 290, 6.2), (440, 260, 6.6), (270, 330, 7), (-E, 330, 7.4)])

cam = bpy.data.cameras.new("c"); cam.sensor_width = 36; cam.lens = 36 * F / W; cam.shift_y = (EYE - H / 2) / W; cam.clip_end = 2000
co = bpy.data.objects.new("c", cam); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
sc.render.engine = "CYCLES"; sc.cycles.samples = 4; sc.cycles.use_denoising = False
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = "Raw"
sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.filepath = sys.argv[sys.argv.index("--") + 1]
bpy.ops.render.render(write_still=True)
