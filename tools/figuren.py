# Schneidet die Figuren und Dinge aus den Magenta-Bögen und legt sie einzeln mit Transparenz nach img/.
import cv2, json, numpy as np
from PIL import Image
BOGEN = {
    'personal': (1, ['frau', 'putzmann', 'putzfrau', 'hausm'], 420),
    'gaeste': (1, ['gast1', 'gast2', 'gast3', 'ruecken'], 420),
    'dinge': (2, ['drehkreuz', 'horn', 'tonne', 'duft', 'wurst', 'rollen', 'kuebel', 'wickel'], 260),
    'ma48': (1, ['kontrollor', 'arbeiter', 'kuebel48', 'muellauto'], 420),   # Schrift am Kübel wurde vorher im Bogen übermalt
}
info = {}
for bogen, (rows, names, maxh) in BOGEN.items():
    im = cv2.imread('scenario/innen/bogen-%s.png' % bogen).astype(np.int32)
    b, g, r = im[..., 0], im[..., 1], im[..., 2]
    mag = np.minimum(r, b) - g
    a = np.clip(255 - (mag - 35) * 255 // 70, 0, 255).astype(np.uint8)
    spill = np.clip(mag, 0, 255)
    rgba = np.dstack([np.clip(b - spill, 0, 255), g, np.clip(r - spill, 0, 255), a]).astype(np.uint8)
    solid = (a > 60).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    blob = cv2.dilate(solid, np.ones((31, 31), np.uint8))                 # lose Teile (Schatten, Kübel) zusammenfassen
    n, lab, st, cen = cv2.connectedComponentsWithStats(blob, 8)
    comps = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 9000]
    H = im.shape[0]
    comps.sort(key=lambda i: (int(cen[i][1] * rows / H), cen[i][0]))
    assert len(comps) == len(names), (bogen, len(comps), [tuple(st[i, :4]) for i in comps])
    for i, name in zip(comps, names):
        keep = ((lab == i) & (solid > 0)).astype(np.uint8)
        ys, xs = np.where(keep > 0)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        cut = rgba[y0:y1, x0:x1].copy()
        cut[..., 3] = np.where(lab[y0:y1, x0:x1] == i, cut[..., 3], 0)
        h, w = cut.shape[:2]
        s = min(1.0, maxh / h)
        cut = cv2.resize(cut, (max(1, round(w * s)), max(1, round(h * s))), interpolation=cv2.INTER_AREA)
        pil = Image.fromarray(cv2.cvtColor(cut, cv2.COLOR_BGRA2RGBA)).quantize(255, method=Image.FASTOCTREE)
        pil.save('img/f-%s.png' % name)
        info[name] = round(cut.shape[1] / cut.shape[0], 3)
print(json.dumps(info))
