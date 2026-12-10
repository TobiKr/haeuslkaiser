// Öffnet die Innenansicht aller vier Typen in verschiedenen Zuständen und prüft die Klickwege hinein.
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
    const mk = (owner, d, type, o) => s.haeusl.push(Object.assign({ id: s.nextId++, owner, d, type, price: 1.2, putz: 2, S: 95, Z: 90, aus: [], effects: [], closed: 0, plak: 0, reise: false, bruch: false, hit: false, last: { cust: 1000, rev: 800, profit: 300, ans: 2, qf: 1, week: 1 }, age: 3 }, o || {}));
    mk(0, 1, 'standard', { slot: 0, putz: 2, aus: ['papier', 'heizung', 'walzer', 'duft'], price: 0.6 });
    mk(0, 2, 'eisen', { slot: 0, putz: 1, S: 18, Z: 40, aus: ['automat', 'spar'] });
    mk(0, 3, 'anstalt', { slot: 0, putz: 3, S: 40, Z: 60, aus: ['messing', 'wickel', 'hausm', 'standl', 'automat', 'spar'] });
    mk(0, 13, 'palais', { slot: 0, putz: 4, S: 92, aus: ['messing', 'papier', 'heizung', 'walzer', 'duft', 'wickel', 'hausm', 'automat', 'spar', 'standl'], price: 0.8 });
    mk(1, 1, 'standard', { slot: 1, closed: 2, S: 30 });
    localStorage.setItem('haeuslkaiser.save.v1', JSON.stringify(s));
  });
  await pg.reload(); await pg.waitForTimeout(700);
  const bz = async n => { const r = await pg.evaluate(n => { const t = document.querySelectorAll('#marks text.mapnum')[n - 1].getBoundingClientRect(); return [t.x + t.width / 2, t.y - 3]; }, n); await pg.mouse.click(r[0], r[1]); };
  const decode = () => pg.evaluate(() => Promise.all([...document.querySelectorAll('#sheet image, .kulisse image')].map(i => i.decode ? i.decode().catch(() => 0) : 0)));
  const shots = [[1, 'standard'], [2, 'eisen'], [3, 'anstalt'], [13, 'palais']];
  for (const [d, t] of shots) {
    await bz(d); await pg.waitForTimeout(250);
    const p = await pg.evaluate(() => { const r = document.querySelector('.plot[data-act=innen] image').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(500); await decode(); await pg.waitForTimeout(200);
    await (await pg.$('#sheet .innen')).screenshot({ path: AUS + '/in-' + t + '.png' });
    // freie und besetzte Kabine suchen und anklicken
    const kinds = await pg.evaluate(() => [...document.querySelectorAll('#sheet .kab')].map(k => k.getAttribute('aria-label')));
    const frei = kinds.findIndex(k => /frei/.test(k)), bes = kinds.findIndex(k => /besetzt/.test(k));
    for (const [nm, idx] of [['frei', frei], ['bes', bes]]) {
      if (idx < 0) continue;
      const kb = await pg.evaluate(i => { const r = document.querySelectorAll('#sheet .kab')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, idx);
      await pg.mouse.click(kb[0], kb[1]); await pg.waitForTimeout(500); await decode(); await pg.waitForTimeout(150);
      await (await pg.$('#sheet .nah')).screenshot({ path: AUS + '/nah-' + t + '-' + nm + '.png' });
    }
    console.log(t, kinds.join(' | '));
    if (t === 'standard') await (await pg.$('#sheet')).screenshot({ path: AUS + '/sheet-standard.png' });
    await pg.click('#sheet [data-act=close]');
  }
  // gesperrtes Häusl der Konkurrenz
  await bz(1); await pg.waitForTimeout(250);
  await pg.evaluate(() => document.querySelector('.plot[data-act=innen][data-h="5"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(500); await decode();
  await (await pg.$('#sheet .innen')).screenshot({ path: AUS + '/in-gesperrt.png' });
  await pg.click('#sheet [data-act=close]');
  await (await pg.$('.kulisse')).screenshot({ path: AUS + '/k1-tuer.png' });
  // Eintreten über das Kartenbild, mit Maus und mit Tastatur
  const t1 = await pg.$('.tuer'); await t1.scrollIntoViewIfNeeded(); await (await pg.$('.hcard')).screenshot({ path: AUS + '/karte.png' });
  await t1.click(); await pg.waitForTimeout(300);
  const viaKarte = await pg.evaluate(() => !!document.querySelector('#sheet .innen'));
  await pg.click('#sheet [data-act=close]');
  await pg.focus('.tuer'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const viaTaste = await pg.evaluate(() => !!document.querySelector('#sheet .innen'));
  // Ausbau innen kaufen: Ansicht bleibt an Ort und Stelle
  await pg.evaluate(() => { document.getElementById('ov').scrollTop = 260; document.querySelectorAll('#sheet .kab')[2].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await pg.waitForTimeout(700);
  const nachKab = await pg.evaluate(() => [document.getElementById('ov').scrollTop, document.querySelector('#sheet .kab[data-i="2"]').getAttribute('stroke')]);
  console.log('nach Kabinenklick: Scroll', nachKab[0], 'Markierung', nachKab[1]);
  await pg.evaluate(() => { document.getElementById('ov').scrollTop = 500; });
  const btn = await pg.$('#sheet [data-act=aus]:not([disabled])');
  let scrollKeep = 'kein Ausbau frei';
  if (btn) { await btn.click(); await pg.waitForTimeout(200); scrollKeep = await pg.evaluate(() => document.getElementById('ov').scrollTop); }
  await pg.click('#sheet [data-act=close]');
  for (let i = 0; i < 3; i++) { await pg.click('[data-act=endweek]'); await pg.click('#sheet [data-act=close]'); }
  const m = pg; await m.setViewportSize({ width: 390, height: 800 });
  m.on('pageerror', e => errs.push('M-PAGEERR ' + e.message));
  await m.goto(SEITE); await m.waitForTimeout(500);
  if (await m.$('#marks text.mapnum')) { await m.evaluate(() => document.querySelector('.bz[data-d="13"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await m.waitForTimeout(300); }
  const ow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const hasGame = await m.evaluate(() => !!document.querySelector('.tuer, .kulisse'));
  let ow2 = null;
  if (await m.$('[data-act=innen]')) { await m.evaluate(() => document.querySelector('.tuer,[data-act=innen]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await m.waitForTimeout(500); ow2 = await m.evaluate(() => document.getElementById('ov').scrollWidth - document.getElementById('ov').clientWidth); await m.screenshot({ path: AUS + '/mobil-innen.png' }); }
  console.log('über Karte:', viaKarte, '| über Tastatur:', viaTaste, '| Scroll nach Ausbau:', scrollKeep, '| mobil overflow', ow, ow2, 'Spiel offen:', hasGame, '| errors', JSON.stringify(errs));
  await b.close();
})();
