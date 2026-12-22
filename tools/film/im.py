import numpy as np, OpenImageIO as oiio
from OpenImageIO import ImageBuf, ImageBufAlgo as A
def load(p):
    a = np.asarray(ImageBuf(p).get_pixels(oiio.FLOAT)); return a.astype(np.float32)
def buf(a):
    a = np.ascontiguousarray(a if a.ndim == 3 else a[..., None], dtype=np.float32)
    b = ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], oiio.FLOAT)); b.set_pixels(oiio.ROI(), a); return b
def save(a, p, q=None):
    b = buf(np.clip(a, 0, 1)); 
    if q: b.specmod().attribute("Compression", q)
    if not b.write(p, oiio.UINT8): raise SystemExit(b.geterror())
def blur(a, w):
    # separable gaussian, w = sigma in px
    r = int(w * 3) + 1; k = np.exp(-0.5 * (np.arange(-r, r + 1) / w) ** 2); k /= k.sum()
    x = a.astype(np.float32); 
    for ax in (0, 1):
        pad = [(0, 0)] * x.ndim; pad[ax] = (r, r); p = np.pad(x, pad, mode="edge"); o = np.zeros_like(x)
        for i, kk in enumerate(k):
            sl = [slice(None)] * x.ndim; sl[ax] = slice(i, i + x.shape[ax]); o += kk * p[tuple(sl)]
        x = o
    return x
