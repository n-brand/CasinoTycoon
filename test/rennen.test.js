// Das Pferderennen: ehrliche Auslosung und der gemeinsame Takt aller Gäste im Zimmer. Wo die Tiere auf der Bahn laufen, prüft der zweite Teil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ZIMMER, RENNEN } from '../js/balance.js';
import { SPIELE, rennQuote, formZiehen, zieleinlauf, tippen } from '../js/spiele.js';
import { lesen, schreiben } from '../js/speicher.js';
import * as sp from '../js/spiel.js';
import { zufall } from '../tools/simulation.js';

const RENN = sp.nummer('rennen'), nah = (ist, soll, tol, was) => assert.ok(Math.abs(ist - soll) <= tol, `${was}: ${ist} statt ${soll}`), sechs = [0, 1, 2, 3, 4, 5];
function haus(aendern) { // alle Zimmer offen, sauber, ohne eigenen VIP-Anteil
  const s = sp.neuerSpielstand();
  s.kasse = 1e200; s.raten = 3; s.rivale.besiegt = true;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  for (const z of s.zimmer) { z.dreck = 0; z.putzkraft = true; }
  aendern?.(s, s.zimmer[RENN]);
  return s;
}
const gast = (z, platz) => { const g = { id: z.naechsterGast++, platz, uhr: 0, bilanz: 0, vip: false, person: { id: 1, vip: false, besuche: 0, bilanz: 0 } }; z.gaeste.push(g); return g; };

test('Auslosung: Jedes Tier gewinnt so oft, wie es seine Chance sagt', () => {
  nah(RENNEN.chancen.reduce((a, b) => a + b), 1, 1e-12, 'Summe der Chancen');
  assert.equal(RENNEN.namen.length, RENNEN.chancen.length);
  const rng = zufall(3), form = [2, 0, 5, 1, 4, 3], N = 120_000, siege = sechs.map(() => 0), zweite = sechs.map(() => 0);
  for (let k = 0; k < N; k++) { const f = zieleinlauf(form, rng); siege[f[0]]++; zweite[f[1]]++; if (k < 50) assert.deepEqual([...f].sort(), sechs, 'alle kommen an, jedes genau einmal'); }
  const p = form.map((n) => RENNEN.chancen[n]);
  for (const t of sechs) {
    nah(siege[t] / N, p[t], 0.006, `Tier ${t} gewinnt`);
    nah(zweite[t] / N, sechs.filter((k) => k !== t).reduce((summe, k) => summe + p[k] * p[t] / (1 - p[k]), 0), 0.006, `Tier ${t} wird Zweites`);
  }
  const wer = sechs.map(() => sechs.map(() => 0));
  for (let k = 0; k < 60_000; k++) formZiehen(rng).forEach((chance, t) => { wer[t][chance]++; });
  for (const zeile of wer) for (const n of zeile) nah(n / 60_000, 1 / 6, 0.01, 'jedes Tier ist gleich oft Favorit');
});

test('Quote: Jede Wette zahlt im Schnitt genau 1 - Hausvorteil', () => {
  for (const h of [0.02, 0.08, 0.15, 0.25]) {
    for (const c of RENNEN.chancen) nah(c * rennQuote(h, c), 1 - h, 1e-12, 'Wette');
    assert.equal(new Set(SPIELE.rennen.tabelle(h).map((z) => z.name)).size, 6);
  }
  const rng = zufall(8), form = sechs, tipps = sechs.map(() => 0);
  for (let k = 0; k < 60_000; k++) tipps[tippen(form, rng)]++;
  assert.ok(tipps.every((n, i) => n > 0 && (!i || n < tipps[i - 1])), `Favoriten sind beliebter: ${tipps}`);
});

test('Takt: Alle Gäste wetten auf dasselbe Rennen und werden zusammen abgerechnet, wer später kommt, ist beim nächsten dabei', () => {
  const s = haus((x, z) => { z.einheiten = 1; for (let p = 0; p < 4; p++) gast(z, p); }), z = s.zimmer[RENN], rng = zufall(21), dauer = sp.rundenDauer(s, RENN);
  s.zimmer.forEach((x, i) => { if (i !== RENN) x.gaeste = []; });
  let spaet = null, starts = [], ziele = [], runden = [], dabei = null;
  for (let k = 0; k * 0.1 < dauer * 2.2; k++) {
    if (!spaet && z.rennen?.folge) { dabei = z.gaeste.filter((g) => g.tipp !== undefined).map((g) => g.id); z.einheiten = 2; spaet = gast(z, 11); }
    for (const e of sp.schritt(s, 0.1, rng)) {
      if (e.zimmer !== RENN) continue;
      if (e.art === 'rennen') (e.was === 'start' ? starts : ziele).push({ zeit: s.zeit, folge: e.folge });
      if (e.art === 'runde') runden.push({ zeit: s.zeit, gast: e.gast.id, tipp: e.ergebnis.tipp, gewinn: e.gewinn, einsatz: e.einsatz });
    }
  }
  nah(starts[0].zeit, dauer * RENNEN.pause, 0.21, 'erster Start nach der Pause');
  nah(ziele[1].zeit - ziele[0].zeit, dauer, 0.21, 'ein Rennen folgt auf das andere');
  const erste = runden.filter((r) => r.zeit === ziele[0].zeit);
  assert.equal(runden.filter((r) => !ziele.some((q) => q.zeit === r.zeit)).length, 0, 'abgerechnet wird nur im Ziel');
  assert.ok(dabei.length >= 4 && !dabei.includes(spaet.id));
  assert.deepEqual(erste.map((r) => r.gast).sort(), dabei.sort(), 'abgerechnet wird, wer beim Start da war');
  for (const r of erste) assert.equal(r.gewinn > 0, r.tipp === ziele[0].folge[0], 'es gewinnt nur, wer auf den Sieger gesetzt hat');
});

test('Quote und Hausvorteil gelten ab dem Start, auch wenn man den Regler während des Rennens verschiebt', () => {
  let geprueft = 0;
  for (let saat = 1; saat < 40 && geprueft < 3; saat++) {
    const s = haus((x, z) => { for (let p = 0; p < 6; p++) gast(z, p); }), z = s.zimmer[RENN], rng = zufall(saat), form = () => [...z.rennen.form];
    let f = null;
    for (let k = 0; k < 600; k++) {
      const ereignisse = sp.schritt(s, 0.1, rng);
      if (ereignisse.some((e) => e.art === 'rennen' && e.was === 'start')) { f = form(); sp.setzeHausvorteil(s, RENN, 0.2); }
      for (const e of ereignisse) if (e.art === 'runde' && e.zimmer === RENN && f) {
        nah(e.einnahme / e.einsatz, 0.08, 1e-9, 'Anteil fürs Haus');
        if (e.gewinn) { geprueft++; nah(e.gewinn / e.einsatz, rennQuote(0.08, RENNEN.chancen[f[e.ergebnis.tipp]]), 1e-9, 'Quote'); }
      }
      if (z.rennen.nr > 0) break;
    }
  }
  assert.ok(geprueft >= 3);
});

test('Start freigeben: beendet nur die Pause, ein laufendes Rennen lässt sich nicht abkürzen', () => {
  const s = haus(), rng = zufall(5), z = s.zimmer[RENN];
  sp.schritt(s, 0.1, rng);
  assert.equal(z.rennen.folge, null);
  assert.equal(sp.rennenStarten(s, RENN), true);
  assert.ok(sp.schritt(s, 0.1, rng).some((e) => e.art === 'rennen' && e.was === 'start' && e.zimmer === RENN));
  assert.equal(z.rennen.folge.length, 6);
  assert.equal(sp.rennenStarten(s, RENN), false, 'läuft schon');
  assert.equal(sp.rennenStarten(s, sp.nummer('poker')), false, 'nur beim Pferderennen');
});

test('Einnahmen im Pferderennen entsprechen der Erwartung', () => {
  const s = haus((x, z) => { Object.assign(z, { groesse: 2, einheiten: 3 }); Object.assign(z.stufen, { werbung: 6, personal: 4 }); }), rng = zufall(77);
  let ist = 0, zeit = 0;
  for (let k = 0; k < 90_000; k++) { for (const e of sp.schritt(s, 0.1, rng)) if (e.art === 'runde' && e.zimmer === RENN && !e.gast.dia) ist += e.einnahme; zeit += 0.1; }
  s.stimmung = 0;
  nah(ist / zeit / sp.erwarteteEinnahmen(s, RENN), 1, 0.1, 'Verhältnis');
});

test('Speichern: Nach dem Laden beginnt eine neue Pause, alles andere bleibt', () => {
  const s = haus((x, z) => { z.einheiten = 1; z.stufen.einsatz = 12; }), rng = zufall(9);
  while (!s.zimmer[RENN].rennen?.folge) sp.schritt(s, 0.1, rng);
  const { stand } = lesen(schreiben(s, 1)), z = stand.zimmer[RENN];
  assert.equal(z.rennen, null);
  assert.equal(z.stufen.einsatz, 12);
  for (let k = 0; k < 10; k++) sp.schritt(stand, 0.1, rng);
  assert.ok(z.rennen.stand > 0 && z.rennen.stand < RENNEN.pause && z.rennen.folge === null);
});
