// Balancing- und Stabilitätstest: Partien komplett von Computergegnern spielen lassen.
const HK = require('../src/core.js');

function run(seed, length, difficulty, rivals) {
  const s = HK.newGame({ seed, length, difficulty, rivals, human: false, name: 'Proxy' });
  s.proxyFirst = !!process.env.FIRST;
  const t0 = Date.now();
  let guard = 0;
  while (!s.over && guard++ < 200) HK.endWeek(s);
  const bad = [];
  for (const p of s.players) for (const k of ['cash', 'debt', 'ans']) if (!Number.isFinite(p[k])) bad.push(p.short + '.' + k);
  for (const h of s.haeusl) for (const k of ['S', 'Z', 'price']) if (!Number.isFinite(h[k])) bad.push('h' + h.id + '.' + k);
  return { s, ms: Date.now() - t0, bad };
}

const args = process.argv.slice(2);
const N = +args[0] || 12, LEN = +args[1] || 40, DIF = args[2] == null ? 1 : +args[2];
const agg = {};
let maxMs = 0, bank = 0;
for (let i = 1; i <= N; i++) {
  const { s, ms, bad } = run(i * 7919, LEN, DIF, 3);
  maxMs = Math.max(maxMs, ms);
  if (bad.length) { console.log('NaN!', bad); process.exit(1); }
  for (const r of HK.ranking(s)) {
    const a = agg[r.short] = agg[r.short] || { pts: 0, ans: 0, net: 0, n: 0, wins: 0, dead: 0, rank: 0, mid: 0 };
    const p = s.players[r.id];
    a.pts += r.pts; a.ans += r.ans; a.net += r.net; a.n += r.n; a.rank += r.rank; a.mid += p.hist[Math.floor(LEN / 2)] || 0;
    if (s.winner === r.id) a.wins++;
    if (!r.alive) { a.dead++; bank++; }
  }
  if (i === 1) {
    console.log('--- Beispielpartie ---');
    const p = s.players[1];
    console.log('Punkteverlauf', p.short, p.hist.filter((_, k) => k % 4 === 0).join(' '));
    console.log('Häusln gesamt', s.haeusl.length, 'Typen', JSON.stringify(s.haeusl.reduce((m, h) => (m[h.type] = (m[h.type] || 0) + 1, m), {})));
    console.log('Preise', s.haeusl.slice(0, 10).map(h => h.d + ':' + h.price + '/' + h.putz + '/S' + Math.round(h.S) + '/c' + (h.last ? h.last.cust : 0)).join('  '));
    console.log('Zeitung', s.paper.headline, '|', s.paper.items.length, 'Meldungen');
  }
}
console.log('--- Mittelwerte über', N, 'Partien,', LEN, 'Wochen, Stufe', DIF, '---');
for (const k in agg) {
  const a = agg[k];
  console.log(k.padEnd(14), 'Pkt', Math.round(a.pts / N), 'Halbzeit', Math.round(a.mid / N), 'Ansehen', Math.round(a.ans / N), 'Vermögen', Math.round(a.net / N), 'Häusln', (a.n / N).toFixed(1), 'Rang', (a.rank / N).toFixed(1), 'Siege', a.wins, 'Pleiten', a.dead);
}
console.log('max ms/Partie', maxMs, 'Pleiten', bank);
