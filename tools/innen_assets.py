# Legt die Innenraum- und Kabinenbilder in Spielgröße nach img/.
import cv2
for t in ['eisen', 'standard', 'anstalt', 'palais']:
    cv2.imwrite('img/raum-%s.jpg' % t, cv2.imread('scenario/innen/raum-%s.png' % t), [cv2.IMWRITE_JPEG_QUALITY, 84])
    for z in ['sauber', 'dreck']:
        im = cv2.resize(cv2.imread('scenario/innen/kab-%s-%s.png' % (t, z)), (600, 800), interpolation=cv2.INTER_AREA)
        cv2.imwrite('img/kab-%s-%s.jpg' % (t, z), im, [cv2.IMWRITE_JPEG_QUALITY, 84])
