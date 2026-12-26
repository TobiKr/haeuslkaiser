// Prüft die Handy-Ansicht: nichts läuft seitlich über, Tippziele sind groß genug, die Wege funktionieren.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SEITE = 'file://' + path.join(__dirname, '..', 'index.html'), AUS = path.join(__dirname, 'out');
fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const breite of [360, 390, 430]) {
    const cx = await b.newContext({ viewport: { width: breite, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pg = await cx.newPage();
    const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('requestfailed', r => errs.push('REQFAIL ' + r.url()));
    await pg.goto(SEITE); await pg.waitForTimeout(400);
    const ueber = async wo => { const v = await pg.evaluate(() => { const ov = document.getElementById('ov'); const el = ov && !ov.hidden ? ov : document.documentElement; return el.scrollWidth - el.clientWidth; }); if (v > 0) out.push(breite + ' läuft über: ' + wo + ' +' + v); };
    await ueber('Start');
    await pg.evaluate(() => {
      const s = HK.newGame({ name: 'Testhütte', rivals: 3, length: 40, difficulty: 1, seed: 5 });
      s.week = 4; s.players[0].rank = 4; s.players[0].cash = 1234560; s.players[0].debt = 20000;
      const mk = (owner, d, type, o) => s.haeusl.push(Object.assign({ id: s.nextId++, owner, d, type, price: 1.2, putz: 2, S: 80, Z: 85, aus: [], effects: [], closed: 0, plak: 0, reise: false, bruch: false, hit: false, last: { cust: 900, rev: 800, profit: 300, ans: 2, qf: 1, week: 3 }, age: 3 }, o || {}));
      mk(0, 1, 'standard', { slot: 0, aus: ['kuebel', 'papier'] }); mk(1, 1, 'anstalt', { slot: 1 }); mk(0, 13, 'palais', { slot: 0, aus: ['messing', 'duft', 'walzer'], putz: 4 }); mk(2, 20, 'eisen', { slot: 0 }); mk(3, 20, 'standard', { slot: 1 });
      s.amt = { d: 1, week: 4 };
      localStorage.setItem('haeuslkaiser.save.v1', JSON.stringify(s));
    });
    await pg.reload(); await pg.waitForTimeout(500);
    const klick = sel => pg.evaluate(q => document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })), sel);
    await ueber('Karte');
    const kopf = await pg.evaluate(() => Math.round(document.querySelector('.bar').getBoundingClientRect().height));
    await klick('.bz[data-d="1"]'); await pg.waitForTimeout(700);
    const panelOben = await pg.evaluate(() => Math.round(document.querySelector('.panel').getBoundingClientRect().top));
    await ueber('Bezirk 1');
    for (let i = 1; i < 4; i++) { await pg.evaluate(k => document.querySelectorAll('.tab')[k].dispatchEvent(new MouseEvent('click', { bubbles: true })), i); await pg.waitForTimeout(150); await ueber('Reiter ' + i); }
    await pg.evaluate(() => document.querySelectorAll('.tab')[0].dispatchEvent(new MouseEvent('click', { bubbles: true })));
    // Bezirk über die Auswahl wechseln
    await pg.selectOption('#bzwahl', '20'); await pg.waitForTimeout(200);
    const titel = await pg.textContent('.tafel');
    await pg.evaluate(() => Promise.all([...document.querySelectorAll('.kulisse image')].map(i => i.decode ? i.decode().catch(() => 0) : 0)));
    if (breite === 390) await (await pg.$('.kulisse')).screenshot({ path: AUS + '/handy-bezirk20.png' });
    await klick('[data-act=karte]'); await pg.waitForTimeout(700);
    const obenNachKarte = await pg.evaluate(() => Math.round(scrollY));
    // Tippziele
    await klick('.bz[data-d="13"]'); await pg.waitForTimeout(300);
    const klein = await pg.evaluate(() => [...document.querySelectorAll('button, select, input, .tab, .tuer')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40 || r.width < 40); }).map(e => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    if (klein.length) out.push(breite + ' kleine Tippziele: ' + klein.slice(0, 5).join(', '));
    // Innenansicht: wischbar, Türen groß genug, Position bleibt beim Tippen
    await klick('.plot[data-act=innen]'); await pg.waitForTimeout(500);
    await ueber('Innenansicht');
    const innen = await pg.evaluate(() => { const w = document.querySelector('.innenwrap'), k = [...document.querySelectorAll('#sheet .kab')].map(e => Math.round(e.getBoundingClientRect().width)); return { wischbar: w.scrollWidth > w.clientWidth + 20, mitte: Math.round(w.scrollLeft), tuer: Math.min.apply(null, k) }; });
    await pg.evaluate(() => { document.querySelector('.innenwrap').scrollLeft = 30; document.querySelectorAll('#sheet .kab')[1].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await pg.waitForTimeout(600);
    const bleibt = await pg.evaluate(() => Math.round(document.querySelector('.innenwrap').scrollLeft));
    const fuss = await pg.evaluate(() => { const f = document.querySelector('#sheet .foot').getBoundingClientRect(); return Math.round(innerHeight - f.bottom); });
    if (breite === 390) await pg.screenshot({ path: AUS + '/handy-innen.png' });
    await klick('#sheet [data-act=close]');
    await klick('[data-act=endweek]'); await pg.waitForTimeout(1200); await ueber('Häuslblatt'); await klick('#sheet [data-act=close]');
    await klick('[data-act=rules]'); await pg.waitForTimeout(300); await ueber('Hausordnung'); await klick('#sheet [data-act=close]');
    out.push(breite + ' px: Kopfleiste ' + kopf + ' px hoch | Amtsstube nach Bezirkstipp bei y=' + panelOben + ' | Auswahl: ' + titel.trim() + ' | nach „Karte“ y=' + obenNachKarte + ' | Innenansicht wischbar ' + innen.wischbar + ', schmalste Tür ' + innen.tuer + ' px, Position bleibt ' + (bleibt === 30) + ', Fuß klebt unten ' + (Math.abs(fuss) <= 1) + ' | Fehler ' + JSON.stringify(errs));
    await cx.close();
  }
  console.log(out.join('\n'));
  await b.close();
})();
