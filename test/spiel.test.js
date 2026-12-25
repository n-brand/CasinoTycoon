import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import * as sp from '../js/spiel.js';
import { runde, gewinntabelle, auszahlungsquote, auswerten } from '../js/automat.js';
import { SYMBOLE, ZIMMER, START_ZIMMER, AUSBAU, STIMMUNG, OFFLINE, RATEN, TAG, DIA } from '../js/balance.js';
import { SPIELE, pokerBlatt } from '../js/spiele.js';
import { geld, zahl, datum } from '../js/zahlen.js';
import { ERFOLGE } from '../js/erfolge.js';
import { lesen, schreiben } from '../js/speicher.js';
import { gewinnKlang, lautstaerkenLesen } from '../js/ton.js';
import { STUECKE, PAUSE, stueckSchreiben } from '../js/musik.js';
import { zufall, durchspielen } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const laufen = (s, sekunden, rng) => { for (let i = 0; i < sekunden * 10; i++) sp.schritt(s, 0.1, rng); };
const putzen = (s) => { for (const z of s.zimmer) Object.assign(z, { dreck: 0, putzkraft: true }); }; // überall sauber, für Tests, in denen es nicht um Dreck geht (siehe dreck.test.js)

test('Auszahlungsquote ist genau 1 - Hausvorteil', () => {
  for (const h of [0.02, 0.08, 0.15, 0.25]) nah(auszahlungsquote(h), 1 - h, 1e-12, `Quote bei ${h}`);
});

test('Gezogene Runden entsprechen der angezeigten Tabelle', () => {
  const rng = zufall(1), n = 2_000_000;
  for (const h of [0.02, 0.25]) {
    const zahl = {};
    let ausgezahlt = 0;
    for (let i = 0; i < n; i++) {
      const r = runde(h, rng);
      ausgezahlt += r.faktor;
      if (r.name) zahl[r.name] = (zahl[r.name] ?? 0) + 1;
    }
    nah(ausgezahlt / n, 1 - h, 0.015, `gemessene Quote bei ${h}`);
    for (const z of gewinntabelle(h)) nah(zahl[z.name] / n, z.chance, 5 * Math.sqrt(z.chance / n), z.name);
  }
});

test('Walzenbild passt immer zum Gewinn, Nieten sind nicht auf Beinahe-Gewinne getrimmt', () => {
  const rng = zufall(2), n = 300_000;
  let nieten = 0, zweiGleicheVorn = 0;
  for (let i = 0; i < n; i++) {
    const r = runde(0.1, rng);
    assert.equal(auswerten(r.walzen) !== null, r.faktor > 0);
    if (!r.faktor) { nieten++; if (r.walzen[0] === r.walzen[1]) zweiGleicheVorn++; }
  }
  // Erwartung aus unabhängigen Walzen, unter der Bedingung "Niete"
  const p = Object.fromEntries(SYMBOLE.map((s) => [s.id, s.felder / 20]));
  let niete = 0, paar = 0;
  for (const a in p) for (const b in p) for (const c in p) {
    if (auswerten([a, b, c])) continue;
    niete += p[a] * p[b] * p[c];
    if (a === b) paar += p[a] * p[b] * p[c];
  }
  nah(zweiGleicheVorn / nieten, paar / niete, 0.004, 'Anteil zwei Gleiche vorn');
});

test('Alle Spiele: Tabelle ergibt genau 1 - Hausvorteil, gezogene Runden passen dazu', () => {
  const rng = zufall(7), n = 400_000;
  for (const [art, spiel] of Object.entries(SPIELE)) {
    for (const h of [0.02, 0.25]) {
      if (art !== 'crash') nah(spiel.tabelle(h).reduce((s, z) => s + (art === 'roulette' ? 1 / 3 : 1) * z.chance * z.faktor, 0), 1 - h, 1e-9, `${art} Tabelle`);
      else for (const z of spiel.tabelle(h)) nah(z.chance * z.faktor, 1 - h, 1e-9, 'Crash Ausstieg');
      let summe = 0, quadrate = 0;
      for (let k = 0; k < n; k++) { const f = spiel.ziehen(h, rng).faktor; summe += f; quadrate += f * f; }
      nah(summe / n, 1 - h, 5 * Math.sqrt(quadrate / n / n), `${art} gemessen bei ${h}`);
    }
  }
});

test('Poker: Blätter werden richtig erkannt', () => {
  const b = (text) => pokerBlatt(text.split(' ').map((x) => ({ wert: Number(x.slice(0, -1)), farbe: 'phkc'.indexOf(x.at(-1)) })));
  for (const [text, name] of [['1p 10p 11p 12p 13p', 'Royal Flush'], ['1p 2p 3p 4p 5p', 'Straight Flush'], ['9p 9h 9k 9c 2p', 'Vierling'], ['9p 9h 9k 2c 2p', 'Full House'],
    ['2p 9p 4p 7p 12p', 'Flush'], ['1p 10h 11p 12p 13p', 'Strasse'], ['12p 13h 1p 2p 3p', null], ['9p 9h 9k 3c 2p', 'Drilling'], ['9p 9h 3k 3c 2p', 'Zwei Paare'], ['9p 9h 4k 3c 2p', 'Ein Paar']]) assert.equal(b(text), name, text);
});

test('Mehr Hausvorteil bringt mehr pro Runde, aber Gäste bleiben kürzer', () => {
  const messen = (h) => {
    const s = sp.neuerSpielstand(), rng = zufall(3);
    s.zimmer[0].einheiten = 14;
    s.zimmer[sp.nummer('bar')].einheiten = 0; // nur die Automaten zählen hier
    s.zimmer[0].hausvorteil = h;
    laufen(s, 10_000, rng);
    const q = s.statistik.gaeste;
    return { proRunde: s.statistik.verdient / q.runden, runden: q.runden / s.statistik.gegangen.genug, summe: s.statistik.verdient, erwartet: sp.erwarteteEinnahmen(s) * 10_000 };
  };
  const [niedrig, mittel, hoch] = [0.02, 0.08, 0.25].map(messen);
  assert.ok(niedrig.proRunde < mittel.proRunde && mittel.proRunde < hoch.proRunde);
  assert.ok(niedrig.runden > mittel.runden && mittel.runden > hoch.runden);
  assert.ok(mittel.summe > 1.4 * niedrig.summe && mittel.summe > 1.4 * hoch.summe, 'Extreme lohnen sich bei freien Plätzen nicht');
  nah(mittel.summe / mittel.erwartet, 1, 0.12, 'Simulation rechnet mit passenden Einnahmen');
});

test('Selbst spielen ist im Schnitt kostenlos und hebt die Stimmung im ganzen Haus', () => {
  const s = sp.neuerSpielstand(), rng = zufall(4), n = 200_000;
  const nr = sp.nummer('roulette');
  while (s.zimmer.length <= nr) s.zimmer.push(sp.neuesZimmer());
  s.kasse = 1e9;
  s.stimmung = 1;
  let gesetzt = 0, ergebnis = 0;
  for (let k = 0; k < n; k++) {
    const e = sp.einsetzen(s, nr, 1);
    gesetzt += e.betrag;
    sp.abrechnen(s, SPIELE.roulette.ziehen(e.vorteil, rng).faktor);
    ergebnis += s.kasse - 1e9;
    s.kasse = 1e9;
  }
  nah(ergebnis / gesetzt, 0, 0.05, 'Ergebnis je Einsatz');
  const ruhig = { ...s, stimmung: 0 };
  assert.ok([0, nr].every((z) => sp.einsatz(s, z) > 1.4 * sp.einsatz(ruhig, z)));
  laufen(s, 300, rng);
  assert.ok(s.stimmung > 0.7, 'sinkt nur langsam');
});

test('Eigener Einsatz: Anteil der Kasse, höchstens 25 %, nie doppelt, nach Abbruch zurück', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 0;
  assert.equal(sp.einsetzen(s, 0, 5), null);
  for (const kasse of [0.5, 7, 33.3, 99999, 1.2345e44]) for (const p of [1, 10, 25, 100, -5]) {
    const b = sp.eigenerEinsatz({ kasse }, p);
    assert.ok(b >= 0 && b <= kasse * 0.2513, `${p} % von ${kasse}: ${b}`);
  }
  s.kasse = 100;
  assert.equal(sp.einsetzen(s, 0, 10).betrag, 10);
  assert.equal(s.kasse, 90);
  assert.equal(sp.einsetzen(s, 0, 1), null);
  assert.equal(lesen(schreiben(s, 0)).stand.kasse, 100);
  assert.equal(sp.abrechnen(s, 0), 0);
  assert.equal(sp.abrechnen(s, 100), 0, 'ohne offene Runde gibt es nichts');
});

test('Zimmer: nur der Reihe nach, mit genau einem Automaten oder Tisch, der sofort verdient', () => {
  const s = sp.neuerSpielstand();
  assert.deepEqual(ZIMMER.slice(0, START_ZIMMER).map((z) => z.id), ['automaten', 'bar', 'eingang', 'toiletten'], 'von Anfang an offen: Automaten, Bar und alle Zimmer ohne Einnahmen');
  assert.ok(ZIMMER.slice(START_ZIMMER).every((z) => z.preis > 0 && z.art !== 'service'));
  assert.deepEqual(s.zimmer.map((z) => z.einheiten), [3, 1, 1, 1]);
  const bar = sp.erwarteteEinnahmen(s, sp.nummer('bar')) / sp.erwarteteEinnahmen(s, 0);
  assert.ok(bar > 0.1 && bar < 0.5, `die Bar bringt am Anfang etwas, aber wenig: ${bar}`);
  s.kasse = 0;
  assert.equal(sp.zimmerKaufen(s), false);
  s.kasse = 1e30;
  for (let i = START_ZIMMER; i < ZIMMER.length; i++) {
    assert.equal(sp.zimmerKaufen(s), true);
    assert.equal(s.zimmer[i].einheiten, 1);
    assert.equal(s.aktuell, i);
    if (ZIMMER[i].art !== 'service') assert.ok(sp.erwarteteEinnahmen(s, i) > 0);
  }
  assert.equal(sp.zimmerKaufen(s), false);
});

test('Ausbau: Platz, Vergrössern, Preise und Max.', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e300;
  const p = sp.preis(s, 0, 'einheit');
  assert.ok(sp.kaufen(s, 0, 'einheit'));
  nah(sp.preis(s, 0, 'einheit') / p, AUSBAU.einheit.wachstum, 0.1, 'Preisfaktor');
  assert.equal(sp.sperre(s, 0, 'einheit'), 'platz');
  assert.equal(sp.kaufen(s, 0, 'einheit'), false);
  assert.ok(sp.kaufen(s, 0, 'vergroessern'));
  assert.ok(sp.kaufen(s, 0, 'einheit'));
  while (sp.kaufen(s, 0, 'vergroessern')) { /* bis Schluss */ }
  while (sp.kaufen(s, 0, 'einheit')) { /* bis voll */ }
  assert.equal(s.zimmer[0].einheiten, ZIMMER[0].plaetze.at(-1));
  assert.equal(sp.sperre(s, 0, 'einheit'), 'max');
  // Jede Stufe bringt mehr Geld als die vorige, ausser direkt nach einer Verdopplung.
  const plus = (n) => sp.wirkung('einsatz', n + 1) - sp.wirkung('einsatz', n);
  for (let n = 1; n < 200; n++) if (n % 25) assert.ok(plus(n) > plus(n - 1), `Stufe ${n}`);
  for (const id of ['werbung', 'getraenke', 'personal']) assert.ok(sp.wirkung(id, 3) - sp.wirkung(id, 2) > sp.wirkung(id, 2) - sp.wirkung(id, 1));
});

test('Bar: jede Stufe zeigt einen neuen Preis, obwohl Getränke anfangs fast nichts kosten', () => {
  const s = sp.neuerSpielstand(), texte = Array.from({ length: 80 }, (_, n) => geld(sp.einsatz(s, sp.nummer('bar'), n)));
  assert.equal(new Set(texte).size, 80, texte.join(', '));
});

test('Mehrfachkauf kostet so viel wie einzelne Käufe und Max. gibt nie zu viel aus', () => {
  const a = sp.neuerSpielstand(), b = sp.neuerSpielstand();
  a.kasse = b.kasse = 1e6;
  sp.kaufen(a, 0, 'einsatz', 10);
  for (let k = 0; k < 10; k++) sp.kaufen(b, 0, 'einsatz');
  assert.equal(a.zimmer[0].stufen.einsatz, 10);
  nah(a.kasse, b.kasse, 1e-6, 'Restgeld');
  sp.kaufen(a, 0, 'einsatz', Infinity);
  assert.ok(a.kasse >= 0 && a.kasse < sp.preis(a, 0, 'einsatz'));
});

test('Mit leerer Kasse geht es immer weiter', () => {
  for (const h of [0.02, 0.15]) {
    const s = sp.neuerSpielstand();
    s.kasse = 0; s.zimmer[0].hausvorteil = h;
    laufen(s, 600, zufall(5));
    assert.ok(s.kasse > 20, `Kasse nach 10 Minuten bei ${h}: ${s.kasse}`);
  }
});

test('Ziele: immer das nächste, am Ende endlos', () => {
  const s = sp.neuerSpielstand(), folge = [];
  s.kasse = 1e30;
  for (let k = 0; k < 20; k++) {
    const z = sp.naechstesZiel(s);
    folge.push(z.art);
    if (z.art === 'rate') assert.ok(sp.rateZahlen(s));
    if (z.art === 'zimmer') assert.ok(sp.zimmerKaufen(s));
    if (z.art === 'rivale') s.rivale.besiegt = true;
    if (z.art === 'endlos') break;
  }
  assert.deepEqual(folge, ['rate', 'zimmer', 'rate', 'rate', 'rivale', ...Array(3).fill('zimmer'), 'endlos']);
  s.statistik.verdient = 5e13;
  assert.equal(sp.naechstesZiel(s).betrag, 1e15);
});

test('Ein verlorener Kundenkampf kostet nichts und bleibt gewinnbar', () => {
  const s = sp.neuerSpielstand(), rng = zufall(6);
  s.raten = 3;
  s.zimmer.push(sp.neuesZimmer());
  laufen(s, 300, rng);
  assert.equal(s.rivale.anteil, 0);
  assert.ok(s.kasse > 30);
  for (const z of s.zimmer) Object.assign(z.stufen, { einsatz: 40, werbung: 5, getraenke: 5 });
  s.zimmer.forEach((_, i) => sp.setzeHausvorteil(s, i, 0.02));
  laufen(s, 600, rng);
  assert.ok(s.rivale.besiegt);
});

test('Offline-Einnahmen sind begrenzt', () => {
  const s = sp.neuerSpielstand();
  assert.equal(sp.offlineGutschreiben(s, 10), 0);
  assert.equal(sp.offlineGutschreiben(s, -500), 0);
  assert.equal(sp.offlineGutschreiben(s, NaN), 0);
  const stunde = sp.offlineGutschreiben(s, OFFLINE.maxSekunden);
  assert.ok(stunde > 0);
  assert.equal(sp.offlineGutschreiben(s, 1e9), stunde);
});

test('Spielstand übersteht Speichern, kaputte Stände werden abgelehnt oder ergänzt', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e6; s.raten = 1;
  sp.zimmerKaufen(s);
  sp.kaufen(s, 1, 'werbung', 3);
  const geladen = lesen(schreiben(s, 1000));
  assert.equal(geladen.gespeichert, 1000);
  assert.deepEqual(geladen.stand, s);
  for (const text of [null, '', '{', '{}', '{"stand":{"version":99}}']) assert.equal(lesen(text), null);
  const teil = lesen('{"stand":{"version":4,"kasse":"viel","aktuell":9,"zimmer":[{"einheiten":99,"stufen":{"werbung":2,"personal":999}},null]}}').stand;
  assert.equal(teil.kasse, 30);
  assert.equal(teil.aktuell, 0, 'unbekanntes Zimmer: zurück ins erste');
  assert.equal(teil.zimmer[0].einheiten, 14);
  assert.equal(sp.plaetze(teil, 0), 14);
  assert.equal(teil.zimmer[0].stufen.personal, AUSBAU.personal.max);
  assert.equal(teil.zimmer[1].einheiten, 1);
});

test('Toiletten machen zufrieden, das bringt mehr Einsatz und Trinkgeld', () => {
  const bar = sp.nummer('bar'), wc = sp.nummer('toiletten'), s = sp.neuerSpielstand();
  s.kasse = 1e12;
  while (s.zimmer.length <= bar) sp.zimmerKaufen(s);
  putzen(s);
  s.zimmer[wc].einheiten = 0;
  assert.equal(sp.zufriedenheit(s), 0);
  const vorher = [sp.einsatz(s, 0), sp.erwarteteEinnahmen(s, bar)];
  s.zimmer[wc].einheiten = 1;
  assert.equal(sp.erwarteteEinnahmen(s, wc), 0);
  assert.ok(sp.einsatz(s, 0) > vorher[0] && sp.erwarteteEinnahmen(s, bar) > vorher[1]);
  for (const z of s.zimmer) z.einheiten = 6;
  s.zimmer[wc].einheiten = 1;
  // Jede Sache zählt genau so viel dazu, wie im Ausbau steht.
  for (const [id, n] of [['einheit', 2], ['getraenke', 5], ['personal', 4]]) {
    const alt = sp.zufriedenheit(s), stand = id === 'einheit' ? s.zimmer[wc].einheiten : s.zimmer[wc].stufen[id];
    if (id === 'einheit') s.zimmer[wc].einheiten += n; else s.zimmer[wc].stufen[id] += n;
    const plus = sp.beitrag(wc, id, stand + n) - sp.beitrag(wc, id, stand);
    assert.ok(plus > 0);
    nah(sp.zufriedenheit(s) - alt, plus, 1e-12, id);
  }
  assert.equal(sp.kaufen(s, wc, 'einsatz'), false, 'bei Toiletten gibt es keinen Einsatz');
  for (const id of ['bar', 'blackjack']) assert.equal(sp.einsetzen(s, sp.nummer(id), 1), null, `${id}: kein Selbstspielen`);
  assert.deepEqual(ZIMMER.filter((_, i) => sp.selbstMoeglich(i)).map((z) => z.id), ['automaten', 'roulette', 'crash']);
  laufen(s, 5000, zufall(8));
  assert.ok(s.statistik.getraenke > 50 && s.statistik.trinkgeld > 0);
  nah((s.statistik.getraenke / 5000) * sp.einnahmeJeRunde(s, bar) / sp.erwarteteEinnahmen(s, bar), 1, 0.12, 'Bar-Einnahmen');
});

test('Angezeigter Geldgewinn stimmt mit dem Kauf überein', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e40;
  while (sp.bringtZimmer(s) > 0) {
    const plus = sp.bringtZimmer(s), alt = sp.erwarteteEinnahmen(s);
    sp.zimmerKaufen(s);
    nah((sp.erwarteteEinnahmen(s) - alt) / plus, 1, 1e-9, 'Zimmer');
  }
  assert.equal(s.zimmer.length, ZIMMER.length, 'jedes Zimmer bringt sofort etwas');
  s.zimmer.forEach((_, i) => {
    for (const id of ['einheit', ...sp.STUFEN]) {
      const a = sp.angebot(s, i, id, 10);
      if (!a) continue;
      const plus = sp.bringtAusbau(s, i, id, a.anzahl), alt = sp.erwarteteEinnahmen(s);
      sp.kaufen(s, i, id, 10);
      nah(sp.erwarteteEinnahmen(s) - alt, plus, alt * 1e-9, `${ZIMMER[i].id} ${id}`);
    }
  });
});

test('Statistik: gemessene Auszahlung stimmt auch bei stark wachsenden Einsätzen', () => {
  const s = sp.neuerSpielstand(), rng = zufall(21);
  s.zimmer[0].einheiten = 14;
  for (let k = 0; k < 60; k++) { s.zimmer[0].stufen.einsatz = k * 5; laufen(s, 300, rng); }
  const q = s.statistik.gaeste;
  assert.ok(q.gezaehlt > 20_000);
  nah(q.soll / q.gezaehlt, 0.92, 1e-9, 'Soll');
  nah(q.ist / q.gezaehlt, 0.92, 0.12, 'Ist');
});

test('Aktionen aus dem Büro: Preis, Wirkung, Ablauf, Speichern', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 0;
  assert.equal(sp.aktionStarten(s, 'gutscheine'), false);
  s.kasse = 1e9;
  const vorher = sp.erwarteteEinnahmen(s), automaten = sp.erwarteteEinnahmen(s, 0), z = sp.zufriedenheit(s), g = sp.gaesteProSekunde(s, 0), preis = sp.aktionPreis(s, 'freilose');
  const plus = sp.bringtAktion(s, 'gutscheine');
  assert.ok(sp.aktionStarten(s, 'gutscheine'));
  assert.equal(sp.aktionStarten(s, 'gutscheine'), false, 'nicht doppelt');
  nah(sp.erwarteteEinnahmen(s, 0) / automaten, 1.5, 0.05, 'Einsätze in Spielzimmern');
  nah((sp.erwarteteEinnahmen(s) - vorher) * 180, plus, 1e-6, 'angezeigter Gewinn');
  assert.equal(sp.aktionPreis(s, 'freilose'), preis, 'laufende Aktionen verteuern die anderen nicht');
  assert.ok(sp.aktionStarten(s, 'freilose') && sp.aktionStarten(s, 'kampagne'));
  nah(sp.zufriedenheit(s) - z, 0.5, 1e-9, 'Zufriedenheit');
  nah(sp.gaesteProSekunde(s, 0) / g, 2, 1e-9, 'Gäste');
  assert.deepEqual(lesen(schreiben(s, 0)).stand.aktionen, s.aktionen);
  const ohne = { ...s, aktionen: { kampagne: 0, gutscheine: 0, freilose: 0 } };
  assert.equal(sp.offlineGutschreiben({ ...s, statistik: { ...s.statistik } }, 3600), sp.offlineGutschreiben({ ...ohne, statistik: { ...s.statistik } }, 3600), 'offline zählen sie nicht');
  laufen(s, 301, zufall(30));
  assert.deepEqual(Object.values(s.aktionen), [0, 0, 0]);
  nah(sp.erwarteteEinnahmen(s), vorher, 1e-9, 'danach wie vorher');
});

test('Stimmung: Text im Spiel passt zu den Zahlen', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.ok(html.includes(`um ${STIMMUNG.proRunde * STIMMUNG.mehrEinsatz * 100} %, höchstens um ${STIMMUNG.mehrEinsatz * 100} %`));
  assert.ok(html.includes(`in ${STIMMUNG.abbauSekunden / 60} Minuten`));
});

test('Gästezahl: ganzes Haus ohne Eingang', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e30;
  while (sp.zimmerKaufen(s)) { /* alle */ }
  s.zimmer.forEach((z, i) => { z.gaeste = Array.from({ length: i + 1 }, (_, id) => ({ id, platz: id, uhr: 0, bilanz: 0 })); });
  assert.equal(sp.gaesteImHaus(s), 36 - (sp.nummer('eingang') + 1));
});

test('Abgeschaltete Zimmer verschwinden sauber, auch aus alten Spielständen', () => {
  assert.equal(sp.nummer('parkplatz'), -1);
  assert.equal(sp.mehrGaeste(sp.neuerSpielstand()), 0);
  const alt = (ids, aktuell) => lesen(JSON.stringify({ stand: { version: 4, kasse: 5, aktuell, zimmer: ids.map((id, n) => ({ id, einheiten: n + 1 })) } })).stand;
  const reihe = ['automaten', 'blackjack', 'bar', 'roulette', 'eingang', 'toiletten', 'crash', 'parkplatz', 'poker'];
  const voll = alt(reihe, 8), ohne = alt(reihe.slice(0, 8), 7);
  assert.deepEqual(voll.zimmer.map((z) => z.einheiten), [1, 3, 5, 6, 2, 4, 7, 6]);
  assert.equal(ZIMMER[voll.aktuell].id, 'poker');
  assert.equal(ohne.zimmer.length, 7);
  assert.equal(ohne.aktuell, 0);
});

test('Eingang bringt VIPs', () => {
  const ein = sp.nummer('eingang'), s = sp.neuerSpielstand();
  s.kasse = 1e30;
  s.zimmer[ein].einheiten = 0;
  assert.equal(sp.vipAnteil(s), 0);
  const vorher = sp.erwarteteEinnahmen(s, 0), jeRunde = sp.einnahmeJeRunde(s, 0);
  s.zimmer[ein].einheiten = 1;
  assert.ok(sp.vipAnteil(s) > 0 && sp.erwarteteEinnahmen(s, 0) > vorher);
  assert.equal(sp.erwarteteEinnahmen(s, ein), 0);
  s.zimmer[ein].stufen.getraenke = 10;
  laufen(s, 4000, zufall(10));
  assert.ok(s.statistik.vips > 0);
  assert.ok(sp.einnahmeJeRunde(s, 0) > jeRunde * 1.3);
});

test('VIPs setzen mit jedem Ausbau des VIP-Eingangs mehr', () => {
  const s = sp.neuerSpielstand(), stufen = s.zimmer[sp.nummer('eingang')].stufen, bei = (n) => { stufen.getraenke = n; return [sp.vipRang(s), sp.vipFaktor(s)]; };
  assert.deepEqual([0, 2, 3, 6, 9, 12, 15].map(bei), [[0, 5], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 10]]);
  s.zimmer[0].einheiten = 1;
  s.zimmer[0].gaeste = [{ id: 1, platz: 0, uhr: 99, bilanz: 0, vip: true }];
  const [runde] = sp.schritt(s, 0.1, zufall(3)).filter((e) => e.art === 'runde' && e.zimmer === 0);
  nah(runde.einsatz / sp.einsatz(s, 0), 10, 1e-9, 'Einsatz eines VIPs bei Stufe 15');
});

test('Besuch: jede Person ist immer nur an einem Ort, und VIP bleibt VIP', () => {
  const s = sp.neuerSpielstand(), rng = zufall(31), vip = new Map();
  s.kasse = 1e9;
  sp.zimmerKaufen(s);
  s.zimmer[sp.nummer('eingang')].stufen.getraenke = 9;
  for (let k = 0; k < 9000; k++) {
    sp.schritt(s, 0.1, rng);
    const da = [...s.zimmer.flatMap((z) => z.gaeste.map((g) => g.person)), ...s.leute.unterwegs];
    assert.equal(new Set(da.map((p) => p.id)).size, da.length, 'doppelt im Haus');
    for (const p of da) { if (vip.has(p.id)) assert.equal(vip.get(p.id), p.vip); vip.set(p.id, p.vip); }
    for (const [i, z] of s.zimmer.entries()) if (sp.istSpiel(i)) for (const g of z.gaeste) assert.equal(g.vip, g.person.vip);
  }
  assert.ok([...vip.values()].some(Boolean));
});

test('Besuch: durch den Eingang herein, in die Zimmer und durch den Eingang wieder hinaus', () => {
  const s = sp.neuerSpielstand(), rng = zufall(32), ein = sp.nummer('eingang'), herein = new Set(), zimmer = new Map(), hinaus = new Set();
  for (let k = 0; k < 24_000; k++) {
    for (const e of sp.schritt(s, 0.1, rng)) if (e.art === 'raus') { assert.ok(!hinaus.has(e.person.id), 'geht nur einmal'); hinaus.add(e.person.id); }
    s.zimmer.forEach((z, i) => { for (const { person: p } of z.gaeste) if (i === ein) herein.add(p.id); else zimmer.set(p.id, (zimmer.get(p.id) ?? new Set()).add(i)); });
  }
  const frueh = [...herein].slice(0, Math.floor(herein.size * 0.8)), fertig = frueh.filter((id) => zimmer.has(id) && hinaus.has(id));
  assert.ok(herein.size > 150, `${herein.size} kamen herein`);
  assert.ok(fertig.length > frueh.length * 0.9, `${fertig.length} von ${frueh.length} mit ganzem Besuch`);
  assert.ok([...zimmer.keys()].filter((id) => !herein.has(id)).length < herein.size * 0.1, 'kaum jemand ist einfach da');
  assert.ok([...zimmer.values()].filter((z) => z.size > 1).length > 50, 'viele besuchen mehrere Zimmer');
});

test('Besuch: wem man folgt, der macht einen normalen Rundgang und geht nie zweimal nacheinander ins gleiche Zimmer', () => {
  const s = sp.neuerSpielstand(), rng = zufall(34), ein = sp.nummer('eingang'), wc = sp.nummer('toiletten');
  s.kasse = 1e30;
  while (sp.zimmerKaufen(s));
  s.zimmer.forEach((z, i) => { z.groesse = ZIMMER[i].plaetze.length - 1; z.einheiten = ZIMMER[i].plaetze.at(-1); });
  let personen = 0, besuche = 0, toiletten = 0, doppelt = 0, gast = null, zimmer = -1;
  for (let k = 0; k < 9000; k++) {
    if (!sp.personFinden(s, s.leute.folgt)) {
      const neu = s.zimmer[ein].gaeste.at(-1);
      if (neu) { s.leute.folgt = neu.person.id; personen++; zimmer = -1; }
    }
    sp.schritt(s, 0.1, rng);
    const wo = sp.personFinden(s, s.leute.folgt);
    if (!wo?.gast || wo.gast === gast || wo.zimmer === ein) continue;
    besuche++;
    if (wo.zimmer === zimmer) doppelt++;
    if (wo.zimmer === wc) toiletten++;
    ({ gast, zimmer } = wo);
  }
  assert.ok(personen > 3 && besuche / personen >= 3, `${besuche} Besuche von ${personen} Personen`);
  assert.equal(doppelt, 0, 'zweimal nacheinander im gleichen Zimmer');
  assert.ok(toiletten < besuche * 0.35, `${toiletten} von ${besuche} Besuchen auf der Toilette`);
});
test('Besuch: wem man folgt, der ist nie lange verschwunden, und am Geld ändert es nichts', () => {
  const lauf = (folgen) => {
    const s = sp.neuerSpielstand(), rng = zufall(33);
    let weg = 0, laengste = 0;
    laufen(s, 60, rng);
    if (folgen) s.leute.folgt = s.zimmer[0].gaeste[0].person.id;
    for (let k = 0; k < 3000; k++) {
      sp.schritt(s, 0.1, rng);
      if (!folgen) continue;
      weg = s.leute.unterwegs.some((p) => p.id === s.leute.folgt) ? weg + 0.1 : 0;
      laengste = Math.max(laengste, weg);
    }
    return { kasse: s.kasse, laengste };
  };
  const ohne = lauf(false), mit = lauf(true);
  assert.equal(mit.kasse, ohne.kasse);
  assert.ok(mit.laengste < 25, `${mit.laengste} s unterwegs`);
});

test('Diamant-VIP: kommt extrem selten und immer mit derselben Chance', () => {
  const s = sp.neuerSpielstand(), voll = sp.neuerSpielstand();
  voll.kasse = 1e40;
  while (sp.zimmerKaufen(voll)) { /* alle */ }
  voll.zimmer.forEach((z, i) => { for (const id of ['einheit', ...sp.STUFEN]) for (let k = 0; k < 20; k++) sp.kaufen(voll, i, id); });
  const grenze = 0.1 / DIA.imSchnitt;
  assert.ok(DIA.imSchnitt >= 30 * 60);
  for (const stand of [s, voll]) {
    assert.equal(sp.diaKommt(stand, 0.1, () => grenze * 1.001), false);
    assert.equal(sp.diaKommt(stand, 0.1, () => grenze * 0.999), true);
    assert.equal(sp.diaKommt(stand, 0.1, () => 0), false, 'nie zwei gleichzeitig');
  }
});

test('Diamant-VIP: fährt nach 5 Sekunden vor, spielt im teuersten Zimmer und setzt 10-mal so viel wie ein VIP', () => {
  const s = sp.neuerSpielstand(), rng = zufall(17), zeiten = {};
  s.kasse = 1e6;
  sp.zimmerKaufen(s);
  const bj = sp.nummer('blackjack');
  s.zimmer[bj].gaeste = Array.from({ length: 6 }, (_, id) => ({ id: 1000 + id, platz: id < 3 ? id : -1, uhr: 0, bilanz: 0, vip: false })); // alles besetzt, andere warten schon
  s.zimmer[sp.nummer('eingang')].stufen.getraenke = 6;
  assert.equal(sp.diaRufen(s), true);
  assert.equal(sp.diaRufen(s), false, 'es ist schon einer unterwegs');
  let einsatz = 0, gebracht = 0, kasseNur = 0;
  for (let k = 0; k < 6000 && !zeiten.geht; k++) {
    for (const e of sp.schritt(s, 0.1, rng)) {
      if (e.art === 'dia') { zeiten[e.was] = s.zeit; if (e.was === 'spielt') assert.equal(e.zimmer, bj); if (e.was === 'geht') gebracht = e.betrag; }
      if (e.art === 'runde' && e.gast.dia) { einsatz = e.einsatz / sp.einsatz(s, bj); kasseNur += e.einnahme; }
    }
  }
  nah(zeiten.ankunft, DIA.anfahrt, 0.11, 'Ankunft');
  assert.equal(DIA.anfahrt, 5);
  assert.ok(zeiten.spielt > zeiten.ankunft && zeiten.geht > zeiten.spielt);
  nah(einsatz, 10 * sp.vipFaktor(s), 1e-9, 'Einsatz');
  nah(gebracht, kasseNur, 1e-6, 'gemeldeter Betrag');
  assert.equal(s.statistik.dias, 1);
  assert.equal(sp.diaDa(s), null);
  assert.ok(s.dia.raus > 0, 'draussen wird er noch abgeholt');
  assert.equal(sp.diaRufen(s), false, 'so lange kommt kein anderer');
  laufen(s, DIA.hinaus + 1, rng);
  assert.equal(s.dia.raus, 0);
  assert.equal(sp.diaRufen(s), true, 'danach darf wieder einer kommen');
  assert.ok(lesen(schreiben(s, 0)).stand.statistik.dias === 1 && lesen(schreiben(s, 0)).stand.dia.zeit > 0);
});

test('Am Eingang sieht man die VIPs ankommen, gezählt werden sie nur in den Spielzimmern', () => {
  const s = sp.neuerSpielstand(), ein = sp.nummer('eingang'), rng = zufall(14), gesehen = new Set();
  s.zimmer[ein].stufen.getraenke = 15;
  s.zimmer[ein].einheiten = 6;
  Object.assign(s.zimmer[0], { einheiten: 14, groesse: 5 });
  let vipsImSpiel = 0;
  const kennt = new Set();
  for (let k = 0; k < 6000; k++) {
    sp.schritt(s, 0.1, rng);
    for (const g of s.zimmer[ein].gaeste) if (g.vip) gesehen.add(g.id);
    for (const g of s.zimmer[0].gaeste) if (g.vip && !kennt.has(g.id)) { kennt.add(g.id); vipsImSpiel++; }
  }
  assert.ok(gesehen.size > 20, `VIPs am Eingang: ${gesehen.size}`);
  assert.equal(s.statistik.vips, vipsImSpiel);
});

test('Eingang: jeder Kauf vergrössert den einen Eingang, ein zweites Vergrössern gibt es nicht', () => {
  const s = sp.neuerSpielstand(), ein = sp.nummer('eingang');
  s.kasse = 1e30;
  assert.equal(sp.sperre(s, ein, 'vergroessern'), 'max');
  let kaeufe = 0;
  for (let vip = sp.vipAnteil(s); sp.kaufen(s, ein, 'einheit'); vip = sp.vipAnteil(s)) { kaeufe++; assert.ok(sp.vipAnteil(s) > vip, 'grösser heisst mehr VIPs'); }
  assert.equal(kaeufe, 5);
  assert.equal(sp.sperre(s, ein, 'einheit'), 'max');
  const alt = lesen('{"stand":{"version":4,"zimmer":[{"id":"eingang","einheiten":4,"groesse":1}]}}').stand.zimmer[ein];
  assert.deepEqual([alt.einheiten, alt.groesse], [4, 0], 'aus vier Türen wird ein Eingang der Grösse vier');
});

test('Einnahmen mit VIPs entsprechen der Erwartung', () => {
  const s = sp.neuerSpielstand(), ein = sp.nummer('eingang');
  s.kasse = 1e30;
  while (s.zimmer.length <= ein) sp.zimmerKaufen(s);
  s.zimmer[ein].stufen.getraenke = 12;
  const soll = sp.einnahmeJeRunde(s, 0);
  let ist = 0, runden = 0;
  const rng = zufall(12);
  for (let k = 0; k < 200_000; k++) for (const e of sp.schritt(s, 0.1, rng)) if (e.zimmer === 0) { ist += e.einnahme; runden++; }
  nah(ist / runden / soll, 1, 0.1, 'Verhältnis');
});

test('Spielstand ohne Bar und Toiletten bekommt sie dazu', () => {
  const { stand } = lesen('{"stand":{"version":2,"kasse":5,"aktuell":3,"raten":3,"zimmer":[{"einheiten":5},{"einheiten":4},{"einheiten":3},{"einheiten":2}]}}');
  assert.deepEqual(stand.zimmer.map((z) => z.einheiten), [5, 1, 1, 1, 4, 3, 2]);
  assert.equal(ZIMMER[stand.aktuell].id, 'crash');
  assert.equal(lesen('{"stand":{"version":2,"zimmer":[{"einheiten":5},{"einheiten":4}]}}').stand.zimmer.length, 5, 'Bar, Eingang und Toiletten sind immer dabei');
});

test('Alter Spielstand mit einem Zimmer wird übernommen', () => {
  const { stand } = lesen('{"gespeichert":5,"stand":{"version":1,"zeit":900,"kasse":12345,"hausvorteil":0.12,"stufen":{"automaten":9,"einsatz":10,"werbung":8,"getraenke":7,"personal":6},"beuteAutomaten":3,"raten":3,"rivale":{"anteil":100,"zeit":9,"besiegt":true},"gaeste":[]}}');
  assert.equal(stand.kasse, 12345);
  assert.equal(stand.raten, 3);
  assert.ok(stand.rivale.besiegt);
  assert.equal(stand.zimmer.length, START_ZIMMER);
  assert.equal(stand.zimmer[0].einheiten, 6);
  assert.equal(stand.zimmer[0].stufen.einsatz, 35);
  assert.equal(stand.zimmer[0].hausvorteil, 0.12);
});

test('Tempo: Zimmer gehen nach und nach auf', () => {
  const m = durchspielen('geplant', 1.2).marken, g = durchspielen('gemuetlich', 0.8).marken;
  const zeiten = { blackjack: [4, 10], roulette: [12, 24], crash: [20, 36], poker: [28, 50] };
  for (const [id, [von, bis]] of Object.entries(zeiten)) {
    const n = sp.nummer(id) + 1, min = m[`zimmer${n}`] / 60;
    assert.ok(min > von && min < bis, `${id}: ${min} min`);
    assert.ok(m[`anteil${n}`] > 0.1, `${id} bringt sofort spürbar Geld`);
  }
  assert.ok(g[`zimmer${START_ZIMMER + 1}`] < 20 * 60);
});

test('Spieluhr: ein Tag beginnt um Mitternacht, mit Wochentag und Datum', () => {
  const s = sp.neuerSpielstand(), zeigen = (zeit) => { s.zeit = zeit; const { stunde, minute } = sp.uhrzeit(s); return [sp.spieltag(s), stunde, minute]; };
  assert.deepEqual(zeigen(0), [1, 0, 0]);
  assert.deepEqual(zeigen(TAG.sekunden / 2), [1, 12, 0]);
  assert.deepEqual(zeigen(TAG.sekunden * 0.99), [1, 23, 45]);
  assert.deepEqual(zeigen(TAG.sekunden), [2, 0, 0]);
  assert.deepEqual([1, 32, 366].map(datum), ['Montag, 1. Januar', 'Donnerstag, 1. Februar', 'Dienstag, 1. Januar']);
});

// Spielt bis Mitternacht. summe: Einnahmen bis dahin, rest: was im selben Schritt schon zum neuen Tag gehört.
function tagSpielen(s, rng, summe = 0) {
  const geldVon = (ereignisse) => ereignisse.reduce((n, e) => n + (e.einnahme ?? 0), 0);
  for (let k = 0; k < TAG.sekunden * 10 + 5; k++) {
    const ereignisse = sp.schritt(s, 0.1, rng), um = ereignisse.findIndex((e) => e.art === 'tag');
    if (um >= 0) return { summe: summe + geldVon(ereignisse.slice(0, um)), rest: geldVon(ereignisse.slice(um)) };
    summe += geldVon(ereignisse);
  }
  assert.fail('der Tag geht nie zu Ende');
}

test('Gestern: Einnahmen, Gäste und Ausgaben des letzten ganzen Tages', () => {
  const s = sp.neuerSpielstand(), rng = zufall(11);
  s.kasse = 1000;
  sp.kaufen(s, 0, 'einsatz', 3);
  const ausgegeben = 1000 - s.kasse;
  assert.equal(s.tag.gestern.nummer, 0, 'am ersten Tag gibt es noch kein Gestern');
  const { summe: tag1, rest } = tagSpielen(s, rng), g = s.tag.gestern;
  assert.deepEqual([g.nummer, g.vorher], [1, 0]);
  nah(g.einnahmen, tag1, 1e-6, 'Einnahmen');
  nah(s.zimmer.reduce((n, z) => n + z.gestern, 0), tag1, 1e-6, 'Summe der Zimmer');
  assert.ok(s.zimmer[0].gestern > 0 && s.zimmer[sp.nummer('bar')].gestern > 0 && s.zimmer[sp.nummer('eingang')].gestern === 0);
  nah(g.ausgegeben, ausgegeben, 1e-9, 'Ausgaben');
  assert.ok(g.gaeste > 0 && g.gaeste < s.statistik.besucher, 'wer durch Eingang oder Toiletten geht, zählt nicht doppelt');
  const { summe: tag2 } = tagSpielen(s, rng, rest);
  assert.equal(s.tag.gestern.nummer, 2);
  nah(s.tag.gestern.einnahmen, tag2, 1e-6, 'zweiter Tag');
  nah(s.tag.gestern.vorher, tag1, 1e-6, 'Vergleich mit dem Tag davor');
  assert.equal(s.tag.gestern.ausgegeben, 0);
});

test('Ausgaben des Tages: jeder Kauf zählt, eigene Einsätze nicht', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e9;
  sp.kaufen(s, 0, 'werbung', 2);
  sp.zimmerKaufen(s);
  sp.rateZahlen(s);
  sp.aktionStarten(s, 'kampagne');
  s.raten = RATEN.length;
  sp.freispieleStarten(s);
  nah(s.tag.ausgegeben, 1e9 - s.kasse, 1e-3, 'Ausgaben');
  const vorher = s.tag.ausgegeben;
  sp.einsetzen(s, 0, 10);
  assert.equal(s.tag.ausgegeben, vorher);
});

test('Gestern übersteht das Speichern, ein angefangener Tag aus alten Ständen zählt nicht als ganzer', () => {
  const s = sp.neuerSpielstand(), rng = zufall(12);
  laufen(s, 300, rng);
  const geladen = lesen(schreiben(s, 0)).stand;
  assert.equal(geladen.zimmer[0].heute, s.zimmer[0].heute);
  const { summe } = tagSpielen(geladen, rng, s.zimmer.reduce((n, z) => n + z.heute, 0));
  nah(geladen.tag.gestern.einnahmen, summe, 1e-6, 'ganzer Tag trotz Speichern');
  const alt = lesen('{"stand":{"version":4,"zeit":900,"zimmer":[{"id":"automaten","einheiten":3}]}}').stand;
  tagSpielen(alt, rng);
  assert.equal(alt.tag.gestern.nummer, 0, 'der angefangene Tag fehlt');
  tagSpielen(alt, rng);
  assert.deepEqual([alt.tag.gestern.nummer, alt.tag.gestern.vorher], [3, 0]);
});

test('Erfolge: am Anfang keiner, jeder nur einmal, mit Spieltag', () => {
  const s = sp.neuerSpielstand();
  assert.deepEqual(sp.erfolgePruefen(s), []);
  s.kasse = RATEN[0].betrag;
  sp.rateZahlen(s);
  s.zeit = 2 * TAG.sekunden;
  assert.deepEqual(sp.erfolgePruefen(s).map((e) => e.id), ['rate1']);
  assert.equal(s.erfolge.rate1, 3);
  assert.deepEqual(sp.erfolgePruefen(s), []);
  assert.equal(lesen(schreiben(s, 0)).stand.erfolge.rate1, 3);
  assert.equal(lesen('{"stand":{"version":4,"raten":1}}').stand.erfolge.rate1, 0, 'alte Stände holen sie beim ersten Prüfen nach');
});

test('Erfolge: jeder ist erreichbar und eindeutig benannt', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 1e40;
  while (sp.zimmerKaufen(s)) { /* alle */ }
  while (sp.rateZahlen(s)) { /* alle */ }
  s.zimmer[0].einheiten = 5;
  s.zimmer[0].groesse = 1;
  s.zimmer[0].stufen.einsatz = AUSBAU.einsatz.sprungAlle;
  s.zimmer[0].einnahmen = [1000];
  s.zimmer[0].gaeste = Array.from({ length: 40 }, (_, id) => ({ id, platz: -1, uhr: 0, bilanz: 0, vip: false }));
  Object.assign(s.rivale, { besiegt: true });
  Object.assign(s.statistik, { vips: 1, getraenke: 100, verdient: 1e9 });
  s.statistik.selbst.runden = 1;
  s.stimmung = 1;
  s.aktionen.kampagne = 5;
  s.zeit = 7 * TAG.sekunden;
  assert.deepEqual(sp.erfolgePruefen(s).map((e) => e.id).sort(), ERFOLGE.map((e) => e.id).sort());
  for (const feld of ['id', 'name', 'wie']) assert.equal(new Set(ERFOLGE.map((e) => e[feld])).size, ERFOLGE.length, feld);
});

test('Zahlen bleiben lesbar und werden nie aufgerundet', () => {
  assert.deepEqual([12.39, 1.0799, 1.14, 5, 0.999].map(geld), ['12.3 $', '1.07 $', '1.14 $', '5 $', '0.99 $']);
  assert.equal(geld(1999999), '1.99 Mio. $');
  assert.equal(geld(123.4e9), '123 Mrd. $');
  assert.equal(geld(2.66e44), '266 Septi. $');
  assert.equal(zahl(5e80), '5.00e80');
});

test('Service Worker kennt alle Dateien der App', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const liste = [...sw.match(/const DATEIEN = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const d of liste) assert.ok(d === './' || existsSync(d), `${d} fehlt`);
  for (const ordner of ['js', 'js/teile', 'lib']) {
    for (const d of readdirSync(ordner).filter((n) => n.endsWith('.js'))) assert.ok(liste.includes(`${ordner}/${d}`), `${ordner}/${d} fehlt in sw.js`);
  }
});

test('Nur ein echter Gewinn klingt wie ein Gewinn, höhere festlicher', () => {
  for (const gewinn of [0, 5, 10, NaN]) assert.equal(gewinnKlang(gewinn, 10), null);
  assert.deepEqual([20, 100, 250, 600, 2000].map((g) => gewinnKlang(g, 10)), ['gewinnKlein', 'gewinnMittel', 'gewinnGross', 'gewinnGross', 'gewinnHaupt']);
});

test('Lautstärken: kaputte oder fremde Werte fallen auf den Standard zurück', () => {
  const standard = lautstaerkenLesen(null);
  assert.deepEqual(Object.keys(standard), ['gesamt', 'musik', 'effekte']);
  assert.deepEqual(lautstaerkenLesen('{'), standard);
  assert.deepEqual(lautstaerkenLesen('{"musik":0,"effekte":7,"gesamt":"laut"}'), { ...standard, musik: 0 });
});

test('Geld aus Cheats zählt nicht als Einnahme und übersteht das Speichern', () => {
  const s = sp.neuerSpielstand();
  sp.geldCheaten(s, 1000);
  assert.equal(s.kasse, 1030);
  assert.equal(s.statistik.verdient, 0);
  assert.equal(lesen(schreiben(s, 0)).stand.statistik.cheats, 1000);
  sp.geldCheaten(s, null);
  assert.equal(s.kasse, 1_030_000);
  for (let k = 0; k < 200; k++) sp.geldCheaten(s, null);
  assert.ok(Number.isFinite(lesen(schreiben(s, 0)).stand.kasse) && s.kasse >= 1e249);
  while (sp.zimmerKaufen(s)) { /* alle */ }
  for (let i = 0; i < ZIMMER.length; i++) for (const id of ['vergroessern', 'einheit', ...sp.STUFEN]) for (let k = 0; k < 20; k++) sp.kaufen(s, i, id, Infinity);
  laufen(s, 20, zufall(9));
  assert.ok(Number.isFinite(s.kasse) && s.kasse >= 0 && Number.isFinite(sp.erwarteteEinnahmen(s)), 'auch voll ausgebaut bleibt alles rechenbar');
});

test('Musik: ruhig, sauber in der Tonart und jedes Mal etwas anders', () => {
  assert.ok(PAUSE[0] >= 5);
  for (const v of STUECKE) {
    for (let seed = 1; seed <= 40; seed++) {
      const { toene, laenge } = stueckSchreiben(v, zufall(seed));
      assert.ok(laenge > 60 && laenge < 130, `${v.name}: ${laenge} s`);
      const klavier = toene.filter((t) => t.art === 'klavier');
      assert.ok(klavier.length / laenge < 1.7, `${v.name}: ${(klavier.length / laenge).toFixed(2)} Töne pro Sekunde`);
      let vorher = 0;
      for (const t of toene) {
        assert.ok(t.t >= vorher && t.t + t.dauer <= laenge + v.takt, 'Reihenfolge und Ende');
        assert.ok(t.midi >= 33 && t.midi <= 90, `Tonhöhe ${t.midi}`);
        assert.ok(v.leiter.includes((t.midi - v.grundton + 120) % 12), `${v.name}: ${t.midi - v.grundton} liegt neben der Tonart`);
        vorher = t.t;
      }
    }
    assert.notDeepEqual(stueckSchreiben(v, zufall(1)), stueckSchreiben(v, zufall(2)));
  }
});
