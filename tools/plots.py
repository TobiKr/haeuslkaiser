# Sucht in den schrägen Bezirksbildern die sandfarbenen Bauplätze und gibt Mittelpunkt und Größe aus.
import cv2, json, numpy as np
EST = {
 1: [('Stephansplatz',.41,.24),('Graben',.74,.27),('Rathausplatz',.47,.725)],
 2: [('Riesenrad',.43,.30),('Praterstern',.85,.44),('Stadion',.26,.71)],
 3: [('Belvedere',.263,.338),('Wien Mitte',.305,.825)],
 4: [('Karlsplatz',.342,.38),('Wiedner Hauptstraße',.612,.78)],
 5: [('Margaretenplatz',.25,.417),('Siebenbrunnenplatz',.603,.717)],
 6: [('Naschmarkt',.167,.48),('Mariahilfer Straße',.83,.358)],
 7: [('MuseumsQuartier',.137,.297),('Spittelberg',.803,.70)],
 8: [('Josefstädter Straße',.147,.375)],
 9: [('Votivkirche',.417,.275),('Altes AKH',.517,.733)],
 10: [('Hauptbahnhof',.342,.288),('Reumannplatz',.175,.738),('Favoritenstraße',.817,.75)],
 11: [('Zentralfriedhof',.192,.62),('Gasometer',.772,.70)],
 12: [('Bahnhof Meidling',.32,.433),('Meidlinger Markt',.553,.77)],
 13: [('Schloss Schönbrunn',.25,.27),('Palmenhaus',.717,.692)],
 14: [('Stadion Hütteldorf',.50,.725),('Steinhof',.78,.363)],
 15: [('Westbahnhof',.37,.33),('Stadthalle',.505,.78)],
 16: [('Brunnenmarkt',.237,.733),('Brauerei',.82,.517)],
 17: [('Heuriger',.492,.203),('Elterleinplatz',.43,.858)],
 18: [('Türkenschanzpark',.213,.442),('Kutschkermarkt',.712,.77)],
 19: [('Grinzing',.312,.797),('Kahlenberg',.728,.583)],
 20: [('Millennium Tower',.42,.363),('Brigittakirche',.608,.453)],
 21: [('Alte Donau',.239,.275),('Kellergasse',.708,.338),('Am Spitz',.746,.768)],
 22: [('Donauinsel',.613,.80),('UNO-City',.662,.43),('Donauturm',.22,.653)],
 23: [('Heuriger in Mauer',.45,.642),('Wotrubakirche',.817,.392)],
}
out = {}
for d, sites in EST.items():
    im = cv2.imread('scenario/iso/b%d.png' % d)
    H, W = im.shape[:2]
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (8, 35, 170), (26, 135, 250))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    res = []
    for name, fx, fy in sites:
        px, py = fx * W, fy * H
        best = None
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < 900: continue
            x, y, w, h = st[i, :4]
            inside = x - 12 <= px <= x + w + 12 and y - 12 <= py <= y + h + 12
            dist = np.hypot(cen[i][0] - px, cen[i][1] - py)
            if inside and (best is None or dist < best[0]): best = (dist, i)
        if best is None:
            res.append([name, round(fx, 3), round(fy, 3), 0.2, 0, 'geschätzt']); continue
        i = best[1]; x, y, w, h = st[i, :4]
        res.append([name, round(float(cen[i][0]) / W, 3), round(float(cen[i][1]) / H, 3), round(float(w) / W, 3), int(st[i, cv2.CC_STAT_AREA]), 'ok d=%.0f' % best[0]])
    out[d] = res
    print(d, res)
json.dump(out, open('scenario/iso/plots.json', 'w'), ensure_ascii=False)
