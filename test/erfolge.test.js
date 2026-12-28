// Erfolge mit fünf Stufen und die Boni, die es dafür gibt: erreichen, abholen, aufheben, einsetzen, dauerhaft.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { ZIMMER, AUSBAU, AKTIONEN, DIA, BONUS, BONI, MEDAILLEN } from '../js/balance.js';
import { ERFOLGE } from '../js/erfolge.js';
import { medaille } from '../js/medaillen.js';
import { lesen, schreiben } from '../js/speicher.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const laufen = (s, sekunden, rng = zufall(1)) => { for (let i = 0; i < sekunden * 10; i++) sp.schritt(s, 0.1, rng); };
const neue = (s) => sp.erfolgePruefen(s).map((e) => [e.id, e.stufe]), karte = (id) => ERFOLGE.find((e) => e.id === id);
function allesOffen() {
  const s = sp.neuerSpielstand();
  s.kasse = 1e300;
  while (sp.zimmerKaufen(s));
  for (const z of s.zimmer) Object.assign(z, { dreck: 0, putzkraft: true });
  s.dia.kommt = Infinity;
  s.kasse = 0;
  return s;
}
const alleStufen = (s, ids = ERFOLGE.map((e) => e.id)) => { for (const id of ids) Object.assign(s.erfolge[id], { erreicht: 5, geholt: 5 }); return s; };

test('Karten: je fünf steigende Stufen, eindeutig benannt, mit einem Bonus, den es gibt', () => {
  assert.equal(MEDAILLEN.length, 5);
  for (const feld of ['id', 'name', 'wie']) assert.equal(new Set(ERFOLGE.map((e) => e[feld])).size, ERFOLGE.length, feld);
  for (const e of ERFOLGE) {
    assert.equal(e.stufen.length, 5, e.name);
    for (let n = 1; n < 5; n++) assert.ok(e.stufen[n] > e.stufen[n - 1], `${e.name}: Stufe ${n + 1}`);
    assert.ok(e.bonus in BONUS.arten, `${e.name}: ${e.bonus}`);
    assert.ok(!/ß|Blackjack|Spielautomat/.test(e.name + e.wie), e.name);
    assert.ok(e.wie.length <= 46, `${e.name}: „${e.wie}“ soll auf dem Handy in zwei Zeilen passen`);
  }
  for (const art of Object.keys(BONUS.arten)) assert.ok(ERFOLGE.some((e) => e.bonus === art), `für ${art} gibt es eine Karte`);
});

test('Boni: Je höher die Stufe, desto stärker und länger', () => {
  assert.equal(new Set(BONI.map((b) => b.id)).size, Object.keys(BONUS.arten).length * 4, 'vier je Art, die fünfte Stufe ist dauerhaft');
  for (const b of BONI) if (b.stufe > 1) { const vorher = BONI.find((x) => x.art === b.art && x.stufe === b.stufe - 1); assert.ok(b.mehr > vorher.mehr && b.dauer > vorher.dauer, b.id); }
  const { mehr, dauer } = BONI[0];
  assert.deepEqual([BONI[0].id, mehr, dauer], ['gaeste1', 0.5, 120], 'der erste, wie von Nicolas gewünscht: 2 Minuten lang 50 % mehr Gäste');
});

test('Jede Stufe ist erreichbar: im vollen Haus oder mit der Zeit', () => {
  const s = allesOffen();
  s.zimmer.forEach((z, i) => { z.groesse = ZIMMER[i].plaetze.length - 1; z.einheiten = ZIMMER[i].plaetze.at(-1); if ('einsatz' in ZIMMER[i].stufen) z.stufen.einsatz = 100; });
  assert.ok(AUSBAU.einsatz.max >= 100);
  const plaetze = s.zimmer.reduce((n, _, i) => n + (ZIMMER[i].id === 'eingang' ? 0 : sp.sitze(s, i)), 0);
  for (const id of ['raeume', 'einsaetze', 'geraete', 'platz', 'putzkraft']) assert.ok(karte(id).wert(s, {}) >= karte(id).stufen[4], `${id}: ${karte(id).wert(s, {})} von ${karte(id).stufen[4]}`);
  assert.ok(plaetze >= karte('gaeste').stufen[4], `${plaetze} Plätze im Haus`);
  s.kasse = 1e30;
  Object.assign(s.statistik, { vips: 1e6, getraenke: 1e7, dias: 99 });
  s.statistik.selbst.runden = 5000;
  s.zeit = 600 * 99;
  s.zimmer[0].gaeste = Array.from({ length: 150 }, (_, id) => ({ id, platz: -1, uhr: 0, bilanz: 0, vip: false }));
  assert.deepEqual(neue(s), ERFOLGE.map((e) => [e.id, 5]));
});

test('Erreichen: Am Anfang ist nichts da, jede Stufe kommt einmal und bleibt, auch wenn der Wert wieder sinkt', () => {
  const s = sp.neuerSpielstand();
  assert.deepEqual([neue(s), sp.belohnungen(s)], [[], 0]);
  s.kasse = 1e6 - 1;
  s.statistik.verdient = 5e9;
  assert.deepEqual(neue(s), [], 'verdient und wieder ausgegeben zählt nicht, das Geld muss gleichzeitig da sein');
  s.kasse = 1e6;
  assert.deepEqual(neue(s), [['konto', 1]]);
  s.kasse = 10;
  assert.deepEqual([neue(s), s.erfolge.konto.erreicht], [[], 1], 'ausgegeben, aber erreicht');
  s.kasse = 1e6;
  assert.deepEqual(neue(s), [], 'nicht noch einmal');
  s.kasse = 1e15;
  assert.deepEqual(neue(s), [['konto', 3]], 'zwei Stufen auf einmal sind eine Meldung');
  assert.equal(sp.belohnungen(s), 3, 'abholen kann man alle drei');
});

test('Abholen: eine Stufe nach der anderen, der Bonus liegt danach im Vorrat', () => {
  const s = sp.neuerSpielstand();
  assert.equal(sp.belohnungHolen(s, 'konto'), null, 'noch nichts erreicht');
  s.kasse = 1e9;
  neue(s);
  const erste = sp.belohnungHolen(s, 'konto');
  assert.deepEqual([erste.stufe, erste.art, erste.mehr, erste.dauer], [1, 'einsatz', BONUS.arten.einsatz.mehr[0], 120]);
  assert.deepEqual([s.boni.einsatz1, sp.belohnungen(s)], [{ da: 1, rest: 0 }, 1]);
  assert.equal(sp.belohnungHolen(s, 'konto').stufe, 2);
  assert.equal(sp.belohnungHolen(s, 'konto'), null);
  assert.equal(sp.belohnungHolen(s, 'gibtsnicht'), null);
  assert.deepEqual([s.boni.einsatz1.da, s.boni.einsatz2.da, sp.boniVorrat(s)], [1, 1, 2]);
  assert.equal(sp.einsatz(s, 0), sp.einsatz(sp.neuerSpielstand(), 0), 'im Vorrat wirkt er noch nicht');
});

// Was ein Bonus dieser Art verändert, als Zahl
const MESSEN = { gaeste: (s) => sp.gaesteProSekunde(s, 0), einsatz: (s) => sp.einsatz(s, sp.nummer('rennen')), vip: (s) => sp.vipAnteil(s), zufriedenheit: (s) => 1 + sp.zufriedenheit(s) };
test('Einsetzen: Jeder wirkt genau so stark und so lange, wie dasteht, und nur mit Vorrat', () => {
  for (const b of BONI) {
    const s = allesOffen(), ohne = MESSEN[b.art](s), grund = b.art === 'zufriedenheit' ? 1 : ohne;
    assert.equal(sp.bonusEinsetzen(s, b.id), false, `${b.id}: keiner da`);
    s.boni[b.id].da = 2;
    assert.ok(sp.bonusEinsetzen(s, b.id));
    assert.deepEqual(s.boni[b.id], { da: 1, rest: b.dauer });
    nah((MESSEN[b.art](s) - ohne) / grund, b.mehr, 1e-6, `${b.id} wirkt`);
    laufen(s, b.dauer - 1);
    nah((MESSEN[b.art](s) - ohne) / grund, b.mehr, b.art === 'einsatz' ? 0.02 : 1e-6, `${b.id} kurz vor Schluss`);
    laufen(s, 1.2);
    nah(MESSEN[b.art](s), ohne, 1e-6 * ohne, `${b.id} ist vorbei`);
    assert.deepEqual(s.boni[b.id], { da: 1, rest: 0 }, 'der andere liegt noch da');
  }
});

test('Zusammen: Derselbe verlängert sich, verschiedene zählen zusammen, auch mit Aktionen und der Zeitung', () => {
  const s = allesOffen(), ohne = sp.gaesteProSekunde(s, 0);
  Object.assign(s.boni.gaeste1, { da: 2 });
  s.boni.gaeste3.da = 1;
  sp.bonusEinsetzen(s, 'gaeste1');
  sp.bonusEinsetzen(s, 'gaeste1');
  assert.equal(s.boni.gaeste1.rest, 240, 'zweimal 2 Minuten');
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1.5, 1e-9, 'nicht doppelt so stark');
  sp.bonusEinsetzen(s, 'gaeste3');
  s.aktionen.kampagne = 100;
  s.dia.bonus = 50;
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1 + 0.5 + 1 + 1 + 0.5, 1e-9, 'Bronze, Gold, Werbekampagne und Zeitung');
  const w = sp.wirkt(s).find((x) => x.art === 'gaeste');
  nah(w.mehr, 3, 1e-9, 'so steht es auch oben');
  assert.deepEqual([w.rest, w.dauerhaft, w.teile.length], [50, 0, 4], 'gezeigt wird, was zuerst endet');
  nah(w.teile.reduce((n, t) => n + t.mehr, 0), w.mehr, 1e-9, 'die Teile ergeben zusammen das Ganze');
  assert.deepEqual(sp.wirkt(sp.neuerSpielstand()).map((x) => x.mehr), [0, 0, 0, 0]);
});

test('Diamant: Die letzte Stufe gilt für immer, je Karte einmal, und braucht keinen Platz im Vorrat', () => {
  const s = allesOffen(), ohne = sp.gaesteProSekunde(s, 0), n = ERFOLGE.filter((e) => e.bonus === 'gaeste').length;
  Object.assign(s.erfolge.gaeste, { erreicht: 5, geholt: 4 });
  nah(sp.gaesteProSekunde(s, 0), ohne, 1e-12, 'erst abholen');
  const b = sp.belohnungHolen(s, 'gaeste');
  assert.deepEqual([b.stufe, b.mehr, b.dauer], [5, BONUS.dauerhaft, 0]);
  assert.equal(sp.boniVorrat(s), 0);
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1 + BONUS.dauerhaft, 1e-9, 'gleich nach dem Abholen');
  laufen(s, 60);
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1 + BONUS.dauerhaft, 1e-9, 'und danach');
  alleStufen(s);
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1 + n * BONUS.dauerhaft, 1e-9, 'alle Karten dieser Art');
  assert.deepEqual(sp.wirkt(s).map((x) => [x.rest, x.teile.length]), [[0, 0], [0, 0], [0, 0], [0, 0]]);
  for (const x of sp.wirkt(s)) nah(x.dauerhaft, ERFOLGE.filter((e) => e.bonus === x.art).length * BONUS.dauerhaft, 1e-9, x.art);
});

test('VIP-Gäste: Auch mit allen Boni zusammen gibt es nie mehr VIPs als Gäste', () => {
  const s = alleStufen(allesOffen()), z = s.zimmer[sp.nummer('eingang')];
  z.einheiten = 6;
  Object.assign(z.stufen, { getraenke: 15, personal: 12 });
  for (const b of BONI) s.boni[b.id].rest = 60;
  assert.equal(sp.vipAnteil(s), 1);
});

test('Geld: Laufende Boni verteuern keine Aktion und zählen nicht, während man weg ist, dauerhafte schon', () => {
  const s = allesOffen(), preise = () => AKTIONEN.map((a) => sp.aktionPreis(s, a.id)), offline = (x) => sp.offlineGutschreiben({ ...x, statistik: { ...x.statistik } }, 3600), vorher = [preise(), offline(s)];
  for (const b of BONI) s.boni[b.id].rest = 60;
  assert.deepEqual([preise(), offline(s)], vorher);
  for (const b of BONI) s.boni[b.id].rest = 0;
  alleStufen(s);
  assert.ok(offline(s) > vorher[1] * 1.1);
});

test('Angezeigter Gewinn eines Bonus stimmt mit den Einnahmen überein, egal ob er schon läuft', () => {
  const s = allesOffen(), vorher = sp.erwarteteEinnahmen(s), plus = sp.bringtBonus(s, 'einsatz2');
  s.boni.einsatz2.da = 1;
  sp.bonusEinsetzen(s, 'einsatz2');
  nah((sp.erwarteteEinnahmen(s) - vorher) * 180, plus, plus * 1e-9, 'über 3 Minuten');
  nah(sp.bringtBonus(s, 'einsatz2'), plus, plus * 1e-9, 'verlängern bringt gleich viel');
  assert.equal(s.boni.einsatz2.rest, 180, 'rechnen verändert nichts');
});

test('Fortschritt: bis zur nächsten Stufe, und was es dafür gibt. Was zum Abholen da ist, geht vor', () => {
  const s = sp.neuerSpielstand(), lage = () => sp.erfolgLage(s, karte('selbst'));
  s.statistik.selbst.runden = 4;
  assert.deepEqual([lage().wert, lage().ziel, lage().fortschritt, lage().stufe, lage().bereit, lage().fertig], [4, 10, 0.4, 1, false, false]);
  assert.deepEqual([lage().bonus.mehr, lage().bonus.dauer], [BONUS.arten.einsatz.mehr[0], 120]);
  s.statistik.selbst.runden = 60;
  sp.erfolgePruefen(s);
  assert.deepEqual([lage().stufe, lage().bereit, lage().fortschritt], [1, true, 1]);
  sp.belohnungHolen(s, 'selbst');
  assert.deepEqual([lage().stufe, lage().bereit], [2, true]);
  sp.belohnungHolen(s, 'selbst');
  assert.deepEqual([lage().stufe, lage().bereit, lage().ziel, lage().fortschritt], [3, false, 200, 0.3]);
  Object.assign(s.erfolge.selbst, { erreicht: 5, geholt: 5 });
  assert.deepEqual([lage().fertig, lage().bereit, lage().fortschritt], [true, false, 1]);
});

test('Speichern: Stufen, Vorrat und laufende Boni überstehen das Laden, Unsinn wird zurechtgestutzt', () => {
  const s = sp.neuerSpielstand();
  Object.assign(s.erfolge.konto, { erreicht: 4, geholt: 2 });
  Object.assign(s.boni.vip4, { da: 3, rest: 77.5 });
  const { stand } = lesen(schreiben(s, 0));
  assert.deepEqual([stand.erfolge, stand.boni], [s.erfolge, s.boni]);
  const kaputt = JSON.parse(schreiben(s, 0));
  kaputt.stand.erfolge = { konto: { erreicht: 99, geholt: 77 }, gaeste: { erreicht: 2.7, geholt: 4 }, raeume: 'viel', platz: null, selbst: { erreicht: -3 } };
  kaputt.stand.boni = { vip4: { da: 2.9, rest: 'ewig' }, gaeste1: 5, unbekannt: { da: 9 } };
  const heil = lesen(JSON.stringify(kaputt)).stand;
  assert.deepEqual([heil.erfolge.konto, heil.erfolge.gaeste, heil.erfolge.raeume, heil.erfolge.platz, heil.erfolge.selbst], [{ erreicht: 5, geholt: 5 }, { erreicht: 2, geholt: 2 }, ...Array(3).fill({ erreicht: 0, geholt: 0 })]);
  assert.deepEqual([heil.boni.vip4, heil.boni.gaeste1, Object.keys(heil.boni).length], [{ da: 2, rest: 0 }, { da: 0, rest: 0 }, BONI.length]);
});

test('Alte Spielstände: Was schon erreicht war, zählt mit, und die Belohnungen warten', () => {
  const ids = ['automaten', 'bar', 'eingang', 'toiletten', 'blackjack', 'roulette', 'crash', 'poker'];
  const alt = (mehr) => lesen(JSON.stringify({ stand: { version: 4, kasse: 5000, zimmer: ids.map((id) => ({ id, einheiten: 2 })), statistik: { vips: 150, getraenke: 1200, dias: 4, selbst: { runden: 60 } }, zeit: 5000, ...mehr } })).stand;
  const frueher = Object.fromEntries(['automat', 'vip', 'selbst', 'rate1', 'aktion', 'getraenke', 'stimmung', 'platz', 'verdopplung', 'blackjack', 'tausend', 'schuldenfrei', 'gaeste', 'sieg', 'million', 'woche', 'milliarde', 'alleZimmer'].map((id) => [id, 0]));
  const s = alt({ erfolge: { ...frueher, gaeste: 5, million: 3 } });
  sp.erfolgePruefen(s);
  const stufe = (id) => s.erfolge[id].erreicht;
  assert.equal(stufe('konto'), 2, 'wer Poker für 200 Bio. $ gekauft hat, hatte sie auf dem Konto');
  assert.deepEqual([stufe('gaeste'), stufe('raeume'), stufe('vips'), stufe('dias'), stufe('getraenke'), stufe('selbst'), stufe('tage')], [2, 4, 2, 2, 2, 2, 2]);
  assert.ok(ERFOLGE.every((e) => s.erfolge[e.id].geholt === 0) && sp.belohnungen(s) >= 16);
  const wenig = lesen(JSON.stringify({ stand: { version: 4, kasse: 5, zimmer: [{ id: 'automaten' }], erfolge: { ...frueher, million: 9, milliarde: 12 } } })).stand;
  assert.equal(wenig.erfolge.konto.erreicht, 2, 'die Milliarde ist ausgegeben, erreicht bleibt erreicht');
  assert.equal(alt({}).erfolge.gaeste.erreicht, 0, 'ohne Erfolge im Spielstand zählt, was man sieht');
});

test('Cheat zum Testen: Jede Karte steigt eine Stufe, höchstens bis Diamant', () => {
  const s = sp.neuerSpielstand();
  sp.erfolgeCheaten(s);
  assert.equal(sp.belohnungen(s), ERFOLGE.length);
  for (let n = 0; n < 8; n++) sp.erfolgeCheaten(s);
  assert.equal(sp.belohnungen(s), ERFOLGE.length * 5);
  while (ERFOLGE.some((e) => sp.belohnungHolen(s, e.id)));
  assert.equal(sp.boniVorrat(s), ERFOLGE.length * 4);
  assert.ok(ERFOLGE.every((e) => sp.erfolgLage(s, e).fertig));
});

test('Medaillen: Jede Stufe sieht anders aus und zeigt so viele volle Steine, wie sie zählt', () => {
  const bilder = [0, 1, 2, 3, 4, 5].map(medaille);
  assert.equal(new Set(bilder).size, 6);
  bilder.forEach((b, n) => {
    assert.match(b, /^<svg viewBox="0 0 120 120" aria-hidden="true">.*<\/svg>$/s);
    assert.ok(!/undefined|NaN/.test(b), `Stufe ${n}: sauber gezeichnet`);
    assert.equal(b.match(/class="stein voll"/g)?.length ?? 0, n);
    assert.equal(b.match(/class="stein/g).length, 5);
  });
});

test('Zeitung: Der Bonus nach dem Diamant-VIP zählt wie bisher', () => {
  const s = allesOffen(), ohne = sp.gaesteProSekunde(s, 0);
  s.dia.bonus = DIA.bonus.dauer;
  nah(sp.gaesteProSekunde(s, 0) / ohne, 1 + DIA.bonus.gaeste, 1e-9, 'Gäste');
  assert.equal(sp.wirkt(s)[0].teile[0].name, 'Zeitung');
});
