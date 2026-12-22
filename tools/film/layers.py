"""Cut the four paintings into the layers the page animates.

blender -b --factory-startup -P tools/film/layers.py -- <depth.exr> <hour|masks>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from im import *

depth_file, what = sys.argv[sys.argv.index("--") + 1:][:2]
SRC, OUT = "mockups/paintings", "src/assets/film"
W, H = 1672, 941
FILES = {"dawn": "a-dawn", "day": "a-high-summer", "gold": "a-gold", "night": "a-night"}
CX, CY, CW, CH = 560, 0, 1112, 520  # the part of the sky the clouds are painted in
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def below(points):
    """1 where a pixel lies under the line through these points"""
    x, y = zip(*points); return (yy > np.interp(xx, x, y)).astype(np.float32)
def picture(hour):
    a = load(f"{SRC}/{FILES[hour]}.png")[..., :3]
    if a.shape[1] != W: a = np.asarray(A.resize(buf(a), "lanczos3", roi=oiio.ROI(0, W, 0, H, 0, 1, 0, 3)).get_pixels(oiio.FLOAT))
    return np.clip(a, 0, 1)
def fill(a, k):
    """carry colour from where k is 1 into where it is 0"""
    f = np.asarray(A.fillholes_pushpull(buf(np.dstack([a * k[..., None], k]))).get_pixels(oiio.FLOAT)); return f[..., :3] / np.maximum(f[..., 3:], 1e-4)

day = picture("day"); r, g, b = day[..., 0], day[..., 1], day[..., 2]
# the sky, down to the skyline; leaves and wood hanging in front of it are never bluer than green
skyline = 1 - below([(0, 353), (177, 353), (203, 351), (250, 345), (287, 349), (317, 345), (352, 334), (383, 331), (420, 323), (430, 324), (463, 327), (495, 321), (532, 316), (570, 331), (615, 346), (647, 346), (690, 358), (800, 392), (860, 400), (945, 420), (1000, 408), (1080, 391), (1190, 397), (1272, 414), (1330, 402), (1400, 380), (1500, 362), (1590, 350), (1672, 356)])
skyish = np.maximum(step(0.03, 0.13, b - g) * step(0.42, 0.6, b), (xx > 690) * (yy > 130) * step(0.55, 0.7, b))
skyish = np.maximum(skyish, (xx > 940).astype(np.float32))
# the drawn line is only a guide: follow the strongest edge near it, one column at a time
def trace(reach=20, stiff=0.05):
    guide = (skyline > 0.5).sum(0); soft = blur(day, 0.8); n = reach * 2 + 1
    cost = np.zeros((n, W), np.float32)
    for x in range(W):
        for j in range(n):
            y = guide[x] - reach + j
            cost[j, x] = -np.linalg.norm(soft[y - 4:y, x].mean(0) - soft[y + 1:y + 5, x].mean(0)) + 0.004 * abs(j - reach)
            if x < 720:  # the snow peak has many edges of its own: what lies above must still be sky
                above = soft[y - 4:y, x] - soft[guide[x] - 15, x]
                cost[j, x] += 3 * np.linalg.norm(above, axis=1).max() + 0.1 * max(0, abs(j - reach) - 5)
    best = cost.copy(); back = np.zeros((n, W), int)
    for x in range(1, W):
        shift = guide[x] - guide[x - 1]
        for j in range(n):
            k = np.arange(max(0, j + shift - 3), min(n, j + shift + 4))
            if len(k) == 0: k = np.array([min(max(j + shift, 0), n - 1)])
            c = best[k, x - 1] + stiff * abs(k - j - shift); i = c.argmin(); best[j, x] += c[i]; back[j, x] = k[i]
    j = best[:, -1].argmin(); line = np.zeros(W)
    for x in range(W - 1, -1, -1): line[x] = guide[x] - reach + j; j = back[j, x]
    return line
crest = trace()
land = 1 - blur(np.minimum(np.clip(skyish, 0, 1), (yy < crest[None]).astype(np.float32)), 0.6)
# clouds are the sky that is redder than the open sky beside them
sure = (land < 0.02) & (r < 0.36 + 0.3 * step(200, 420, yy)) & (b - r > 0.36)
wide = blur(1 - sure.astype(np.float32), 7) < 0.004
open_sky = blur(fill(day, wide.astype(np.float32)), 22)
cloud = step(0.07, 0.3, r - open_sky[..., 0]) * step(640, 720, xx) * (1 - land) * (1 - ((xx < 880) & (yy < 288))) * (1 - ((xx < 965) & (yy < 110)))

if what == "masks":
    water = below([(0, 700), (560, 612), (900, 621), (930, 638), (1080, 646), (1672, 660)]) * (xx > 612) * (1 - below([(0, 600), (620, 684), (720, 706), (830, 748), (1100, 792), (1330, 822), (1672, 850)])) 
    shrub = (((xx > 1095) & (xx < 1272) & (yy > 742)) | ((xx > 1320) & (yy > 735)) | ((xx > 712) & (xx < 832) & (yy > 676))) * (1 - step(-0.02, 0.05, b - g))
    water = water * (1 - blur(shrub.astype(np.float32), 1.5))
    water = step(0.35, 0.75, blur(water, 2.2))
    hill = below([(0, 560), (90, 565), (170, 515), (270, 570), (400, 625), (640, 690), (830, 748), (1100, 790), (1330, 820), (1672, 862)])
    path = blur(((r - g > 0.03) & (b > 0.3) & (xx > 590) & (xx < 1210) & (yy > 700)).astype(np.float32), 9)
    rock = ((xx - 145) / 85) ** 2 + ((yy - 650) / 52) ** 2 < 1
    root = (xx < 300) & (yy < 705) & (yy < 560 + (xx - 150) * 1.05)
    still = np.clip(path * 2.2 + blur((rock | root).astype(np.float32), 7) * 1.4, 0, 1)
    grass = blur(hill, 4) * (1 - still) * (0.25 + 0.75 * step(620, 941, yy))
    wood = blur(((r > g * 1.0) & (yy < 420) & (xx < 560)).astype(np.float32), 5)
    leaves = land * (yy < np.where(xx > 390, 296, 330)) * (xx < 945) * (1 - np.clip(wood * 2.4, 0, 1)) * (1 - step(150, 215, yy) * (xx < 185))
    trees = below([(0, 400), (160, 400), (400, 480), (622, 560), (900, 560), (1080, 500), (1190, 440), (1340, 440), (1672, 440)]) * (1 - hill) * (1 - step(0.3, 0.6, water)) * step(0.0, 0.05, g - np.maximum(r, b)) * 0.22
    leaf = blur(np.maximum(leaves, trees), 3)
    d = load(depth_file)[..., 0]; d = d / d.max(); d = blur(d, 5)
    np.save(os.environ.get("TMPDIR", "/tmp") + "/film-debug.npy", np.stack([land, cloud, water, grass, leaf, d]))
    save(np.dstack([land, water, grass]), f"{OUT}/mask-a.webp", "webp:96")
    # the night camp stands in front of the lake, so the ripples have to pass behind it
    n = picture("night"); lit = ((n[..., 0] > n[..., 2] + 0.02) & (yy > 690) & (xx > 1080)).astype(np.float32)
    tent = below([(1090, 890), (1195, 722), (1268, 712), (1370, 880)]) * (xx > 1090) * (xx < 1370)
    camp = step(0.15, 0.5, blur(np.maximum(lit, tent), 3))
    save(np.dstack([leaf, d, camp]), f"{OUT}/mask-b.webp", "webp:96")
    save(np.where((camp * water)[..., None] > 0.3, n + 0.3, n), os.environ.get("TMPDIR", "/tmp") + "/film-camp.png")
    # the cloud's own outline, carried on below the skyline so it can drift without showing a cut edge
    c = cloud[CY:CY + CH, CX:CX + CW].copy(); top = land[CY:CY + CH, CX:CX + CW]
    for x in range(CW):
        hid = np.where((top[:, x] > 0.2) & (np.arange(CH) > 290))[0]
        if len(hid):
            y = max(0, hid[0] - 7); c[y:, x] = c[max(0, y - 10):y + 1, x].mean() * (1 - step(10, 130, np.arange(CH - y)))
    cy, cx = np.mgrid[0:CH, 0:CW].astype(np.float32)
    low = step(300, 350, cy)
    c = c * (1 - low) + blur(c, 3) * low
    # thin the two ends of the bank to nothing instead of stopping dead
    c *= step(128, 330, cx + np.maximum(0, 345 - cy) * 3.2) * (1 - low * step(860, 1010, cx))
    save(np.dstack([c] * 3), f"{OUT}/cloud-shape.webp", "webp:94")
    save(day[483:941, 620:1492], f"{OUT}/golf.webp", "webp:82")  # the corner the golf card plays over
else:
    p = picture(what)
    # keep well clear of leaves and ridge, or their colour smudges the sky
    seen = (blur(land, 4) < 0.004) & (blur(cloud, 3) < 0.02)
    sky = blur(fill(np.minimum(p, blur(p, 6) + 0.03) if what == "night" else p, seen.astype(np.float32)), 9)
    save(np.asarray(A.resize(buf(sky[:560]), roi=oiio.ROI(0, 418, 0, 140, 0, 1, 0, 3)).get_pixels(oiio.FLOAT)), f"{OUT}/{what}-sky.webp", "webp:92")
    a = cloud[..., None]; pure = np.clip((p - (1 - a) * sky) / np.maximum(a, 0.25), 0, 1)
    solid = fill(pure, ((cloud > 0.85) & (blur(land, 5) < 0.004)).astype(np.float32))
    hidden = blur(land, 5)[..., None] > 0.004
    col = np.where(hidden & (yy[..., None] > 300), blur(solid, 4), np.where(a > 0.85, pure, solid * (1 - step(0.4, 0.85, a)) + pure * step(0.4, 0.85, a)))
    save(col[CY:CY + CH, CX:CX + CW], f"{OUT}/{what}-cloud.webp", "webp:80")
    # sky colour is taken out of the land so no blue rim follows the leaves about
    k = land[..., None]; own = np.clip((p - (1 - k) * (sky * (1 - a) + solid * a)) / np.maximum(k, 0.3), 0, 1)
    # edges take their colour from just inside the shape, so no sliver of old cloud is left on the ridge
    deep = np.where(yy > 308, blur(land, 1.3) > 0.985, land > 0.9)
    bleed = fill(own, deep.astype(np.float32))
    out = np.where(np.where(yy > 308, deep, land > 0.6)[..., None], own, bleed)
    save(out, f"{OUT}/{what}.webp", "webp:84")
