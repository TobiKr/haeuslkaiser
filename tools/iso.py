# Stellt die Häusl-Figuren frei (Magenta wird durchsichtig) und legt die schrägen Bezirksbilder ins Spiel.
import cv2, json, numpy as np
info = {}
for t in ['eisen', 'standard', 'anstalt', 'palais']:
    im = cv2.imread('scenario/iso/s-%s.png' % t).astype(np.int32)
    b, g, r = im[..., 0], im[..., 1], im[..., 2]
    mag = np.minimum(r, b) - g                      # wie stark Magenta
    a = np.clip(255 - (mag - 35) * 255 // 70, 0, 255).astype(np.uint8)
    spill = np.clip(mag, 0, 255)
    r2 = np.clip(r - spill, 0, 255); b2 = np.clip(b - spill, 0, 255)
    a = cv2.erode(a, np.ones((2, 2), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), 8)
    keep = np.zeros_like(a)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 300: keep[lab == i] = 255   # lose Krümel weg
    a = cv2.bitwise_and(a, keep)
    ys, xs = np.where(a > 40)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    out = np.dstack([b2, g, r2, a]).astype(np.uint8)[y0:y1, x0:x1]
    h, w = out.shape[:2]
    s = 300.0 / max(w, h)
    out = cv2.resize(out, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    cv2.imwrite('img/iso-%s.png' % t, out)
    info[t] = [out.shape[1], out.shape[0]]
for d in range(1, 24):
    im = cv2.imread('scenario/iso/b%d.png' % d)
    cv2.imwrite('img/iso%d.jpg' % d, im, [cv2.IMWRITE_JPEG_QUALITY, 84])
print(info)
