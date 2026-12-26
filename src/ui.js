/* Der Häuslkaiser – Oberfläche */
(() => {
  'use strict';
  const $ = (q, el) => (el || document).querySelector(q);
  const KEY = 'haeuslkaiser.save.v1';
  const COLORS = ['#e8b83f', '#b3202a', '#1c3d8c', '#6b3a7d'];
  let state = null;
  const ui = { sel: 1, tab: 'bezirk', open: {}, status: '', bad: false, sheet: null, setup: { name: 'Häusl-Kompanie', rivals: 3, length: 40, difficulty: 1 } };
  const ME = 0;

  /* ---------- Formatierung ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = n => (n < 0 ? '−' : '') + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const eur = n => num(n) + ' €';
  const signed = n => (n >= 0 ? '+' : '') + eur(n);
  const price = p => p.toFixed(2).replace('.', ',') + ' €';
  const cleanWord = s => s >= 85 ? 'blitzblank' : s >= 65 ? 'sauber' : s >= 45 ? 'geht so' : s >= 25 ? 'versifft' : 'zum Speiben';
  const ansWord = a => a < 0.4 ? 'wurscht' : a < 0.6 ? 'mittel' : a < 0.8 ? 'heikel' : 'etepetete';
  const bz = id => id + '., ' + HK.D(id).name;
  const art = type => (type === 'anstalt' ? 'die ' : 'das ');

  /* ---------- Speichern ---------- */
  function save() {
    try { if (state) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY); } catch (e) { /* Speicher nicht verfügbar */ }
  }
  function load() {
    try { const t = localStorage.getItem(KEY); if (t) { const s = JSON.parse(t); if (s && s.v === 1 && s.players && s.haeusl) return HK.migrate(s); } } catch (e) { /* ignorieren */ }
    return null;
  }

  /* ---------- Stilisierte Wien-Karte ---------- */
  // Stützpunkte in Kilometern ab Stephansplatz (Osten und Norden positiv). Der erste Punkt trägt die Bezirksnummer.
  const SEEDS = {
    1: [[-0.2, 0.1]], 2: [[2.86, -0.07], [1.23, 2.0], [5.6, -2.64]], 3: [[1.7, -1.7], [3.0, -2.6]], 4: [[-0.3, -1.8]], 5: [[-1.3, -2.3]],
    6: [[-1.7, -1.3]], 7: [[-1.85, -0.55]], 8: [[-1.85, 0.35]], 9: [[-1.25, 1.7]], 10: [[0.9, -6.2], [0.2, -4.2], [2.5, -7.5]],
    11: [[6.0, -5.8], [4.0, -4.0], [7.6, -4.74]], 12: [[-3.0, -3.8], [-5.0, -4.8]], 13: [[-8.5, -3.6], [-6.2, -2.6], [-10.8, -4.0]],
    14: [[-8.5, -0.5], [-5.5, -1.3], [-11.5, 0.5]], 15: [[-3.4, -1.45]], 16: [[-5.0, 0.55], [-7.3, 1.5]], 17: [[-6.0, 2.9], [-3.6, 1.6], [-9.0, 4.0]],
    18: [[-3.9, 2.8], [-5.6, 3.9]], 19: [[-3.0, 5.8], [-1.37, 4.7], [-5.5, 6.0]], 20: [[0.0, 3.5]],
    21: [[2.5, 9.5], [2.4, 5.5], [1.67, 7.3], [5.0, 8.5]],
    22: [[8.5, 2.5], [3.37, 3.8], [5.14, 1.87], [7.6, -0.96], [9.6, -3.06], [6.5, 5.0], [11.5, 1.0], [12.5, -2.5]],
    23: [[-6.1, -7.6], [-3.0, -7.6], [-8.5, -7.5]]
  };
  const OUTLINE = [[3.0, 12.6], [6.0, 11.0], [8.5, 9.0], [10.5, 6.5], [13.0, 5.0], [15.2, 1.5], [14.5, -2.5], [12.5, -5.5], [9.5, -6.5], [8.0, -8.0], [5.5, -9.0], [3.0, -9.8], [-0.5, -9.3], [-4.0, -9.9], [-8.0, -9.0], [-11.0, -7.0], [-12.5, -4.0], [-14.2, -1.0], [-13.0, 2.5], [-11.0, 4.0], [-9.0, 5.5], [-6.1, 7.2], [-2.2, 8.0], [-0.3, 9.8]];
  const DONAU = [[-3.5, 11.5], [-1.6, 8.6], [0.15, 6.0], [2.7, 2.3], [5.0, -0.1], [7.9, -3.1], [10.5, -5.6], [13, -8]];
  const KANAL = [[-0.7, 6.9], [-0.6, 4.0], [-0.55, 2.2], [0.35, 0.45], [0.9, 0.2], [2.7, -1.45], [4.8, -2.6], [7.0, -3.6]];
  const MAP = { cells: {}, label: {} };

  function fish(x, y) { // Lupe auf die Innenstadt, damit die kleinen Bezirke anklickbar bleiben
    const r = Math.hypot(x, y);
    if (r < 1e-6) return [x, y];
    const k = 16 * Math.pow(r / 16, 0.62) / r;
    return [x * k, y * k];
  }
  function px(x, y) { const f = fish(x, y); return [(f[0] + 16.3) * 20, (14 - f[1]) * 20]; }
  function trace(pts, close) {
    const out = [];
    const n = pts.length, m = close ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
      for (let k = 0; k < steps; k++) out.push(px(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps));
    }
    if (!close) out.push(px(pts[n - 1][0], pts[n - 1][1]));
    return out.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('') + (close ? 'Z' : '');
  }
  function smoothOutline() {
    const p = OUTLINE.map(q => px(q[0], q[1])), n = p.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], m = mid(a, b);
      if (!i) { const m0 = mid(p[n - 1], a); d += 'M' + m0[0].toFixed(1) + ' ' + m0[1].toFixed(1); }
      d += 'Q' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + m[0].toFixed(1) + ' ' + m[1].toFixed(1);
    }
    return d + 'Z';
  }
  function geometry() {
    const seeds = [];
    Object.keys(SEEDS).forEach(id => SEEDS[id].forEach(p => seeds.push({ d: +id, x: p[0], y: p[1] })));
    const B = 24, paths = {}, borders = [];
    seeds.forEach((s, i) => {
      let poly = [{ x: -B, y: -B, t: -1 }, { x: B, y: -B, t: -1 }, { x: B, y: B, t: -1 }, { x: -B, y: B, t: -1 }];
      seeds.forEach((o, j) => {
        if (i === j || poly.length < 3) return;
        const a = 2 * (o.x - s.x), b = 2 * (o.y - s.y), c = o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y;
        const f = p => a * p.x + b * p.y - c, out = [];
        for (let k = 0; k < poly.length; k++) {
          const p = poly[k], q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
          if (fp <= 0) out.push(p);
          if ((fp <= 0) !== (fq <= 0)) {
            const u = fp / (fp - fq);
            out.push({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, t: fp <= 0 ? j : p.t });
          }
        }
        poly = out;
      });
      if (poly.length < 3) return;
      paths[s.d] = (paths[s.d] || '') + trace(poly.map(p => [p.x, p.y]), true);
      poly.forEach((p, k) => {
        if (p.t > i && seeds[p.t].d !== s.d) { const q = poly[(k + 1) % poly.length]; borders.push(trace([[p.x, p.y], [q.x, q.y]], false)); }
      });
    });
    Object.keys(SEEDS).forEach(id => { MAP.label[id] = px(SEEDS[id][0][0], SEEDS[id][0][1]); });
    return { paths, borders: borders.join('') };
  }
  function buildMap() {
    const g = geometry(), svg = $('#map');
    let h = '<defs><clipPath id="city"><path d="' + smoothOutline() + '"/></clipPath></defs><g clip-path="url(#city)">';
    HK.DISTRICTS.forEach(d => {
      h += '<path class="bz" id="bz-' + d.id + '" data-act="sel" data-d="' + d.id + '" d="' + g.paths[d.id] + '" tabindex="0" role="button" aria-label="' + esc(bz(d.id)) + '"><title>' + esc(bz(d.id)) + '</title></path>';
    });
    h += '<path d="' + g.borders + '" fill="none" stroke="#17211c" stroke-opacity="0.75" stroke-width="1.5" stroke-linecap="round" pointer-events="none" filter="url(#wobm)"/>';
    h += '<path d="' + trace(DONAU, false) + '" fill="none" stroke="#a9cde3" stroke-width="11" stroke-linecap="round" pointer-events="none"/>';
    h += '<path d="' + trace(DONAU, false) + '" fill="none" stroke="#d5e8f3" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round" pointer-events="none"/>';
    h += '<path d="' + trace(KANAL, false) + '" fill="none" stroke="#a9cde3" stroke-width="3.2" stroke-linecap="round" pointer-events="none"/>';
    h += '<path id="selring" d="" fill="none" stroke="#1c3d8c" stroke-width="4" stroke-linejoin="round" pointer-events="none"/>';
    h += '</g><path d="' + smoothOutline() + '" fill="none" stroke="#17211c" stroke-width="3" filter="url(#wobm)"/>';
    const dn = px(8.6, -2.2);
    h += '<text class="maplab" x="' + dn[0].toFixed(0) + '" y="' + dn[1].toFixed(0) + '" transform="rotate(46 ' + dn[0].toFixed(0) + ' ' + dn[1].toFixed(0) + ')">DONAU</text>';
    h += '<g pointer-events="none" stroke="#17211c" stroke-width="0.9" stroke-linejoin="round">' + Object.keys(LANDMARK).map(id => '<g transform="translate(' + MAP.label[id][0].toFixed(1) + ' ' + (MAP.label[id][1] - 11).toFixed(1) + ')">' + LANDMARK[id] + '</g>').join('') + '</g>';
    h += '<g id="marks"></g>';
    svg.innerHTML = h;
    MAP.paths = g.paths;
  }
  // Handybreite: größere Schilder im Bezirksbild, Kopfleiste kompakt, Knöpfe unten.
  const ENG = window.matchMedia('(max-width: 640px)');
  const eng = () => ENG.matches;
  // Hat die MA 48 für diese Woche eine Schwerpunktkontrolle in diesem Bezirk angekündigt?
  const amtHier = dId => !!(state && state.amt && state.amt.d === dId && state.amt.week === state.week);
  function mix(t) {
    const a = [243, 240, 226], b = [128, 165, 124];
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  }
  function renderMap() {
    const ctx = state ? HK.weekCtx(state, state.week) : null;
    let marks = '';
    HK.DISTRICTS.forEach(d => {
      const dem = state ? d.traffic * ctx.dem[d.id] : d.traffic;
      $('#bz-' + d.id).style.fill = mix(Math.max(0, Math.min(1, (dem - 700) / 3600)));
      const p = MAP.label[d.id], list = state ? state.haeusl.filter(h => h.d === d.id) : [];
      marks += '<text class="mapnum" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 1).toFixed(1) + '">' + d.id + '</text>';
      const ev = ctx && ctx.evs.some(e => e.d.length < 23 && e.d.indexOf(d.id) >= 0);
      if (ev) marks += '<text class="mapstar" x="' + (p[0] + 13).toFixed(1) + '" y="' + (p[1] - 4).toFixed(1) + '">★</text>';
      if (amtHier(d.id)) marks += '<g transform="translate(' + (p[0] - 15).toFixed(1) + ' ' + (p[1] - 5).toFixed(1) + ')" pointer-events="none"><circle r="7.6" fill="#f08a1c" stroke="#17211c" stroke-width="1.1"/><text y="2.8" font-size="8" font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle" fill="#fffefa">48</text></g>';
      const n = d.slots, x0 = p[0] - (n - 1) * 5.5;
      for (let i = 0; i < n; i++) {
        const h = list[i];
        const cx = (x0 + i * 11).toFixed(1), cy = (p[1] + 11).toFixed(1), st = h ? '#17211c' : '#8c988f';
        marks += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="4.4" ry="5.3" fill="' + (h ? COLORS[h.owner] : '#fffefa') + '" stroke="' + st + '" stroke-width="1.1" pointer-events="none"/>' +
          '<ellipse cx="' + cx + '" cy="' + (+cy + 0.5).toFixed(1) + '" rx="1.7" ry="2.5" fill="#fffefa" stroke="' + st + '" stroke-width="0.7" pointer-events="none"/>';
      }
    });
    $('#marks').innerHTML = marks;
    $('#selring').setAttribute('d', MAP.paths[ui.sel] || '');
  }

  /* ---------- Kopfleiste ---------- */
  function renderBar() {
    const el = $('#barlive');
    if (!state) { el.innerHTML = ''; return; }
    const p = state.players[ME], ap = HK.apMax(state, p), left = HK.apLeft(state, p);
    let pips = '';
    for (let i = 0; i < ap; i++) pips += '<i class="pip' + (i >= left ? ' used' : '') + '"></i>';
    const wk = Math.min(state.week, state.length);
    el.innerHTML =
      '<div class="stats">' +
      '<div class="stat"><span class="k">Woche</span><span class="v">' + wk + ' <small class="lang">von ' + state.length + ' · ' + HK.SEASONS[HK.seasonOf(state, wk)] + '</small><small class="kurz">/' + state.length + '</small></span></div>' +
      '<div class="stat"><span class="k">Kassa</span><span class="v' + (p.cash < 0 ? ' neg' : '') + '">' + eur(p.cash) + (p.debt > 0 ? ' <small>Kredit ' + eur(p.debt) + '</small>' : '') + '</span></div>' +
      '<div class="stat"><span class="k"><span class="lang">Kaiserpunkte</span><span class="kurz">Punkte</span></span><span class="v">' + num(HK.points(state, p)) + ' <small class="lang">' + esc(HK.RANKS[p.rank].name) + '</small></span></div>' +
      '<div class="stat"><span class="k">Amtswege</span><span class="v"><span class="pips" role="img" aria-label="' + left + ' von ' + ap + ' Amtswegen frei">' + pips + '</span></span></div>' +
      '</div><div class="barbtns">' +
      '<button class="btn plain small nurmob" data-act="karte">Karte</button>' +
      '<button class="btn plain small" data-act="paper"><span class="lang">Häuslblatt</span><span class="kurz">Blatt</span></button>' +
      '<button class="btn plain small" data-act="rules"><span class="lang">Hausordnung</span><span class="kurz">Regeln</span></button>' +
      '<button class="btn plain small" data-act="askNew"><span class="lang">Neue Partie</span><span class="kurz">Neu</span></button>' +
      (state.over ? '<button class="btn gold" data-act="final">Zur Krönung</button>' : '<button class="btn gold flushbtn" data-act="endweek" data-fk="endweek"><svg class="ico" viewBox="0 0 12 18" aria-hidden="true"><path d="M6 0v9" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 1.4" fill="none"/><path d="M3.2 9h5.6l1.4 8H1.8z" fill="currentColor"/></svg><span class="lang">Woche runterspülen</span><span class="kurz">Woche spülen</span></button>') +
      '</div>';
  }

  function renderLegend() {
    const el = $('#legend');
    if (!state) { el.innerHTML = '<span>Stilisierte Karte der 23 Bezirke. Je grüner, desto mehr volle Blasen. Jede Klobrille ist ein Standplatz.</span>'; return; }
    el.innerHTML = HK.ranking(state).map(r => '<span class="who">' + face(r.id, 24) + esc(r.short) + ' ' + (r.alive ? num(r.pts) : 'krachen gegangen') + '</span>').join('') +
      '<span><i class="dot free"></i> freie Klobrille · ★ Ereignis · <i class="dot amt"></i> Kontrolle der MA 48 · je grüner, desto mehr volle Blasen</span>';
  }

  /* ---------- Zeichnungen: alles Vektor, alles selbst gemacht ---------- */
  const INK = '#17211c';
  // Comic-Manderln: leicht krumm gezeichnet, mit Tuschekontur
  const PIC = {
    herr: '<path d="M-4.4 -16.8q4.3 -1.2 8.6 .3l.5 9.3l-2.3 .3l-.2 6.9h-1.9l-.1 -6.6h-.7l-.3 6.6h-1.9l.1 -6.9l-2.3 -.2z"/><circle cx=".2" cy="-21" r="3.2" fill="#f1d9b8"/>',
    dame: '<path d="M-2.8 -16.9q2.8 -1 5.6 .1l4.3 10.8l-3.5 .2l-.1 5.8h-1.8v-5.8h-1.3l-.1 5.8h-1.8l.1 -5.9l-3.4 -.1z"/><circle cx="-.1" cy="-21" r="3.2" fill="#f1d9b8"/>'
  };
  const FIGC = ['#b98a3a', '#6f8f73', '#8a5a3a', '#3f5f9a', '#a8473f', '#7a6a8a', '#55645b'];
  function fig(kind, x, cls, delay, fill, extra) {
    return '<g transform="translate(' + x + ' 70)"><g class="' + (cls || '') + '" style="animation-delay:-' + (delay || 0) + 's" fill="' + (fill || INK) + '" stroke="#17211c" stroke-width="0.9" stroke-linejoin="round">' + PIC[kind] + (extra || '') + '</g></g>';
  }
  const TXT = ' stroke="none" fill="#17211c" font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle"';
  // Die Häusl-Bilder stammen aus dem Bildgenerator, alles drumherum ist gezeichnet.
  const BAU = { eisen: { w: 70, door: 35 }, standard: { w: 70, door: 35 }, anstalt: { w: 70, door: 35 }, palais: { w: 70, door: 35 } };
  const STROKE = ' stroke="#17211c" stroke-width="1.1" stroke-linejoin="round"';
  function thumb(type) { return '<img class="thumb" src="img/' + type + '.jpg" alt="" width="78" height="78">'; }
  // Das Bild eines Häusls ist zugleich die Tür hinein.
  function tuer(h, bild, wort) {
    return '<div class="tuer" data-act="innen" data-h="' + h.id + '" tabindex="0" role="button" aria-label="' + esc(HK.TYPES[h.type].name + ' am Standort ' + site(h.d, h.slot) + ': ' + wort) + '">' + bild + '<span class="tuerhint" aria-hidden="true"><svg viewBox="0 0 16 20" width="13" height="16"><path d="M2 19V2.5l9 -1.5v18z" fill="#fffefa" stroke="#17211c" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.4" cy="10.5" r="1.1" fill="#17211c"/></svg>' + wort + '</span></div>';
  }
  // Die Szene vor einem Häusl: Bau, Personal, Warteschlange, Gestank, Ärger.
  function scene(h, ratio) {
    const b = BAU[h.type], hm = HK.has(h, 'hausm'), bx = hm ? 32 : 12, eff = k => h.effects.some(e => e.k === k);
    const n0 = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
    let s = '<svg class="scene" viewBox="0 0 320 76" role="img" aria-label="' + esc(HK.TYPES[h.type].name) + ', ' + cleanWord(h.S) + ', zu ' + n0 + ' Prozent ausgelastet">';
    s += '<path d="M0 70.6q40 -1.2 80 .2t80 -.4t80 .5t80 -.3" fill="none" stroke="#17211c" stroke-width="1.6" stroke-linecap="round"/>';
    s += '<g transform="rotate(-1.2 ' + (bx + 35) + ' 35)"><image href="img/' + h.type + '.jpg" x="' + bx + '" y="1" width="70" height="68" preserveAspectRatio="xMidYMid slice"/>' +
      '<path d="M' + bx + ' 1.3q35 -1 70 .2l.4 67.6q-35 .9 -70.6 -.2z" fill="none" stroke="#17211c" stroke-width="1.5" stroke-linejoin="round"/></g>';
    if (h.S < 45) {
      [6, b.w / 2, b.w - 6].forEach((dx, i) => { s += '<g transform="translate(' + (bx + dx) + ' ' + (i === 1 ? 16 : 24) + ')"><path class="stink" style="animation-delay:-' + (i * 0.8) + 's" d="M0 0q3.5 -3 0 -6q-3.5 -3 0 -6" fill="none" stroke="#5f7a3a" stroke-width="2.4" stroke-linecap="round"/></g>'; });
    }
    if (h.S < 25) {
      [[bx + b.w + 3, 30, 0], [bx - 4, 40, 0.4], [bx + b.w / 2, 14, 0.7]].forEach(f => { s += '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><circle class="fly" style="animation-delay:-' + f[2] + 's" cx="5" cy="0" r="1.3" fill="#17211c"/></g>'; });
    }
    if (h.plak > 0) s += '<g transform="translate(' + (bx + b.w + 4) + ' 11)" stroke="#17211c" stroke-width="0.8" fill="#e8b83f"><circle r="3.6"/><circle r="1.2" fill="#fffefa"/><rect x="3.4" y="-1" width="9" height="2"/><rect x="8.4" y="1" width="1.6" height="2.8"/><rect x="10.8" y="1" width="1.4" height="2"/></g>';
    if (hm) s += fig('herr', 13, 'sway', 0.3, '#2c5140', '<path d="M5 -13L9 -1" stroke="#17211c" stroke-width="1.2"/><path d="M7 -1h5" stroke="#c2a23a" stroke-width="3"/>');
    let x = bx + b.w + 12;
    if (h.putz >= 2) {
      const mop = '<path d="M5 -13L9.5 -1" stroke="#17211c" stroke-width="1.2"/><path d="M7.5 -1h5.5" stroke="#a9cde3" stroke-width="3" stroke-linecap="round"/>';
      s += fig('dame', x, 'sway', 0, '#1c3d8c', mop); x += 19;
      if (h.putz >= 3) { s += fig('herr', x, 'sway', 0.5, '#1c3d8c', h.putz >= 4 ? mop : ''); x += 17; }
    }
    if (eff('baustelle')) {
      const dx = bx + b.door;
      s += '<path d="M' + (dx - 11) + ' 70V56M' + (dx + 11) + ' 70V56" stroke="#17211c" stroke-width="1.2"/><rect x="' + (dx - 14) + '" y="54" width="28" height="6" fill="#fff" stroke="#17211c" stroke-width="0.8"/>' +
        '<path d="M' + (dx - 12) + ' 57h5M' + (dx - 2) + ' 57h5M' + (dx + 8) + ' 57h4" stroke="#b3202a" stroke-width="4.4"/><path d="M' + (dx + 18) + ' 70l3.5 -11l3.5 11z" fill="#d9772b" stroke="#17211c" stroke-width="0.8"/>';
    }
    if (eff('grantler')) { s += fig('herr', x + 2, 'shake', 0, '#b3202a', '<rect x="-4.2" y="-27.5" width="8.4" height="3.4"/><rect x="-6" y="-24.6" width="12" height="1.4"/><path d="M4 -14L11 -24" stroke="#b3202a" stroke-width="1.4"/>'); x += 18; }
    if (eff('geruecht')) s += '<g transform="translate(' + (x + 16) + ' 30)"><rect x="-15" y="-10" width="30" height="13" rx="6" fill="#fffefa" stroke="#17211c" stroke-width="0.9"/><text y="-0.5" font-size="8"' + TXT + '>pfui!</text></g>';
    const standl = HK.has(h, 'standl'), end = standl ? 264 : 314;
    if (standl) s += '<rect x="274" y="48" width="38" height="22" fill="#fffefa" stroke="#17211c"/><path d="M270 48L274 38H312L316 48Z" fill="#b3202a" stroke="#17211c"/><path d="M281 39L279.5 47M293 39V47M305 39L306.5 47" stroke="#fff" stroke-width="3.4"/><path d="M282 58q11 6 22 0" stroke="#a5532c" stroke-width="4" stroke-linecap="round" fill="none"/>';
    const max = Math.max(0, Math.min(13, Math.floor((end - x) / 13)));
    const n = h.closed > 0 ? 0 : Math.round(Math.min(1, Math.max(0, ratio)) * max);
    for (let i = 0; i < n; i++) s += fig((i * 7 + h.id) % 3 === 1 ? 'dame' : 'herr', x + 6 + i * 13, 'zw', ((i * 0.17 + h.id * 0.11) % 0.6).toFixed(2), FIGC[(i * 3 + h.id) % FIGC.length]);
    if (h.closed > 0) {
      const cx = bx + b.w / 2;
      s += '<g transform="rotate(-12 ' + cx + ' 48)"><rect x="' + (bx - 6) + '" y="43" width="' + (b.w + 12) + '" height="10" fill="#e8b83f" stroke="#17211c"/><text x="' + cx + '" y="50.8" font-size="7.5" letter-spacing="1"' + TXT + '>GESPERRT</text></g>';
    }
    return s + '</svg>';
  }
  // Köpfe der Firmen: 0 du, 1 Blunzenhofer, 2 Nowak, 3 Kratochwil
  function face(id, size) {
    return '<img class="face p' + id + '" src="img/kopf' + id + '.jpg" width="' + size + '" height="' + size + '" alt="">';
  }
  function crown() {
    return '<svg class="kron" viewBox="0 0 120 86" aria-hidden="true"><g stroke="#17211c" stroke-width="2" stroke-linejoin="round">' +
      '<path d="M96 4V44" stroke="#8a6410" stroke-width="4"/><path d="M84 44h24l-3 -14h-18z" fill="#b3202a"/>' +
      '<path d="M14 66L20 26L38 48L54 18L70 48L88 26L94 66Z" fill="#e8b83f"/><rect x="12" y="64" width="84" height="12" rx="2" fill="#e8b83f"/>' +
      '<circle cx="20" cy="24" r="4.5" fill="#b3202a"/><circle cx="54" cy="16" r="5.5" fill="#1c3d8c"/><circle cx="88" cy="24" r="4.5" fill="#b3202a"/>' +
      '<ellipse cx="54" cy="70" rx="7" ry="3.4" fill="#fffefa"/></g></svg>';
  }
  // Wahrzeichen auf der Karte, über der Bezirksnummer
  const LANDMARK = {
    1: '<path d="M-6 0V-7H-2.4L0 -20L2.4 -7H6V0Z" fill="#fffefa"/><path d="M-6 -3.5H6" fill="none"/>',
    2: '<path d="M-6 0L0 -9L6 0" fill="none"/><g transform="translate(0 -9)"><g class="spin"><circle r="7.5" fill="#fffefa" fill-opacity="0.6"/><path d="M-7.5 0H7.5M0 -7.5V7.5M-5.3 -5.3L5.3 5.3M-5.3 5.3L5.3 -5.3" fill="none" stroke-width="0.7"/><path d="M-7.5 0h.01M7.5 0h.01M0 -7.5h.01M0 7.5h.01" stroke="#b3202a" stroke-width="3.2" stroke-linecap="round"/></g></g>',
    11: '<path d="M-5.5 0V-9a5.5 4 0 0 1 11 0V0Z" fill="#c98a6b"/><path d="M-5.5 -5H5.5" fill="none" stroke-width="0.7"/>',
    13: '<rect x="-11" y="-6" width="22" height="6" fill="#e8b83f"/><rect x="-3.5" y="-9.5" width="7" height="9.5" fill="#e8b83f"/><path d="M-8.5 -3h.01M-5.5 -3h.01M5.5 -3h.01M8.5 -3h.01M0 -6h.01" stroke-width="1.6" stroke-linecap="round"/>',
    16: '<rect x="-4.5" y="-10" width="8" height="10" rx="1" fill="#e8b83f"/><path d="M3.5 -8h2.6v5H3.5" fill="none"/><path d="M-5.2 -10.6q4.6 -3.4 9.4 0" fill="#fffefa"/>',
    19: '<path d="M0 -13V-10" fill="none"/><path d="M0 -12q5 -4 6 1" fill="#4c7a5b"/><circle cx="-2.7" cy="-8" r="2.3" fill="#6b3a7d"/><circle cx="2.7" cy="-8" r="2.3" fill="#6b3a7d"/><circle cx="-1.4" cy="-4.3" r="2.3" fill="#6b3a7d"/><circle cx="1.6" cy="-4.3" r="2.3" fill="#6b3a7d"/><circle cx="0" cy="-1" r="2.2" fill="#6b3a7d"/>',
    22: '<path d="M0 0V-22" fill="none" stroke-width="1.6"/><path d="M-3 0L0 -6L3 0Z" fill="#fffefa"/><ellipse cx="0" cy="-14" rx="3.6" ry="1.8" fill="#fffefa"/>'
  };

  /* ---------- Bezirksbild mit Stellplätzen an bekannten Orten, Innenansicht der Häusln ---------- */
  // Der erste Ort jedes Bezirks ist die Bestlage. Die Bezirksbilder stammen aus dem Bildgenerator.
  const SITES = {
    1: ['Stephansplatz', 'Graben', 'Rathausplatz'], 2: ['Riesenrad', 'Praterstern', 'Stadion'], 3: ['Belvedere', 'Wien Mitte'], 4: ['Karlsplatz', 'Wiedner Hauptstraße'],
    5: ['Margaretenplatz', 'Siebenbrunnenplatz'], 6: ['Naschmarkt', 'Mariahilfer Straße'], 7: ['MuseumsQuartier', 'Spittelberg'], 8: ['Josefstädter Straße'],
    9: ['Votivkirche', 'Altes AKH'], 10: ['Hauptbahnhof', 'Reumannplatz', 'Favoritenstraße'], 11: ['Zentralfriedhof', 'Gasometer'], 12: ['Bahnhof Meidling', 'Meidlinger Markt'],
    13: ['Schloss Schönbrunn', 'Palmenhaus'], 14: ['Stadion Hütteldorf', 'Steinhof'], 15: ['Westbahnhof', 'Stadthalle'], 16: ['Brunnenmarkt', 'Brauerei'],
    17: ['Heuriger', 'Elterleinplatz'], 18: ['Türkenschanzpark', 'Kutschkermarkt'], 19: ['Grinzing', 'Kahlenberg'], 20: ['Millennium Tower', 'Brigittakirche'],
    21: ['Alte Donau', 'Kellergasse', 'Am Spitz'], 22: ['Donauinsel', 'UNO-City', 'Donauturm'], 23: ['Heuriger in Mauer', 'Wotrubakirche']
  };
  const site = (dId, slot) => (SITES[dId] || [])[slot] || 'Stellplatz ' + ((slot || 0) + 1);
  const HALO = ' font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle" fill="#17211c" stroke="#fffefa" stroke-width="4" stroke-linejoin="round" paint-order="stroke"';
  function schild(cx, y, text, sub) {
    const w = schildW(text, sub);
    return '<g transform="rotate(-2 ' + cx + ' ' + y + ')"><rect x="' + (cx - w / 2) + '" y="' + (y - 15) + '" width="' + w + '" height="' + (sub ? 36 : 22) + '" rx="4" fill="#1c3d8c" stroke="#17211c" stroke-width="1.6"/><rect x="' + (cx - w / 2 + 3) + '" y="' + (y - 12) + '" width="' + (w - 6) + '" height="' + (sub ? 30 : 16) + '" rx="2.5" fill="none" stroke="#fffefa" stroke-width="1.2"/>' +
      '<text x="' + cx + '" y="' + (y + 1) + '" font-size="13" font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle" fill="#fffefa">' + esc(text) + '</text>' +
      (sub ? '<text x="' + cx + '" y="' + (y + 15) + '" font-size="11" font-family="Barlow, sans-serif" font-weight="600" text-anchor="middle" fill="#e8b83f">' + esc(sub) + '</text>' : '') + '</g>';
  }
  // Schräge Sicht auf den Bezirk: Mittelpunkt (x, y) und Breite jedes Bauplatzes als Anteil der Bildkante, Reihenfolge wie in SITES.
  const ISO = {1: [[0.401, 0.239, 0.188], [0.741, 0.263, 0.207], [0.473, 0.727, 0.225]], 2: [[0.446, 0.303, 0.142], [0.86, 0.441, 0.198], [0.272, 0.706, 0.215]], 3: [[0.264, 0.343, 0.127], [0.305, 0.826, 0.263]], 4: [[0.35, 0.384, 0.202], [0.616, 0.782, 0.227]], 5: [[0.244, 0.419, 0.145], [0.603, 0.72, 0.223]], 6: [[0.171, 0.482, 0.247], [0.828, 0.359, 0.227]], 7: [[0.129, 0.305, 0.225], [0.781, 0.711, 0.258]], 8: [[0.15, 0.376, 0.207]], 9: [[0.387, 0.277, 0.268], [0.505, 0.732, 0.322]], 10: [[0.34, 0.294, 0.172], [0.169, 0.749, 0.142], [0.804, 0.758, 0.157]], 11: [[0.197, 0.621, 0.237], [0.776, 0.706, 0.237]], 12: [[0.322, 0.436, 0.227], [0.56, 0.771, 0.26]], 13: [[0.25, 0.271, 0.385], [0.725, 0.695, 0.387]], 14: [[0.501, 0.734, 0.283], [0.779, 0.367, 0.24]], 15: [[0.366, 0.328, 0.242], [0.503, 0.769, 0.317]], 16: [[0.238, 0.736, 0.237], [0.827, 0.516, 0.227]], 17: [[0.499, 0.203, 0.188], [0.433, 0.852, 0.185]], 18: [[0.215, 0.443, 0.258], [0.712, 0.773, 0.323]], 19: [[0.314, 0.795, 0.28], [0.727, 0.581, 0.235]], 20: [[0.414, 0.365, 0.175], [0.62, 0.452, 0.195]], 21: [[0.24, 0.279, 0.178], [0.709, 0.344, 0.188], [0.747, 0.778, 0.237]], 22: [[0.617, 0.802, 0.203], [0.666, 0.43, 0.197], [0.22, 0.65, 0.203]], 23: [[0.437, 0.644, 0.222], [0.815, 0.393, 0.243]]};
  // Figuren: Breite zu Höhe, Größe gegenüber dem Bauplatz, Höhe des Standfußes in der Figur.
  const FIGUR = { eisen: [208 / 300, 0.84, 0.87], standard: [300 / 269, 0.78, 0.8], anstalt: [280 / 300, 0.86, 0.74], palais: [233 / 300, 1.08, 0.84] };
  const schildW = (text, sub) => Math.max(72, Math.max(text.length * 7.6, (sub || '').length * 6.1) + 20);
  function kulisse(d) {
    const list = state.haeusl.filter(h => h.d === d.id), n = d.slots, pos = ISO[d.id] || [];
    const at = i => pos[i] || [(i + 0.5) / n, 0.8, 0.2];
    let s = '<svg class="kulisse" viewBox="0 0 640 640" role="group" aria-label="' + esc(d.name) + ' von schräg oben mit ' + n + (n === 1 ? ' Stellplatz' : ' Stellplätzen') + '">';
    s += '<image href="img/iso' + d.id + '.jpg" width="640" height="640" preserveAspectRatio="xMidYMid slice"/>';
    let oben = '';
    const K = eng() ? 1.55 : 1, tafeln = [];
    if (amtHier(d.id)) {
      // Das Müllauto parkt in der Ecke, die am weitesten von allen Bauplätzen weg ist.
      const ecke = [[96, 566], [544, 566], [96, 110], [544, 110]].map(e => [e, Math.min.apply(null, Array.from({ length: n }, (_, i) => Math.hypot(at(i)[0] * 640 - e[0], at(i)[1] * 640 - e[1])))]).sort((x, y) => y[1] - x[1])[0][0];
      s += '<image href="img/f-muellauto.png" x="' + (ecke[0] - 62) + '" y="' + (ecke[1] - 58) + '" width="124" height="109"/>';
      oben += '<g transform="translate(' + ecke[0] + ' ' + (ecke[1] - 72) + ') scale(' + K + ') translate(' + (-ecke[0]) + ' ' + (72 - ecke[1]) + ') rotate(-3 ' + ecke[0] + ' ' + (ecke[1] - 70) + ')"><rect x="' + (ecke[0] - 66) + '" y="' + (ecke[1] - 84) + '" width="132" height="24" rx="5" fill="#f08a1c" stroke="#17211c" stroke-width="1.8"/><text x="' + ecke[0] + '" y="' + (ecke[1] - 67) + '" font-size="13" font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle" fill="#17211c">MA 48 kontrolliert</text></g>';
    }
    // Hinten zuerst zeichnen, damit vordere Häusln die hinteren verdecken.
    Array.from({ length: n }, (_, i) => i).sort((x, y) => at(x)[1] - at(y)[1]).forEach(i => {
      const p = at(i), cx = Math.round(p[0] * 640), cy = Math.round(p[1] * 640), pw = p[2] * 640;
      const h = list.find(x => x.slot === i), name = site(d.id, i), best = i === 0;
      if (h) {
        const o = state.players[h.owner], F = FIGUR[h.type] || FIGUR.standard;
        const fh = Math.round(Math.max(104, Math.min(172, pw * 0.88)) * F[1]), fw = Math.round(fh * F[0]), x = Math.round(cx - fw / 2), y = Math.round(cy - fh * F[2]);
        const act = ' data-act="innen" data-h="' + h.id + '"', sub = o.short + (best ? ' · Bestlage' : ''), fx = Math.round(cx + fw * 0.5 + 4);
        s += '<g class="plot"' + act + ' tabindex="0" role="button" aria-label="' + esc(HK.TYPES[h.type].name + ' von ' + o.name + ' am Standort ' + name + ', hineinschauen') + '">' +
          '<ellipse cx="' + Math.round(cx + fw * 0.1) + '" cy="' + Math.round(cy + fh * 0.05) + '" rx="' + Math.round(fw * 0.6) + '" ry="' + Math.round(fw * 0.23) + '" fill="#17211c" opacity="0.3"/>' +
          (h.rein === state.week ? '<image href="img/f-muellauto.png" x="' + Math.round(cx - fw * 0.5 - 70) + '" y="' + Math.round(cy - 52) + '" width="88" height="77"/>' : '') +
          '<image href="img/iso-' + h.type + '.png" x="' + x + '" y="' + y + '" width="' + fw + '" height="' + fh + '"/>' +
          (HK.has(h, 'kuebel') ? '<image href="img/f-kuebel48.png" x="' + Math.round(cx + fw * 0.3) + '" y="' + Math.round(cy + fh * (1 - F[2]) - 38) + '" width="23" height="42"/>' : '') +
          (h.insp === state.week - 1 ? '<g transform="translate(' + Math.round(cx + fw * 0.36) + ' ' + (y + 10) + ') scale(' + K + ')"><circle r="12" fill="#f08a1c" stroke="#17211c" stroke-width="2"/><text y="5" font-size="15" font-family="Barlow, sans-serif" font-weight="700" text-anchor="middle" fill="#17211c">' + (h.inspRes === 'zu' || h.inspRes === 'strafe' ? '!' : '✓') + '</text><title>' + (h.inspRes === 'gold' ? 'Kontrolle bestanden, Goldener Häuslschlüssel' : h.inspRes === 'zu' ? 'Von der MA 48 zugesperrt' : h.inspRes === 'strafe' ? 'Strafe von der MA 48' : 'Von der MA 48 kontrolliert, nichts gefunden') + '</title></g>' : '') +
          '<path d="M' + fx + ' ' + (cy + 6) + 'V' + (cy - 50) + '" stroke="#17211c" stroke-width="3" stroke-linecap="round"/><path d="M' + (fx + 1) + ' ' + (cy - 49) + 'h26l-6 8l6 8h-26z" fill="' + COLORS[h.owner] + '" stroke="#17211c" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<g transform="translate(' + Math.round(cx - fw * 0.42) + ' ' + Math.round(cy + fh * (1 - F[2]) - 6) + ') scale(' + (K > 1 ? 1.4 : 1) + ')"><g class="tuerknopf"><circle r="15" fill="#e8b83f" stroke="#17211c" stroke-width="2.4"/><path d="M-6 9V-8.5l10 -2v21z" fill="#fffefa" stroke="#17211c" stroke-width="1.8" stroke-linejoin="round"/><circle cx="1" cy="1" r="1.3" fill="#17211c"/></g></g><title>' + esc(h.owner === ME ? 'Eintreten' : 'Hineinspechteln') + '</title>' +
          (h.S < 30 ? '<g transform="translate(' + cx + ' ' + (y + 4) + ')"><path class="stink" d="M-12 0q5 -4 0 -8q-5 -4 0 -8" fill="none" stroke="#5f7a3a" stroke-width="3" stroke-linecap="round"/><path class="stink" style="animation-delay:-1.1s" d="M10 -4q5 -4 0 -8q-5 -4 0 -8" fill="none" stroke="#5f7a3a" stroke-width="3" stroke-linecap="round"/></g>' : '') +
          (h.closed > 0 ? '<g transform="rotate(-10 ' + cx + ' ' + (cy - fh * 0.35) + ')"><rect x="' + (cx - 58) + '" y="' + Math.round(cy - fh * 0.35 - 10) + '" width="116" height="20" fill="#e8b83f" stroke="#17211c" stroke-width="1.8"/><text x="' + cx + '" y="' + Math.round(cy - fh * 0.35 + 5) + '" font-size="13" letter-spacing="2"' + TXT + '>GESPERRT</text></g>' : '') + '</g>';
        tafeln.push({ act, cx, y: y - 5 - 21 * K, name, sub });
      } else {
        const on = ui.site === i, act = ' data-act="bauplatz" data-d="' + d.id + '" data-slot="' + i + '"', sub = best ? 'frei · Bestlage' : 'frei';
        const rx = Math.round(pw * 0.4), ry = Math.round(pw * 0.24);
        s += '<g class="plot"' + act + ' tabindex="0" role="button" aria-label="Freier Stellplatz ' + esc(name) + (best ? ', Bestlage' : '') + ', hier bauen">' +
          '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + (on ? '#e8b83f' : '#fffefa') + '" fill-opacity="' + (on ? 0.38 : 0.01) + '" stroke="' + (on ? '#e8b83f' : '#fffefa') + '" stroke-width="' + (on ? 5 : 3) + '" stroke-dasharray="9 7" stroke-linecap="round"/>' +
          '</g>';
        tafeln.push({ act, cx, y: cy - 31 - 21 * K, name, sub, stab: cy + 4 });
      }
    });
    // Schilder setzen: im Bild halten und übereinander stapeln, wo sie sich sonst überdecken würden.
    const gesetzt = [];
    tafeln.sort((a, b) => a.y - b.y).forEach(t => {
      const w = schildW(t.name, t.sub) * K, hh = 36 * K, x = Math.max(w / 2 + 6, Math.min(634 - w / 2, t.cx));
      let top = Math.max(3, t.y - 15 * K);
      for (let z = 0; z < 6; z++) {
        const q = gesetzt.find(g => Math.abs(g.x - x) < (g.w + w) / 2 + 4 && top < g.top + g.hh + 4 && top + hh > g.top - 4);
        if (!q) break;
        top = q.top - hh - 5 >= 3 ? q.top - hh - 5 : q.top + q.hh + 5;
      }
      gesetzt.push({ x, w, top, hh });
      oben += '<g class="plot"' + t.act + ' aria-hidden="true">' + (t.stab ? '<path d="M' + t.cx + ' ' + t.stab + 'L' + Math.round(x) + ' ' + Math.round(top + hh - 2) + '" stroke="#17211c" stroke-width="3.4" stroke-linecap="round"/>' : '') +
        '<g transform="translate(' + Math.round(x) + ' ' + Math.round(top + 15 * K) + ') scale(' + K + ')">' + schild(0, 0, t.name, t.sub) + '</g></g>';
    });
    return s + oben + '</svg>';
  }

  // Jede Kabine hat ihren eigenen Zustand, abgeleitet aus der Sauberkeit des Hauses.
  const kabDreck = (h, i) => Math.max(0, Math.min(100, h.S + ((i * 37 + h.id * 11) % 31) - 15));
  function kabinen(h, ratio) {
    const n = RAUM[h.type].length;
    const occ = h.closed > 0 ? 0 : Math.round(Math.min(1, Math.max(0, ratio)) * n);
    const order = Array.from({ length: n }, (_, i) => (i * 2 + h.id) % n).filter((v, i, a) => a.indexOf(v) === i);
    for (let i = 0; i < n; i++) if (order.indexOf(i) < 0) order.push(i);
    return { n, occ, busy: order.slice(0, occ) };
  }
  // Innenräume aus dem Bildgenerator, 1600 × 900: Lage der Türblätter (x, y, Breite, Höhe), beim Eisenhäusl der Pissoirs.
  const RAUM = {
    eisen: [[280, 330, 230, 380], [690, 330, 220, 380], [1095, 330, 220, 380]],
    standard: [[449, 285, 189, 406], [703, 286, 189, 407], [956, 286, 191, 407]],
    anstalt: [[338, 286, 140, 484], [538, 286, 140, 484], [734, 286, 140, 484], [928, 286, 142, 484], [1126, 286, 140, 484]],
    palais: [[311, 335, 126, 443], [483, 335, 126, 443], [650, 335, 126, 443], [828, 335, 126, 443], [998, 335, 126, 443], [1169, 335, 126, 443]]
  };
  const TUER = { standard: '#3f6fa8', anstalt: '#4d7a5a', palais: '#6a3626' };
  const kabBild = (T, dk) => 'img/kab-' + T + '-' + (dk < 45 ? 'dreck' : 'sauber') + '.jpg';
  const INKS = ' stroke="#17211c" stroke-linejoin="round" stroke-linecap="round"';
  const anzeige = (mx, y, on, r) => '<circle cx="' + mx + '" cy="' + y + '" r="' + r + '" fill="#fffefa"' + INKS + ' stroke-width="4"/><path d="M' + mx + ' ' + (y - r) + 'a' + r + ' ' + r + ' 0 0 1 0 ' + (2 * r) + 'z" fill="' + (on ? '#b3202a' : '#3d8a55') + '"' + INKS + ' stroke-width="3"/>';
  // Figuren und Dinge aus dem Bildgenerator: Breite geteilt durch Höhe.
  const FIGB = { frau: 0.66, putzmann: 0.857, putzfrau: 0.579, hausm: 0.555, gast1: 0.407, gast2: 0.417, gast3: 0.421, ruecken: 0.521, kontrollor: 0.56, arbeiter: 0.924, kuebel48: 0.554, drehkreuz: 0.819, horn: 1.055, tonne: 0.646, duft: 1.118, wurst: 1.608, rollen: 1.008, kuebel: 0.462, wickel: 0.958 };
  const spr = (name, cx, base, hpx, cls, delay) => { const w = Math.round(hpx * FIGB[name]); return '<g transform="translate(' + cx + ' ' + base + ')"><image' + (cls ? ' class="' + cls + '" style="animation-delay:-' + (delay || 0) + 's"' : '') + ' href="img/f-' + name + '.png" x="' + (-w / 2) + '" y="' + (-hpx) + '" width="' + w + '" height="' + hpx + '"/></g>'; };
  // Wo Lautsprecher und Zerstäuber im jeweiligen Raum Platz haben (Mitte unten).
  const ORT = { eisen: { horn: [1480, 300], duft: [1482, 852] }, standard: { horn: [1486, 250], duft: [1405, 518] }, anstalt: { horn: [1500, 232], duft: [1528, 594] }, palais: { horn: [1356, 318], duft: [1552, 603] } };
  function innen(h, ratio) {
    const T = h.type, has = k => HK.has(h, k), S = h.S, Z = h.Z, R = RAUM[T], eisen = T === 'eisen', O = ORT[T];
    let bg = '<image href="img/raum-' + T + '.jpg" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/>', st = '', hinten = '', vorn = '', an = '', hot = '';
    const K = kabinen(h, ratio), n = K.n;
    for (let i = 0; i < n; i++) {
      const r = R[i], x = r[0], y = r[1], w = r[2], hh = r[3], mx = Math.round(x + w / 2), on = K.busy.indexOf(i) >= 0, dk = kabDreck(h, i), sel = ui.kab === i;
      if (eisen) {
        if (!on && dk < 45) st += '<ellipse cx="' + mx + '" cy="' + (y + 205) + '" rx="46" ry="74" fill="#a8902e" opacity="0.38"/><ellipse cx="' + (mx + 6) + '" cy="' + (y + 250) + '" rx="30" ry="36" fill="#8a6f24" opacity="0.3"/>';
        if (!on && dk < 25) st += '<ellipse cx="' + mx + '" cy="800" rx="96" ry="17" fill="#c9b24a" opacity="0.7"' + INKS + ' stroke-width="3"/>';
        if (on) hinten += spr('ruecken', mx, 846, 430, 'sway', i * 0.4);
      } else {
        if (!on) {
          bg += '<image href="' + kabBild(T, dk) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" preserveAspectRatio="xMidYMid slice"/>';
          st += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="none"' + INKS + ' stroke-width="7"/>' +
            '<path d="M' + x + ' ' + y + 'l' + Math.round(w * 0.2) + ' ' + Math.round(hh * 0.04) + 'V' + Math.round(y + hh * 0.955) + 'L' + x + ' ' + (y + hh) + 'z" fill="' + TUER[T] + '"' + INKS + ' stroke-width="4"/>' +
            '<circle cx="' + Math.round(x + w * 0.15) + '" cy="' + Math.round(y + hh * 0.56) + '" r="5" fill="' + (has('messing') ? '#e8b83f' : '#c9c7bc') + '"' + INKS + ' stroke-width="2"/>';
        } else if (T === 'standard') st += '<ellipse cx="' + (mx - 30) + '" cy="' + (y + hh + 17) + '" rx="22" ry="9" fill="#5a4630"' + INKS + ' stroke-width="3"/><ellipse cx="' + (mx + 26) + '" cy="' + (y + hh + 17) + '" rx="22" ry="9" fill="#5a4630"' + INKS + ' stroke-width="3"/>';
        st += anzeige(mx, y - 36, on, 21);
        if (has('heizung') && !on) an += '<g transform="translate(' + (mx - 12) + ' ' + Math.round(y + hh * 0.6) + ')"><path class="stink" style="animation-delay:-' + (i * 0.5) + 's" d="M0 0q9 -9 0 -18q-9 -9 0 -18M24 0q9 -9 0 -18q-9 -9 0 -18" fill="none" stroke="#d9772b" stroke-width="5" stroke-linecap="round"/></g>';
      }
      if (dk < 30 && !on) an += '<g transform="translate(' + mx + ' ' + (y + 60) + ')"><path class="stink" style="animation-delay:-' + (i * 0.7) + 's" d="M0 0q14 -12 0 -24q-14 -12 0 -24" fill="none" stroke="#5f7a3a" stroke-width="7" stroke-linecap="round"/></g>';
      hot += '<rect class="kab" data-act="kabine" data-i="' + i + '" data-fk="kab' + i + '" x="' + (x - 8) + '" y="' + (y - 62) + '" width="' + (w + 16) + '" height="' + (hh + 86) + '" rx="10" fill="#fffefa" fill-opacity="0.001" stroke="' + (sel ? '#e8b83f' : 'none') + '" stroke-width="9" stroke-dasharray="24 14" stroke-linecap="round" tabindex="0" role="button" aria-label="' + (eisen ? 'Pissoir ' : 'Kabine ') + (i + 1) + (on ? ', besetzt' : ', frei') + ', ' + cleanWord(dk) + ', ansehen"><title>' + (eisen ? 'Pissoir ' : 'Kabine ') + (i + 1) + ' ansehen</title></rect>';
    }
    // Ausbauten, die man sieht oder hört: hinten an der Wand, vorn am Boden
    if (has('spar')) hinten += spr('tonne', 72, 852, 232);
    if (has('automat')) hinten += spr('drehkreuz', 400, 866, 236);
    if (has('wickel')) hinten += spr('wickel', 1340, 852, 150);
    if (has('papier')) hinten += spr('rollen', 1445, 852, 122);
    if (has('kuebel')) hinten += spr('kuebel48', 1232, 858, 176);
    if (has('walzer')) { hinten += spr('horn', O.horn[0], O.horn[1], 150); an += '<g transform="translate(' + (O.horn[0] - 150) + ' ' + (O.horn[1] - 150) + ')" font-family="serif" font-size="56" fill="#17211c"><text class="stink" x="0" y="0">♪</text><text class="stink" style="animation-delay:-1.3s" x="-66" y="-30">♫</text></g>'; }
    if (has('duft')) { hinten += spr('duft', O.duft[0], O.duft[1], eisen ? 84 : 66); an += '<g transform="translate(' + (O.duft[0] + 40) + ' ' + (O.duft[1] - 90) + ')"><circle class="stink" cx="0" cy="0" r="15" fill="#c7b3dd" opacity="0.9"/><circle class="stink" style="animation-delay:-1.1s" cx="38" cy="-26" r="22" fill="#d8c9ea" opacity="0.9"/><circle class="stink" style="animation-delay:-0.5s" cx="-34" cy="-38" r="12" fill="#d8c9ea" opacity="0.9"/></g>'; }
    if (has('messing')) [[R[0][0] + 20, R[0][1] + 40], [R[n - 1][0] + R[n - 1][2] - 10, R[n - 1][1] + 210], [R[n >> 1][0] + 46, R[n >> 1][1] - 70]].forEach((p, i) => { an += '<path class="flacker" style="animation-delay:-' + (i * 0.8) + 's" transform="translate(' + p[0] + ' ' + p[1] + ')" d="M0 -22l5 17l17 5l-17 5l-5 17l-5 -17l-17 -5l17 -5z" fill="#ffe38a" stroke="#b58a2c" stroke-width="2.5" stroke-linejoin="round"/>'; });
    // Dreck und Verfall
    if (S < 70) st += '<path d="M560 830l24 -11l14 16l-22 11zM1010 862l22 -13l16 13l-18 13zM1290 806l19 -8l11 13l-16 11z" fill="#fffefa"' + INKS + ' stroke-width="3"/>';
    if (S < 45) st += '<ellipse cx="740" cy="836" rx="92" ry="20" fill="#c9b24a" opacity="0.7"' + INKS + ' stroke-width="3"/><ellipse cx="1180" cy="812" rx="60" ry="14" fill="#c9b24a" opacity="0.7"' + INKS + ' stroke-width="3"/>';
    if (S < 25) {
      st += '<ellipse cx="930" cy="872" rx="110" ry="22" fill="#8a7a45" opacity="0.62"' + INKS + ' stroke-width="3"/><path d="M470 870q20 -16 36 0M530 848q20 -16 36 0M596 880q20 -16 36 0" fill="none" stroke="#7a5a2b" stroke-width="10" stroke-linecap="round"/>';
      [[560, 330], [1020, 420], [820, 130], [1350, 560], [300, 600]].forEach((f, i) => { an += '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><circle class="fly" style="animation-delay:-' + (i * 0.3) + 's" cx="22" cy="0" r="6" fill="#17211c"/></g>'; });
    }
    if (Z < 70) st += '<path d="M168 60l20 40l-13 25l28 35M1500 300l-16 28l10 22" fill="none"' + INKS + ' stroke-width="4"/>';
    if (Z < 50) an += '<rect class="dunkel" width="1600" height="900" fill="#17211c" pointer-events="none"/><g transform="translate(900 20)"><path class="tropf" d="M0 0q10 18 0 23q-10 -5 0 -23z" fill="#7fb2cf" stroke="#17211c" stroke-width="2.5"/></g>';
    // Personal und Kundschaft
    if (h.putz === 1) hinten += spr('kuebel', 1535, 872, 250);
    if (h.putz >= 2) vorn += spr('frau', 215, 892, 305, 'sway', 0.2);
    if (h.closed <= 0 && ratio >= 0.95) vorn += spr('gast1', 545, 892, 375, 'zw', 0) + spr('gast2', 695, 892, 370, 'zw', 0.2) + spr('gast3', 845, 892, 338, 'zw', 0.4);
    if (h.rein === state.week) vorn += spr('arbeiter', 1050, 894, 396, 'sway', 0.3);
    if (h.insp === state.week - 1 || h.closed > 0) vorn += spr('kontrollor', 925, 894, 392, 'sway', 0.5);
    if (has('standl')) vorn += spr('wurst', 1010, 888, 82);
    if (h.putz >= 4) vorn += spr('putzfrau', 1105, 892, 372, 'sway', 0.9);
    if (h.putz >= 3) vorn += spr('putzmann', 1270, 892, 335, 'sway', 0.6);
    if (has('hausm')) vorn += spr('hausm', 1522, 892, 388, 'sway', 0.1);
    if (h.closed > 0) an += '<g transform="rotate(-7 800 450)"><rect x="150" y="398" width="1300" height="92" fill="#e8b83f" stroke="#17211c" stroke-width="6"/><text x="800" y="468" font-size="64" letter-spacing="14"' + TXT + '>AMTLICH GESPERRT</text></g>';
    return '<svg class="innen" viewBox="0 0 1600 900" role="group" aria-label="Innenansicht: ' + esc(HK.TYPES[T].name) + ', ' + cleanWord(S) + ', ' + K.occ + ' von ' + n + ' Plätzen belegt">' +
      bg + '<g filter="url(#wobm)">' + st + '</g>' + hinten + vorn + an + '<rect x="3" y="3" width="1594" height="894" fill="none" stroke="#17211c" stroke-width="6"/>' + hot + '</svg>';
  }
  // Nahaufnahme einer einzelnen Kabine: frei sieht man hinein, besetzt steht man vor der zugesperrten Tür.
  function nah(h, i, on) {
    const T = h.type, has = k => HK.has(h, k), dk = kabDreck(h, i), eisen = T === 'eisen', r = RAUM[T][i];
    let st = '', an = '';
    if (on && !eisen) {
      const vh = r[3] + 96, vw = Math.round(vh * 0.75), mx = Math.round(r[0] + r[2] / 2);
      st += '<svg width="300" height="400" viewBox="' + Math.round(mx - vw / 2) + ' ' + (r[1] - 70) + ' ' + vw + ' ' + vh + '" preserveAspectRatio="xMidYMid slice"><image href="img/raum-' + T + '.jpg" width="1600" height="900"/>' + anzeige(mx, r[1] - 36, true, 21) + '</svg>';
      an += '<g transform="translate(236 70)" font-family="serif" font-size="34" fill="#17211c"><text class="stink" x="0" y="0">♪</text></g>';
    } else {
      st += '<image href="' + kabBild(T, dk) + '" width="300" height="400" preserveAspectRatio="xMidYMid slice"/>';
      if (on) {
        st += spr('ruecken', 150, 404, 336, 'sway', 0);
        an += '<g transform="translate(236 70)" font-family="serif" font-size="34" fill="#17211c"><text class="stink" x="0" y="0">♪</text></g>';
      } else {
        if (dk >= 45 && dk < 65) st += '<ellipse cx="170" cy="372" rx="62" ry="11" fill="#c9b24a" opacity="0.5"/><path d="M52 360l18 -8l10 12l-16 8z" fill="#fffefa"' + INKS + ' stroke-width="2"/><path d="M228 60v54M70 40v38" fill="none" stroke="#b9a36a" stroke-width="7" stroke-linecap="round" opacity="0.45"/>';
        if (has('heizung') && !eisen) an += '<g transform="translate(128 250)"><path class="stink" d="M0 0q8 -8 0 -16q-8 -8 0 -16M20 0q8 -8 0 -16q-8 -8 0 -16M40 0q8 -8 0 -16q-8 -8 0 -16" fill="none" stroke="#d9772b" stroke-width="4" stroke-linecap="round"/></g>';
        if (has('messing')) [[96, 70], [214, 150]].forEach((p, k) => { an += '<path class="flacker" style="animation-delay:-' + k + 's" transform="translate(' + p[0] + ' ' + p[1] + ')" d="M0 -13l3 10l10 3l-10 3l-3 10l-3 -10l-10 -3l10 -3z" fill="#ffe38a" stroke="#b58a2c" stroke-width="1.6" stroke-linejoin="round"/>'; });
        if (dk < 20) an += '<g transform="translate(210 180)"><circle class="fly" cx="14" cy="0" r="3.4" fill="#17211c"/></g>';
      }
    }
    return '<svg class="nah" viewBox="0 0 300 400" role="img" aria-label="' + (eisen ? 'Pissoir ' : 'Kabine ') + (i + 1) + (on ? ', besetzt' : ', ' + cleanWord(dk)) + '">' + st + an + '<rect x="2" y="2" width="296" height="396" fill="none" stroke="#17211c" stroke-width="4"/></svg>';
  }
  function sheetInnen() {
    const h = state.haeusl.find(x => x.id === ui.innen);
    if (!h) return '<div class="rules"><h2>Zugesperrt</h2><p>Dieses Häusl gibt es nicht mehr.</p><div class="foot"><button class="btn gold" data-act="close" data-fk="close">Na dann</button></div></div>';
    const t = HK.TYPES[h.type], o = state.players[h.owner], mine = h.owner === ME, p = state.players[ME], eisen = h.type === 'eisen';
    const ratio = mine ? HK.estimate(state, h.id).cust / t.cap : (h.last ? h.last.cust / t.cap : 0.25);
    const K = kabinen(h, ratio);
    if (ui.kab == null || ui.kab >= K.n) ui.kab = 0;
    const i = ui.kab, on = K.busy.indexOf(i) >= 0, dk = kabDreck(h, i), wort = eisen ? 'Pissoir' : 'Kabine';
    const zw = h.Z >= 85 ? 'wie neu' : h.Z >= 65 ? 'gut in Schuss' : h.Z >= 45 ? 'abgewohnt' : 'kurz vorm Zusammenbruch';
    const dazu = [];
    if (!eisen && !on) { dazu.push(HK.has(h, 'papier') ? 'dreilagiges Flauschpapier' : 'Schmirgelpapier, einlagig'); if (HK.has(h, 'heizung')) dazu.push('die Brille ist vorgewärmt'); if (HK.has(h, 'messing')) dazu.push('Spülung aus Messing'); }
    let html = '<div class="rules"><div class="hhead">' + face(h.owner, 40) + '<h2 style="font-size:34px">' + esc(t.name) + '</h2><span class="where">' + esc(bz(h.d)) + ' · ' + esc(site(h.d, h.slot)) + (h.slot === 0 ? ' (Bestlage)' : '') + ' · ' + esc(o.name) + '</span></div>' +
      '<div class="innenwrap">' + innen(h, ratio) + '</div><p class="note nurmob wisch">Zum Umsehen seitlich wischen.</p>' + (h.closed > 0 ? '<p class="status amt">Amtlich gesperrt. Der Kontrollor der MA 48 passt auf, dass keiner hineingeht.</p>' : h.insp === state.week - 1 ? '<p class="status amt">Der Kontrollor der MA 48 war gerade da' + (h.inspRes === 'gold' ? ' und hat den Goldenen Häuslschlüssel dagelassen. Gern hat er es nicht getan.' : h.inspRes === 'strafe' ? ' und hat 800 € Strafe dagelassen. Die Nase hält er sich immer noch zu.' : ' und hat nichts gefunden. Er wirkt enttäuscht.') + '</p>' : h.rein === state.week ? '<p class="status amt">Die 48er sind da und kärchern. Heute glänzt es.</p>' : '') + '<p class="note tipp">Tipp auf eine ' + (eisen ? 'Muschel' : 'Tür') + ', dann schaust du genau dort hinein.</p>' +
      '<div class="nahrow">' + nah(h, i, on) + '<div class="nahtxt"><h4>' + wort + ' ' + (i + 1) + ' von ' + K.n + '</h4>' +
      '<p><b>' + (on ? 'Besetzt.' : 'Frei, ' + cleanWord(dk) + '.') + '</b> ' + (on ? 'Da schaut man nicht hinein. Man hört nur, dass es jemandem ernst ist.' : dk >= 85 ? 'Hier könnte man vom Boden essen. Soll man aber nicht.' : dk >= 65 ? 'Passt schon. Hinsetzen kann man sich.' : dk >= 45 ? 'Na ja. Mit Papier auf der Brille geht es.' : dk >= 25 ? 'Hier hockt sich nur hin, wer wirklich muss.' : 'Pfui Teufel. Da geht nicht einmal die Taube hinein.') + '</p>' +
      (dazu.length ? '<p class="note">' + esc(dazu.join(' · ')) + '</p>' : '') +
      '<div class="row">' + Array.from({ length: K.n }, (_, k) => '<button class="btn small' + (k === i ? ' green' : '') + '" data-act="kabine" data-i="' + k + '" data-fk="kb' + k + '" aria-pressed="' + (k === i) + '">' + (k + 1) + '</button>').join('') + '</div>' +
      '</div></div>' +
      '<div class="facts"><div class="fact"><span class="k">Sauberkeit</span><span class="v">' + cleanWord(h.S) + '</span></div><div class="fact"><span class="k">Zustand</span><span class="v">' + zw + '</span></div>' +
      '<div class="fact"><span class="k">Eintritt</span><span class="v">' + price(h.price) + '</span></div><div class="fact"><span class="k">Putzdienst</span><span class="v" style="font-size:14px">' + esc(HK.PUTZ[h.putz].name) + '</span></div></div>' +
      '<div class="chips">' + (h.aus.length ? h.aus.map(k => '<span class="pill">' + esc(HK.AUS[k].name) + '</span>').join('') : '<span class="note">Kein einziger Ausbau. Nackert bis auf die Fliesen.</span>') + '</div>';
    if (mine) {
      const full = h.aus.length >= t.slots, reno = HK.renoCost(h), um = HK.umbauCost(h), nt = HK.TYPE_ORDER[HK.TYPE_ORDER.indexOf(h.type) + 1], left = HK.apLeft(state, p);
      html += '<h4>Hier drinnen ausbauen</h4><p class="status' + (ui.bad ? ' bad' : '') + '" role="status">' + esc(ui.status || 'In der Kassa liegen ' + eur(p.cash) + '. ' + (left > 0 ? 'Noch ' + left + (left === 1 ? ' Amtsweg' : ' Amtswege') + ' diese Woche.' : 'Keine Amtswege mehr diese Woche.')) + '</p><div class="opts" style="border-top:0;padding-top:0">';
      HK.AUS_KEYS.forEach(k => {
        if (HK.has(h, k)) return;
        const ok = HK.ausOk(h, k) && !full;
        html += '<div class="opt"><span class="t">' + esc(HK.AUS[k].name) + '</span><span class="d">' + esc(HK.AUS[k].desc) + '</span><button class="btn small green" data-act="aus" data-h="' + h.id + '" data-k="' + k + '" data-fk="ia' + k + '"' + (ok ? '' : ' disabled') + '>' + eur(HK.ausCost(h, k)) + '</button></div>';
      });
      html += '</div><p class="note">Ausbauten: ' + h.aus.length + ' von ' + t.slots + '. Jeder braucht einen Amtsweg.' + (full ? ' Mehr passt nicht hinein, erst umbauen.' : '') + '</p><div class="row">' +
        '<button class="btn small orange" data-act="rein48" data-h="' + h.id + '" data-fk="i48"' + (h.rein === state.week ? ' disabled' : '') + '>48er rufen ' + eur(HK.cost48(h)) + '</button>' +
        (reno > 0 ? '<button class="btn small" data-act="reno" data-h="' + h.id + '" data-fk="irn">Renovieren ' + eur(reno) + '</button>' : '') +
        (um != null ? '<button class="btn small" data-act="umbau" data-h="' + h.id + '" data-fk="ium"' + (HK.typeOk(state, p, nt) ? '' : ' disabled') + '>Umbau: ' + esc(HK.TYPES[nt].name) + ' ' + eur(um) + (HK.typeOk(state, p, nt) ? '' : ' (erst als ' + esc(HK.RANKS[HK.TYPES[nt].rank].name) + ')') + '</button>' : '') + '</div>';
    } else html += '<p class="note">Du spechtelst beim Fenster hinein. Was die Konkurrenz eingebaut hat, siehst du nur von hier.</p>';
    return html + '<div class="foot"><button class="btn plain" data-act="sel" data-d="' + h.d + '">Zum Bezirk</button><button class="btn gold" data-act="close" data-fk="close">Tür zu</button></div></div>';
  }

  /* ---------- Karten für Häusln ---------- */
  function meter(label, v) {
    const cls = v < 35 ? ' crit' : v < 60 ? ' warn' : '';
    return '<div class="meter' + cls + '"><div class="k"><span>' + label + '</span><span>' + Math.round(v) + '</span></div><div class="track"><div class="fill" style="width:' + Math.round(v) + '%"></div></div></div>';
  }
  function lock(k) { return '<span class="lock ' + k + '"><i></i>' + (k === 'zu' ? 'Amtlich gesperrt' : k === 'voll' ? 'Besetzt' : 'Frei') + '</span>'; }
  function ownCard(h, withPlace) {
    const t = HK.TYPES[h.type], p = state.players[ME], est = HK.estimate(state, h.id), d = HK.D(h.d);
    let badges = '';
    if (h.plak > 0) badges += '<span class="pill good">Goldener Häuslschlüssel</span>';
    if (h.reise) badges += '<span class="pill good">im Reiseführer</span>';
    h.effects.forEach(e => { badges += '<span class="pill bad">' + esc(HK.SCHMAEH[e.k] ? HK.SCHMAEH[e.k].name : 'Wickel') + ', noch ' + e.weeks + (e.weeks === 1 ? ' Woche' : ' Wochen') + '</span>'; });
    let putz = '';
    HK.PUTZ.forEach((x, i) => { if (i <= t.maxPutz) putz += '<option value="' + i + '"' + (i === h.putz ? ' selected' : '') + '>' + esc(x.name) + ' (' + eur(x.cost) + ')</option>'; });
    let fc = 'Prognose: <b>' + num(est.cust) + '</b> von ' + num(est.cap) + ' Gästen · Gewinn <b class="' + (est.profit < 0 ? 'neg' : '') + '">' + signed(est.profit) + '</b> · Sauberkeit danach ' + Math.round(est.Send);
    if (est.cust >= est.cap) fc += '<br>Voll bis zur Tür. Verlang mehr Eintritt oder bau um, du Wohltäter.';
    if (est.schwund > 0) fc += '<br>12 % der Gäste brunzen gratis: keine Häuslfrau, kein Drehkreuz.';
    if (est.Send < 40) fc += '<br><span class="neg">Der Putzdienst kommt nicht nach. Nächste Woche schaut es hier aus wie nach dem Inselfest.</span>';
    const chips = h.aus.map(k => '<span class="pill">' + esc(HK.AUS[k].name) + '</span>').join('');
    const reno = HK.renoCost(h), um = HK.umbauCost(h), nt = HK.TYPE_ORDER[HK.TYPE_ORDER.indexOf(h.type) + 1];
    const open = ui.open[h.id];
    let html = '<article class="hcard o' + ME + '">' +
      '<div class="hhead"><h4>' + esc(t.name) + '</h4>' + (withPlace ? '<button class="linkish" data-act="sel" data-d="' + h.d + '">' + esc(bz(h.d)) + '</button>' : '') + '<span class="where">' + esc(site(h.d, h.slot)) + (h.slot === 0 ? ' · Bestlage' : '') + '</span>' + badges + lock(h.closed > 0 ? 'zu' : est.cust >= est.cap ? 'voll' : 'frei') + '</div>' +
      tuer(h, scene(h, est.cust / est.cap), 'Eintreten') +
      '<div class="meters">' + meter('Sauberkeit', h.S) + meter('Zustand', h.Z) + '</div>' +
      '<div class="ctl"><div class="field"><span class="k">Eintritt</span><div class="stepper">' +
      '<button data-act="price" data-h="' + h.id + '" data-delta="-0.1" data-fk="pm' + h.id + '" aria-label="Eintritt um 10 Cent senken">−</button><output>' + price(h.price) + '</output>' +
      '<button data-act="price" data-h="' + h.id + '" data-delta="0.1" data-fk="pp' + h.id + '" aria-label="Eintritt um 10 Cent erhöhen">+</button></div></div>' +
      '<div class="field"><label for="putz-' + h.id + '">Putzdienst pro Woche</label><select id="putz-' + h.id + '" data-change="putz" data-h="' + h.id + '" data-fk="pz' + h.id + '">' + putz + '</select></div></div>' +
      '<p class="fc">' + fc + '</p>' +
      (h.last ? '<p class="lastw">Vorwoche: ' + num(h.last.cust) + ' Gäste, ' + signed(h.last.profit) + ', Ansehen ' + (h.last.ans >= 0 ? '+' : '−') + Math.abs(h.last.ans).toFixed(1).replace('.', ',') + '</p>' : '') +
      (chips ? '<div class="chips">' + chips + '</div>' : '') +
      '<div class="row">' +
      '<button class="btn small green" data-act="innen" data-h="' + h.id + '" data-fk="in' + h.id + '">Eintreten</button>' +
      '<button class="btn small" data-act="buch" data-h="' + h.id + '" data-fk="bu' + h.id + '">Buchhalter fragen</button>' +
      '<button class="btn small" data-act="toggle" data-h="' + h.id + '" data-fk="tg' + h.id + '" aria-expanded="' + (open ? 'true' : 'false') + '">Ausbauen (' + h.aus.length + '/' + t.slots + ')</button>' +
      '<button class="btn small orange" data-act="rein48" data-h="' + h.id + '" data-fk="r48' + h.id + '"' + (h.rein === state.week ? ' disabled' : '') + '>48er rufen ' + eur(HK.cost48(h)) + '</button>' +
      (reno > 0 ? '<button class="btn small" data-act="reno" data-h="' + h.id + '" data-fk="rn' + h.id + '">Renovieren ' + eur(reno) + '</button>' : '') +
      (um != null ? '<button class="btn small" data-act="umbau" data-h="' + h.id + '" data-fk="um' + h.id + '"' + (HK.typeOk(state, p, nt) ? '' : ' disabled') + '>Umbau: ' + esc(HK.TYPES[nt].name) + ' ' + eur(um) + (HK.typeOk(state, p, nt) ? '' : ' (erst als ' + esc(HK.RANKS[HK.TYPES[nt].rank].name) + ')') + '</button>' : '') +
      '<button class="btn small red" data-act="sell" data-h="' + h.id + '">Verkaufen ' + eur(HK.sellValue(h)) + '</button>' +
      '</div>';
    if (open) {
      html += '<div class="opts">';
      const full = h.aus.length >= t.slots;
      HK.AUS_KEYS.forEach(k => {
        if (HK.has(h, k)) return;
        const ok = HK.ausOk(h, k) && !full;
        html += '<div class="opt"><span class="t">' + esc(HK.AUS[k].name) + '</span><span class="d">' + esc(HK.AUS[k].desc) + '</span>' +
          '<button class="btn small green" data-act="aus" data-h="' + h.id + '" data-k="' + k + '"' + (ok ? '' : ' disabled') + '>' + eur(HK.ausCost(h, k)) + '</button></div>';
      });
      html += '<p class="note">Jeder Ausbau braucht einen Amtsweg.' + (full ? ' Hier passt nichts mehr hinein, erst umbauen.' : '') + (d.bm > 1 ? ' Denkmalschutz: alles um die Hälfte teurer.' : '') + '</p></div>';
    }
    return html + '</article>';
  }
  function rivalCard(h) {
    const t = HK.TYPES[h.type], o = state.players[h.owner];
    const busy = !h.last ? 'neu aufgesperrt' : h.last.cust > t.cap * 0.75 ? 'gesteckt voll' : h.last.cust > t.cap * 0.4 ? 'mäßig besucht' : 'tote Hose';
    let opts = '';
    HK.SCHMAEH_KEYS.forEach(k => { const s = HK.SCHMAEH[k]; opts += '<option value="' + k + '">' + esc(s.name) + ' (' + eur(s.cost) + ')</option>'; });
    return '<article class="hcard o' + h.owner + '">' +
      '<div class="hhead">' + face(h.owner, 26) + '<h4>' + esc(t.name) + '</h4><span class="where">' + esc(o.name) + ' · ' + esc(site(h.d, h.slot)) + '</span>' + lock(h.closed > 0 ? 'zu' : h.last && h.last.cust >= t.cap ? 'voll' : 'frei') + '</div>' +
      tuer(h, scene(h, h.last ? h.last.cust / t.cap : 0.25), 'Hineinspechteln') +
      '<p>Eintritt ' + price(h.price) + ' · ' + cleanWord(h.S) + ' · ' + h.aus.length + (h.aus.length === 1 ? ' Ausbau' : ' Ausbauten') + ' · ' + busy + (HK.has(h, 'hausm') ? ' · Hausmeister steht mit dem Besen davor' : '') + '</p>' +
      '<div class="row"><button class="btn small" data-act="innen" data-h="' + h.id + '">Hineinspechteln</button><label class="note" for="sm-' + h.id + '">Schmäh gefällig?</label><select id="sm-' + h.id + '">' + opts + '</select>' +
      '<button class="btn small red" data-act="schmaeh" data-h="' + h.id + '">Schmäh führen</button></div></article>';
  }

  /* ---------- Reiter ---------- */
  function paneBezirk() {
    const d = HK.D(ui.sel), ctx = HK.weekCtx(state, state.week), p = state.players[ME];
    const list = state.haeusl.filter(h => h.d === d.id), free = d.slots - list.length;
    const evs = ctx.evs.filter(e => e.d.indexOf(d.id) >= 0);
    const se = ctx.season, prof = HK.PROFILES[d.prof];
    let h = '<div class="sec"><div class="tafel fr">' + esc(bz(d.id)) + '</div>' +
      '<div class="field nurmob bzwahl"><label for="bzwahl">Anderer Bezirk</label><select id="bzwahl" data-change="bezirk" data-fk="bzwahl">' + HK.DISTRICTS.map(x => '<option value="' + x.id + '"' + (x.id === d.id ? ' selected' : '') + '>' + esc(bz(x.id)) + '</option>').join('') + '</select></div>' +
      '<p class="eigen">' + esc(d.eigen) + '</p>' +
      (evs.length ? '<div class="row">' + evs.map(e => '<span class="evtag">★ ' + esc(e.def.t) + '</span>').join('') + '</div>' : '') + '</div>';
    if (amtHier(d.id)) h += '<p class="status amt" role="status"><b>Die MA 48 hat sich angesagt.</b> Am Ende dieser Woche wird hier jedes Häusl beschnüffelt. Unter 40 Sauberkeit setzt es 800 € Strafe, unter 20 wird zugesperrt.</p>';
    h += '<div class="sec"><h3>Stellplätze</h3>' + kulisse(d) + '<p class="note">Der Bezirk von schräg oben. Tipp auf ein Häusl und du stehst drinnen. Tipp auf einen freien Bauplatz, um genau dort zu bauen.</p></div>';
    h += '<div class="sec"><div class="facts">' +
      '<div class="fact"><span class="k">Laufkundschaft</span><span class="v">' + num(d.traffic * ctx.dem[d.id]) + ' <small>diese Woche</small></span></div>' +
      '<div class="fact"><span class="k">Üblicher Eintritt</span><span class="v">' + price(d.wtp * ctx.wtp[d.id]) + '</span></div>' +
      '<div class="fact"><span class="k">Anspruch</span><span class="v">' + ansWord(d.ans) + '</span></div>' +
      '<div class="fact"><span class="k">Pacht</span><span class="v">' + eur(d.pacht) + ' <small>pro Woche</small></span></div>' +
      '<div class="fact"><span class="k">Standplätze</span><span class="v">' + free + ' <small>von ' + d.slots + ' frei</small></span></div>' +
      '</div><div class="season" aria-label="Laufkundschaft nach Jahreszeit">' +
      HK.SEASONS.map((n, i) => '<div class="' + (i === se ? 'now' : '') + '">' + n + '<b>' + num(d.traffic * prof[i]) + '</b><i style="width:' + Math.round(prof[i] / 1.5 * 100) + '%"></i></div>').join('') + '</div></div>';

    h += '<div class="sec"><h3>Häusln im Bezirk</h3>';
    if (!list.length) h += '<p class="empty">Hier steht kein einziges Häusl. Die Leut brunzen ins Gebüsch oder rennen ins Wirtshaus.</p>';
    list.forEach(x => { h += x.owner === ME ? ownCard(x, false) : rivalCard(x); });
    if (list.some(x => x.owner === ME)) {
      const ad = state.ads.find(a => a.owner === ME && a.d === d.id);
      h += '<div class="row"><button class="btn small" data-act="ad" data-d="' + d.id + '"' + (ad ? ' disabled' : '') + '>Plakatieren ' + eur(HK.AD_COST) + '</button><span class="note">' +
        (ad ? 'Die Plakate picken noch ' + ad.weeks + (ad.weeks === 1 ? ' Woche.' : ' Wochen.') : 'Drei Wochen lang 25 % mehr Zulauf für deine Häusln hier. Ein Amtsweg.') + '</span></div>';
    }
    h += '</div>';

    const frei = HK.freeSlots(state, d.id), ort = frei.indexOf(ui.site) >= 0 ? ui.site : frei[0];
    h += '<div class="sec" id="bauen"><h3>Neu bauen' + (frei.length ? ': ' + esc(site(d.id, ort)) : '') + '</h3>';
    if (frei.length) h += '<p class="note">' + (ort === 0 ? 'Bestlage: 10 % mehr Zulauf, dafür 15 % mehr Pacht. ' : '') + (frei.length > 1 ? 'Einen anderen Ort wählst du oben im Bild.' : 'Das ist der letzte freie Platz im Bezirk.') + '</p>';
    if (free <= 0) h += '<p class="empty">Alles verbaut. Erst wenn einer verkauft oder krachen geht, wird ein Platz frei.</p>';
    else {
      h += '<div class="opts" style="border-top:0;padding-top:0">';
      HK.TYPE_ORDER.forEach(k => {
        const t = HK.TYPES[k], ok = HK.typeOk(state, p, k);
        h += '<div class="opt pic">' + thumb(k) + '<span class="t">' + esc(t.name) + ' <span class="note">· bis ' + num(t.cap) + ' Gäste · ' + t.slots + ' Ausbauten</span></span><span class="d">' + esc(t.desc) + (ok ? '' : ' Erst als ' + esc(HK.RANKS[t.rank].name) + '.') + '</span>' +
          '<button class="btn small green" data-act="build" data-d="' + d.id + '" data-slot="' + (ort == null ? '' : ort) + '" data-type="' + k + '"' + (ok ? '' : ' disabled') + '>' + eur(HK.buildCost(d.id, k)) + '</button></div>';
      });
      h += '</div><p class="note">Bauen braucht einen Amtsweg. Aufgesperrt wird noch diese Woche.</p>';
    }
    return h + '</div>';
  }

  function paneMeine() {
    const list = HK.own(state, ME);
    if (!list.length) return '<p class="empty">Du hast noch kein einziges Häusl, du Würstel. Such dir auf der Karte einen Bezirk und stell eins hin. Für den Anfang taugt ein Standardhäusl, wo viel los ist und die Pacht wenig kostet.</p>';
    let est = 0, cust = 0;
    list.forEach(h => { const e = HK.estimate(state, h.id); est += e.profit; cust += e.cust; });
    let h = '<div class="sec"><div class="facts">' +
      '<div class="fact"><span class="k">Häusln</span><span class="v">' + list.length + '</span></div>' +
      '<div class="fact"><span class="k">Prognose Gäste</span><span class="v">' + num(cust) + '</span></div>' +
      '<div class="fact"><span class="k">Prognose Gewinn</span><span class="v' + (est < 0 ? ' neg' : '') + '">' + signed(est) + '</span></div></div>' +
      '<div class="row"><button class="btn small" data-act="buchAll">Buchhalter: alle Eintritte durchrechnen</button><span class="note">Er sucht den Eintritt mit dem fettesten Wochengewinn. Das Ansehen ist ihm wurscht.</span></div></div>';
    list.slice().sort((a, b) => a.d - b.d).forEach(x => { h += ownCard(x, true); });
    return h;
  }

  function paneKassa() {
    const p = state.players[ME], f = p.last, lim = HK.creditLimit(state, p);
    let h = '<div class="sec"><h3>Sparkassa</h3><div class="facts">' +
      '<div class="fact"><span class="k">Kassa</span><span class="v' + (p.cash < 0 ? ' neg' : '') + '">' + eur(p.cash) + '</span></div>' +
      '<div class="fact"><span class="k">Kredit</span><span class="v">' + eur(p.debt) + ' <small>von ' + eur(lim) + '</small></span></div>' +
      '<div class="fact"><span class="k">Zinsen</span><span class="v">' + eur(p.debt * 0.01) + ' <small>pro Woche</small></span></div></div>' +
      '<div class="row"><button class="btn small" data-act="loan" data-x="5000"' + (p.debt >= lim ? ' disabled' : '') + '>5.000 € aufnehmen</button>' +
      '<button class="btn small" data-act="loan" data-x="-5000"' + (p.debt <= 0 || p.cash <= 0 ? ' disabled' : '') + '>5.000 € zurückzahlen</button></div>' +
      '<p class="note">Ein Prozent Zinsen pro Woche, die Sparkassa schenkt dir nichts. Der Rahmen wächst mit dem Wert deiner Häusln. Wer am Wochenende im Minus steht und keinen Rahmen mehr hat, muss Häusln verscherbeln.</p></div>';
    h += '<div class="sec"><h3>Vermögen</h3><div class="tablewrap"><table><tbody>' +
      '<tr><td>Kassa</td><td class="n">' + eur(p.cash) + '</td></tr>' +
      '<tr><td>Häusln, zum halben Bauwert</td><td class="n">' + eur(HK.assets(state, ME)) + '</td></tr>' +
      '<tr><td>Kredit</td><td class="n">' + eur(-p.debt) + '</td></tr>' +
      '<tr class="sum"><td>Vermögen</td><td class="n">' + eur(HK.netWorth(state, p)) + '</td></tr>' +
      '<tr><td>Vermögen ÷ 100</td><td class="n">' + num(HK.netWorth(state, p) / 100) + '</td></tr>' +
      '<tr><td>Ansehen</td><td class="n">' + num(p.ans) + '</td></tr>' +
      '<tr class="sum"><td>Kaiserpunkte</td><td class="n">' + num(HK.points(state, p)) + '</td></tr></tbody></table></div></div>';
    h += '<div class="sec"><h3>Abrechnung der Vorwoche</h3>';
    if (!f) h += '<p class="empty">Noch keine Woche runtergespült.</p>';
    else h += '<div class="tablewrap">' + finTable(f) + '</div>';
    return h + '</div>';
  }
  function finTable(f) {
    const row = (k, v) => v ? '<tr><td>' + k + '</td><td class="n">' + eur(v) + '</td></tr>' : '';
    return '<table><tbody>' + row('Eintritt', f.eintritt) + row('Trinkgeld', f.tips) + row('Würstelstand', f.neben) + row('Sondereinnahmen', f.bonus) +
      row('Pacht', -f.pacht) + row('Putzdienst', -f.putz) + row('Betrieb', -f.betrieb) + row('Material', -f.material) + row('Zinsen', -f.zinsen) + row('Strafen und Installateur', -f.sonst) +
      '<tr class="sum"><td>Gewinn (' + num(f.cust) + ' Gäste)</td><td class="n' + (f.gewinn < 0 ? ' neg' : '') + '">' + signed(f.gewinn) + '</td></tr>' +
      '<tr><td>Ansehen</td><td class="n">' + (f.ans >= 0 ? '+' : '−') + Math.abs(f.ans).toFixed(1).replace('.', ',') + '</td></tr></tbody></table>';
  }

  function rankTable() {
    return '<table><thead><tr><th>Firma</th><th>Rang</th><th class="n">Häusln</th><th class="n">Ansehen</th><th class="n">Vermögen</th><th class="n">Punkte</th></tr></thead><tbody>' +
      HK.ranking(state).map(r => '<tr class="' + (r.id === ME ? 'me' : '') + '"><td class="firm">' + face(r.id, 26) + ' ' + esc(r.name) + '</td><td>' + (r.alive ? esc(HK.RANKS[r.rank].name) : 'krachen gegangen') + '</td><td class="n">' + r.n + '</td><td class="n">' + num(r.ans) + '</td><td class="n">' + eur(r.net) + '</td><td class="n">' + num(r.pts) + '</td></tr>').join('') +
      '</tbody></table>';
  }
  function chart() {
    const W = 560, H = 190, L = 44, R = 12, T = 10, B = 24;
    let max = 100;
    state.players.forEach(p => p.hist.forEach(v => { if (v > max) max = v; }));
    const stepV = max > 2400 ? 1000 : max > 1200 ? 500 : max > 500 ? 250 : 100;
    max = Math.ceil(max / stepV) * stepV;
    const n = state.length, X = i => L + (W - L - R) * i / n, Y = v => T + (H - T - B) * (1 - Math.max(0, v) / max);
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kaiserpunkte aller Firmen Woche für Woche">';
    for (let v = 0; v <= max; v += stepV) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#c9d2c4" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#55645b">' + num(v) + '</text>';
    for (let q = 0; q <= 4; q++) { const w = Math.round(n * q / 4); s += '<text x="' + X(w) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#55645b">' + (q ? 'Woche ' + w : 'Start') + '</text>'; }
    state.players.slice().reverse().forEach(p => {
      const pts = p.hist.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1));
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + COLORS[p.id] + '" stroke-width="' + (p.id === ME ? 3.5 : 2) + '" stroke-linejoin="round"/>';
      if (p.id === ME) s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#17211c" stroke-width="0.8" stroke-linejoin="round"/>';
      const li = p.hist.length - 1;
      s += '<circle cx="' + X(li).toFixed(1) + '" cy="' + Y(p.hist[li]).toFixed(1) + '" r="4" fill="' + COLORS[p.id] + '" stroke="#17211c" stroke-width="1.2"/>';
    });
    return s + '</svg>';
  }
  function paneRang() {
    const p = state.players[ME];
    const unlock = ['Eisenhäusl und Standardhäusl, drei Amtswege', 'Bedürfnisanstalt', 'Jugendstil-Palais, vierter Amtsweg', 'mehr Zulauf, mehr Neider', 'fünfter Amtsweg'];
    return '<div class="sec"><h3>Rangliste</h3><div class="tablewrap">' + rankTable() + '</div></div>' +
      '<div class="sec"><h3>Kaiserpunkte im Verlauf</h3>' + chart() + '</div>' +
      '<div class="sec"><h3>Titel</h3><ol class="ladder">' + HK.RANKS.map((r, i) => '<li class="' + (i === p.rank ? 'cur' : '') + '"><span class="at">ab ' + num(r.at) + '</span><span>' + esc(r.name) + (i === p.rank ? ' (du)' : '') + ' <span class="u">' + unlock[i] + '</span></span></li>').join('') + '</ol>' +
      '<p class="note">Jeder Rang bringt deinen Häusln zwei Prozent mehr Zulauf. Kaiserpunkte sind Ansehen plus Vermögen geteilt durch 100.</p></div>';
  }

  function paneSetup() {
    const s = ui.setup;
    const seg = (name, opts, cur) => '<div class="seg">' + opts.map(o => '<input type="radio" name="' + name + '" id="' + name + '-' + o[0] + '" value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' checked' : '') + ' data-change="setup"><label for="' + name + '-' + o[0] + '">' + o[1] + '</label>').join('') + '</div>';
    const riv = ['protz', 'strizzi', 'spar'].map((k, i) => { const x = HK.PERSONAS[k]; return '<li class="' + (i < s.rivals ? '' : 'off') + '">' + face(i + 1, 34) + '<span><b>' + esc(x.firm) + '.</b> ' + esc(x.motto) + '</span></li>'; }).join('');
    return '<div class="setup"><img class="titelbild" src="img/titel.jpg" alt="Ein zufriedener Herr mit Krone und Pömpel thront auf einer Klomuschel" width="640" height="640"><h2 class="fr">Ein Jahr in Wien. 23 Bezirke. Ein Thron.</h2>' +
      '<p>Du pachtest Standplätze, baust Häusln und schaust, dass sie nicht versiffen. Die Leut zahlen fürs Brunzen, die Konkurrenz spielt dir einen Schmäh nach dem anderen, und die MA 48 schnüffelt unangemeldet herum. Wer nach der letzten Woche die meisten Kaiserpunkte hat, ist Häuslkaiser. Alle anderen können scheißen gehen, aber bitte gegen Eintritt.</p>' +
      '<form id="setupform"><div class="field"><label for="f-name">Wie heißt die Hütte?</label><input type="text" id="f-name" maxlength="26" value="' + esc(s.name) + '" autocomplete="off"></div>' +
      '<fieldset><legend>Konkurrenz</legend>' + seg('rivals', [[1, 'eine Firma'], [2, 'zwei'], [3, 'drei']], s.rivals) + '</fieldset>' +
      '<ul class="rivals">' + riv + '</ul>' +
      '<fieldset><legend>Spieldauer</legend>' + seg('length', [[24, '24 Wochen'], [40, '40 Wochen'], [52, '52 Wochen']], s.length) + '</fieldset>' +
      '<fieldset><legend>Härte</legend>' + seg('difficulty', [[0, 'Eh gemütlich'], [1, 'Passt schon'], [2, 'Bist du deppert']], s.difficulty) + '</fieldset>' +
      '<div class="row"><button class="btn gold" type="submit">Gemma, aufsperren!</button><button class="btn plain" type="button" data-act="rules">Hausordnung lesen</button></div></form></div>';
  }

  function renderPanel() {
    const tabs = $('#tabs'), pane = $('#pane');
    if (!state) { tabs.hidden = true; pane.innerHTML = paneSetup(); return; }
    tabs.hidden = false;
    const names = [['bezirk', 'Bezirk'], ['meine', 'Meine Häusln'], ['kassa', 'Kassabuch'], ['rang', 'Rangliste']];
    tabs.innerHTML = names.map(t => '<button class="tab" role="tab" id="tab-' + t[0] + '" aria-selected="' + (ui.tab === t[0]) + '" data-act="tab" data-t="' + t[0] + '" data-fk="tab' + t[0] + '">' + t[1] + (t[0] === 'meine' ? ' (' + HK.own(state, ME).length + ')' : '') + '</button>').join('');
    pane.innerHTML = ui.tab === 'meine' ? paneMeine() : ui.tab === 'kassa' ? paneKassa() : ui.tab === 'rang' ? paneRang() : paneBezirk();
  }

  /* ---------- Überlagerungen ---------- */
  function sheetPaper() {
    const p = state.paper, me = state.players[ME];
    const ev = e => '<li><b>' + esc(e.title) + '</b>, ' + esc(e.where) + ': ' + esc(e.fx) + '.</li>';
    let h = '<div class="mast"><span>Woche ' + p.week + ' von ' + p.total + '</span><h2>Wiener Häuslblatt</h2><span>' + esc(p.season) + ' · Lektüre fürs Häusl</span></div><p class="slogan">Unabhängig · unbestechlich · dreilagig</p>' +
      '<h3 class="headline">' + esc(p.headline) + '</h3><p class="lead">' + esc(p.lead) + '</p><div class="cols">';
    h += '<section><h4>Diese Woche in Wien</h4><ul>' + (p.seasonChange ? '<li><b>Es ist ' + esc(p.season) + '.</b> Die Leut rennen jetzt woanders hin. Schau auf die Karte.</li>' : '') +
      (p.now.length ? p.now.map(ev).join('') : (p.seasonChange ? '' : '<li>Nix Besonderes. Geschissen wird trotzdem.</li>')) + '</ul></section>';
    h += '<section><h4>Nächste Woche</h4><ul>' + (p.soon.length ? p.soon.map(ev).join('') : '<li>Der Veranstaltungskalender ist leer. Fad.</li>') + '</ul></section>';
    h += '<section><h4>Tratsch aus den Bezirken</h4><ul>' + (p.items.length ? p.items.map(i => '<li class="' + (i.who && i.who.indexOf(ME) >= 0 ? 'mine' : '') + '">' + esc(i.text) + '</li>').join('') : '<li>' + (p.repWeek ? 'Kein Tratsch. Auch fad.' : 'Die Stadt zwickt zusammen und wartet auf die ersten Häusln.') + '</li>') + '</ul></section>';
    h += '<section><h4>' + (me.last ? 'Deine Abrechnung für Woche ' + p.repWeek : 'Dein Startkapital') + '</h4>' + (me.last ? finTable(me.last) : '<p>' + eur(me.cash) + ' liegen in der Kassa. Drei Amtswege pro Woche hast du frei. Verscheiß sie nicht.</p>') + '</section>';
    h += '</div><div class="foot"><button class="btn gold" data-act="close" data-fk="close">' + (p.week === 1 && !p.repWeek ? 'Gemma!' : 'Na dann, weiter') + '</button></div>';
    return h;
  }
  function sheetRules() {
    const li = ['<b>Ziel.</b> Nach der letzten Woche zählen die Kaiserpunkte: Ansehen plus Vermögen geteilt durch 100. Zum Vermögen gehören Kassa und Häusln (halber Bauwert), abzüglich Kredit.',
      '<b>Eine Woche.</b> Bezirk auf der Karte aussuchen, bauen und ausbauen, Eintritt und Putzdienst einstellen, dann die Woche runterspülen. Danach ist die Konkurrenz dran, und das Häuslblatt tratscht alles aus.',
      '<b>Amtswege.</b> Bauen, Umbauen, Ausbauen, Plakatieren und Schmäh kosten je einen Amtsweg. Drei gibt es pro Woche, mit höherem Rang mehr. Eintritt, Putzdienst, Renovieren und Kredit gehen immer.',
      '<b>Gäste.</b> Die vollen Blasen eines Bezirks verteilen sich auf alle Häusln dort. Sauber, gepflegt und bequem zieht an, ein frecher Eintritt schreckt ab. Ein Teil rennt immer ins Wirtshaus.',
      '<b>Sauberkeit und Zustand.</b> Jeder Gast macht Dreck, der Putzdienst macht ihn weg. Der Zustand bröckelt langsam und lässt sich jederzeit herrichten. Unter 50 platzt gern einmal ein Rohr.',
      '<b>Ansehen.</b> Zufriedene Gäste bringen Ansehen, in den noblen Bezirken mehr. Ein Saustall kostet Ansehen. Die MA 48 kündigt im Häuslblatt an, in welchem Bezirk sie kommende Woche jedes Häusl beschnüffelt, und macht daneben Stichproben: Es gibt den Goldenen Häuslschlüssel oder eine saftige Strafe. Wem es pressiert, der ruft die 48er zur Grundreinigung, dann blitzt es sofort.',
      '<b>Jahreszeiten und Feste.</b> Der Prater lebt im Sommer, der Heurige im Herbst, die Innenstadt vom Punsch. Das Häuslblatt kündigt Feste eine Woche vorher an. Wer dann Platz und Personal hat, verdient sich deppert.',
      '<b>Schmäh.</b> Der Konkurrenz kannst du Tauben vors Häusl füttern, das Rohr verstopfen oder die Gasse aufgraben lassen. Das geht nicht immer gut, und wer erwischt wird, zahlt doppelt und steht da wie ein Trottel.',
      '<b>Speichern.</b> Der Spielstand bleibt in diesem Browser gespeichert und geht nach jedem Handgriff automatisch mit.'];
    return '<div class="rules"><h2>Hausordnung</h2><ul>' + li.map(x => '<li>' + x + '</li>').join('') + '</ul><div class="foot"><button class="btn gold" data-act="close" data-fk="close">Verstanden</button></div></div>';
  }
  function sheetFinal() {
    const w = state.winner != null ? state.players[state.winner] : null, me = state.players[ME], rk = HK.ranking(state);
    const place = rk.findIndex(r => r.id === ME) + 1;
    let head, sub;
    if (state.endReason === 'konkurs') { head = 'Zugesperrt'; sub = 'Die Sparkassa hat dir den Hahn zugedreht. ' + esc(me.name) + ' ist pleite und kann scheißen gehen. Baba und foi ned.'; }
    else if (w && w.id === ME) { head = 'Häuslkaiser von Wien'; sub = esc(me.name) + ' regiert jedes Scheißhaus der Stadt, mit ' + num(HK.points(state, me)) + ' Kaiserpunkten als ' + esc(HK.RANKS[me.rank].name) + '. Küss die Hand, Majestät.'; }
    else { head = 'Platz ' + place; sub = 'Die Krone trägt ' + esc(w ? w.name : 'keiner') + '. Dir bleiben ' + num(HK.points(state, me)) + ' Kaiserpunkte, der Titel ' + esc(HK.RANKS[me.rank].name) + ' und ein blöder Blick. Nächstes Jahr wieder, gell.'; }
    return '<div class="mast"><span>Nach ' + state.length + ' Wochen</span><h2>Wiener Häuslblatt</h2><span>Extraausgabe</span></div>' +
      (state.endReason === 'konkurs' ? '' : '<div class="finpic">' + (w && w.id === ME ? '<img class="titelbild" src="img/titel.jpg" alt="Der Häuslkaiser thront mit Krone und Pömpel auf der Klomuschel">' : face(w ? w.id : 0, 120)) + '</div>') + '<p class="crown" style="margin-top:10px">' + head + '</p><p class="sub">' + sub + '</p>' +
      '<div class="tablewrap" style="margin-top:16px">' + rankTable() + '</div><div style="margin-top:14px">' + chart() + '</div>' +
      '<div class="foot"><button class="btn plain" data-act="close">Stadt anschauen</button><button class="btn gold" data-act="newGame" data-fk="close">Noch eine Partie</button></div>';
  }
  function sheetAsk() {
    return '<div class="rules"><h2>Alles runterspülen?</h2><p>Der laufende Spielstand ist dann beim Teufel.</p><div class="foot"><button class="btn plain" data-act="close" data-fk="close">Weiterspielen</button><button class="btn red" data-act="newGame">Runterspülen und neu anfangen</button></div></div>';
  }
  function renderSheet() {
    const ov = $('#ov'), sh = $('#sheet');
    if (!ui.sheet || (!state && ui.sheet !== 'rules')) { ov.hidden = true; sh.innerHTML = ''; return; }
    sh.innerHTML = ui.sheet === 'paper' ? sheetPaper() : ui.sheet === 'rules' ? sheetRules() : ui.sheet === 'final' ? sheetFinal() : ui.sheet === 'innen' ? sheetInnen() : sheetAsk();
    sh.setAttribute('aria-label', ui.sheet === 'paper' ? 'Wiener Häuslblatt' : ui.sheet === 'rules' ? 'Hausordnung' : ui.sheet === 'final' ? 'Endstand' : ui.sheet === 'innen' ? 'Innenansicht' : 'Neue Partie');
    sh.className = 'sheet' + (ui.flush ? ' flush' : '') + (ui.tuerauf ? ' tuerauf' : '');
    ui.flush = false; ui.tuerauf = false;
    ov.hidden = false;
  }

  const SPRUECH = ['Hier saß schon der Kaiser. Gespült hat er nicht.', 'Wer das liest, hat Zeit.', 'Blunzenhofer stinkt!', 'Brunz nicht daneben, du bist nicht allein auf der Welt.',
    'Kein Papier? Dein Problem.', 'Die MA 48 sieht alles.', 'Spülen ist keine Schande.', 'Nowak schuldet mir einen Zehner.', 'Auch der Hofrat hockt hier nur.',
    'Drück nicht so, es kommt eh.', 'Besetzt ist besetzt, da hilft kein Klopfen.', 'Heast, spül!', 'Oida, das Papier ist aus.', 'Raunzen hilft nicht. Drücken schon.',
    'Der Schmäh rennt, das Wasser nicht.', 'Bitte nicht füttern.', 'Sitzen ist das neue Stehen.', 'Wer klopft, kommt auch nicht schneller dran.', 'Die Kratochwil spart beim Papier.', 'Lieber ein Schas im Wind als ein Wind im Oasch.'];
  function renderWall() {
    $('#spruch').textContent = SPRUECH[state ? (state.week * 5 + state.seed % 7 + 7) % SPRUECH.length : 0];
    const mine = state ? HK.own(state, ME) : [];
    const avg = mine.length ? mine.reduce((a, h) => a + h.S, 0) / mine.length : 100;
    document.documentElement.style.setProperty('--grime', Math.max(0, Math.min(0.9, (78 - avg) / 70)).toFixed(2));
  }
  function render(focusKey) {
    const act = document.activeElement, fk = focusKey || (act && act.getAttribute && act.getAttribute('data-fk'));
    renderBar(); renderMap(); renderLegend(); renderPanel(); renderSheet(); renderWall();
    const st = $('#status');
    st.textContent = ui.status || (state ? 'Na, wo drückt es? Such dir auf der Karte einen Bezirk aus.' : 'Stell rechts ein, wie gespielt wird. Dann gemma.');
    st.className = 'status' + (ui.bad ? ' bad' : '');
    if (fk) { const el = document.querySelector('[data-fk="' + fk + '"]'); if (el) el.focus({ preventScroll: true }); }
  }

  /* ---------- Aktionen ---------- */
  function say(r) { if (r && r.msg) { ui.status = r.msg; ui.bad = !r.ok; } else if (r && r.ok) { ui.bad = false; } }
  function bestPrice(h) {
    let best = h.price, val = -1e9;
    for (let c = 1; c <= 99; c++) { const e = HK.estimate(state, h.id, { price: c / 10 }); if (e.profit > val + 0.5) { val = e.profit; best = c / 10; } }
    return best;
  }
  const actions = {
    sel(el) { if (+el.dataset.d !== ui.sel) ui.site = null; ui.sel = +el.dataset.d; if (state) ui.tab = 'bezirk'; if (ui.sheet === 'innen') ui.sheet = null; },
    innen(el) { ui.innen = +el.dataset.h; ui.sheet = 'innen'; ui.kab = 0; ui.status = ''; ui.bad = false; ui.tuerauf = true; },
    kabine(el) { ui.kab = +el.dataset.i; ui.scrollNah = true; },
    bauplatz(el) { ui.sel = +el.dataset.d; ui.site = +el.dataset.slot; ui.tab = 'bezirk'; ui.status = 'Stellplatz ' + site(ui.sel, ui.site) + ' gewählt. Unter „Neu bauen“ suchst du dir aus, was hinkommt.'; ui.bad = false; ui.scrollBau = true; },
    tab(el) { ui.tab = el.dataset.t; },
    toggle(el) { ui.open[el.dataset.h] = !ui.open[el.dataset.h]; },
    price(el) { const h = state.haeusl.find(x => x.id === +el.dataset.h); if (h) say(HK.setPrice(state, ME, h.id, h.price + (+el.dataset.delta))); },
    buch(el) { const h = state.haeusl.find(x => x.id === +el.dataset.h); if (h) { HK.setPrice(state, ME, h.id, bestPrice(h)); ui.status = 'Der Buchhalter meint: ' + price(h.price) + ' Eintritt, und keinen Cent weniger. Dann hat er sich wieder niedergelegt.'; ui.bad = false; } },
    buchAll() { HK.own(state, ME).forEach(h => HK.setPrice(state, ME, h.id, bestPrice(h))); ui.status = 'Der Buchhalter hat alle Eintritte durchgerechnet und will jetzt seine Ruhe.'; ui.bad = false; },
    build(el) { const r = HK.build(state, ME, +el.dataset.d, el.dataset.type, el.dataset.slot === '' ? null : +el.dataset.slot); ui.site = null; if (r.ok) HK.setPrice(state, ME, r.h.id, bestPrice(r.h)); say(r); },
    aus(el) { say(HK.ausbau(state, ME, +el.dataset.h, el.dataset.k)); },
    umbau(el) { say(HK.umbau(state, ME, +el.dataset.h)); },
    reno(el) { say(HK.renovate(state, ME, +el.dataset.h)); },
    rein48(el) { say(HK.rufe48(state, ME, +el.dataset.h)); },
    karte() { ui.scrollMap = true; },
    sell(el) { const id = +el.dataset.h; if (ui.confirmSell === id) { say(HK.sell(state, ME, id)); ui.confirmSell = null; } else { ui.confirmSell = id; ui.status = 'Wirklich verscherbeln? Noch ein Klick auf „Verkaufen“, und das Häusl ist weg.'; ui.bad = true; } },
    ad(el) { say(HK.werbung(state, ME, +el.dataset.d)); },
    loan(el) { say(HK.loan(state, ME, +el.dataset.x)); },
    schmaeh(el) { const sel = $('#sm-' + el.dataset.h); const r = HK.schmaeh(state, ME, sel.value, +el.dataset.h); say(r); if (r.ok && !r.success) ui.bad = true; },
    endweek() { HK.endWeek(state); ui.status = ''; ui.bad = false; ui.confirmSell = null; ui.sheet = state.over ? 'final' : 'paper'; ui.flush = true; },
    paper() { ui.sheet = 'paper'; },
    rules() { ui.sheet = 'rules'; },
    final() { ui.sheet = 'final'; },
    askNew() { ui.sheet = 'ask'; },
    close() { ui.sheet = null; },
    newGame() { state = null; ui.sheet = null; ui.status = ''; ui.bad = false; ui.tab = 'bezirk'; ui.open = {}; }
  };
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) { if (ev.target.id === 'ov') { ui.sheet = null; render(); } return; }
    const a = el.dataset.act, vorher = ui.sheet + ':' + ui.innen, iw0 = document.querySelector('#sheet .innenwrap'), ix = iw0 ? iw0.scrollLeft : null;
    if (!actions[a]) return;
    if (!state && ['sel', 'rules', 'close'].indexOf(a) < 0) return;
    if (a !== 'sell') ui.confirmSell = null;
    actions[a](el);
    save();
    render(a === 'close' || a === 'endweek' || a === 'newGame' ? (ui.sheet ? 'close' : 'endweek') : null);
    if (ui.scrollBau) { ui.scrollBau = false; const bau = document.getElementById('bauen'); if (bau) bau.scrollIntoView({ block: 'center' }); }
    if (ui.sheet && vorher !== ui.sheet + ':' + ui.innen) { const b = document.querySelector('#sheet [data-fk="close"]'); if (b) b.focus({ preventScroll: true }); $('#ov').scrollTop = 0; }
    const iw = document.querySelector('#sheet .innenwrap');
    if (iw) iw.scrollLeft = ix != null && vorher === ui.sheet + ':' + ui.innen ? ix : (iw.scrollWidth - iw.clientWidth) / 2;
    const sanft = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (a === 'sel' && eng() && el.classList.contains('bz')) { const pn = document.querySelector('.panel'); if (pn) pn.scrollIntoView({ block: 'start', behavior: sanft }); }
    if (ui.scrollMap) { ui.scrollMap = false; window.scrollTo({ top: 0, behavior: sanft }); }
    if (ui.scrollNah) { ui.scrollNah = false; const nr = document.querySelector('#sheet .nahrow'); if (nr) nr.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  });
  ENG.addEventListener('change', () => render());
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && ui.sheet) { ui.sheet = null; render('endweek'); return; }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && (ev.target.classList.contains('bz') || ev.target.classList.contains('plot') || ev.target.classList.contains('kab') || ev.target.classList.contains('tuer'))) { ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  document.addEventListener('change', ev => {
    const el = ev.target, c = el.dataset && el.dataset.change;
    if (c === 'bezirk' && state) { ui.sel = +el.value; ui.site = null; save(); render('bzwahl'); }
    if (c === 'putz' && state) { say(HK.setPutz(state, ME, +el.dataset.h, +el.value)); save(); render(); }
    if (c === 'setup') { const n = $('#f-name'); if (n) ui.setup.name = n.value; ui.setup[el.name] = +el.value; render(el.id); const again = document.getElementById(el.id); if (again) again.focus({ preventScroll: true }); }
  });
  document.addEventListener('submit', ev => {
    if (ev.target.id !== 'setupform') return;
    ev.preventDefault();
    const name = ($('#f-name').value || '').trim() || 'Häusl-Kompanie';
    ui.setup.name = name;
    state = HK.newGame({ name, rivals: ui.setup.rivals, length: ui.setup.length, difficulty: ui.setup.difficulty });
    ui.sheet = 'paper'; ui.tab = 'bezirk'; ui.status = ''; ui.bad = false; ui.open = {};
    save(); render('close');
  });

  /* ---------- Start ---------- */
  function boot(data) {
    if (data && data.state && data.state.v === 1) { state = HK.migrate(data.state); Object.assign(ui, data.ui || {}); }
    else state = load();
    buildMap();
    render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state, ui: { sel: ui.sel, tab: ui.tab, setup: ui.setup } }));
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();
