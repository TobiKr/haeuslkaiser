// Rendert alle 23 Bezirke in schräger Sicht und prüft Klicks auf Häusl und Bauplatz.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SEITE = 'file://' + path.join(__dirname, '..', 'index.html'), AUS = path.join(__dirname, 'out');
fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1320, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  pg.on('requestfailed', r => { if (!/fonts\.g/.test(r.url())) errs.push('REQFAIL ' + r.url()); });
  await pg.goto(SEITE);
  await pg.evaluate(() => {
    const s = HK.newGame({ name: 'Testhütte', rivals: 3, length: 40, difficulty: 1, seed: 5 });
    s.players[0].rank = 4; s.players[0].cash = 90000;
    const T = ['eisen', 'standard', 'anstalt', 'palais'];
    const mk = (owner, d, type, o) => s.haeusl.push(Object.assign({ id: s.nextId++, owner, d, type, price: 1.2, putz: 2, S: 95, Z: 90, aus: [], effects: [], closed: 0, plak: 0, reise: false, bruch: false, hit: false, last: { cust: 1000, rev: 800, profit: 300, ans: 2, qf: 1, week: 1 }, age: 3 }, o || {}));
    HK.DISTRICTS.forEach(d => {
      const mode = d.id % 3;                       // 0: alles frei bis auf einen, 1: erster belegt, 2: alles belegt
      for (let i = 0; i < d.slots; i++) {
        if (mode === 0 && i !== d.slots - 1) continue;
        if (mode === 1 && i !== 0) continue;
        mk((d.id + i) % 4, d.id, T[(d.id + i * 2) % 4], { slot: i, S: d.id === 5 ? 20 : 95, closed: d.id === 11 ? 2 : 0 });
      }
    });
    localStorage.setItem('haeuslkaiser.save.v1', JSON.stringify(s));
  });
  await pg.reload(); await pg.waitForTimeout(700);
  const bz = async n => { const r = await pg.evaluate(n => { const t = document.querySelectorAll('#marks text.mapnum')[n - 1].getBoundingClientRect(); return [t.x + t.width / 2, t.y - 3]; }, n); await pg.mouse.click(r[0], r[1]); };
  for (let d = 1; d <= 23; d++) {
    await bz(d); await pg.waitForTimeout(250);
    await pg.evaluate(() => Promise.all([...document.querySelectorAll('.kulisse image')].map(i => i.decode ? i.decode().catch(() => 0) : 0)));
    await pg.waitForTimeout(150);
    await (await pg.$('.kulisse')).screenshot({ path: AUS + '/k' + d + '.png' });
  }
  // Klicks: freier Bauplatz in Bezirk 3 (mode 0: Platz 0 frei), danach bauen; Häusl in Bezirk 1 öffnen
  await bz(3); await pg.waitForTimeout(250);
  const box = await pg.evaluate(() => { const r = document.querySelector('.plot[data-act=bauplatz][data-slot="0"] ellipse').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await pg.mouse.click(box[0], box[1]); await pg.waitForTimeout(250);
  const head = await pg.textContent('#bauen h3');
  await (await pg.$('.kulisse')).screenshot({ path: AUS + '/k3-sel.png' });
  await pg.click('#bauen [data-act=build][data-type=palais]'); await pg.waitForTimeout(250);
  const slots3 = await pg.evaluate(() => JSON.parse(localStorage.getItem('haeuslkaiser.save.v1')).haeusl.filter(h => h.d === 3).map(h => h.owner + ':' + h.type + ':' + h.slot).join(','));
  await (await pg.$('.kulisse')).screenshot({ path: AUS + '/k3-neu.png' });
  await bz(1); await pg.waitForTimeout(250);
  const ib = await pg.evaluate(() => { const r = document.querySelector('.plot[data-act=innen] image').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await pg.mouse.click(ib[0], ib[1]); await pg.waitForTimeout(400);
  const sheet = await pg.evaluate(() => !!document.querySelector('#sheet .innen'));
  await pg.click('#sheet [data-act=close]');
  for (let i = 0; i < 3; i++) { await pg.click('[data-act=endweek]'); await pg.click('#sheet [data-act=close]'); }
  const m = await b.newPage({ viewport: { width: 390, height: 800 } });
  await m.goto(SEITE); await m.waitForTimeout(500);
  const ow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await m.evaluate(() => { const k = document.querySelector('.kulisse'); if (k) k.scrollIntoView(); });
  await m.screenshot({ path: AUS + '/mobil.png' });
  console.log('bauen:', head, '| Bezirk 3:', slots3, '| Innenansicht offen:', sheet, '| mobile overflow', ow, '| errors', JSON.stringify(errs));
  await b.close();
})();
