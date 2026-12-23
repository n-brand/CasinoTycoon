import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import * as sp from '../js/spiel.js';
import { runde, gewinntabelle, auszahlungsquote, auswerten } from '../js/automat.js';
import { SYMBOLE, RATEN, OFFLINE } from '../js/balance.js';
import { lesen, schreiben } from '../js/speicher.js';
import { gewinnKlang, lautstaerkenLesen } from '../js/ton.js';
import { STUECKE, PAUSE, stueckSchreiben } from '../js/musik.js';
import { zufall, durchspielen, spielweisen } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const laufen = (s, sekunden, rng) => { for (let i = 0; i < sekunden * 10; i++) sp.schritt(s, 0.1, rng); };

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

test('Mehr Hausvorteil bringt mehr pro Runde, aber Gäste bleiben kürzer', () => {
  const messen = (h) => {
    const s = sp.neuerSpielstand(), rng = zufall(3);
    s.stufen.automaten = 9;
    s.hausvorteil = h;
    laufen(s, 20_000, rng);
    const q = s.statistik.gaeste;
    return { proRunde: s.statistik.verdient / q.runden, runden: q.runden / s.statistik.gegangen.genug, summe: s.statistik.verdient };
  };
  const [niedrig, mittel, hoch] = [0.02, 0.08, 0.25].map(messen);
  assert.ok(niedrig.proRunde < mittel.proRunde && mittel.proRunde < hoch.proRunde);
  assert.ok(niedrig.runden > mittel.runden && mittel.runden > hoch.runden);
  assert.ok(mittel.summe > 1.5 * niedrig.summe && mittel.summe > 1.5 * hoch.summe, 'Extreme lohnen sich bei freien Plätzen nicht');
});

test('Bei vollem Haus lohnt sich ein höherer Hausvorteil', () => {
  const s = sp.neuerSpielstand();
  s.stufen.werbung = 10; s.stufen.getraenke = 5;
  assert.ok(sp.erwarteteEinnahmen({ ...s, hausvorteil: 0.15 }) > 1.3 * sp.erwarteteEinnahmen({ ...s, hausvorteil: 0.08 }));
});

test('Selbst spielen ist im Schnitt kostenlos und hebt die Stimmung', () => {
  const s = sp.neuerSpielstand(), rng = zufall(4), n = 400_000;
  s.kasse = 1e9;
  for (let i = 0; i < n; i++) sp.selbstSpielen(s, 1, rng);
  nah((s.kasse - 1e9) / (n * sp.einsatz(s)), 0, 0.03, 'Ergebnis je Einsatz');
  assert.equal(s.stimmung, 1);
  s.kasse = 5;
  assert.equal(sp.selbstSpielen(s, 1, rng), null);
  assert.equal(s.kasse, 5);
});

test('Mit leerer Kasse geht es immer weiter', () => {
  for (const h of [0.02, 0.15]) {
    const s = sp.neuerSpielstand();
    s.kasse = 0; s.hausvorteil = h;
    laufen(s, 600, zufall(5));
    assert.ok(s.kasse > 20, `Kasse nach 10 Minuten bei ${h}: ${s.kasse}`);
  }
});

test('Kaufen und Raten prüfen das Geld, die Reihenfolge der Ziele stimmt', () => {
  const s = sp.neuerSpielstand();
  s.kasse = 0;
  assert.equal(sp.kaufen(s, 'automaten'), false);
  assert.equal(sp.rateZahlen(s), false);
  s.kasse = 1e6;
  assert.equal(sp.kaufen(s, 'automaten'), true);
  assert.equal(sp.automaten(s), 4);
  for (let i = 0; i < RATEN.length; i++) {
    assert.equal(sp.naechstesZiel(s).art, 'rate');
    assert.equal(sp.rateZahlen(s), true);
  }
  assert.equal(sp.rateZahlen(s), false);
  assert.equal(sp.naechstesZiel(s).art, 'rivale');
});

test('Ein verlorener Kundenkampf kostet nichts und bleibt gewinnbar', () => {
  const s = sp.neuerSpielstand(), rng = zufall(6);
  s.raten = 3;
  laufen(s, 600, rng);
  assert.equal(s.rivale.anteil, 0);
  assert.ok(s.kasse > 30);
  for (const id in s.stufen) s.stufen[id] = 8;
  assert.ok(sp.kundenbewegung(s) < 0, 'Mit 8 % Hausvorteil reicht es noch nicht');
  sp.setzeHausvorteil(s, 0.02);
  laufen(s, 600, rng);
  assert.ok(s.rivale.besiegt);
  assert.equal(sp.automaten(s), 14);
  assert.equal(sp.naechstesZiel(s).art, 'fertig');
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
  s.kasse = 123.5; s.stufen.werbung = 4; s.raten = 1;
  const geladen = lesen(schreiben(s, 1000));
  assert.equal(geladen.gespeichert, 1000);
  assert.deepEqual(geladen.stand, s);
  for (const text of [null, '', '{', '{}', '{"stand":{"version":99}}']) assert.equal(lesen(text), null);
  const teil = lesen('{"stand":{"version":1,"kasse":"viel","stufen":{"werbung":2}}}').stand;
  assert.equal(teil.kasse, 30);
  assert.equal(teil.stufen.werbung, 2);
  assert.equal(teil.stufen.personal, 0);
});

test('Stockwerk 1 dauert ungefähr 10 bis 15 Minuten', () => {
  for (const [name, von, bis] of [['geplant', 8, 13], ['gemuetlich', 12, 18]]) {
    for (let seed = 1; seed <= 8; seed++) {
      const { s } = durchspielen(spielweisen[name], seed);
      assert.ok(s.rivale.besiegt);
      assert.ok(s.zeit / 60 > von && s.zeit / 60 < bis, `${name} ${seed}: ${(s.zeit / 60).toFixed(1)} min`);
    }
  }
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
