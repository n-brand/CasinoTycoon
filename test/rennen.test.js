// Das Pferderennen: ehrliche Auslosung und der gemeinsame Takt aller Gäste im Zimmer. Wo die Tiere auf der Bahn laufen, prüft der zweite Teil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ZIMMER, RENNEN } from '../js/balance.js';
import { SPIELE, rennQuote, formZiehen, zieleinlauf, tippen } from '../js/spiele.js';
import { lesen, schreiben } from '../js/speicher.js';
import * as sp from '../js/spiel.js';
import { rennplan, bahnmass } from '../js/rennen.js';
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

test('Anzeige pro Minute: bleibt ruhig, obwohl jedes Rennen alles auf einmal auszahlt, und stimmt im Schnitt', () => {
  const s = haus((x, z) => { Object.assign(z, { groesse: 2, einheiten: 3 }); z.stufen.werbung = 12; }), rng = zufall(31), werte = [];
  let ist = 0;
  s.zimmer.forEach((x, i) => { if (i !== RENN) x.gaeste = []; });
  s.dia.kommt = Infinity;
  for (let k = 0; k < 9000; k++) { for (const e of sp.schritt(s, 0.1, rng)) if (k >= 3000 && e.art === 'runde' && e.zimmer === RENN) ist += e.einnahme; if (k >= 3000 && k % 10 === 0) werte.push(sp.einnahmenProMinute(s, RENN)); }
  const mitte = werte.reduce((a, b) => a + b, 0) / werte.length;
  nah(mitte / (ist / 10), 1, 0.1, 'Schnitt'); // in zehn Minuten liegen 16 oder 17 Rennen
  assert.ok(Math.max(...werte) / Math.min(...werte) < 1.8, `schwankt zwischen ${(Math.min(...werte) / mitte).toFixed(2)} und ${(Math.max(...werte) / mitte).toFixed(2)}`);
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

// ---- Der Lauf: wo ist welches Tier zu welcher Zeit? ----
// [Zimmergrösse, Sekunden Rennen, Sekunden Pause danach], vom kleinsten Raum am Anfang bis zum grössten mit dem schnellsten Personal
const BAHNEN = [[0, 21.6, 14.4], [0, 6.35, 4.2], [2, 12, 8], [4, 21.6, 14.4], [4, 6.35, 4.2]];
const plaene = (viele, rng) => BAHNEN.flatMap(([groesse, sekunden, pause]) => Array.from({ length: viele }, () => { const folge = zieleinlauf(sechs, rng), bahnen = zieleinlauf(sechs, rng), bahn = bahnmass(groesse); return { folge, bahnen, sekunden, pause, bahn, breit: bahn.breit, plan: rennplan({ ...bahn, folge, saat: rng(), sekunden, pause, bahnen }) }; }));

test('Lauf: Im Ziel gilt genau die ausgeloste Reihenfolge, und vor dem nächsten Start stehen alle wieder an der Linie', () => {
  for (const { folge, sekunden, pause, plan } of plaene(40, zufall(31))) {
    const imZiel = sechs.map((t) => plan.zielzeit(t)), reihe = [...sechs].sort((a, b) => imZiel[a] - imZiel[b]);
    assert.deepEqual(reihe, folge);
    nah(imZiel[folge[0]] / sekunden, RENNEN.sieg, 1e-9, 'Sieger');
    assert.ok(imZiel[folge[5]] <= sekunden * RENNEN.letzter + 1e-9, 'der Letzte ist rechtzeitig da');
    for (const t of sechs) {
      const vorher = plan.lage(imZiel[t] - 0.02)[t].p, nachher = plan.lage(imZiel[t] + 0.02)[t].p;
      assert.ok(vorher < plan.ziel && nachher > plan.ziel, 'dann läuft er wirklich über die Linie');
    }
    assert.ok(plan.lage(0).every((l) => l.p === 0), 'Start');
    for (const l of plan.lage(sekunden + pause)) { nah(l.p, plan.ziel + plan.auslauf, 0.03, 'steht wieder an der Linie'); nah(l.tempo, 0, 0.05, 'steht still'); }
  }
});

test('Lauf: Niemand läuft rückwärts, springt zur Seite oder durch einen anderen hindurch', () => {
  let engste = 9, schnellste = 0;
  for (const { sekunden, pause, breit, plan } of plaene(40, zufall(57))) {
    const { lang, breit: dick } = plan.koerper;
    let alt = plan.lage(0);
    for (let t = 1 / 30; t < sekunden + pause; t += 1 / 30) {
      const jetzt = plan.lage(t);
      jetzt.forEach((l, i) => {
        assert.ok(l.p >= alt[i].p - 1e-9, 'rückwärts');
        assert.ok(Math.abs(l.quer) <= (breit - dick) / 2 + 1e-6, 'über das Geländer');
        schnellste = Math.max(schnellste, Math.abs(l.quer - alt[i].quer) * 30 / plan.mass);
        for (let k = 0; k < i; k++) if (Math.abs(l.p - jetzt[k].p) < lang * 0.94) engste = Math.min(engste, Math.abs(l.quer - jetzt[k].quer) / dick);
      });
      alt = jetzt;
    }
  }
  assert.ok(engste > 0.9, `zwei Tiere kommen sich auf ${engste.toFixed(2)} Körperbreiten nahe`);
  assert.ok(schnellste < 2.4, `seitwärts mit ${schnellste.toFixed(1)} m/s, auf volle Grösse gerechnet`);
});

test('Bahn: eine Runde passt in jeden Raum, hört dort auf, wo sie anfängt, und die Tiere darauf laufen nicht durcheinander', () => {
  const abstand = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  for (const groesse of [0, 1, 2, 3, 4]) {
    const { ort, laenge, breit, breite, tiefe, auslauf, vorne, g, zielX } = bahnmass(groesse);
    for (const quer of [-breit / 2, 0, breit / 2]) {
      nah(abstand(ort(0, quer), ort(laenge, quer)), 0, 1e-6, 'zu'); nah(ort(0, quer)[0], zielX, 1e-9, 'Ziel'); nah(ort(auslauf, quer)[0], zielX + auslauf, 1e-9, 'Start');
      for (let p = 0; p < laenge; p += 0.25) {
        const [x, z] = ort(p, quer);
        assert.ok(Math.abs(x) <= breite / 2 - 0.8 + 1e-6 && z >= -tiefe / 2 + 0.75 - 1e-6 && z <= vorne + 1e-6, `Grösse ${groesse}: ${x}, ${z}`);
        nah(abstand(ort(p, quer), ort(p, quer, 0.05)), 0.05, 1e-3, 'vor zählt in echten Metern');
      }
    }
    assert.ok(vorne < tiefe / 2 - 3.9 && auslauf > 2 && zielX > -g && zielX + auslauf < g, 'davor passen die Tribünen, und Ziel und Start liegen auf der Geraden');
  }
  // Rumpf mit Reiter als Rechteck, 1.35 auf 0.5 m bei voller Grösse: So tief stecken zwei höchstens ineinander
  const tief = (A, B) => Math.min(...[A, B].flatMap(({ dreh }) => [[Math.sin(dreh), Math.cos(dreh)], [Math.cos(dreh), -Math.sin(dreh)]]).map((n) => { const [a, b] = [A, B].map(({ ecken }) => ecken.map(([x, z]) => x * n[0] + z * n[1])); return Math.min(Math.max(...a) - Math.min(...b), Math.max(...b) - Math.min(...a)); }));
  let schlimmste = 0;
  for (const { sekunden, pause, bahn, plan } of plaene(14, zufall(91))) for (let t = 0; t < sekunden + pause; t += 0.1) {
    const tiere = plan.lage(t).map(({ p, quer }) => { const h = 0.5 * plan.mass, [v, n] = [h, -h].map((x) => bahn.ort(p + plan.auslauf, quer, x)), dreh = Math.atan2(v[0] - n[0], v[1] - n[1]), m = [(v[0] + n[0]) / 2, (v[1] + n[1]) / 2]; return { m, dreh, nase: bahn.ort(p + plan.auslauf, quer, 1.52 * plan.mass), ecken: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([l, b]) => [m[0] + (Math.sin(dreh) * l * 0.675 + Math.cos(dreh) * b * 0.25) * plan.mass, m[1] + (Math.cos(dreh) * l * 0.675 - Math.sin(dreh) * b * 0.25) * plan.mass]) }; });
    tiere.forEach((a, i) => tiere.forEach((b, k) => {
      if (k < i && abstand(a.m, b.m) < 1.5) schlimmste = Math.max(schlimmste, tief(a, b) / plan.mass);
      const x = a.nase[0] - b.m[0], z = a.nase[1] - b.m[1], laengs = Math.abs(x * Math.sin(b.dreh) + z * Math.cos(b.dreh)), quer = Math.abs(x * Math.cos(b.dreh) - z * Math.sin(b.dreh));
      assert.ok(i === k || laengs > 0.675 * plan.mass || quer > 0.25 * plan.mass, `eine Nase steckt im Tier davor, ${t.toFixed(1)} s nach dem Start`);
    }));
  }
  assert.ok(schlimmste < 0.05, `zwei stecken ${schlimmste.toFixed(2)} m ineinander`);
});

test('Lauf: gleiche Saat gleiches Rennen, und wer zur Halbzeit führt, gewinnt nicht immer', () => {
  const rng = zufall(12), eins = { folge: [3, 1, 0, 5, 4, 2], bahnen: sechs, sekunden: 12, pause: 8, laenge: 28, auslauf: 4, breit: 2.8 }, bild = (saat) => JSON.stringify(rennplan({ ...eins, saat }).lage(5.3));
  assert.equal(bild(0.4), bild(0.4));
  assert.notEqual(bild(0.4), bild(0.7));
  let vorne = 0; const alle = plaene(60, rng);
  for (const { folge, sekunden, plan } of alle) { const l = plan.lage(sekunden * 0.42); if (l[folge[0]].p === Math.max(...l.map((x) => x.p))) vorne++; }
  assert.ok(vorne / alle.length > 0.2 && vorne / alle.length < 0.8, `in ${(vorne / alle.length * 100).toFixed(0)} % gewinnt, wer zur Halbzeit führt`);
  assert.ok(alle.every(({ plan }) => plan.runden >= 1 && plan.runden <= RENNEN.runden && [...plan.bahnenDanach].sort().join() === '0,1,2,3,4,5'));
});

test('Selbst wetten: Der Einsatz gilt dem nächsten Rennen, der Klick gibt den Start frei, und das Ergebnis geht auch im Hintergrund nicht verloren', () => {
  let gewonnen = 0, verloren = 0;
  for (let saat = 1; saat < 60; saat++) {
    const s = haus(), rng = zufall(saat), tipp = saat % 6;
    s.kasse = 1e20; s.aktuell = RENN;
    sp.schritt(s, 0.1, rng);
    const { form, nr } = s.zimmer[RENN].rennen, e = sp.einsetzen(s, RENN, 5);
    assert.ok(e.betrag > 0);
    assert.equal(sp.mitwetten(s, RENN, tipp), true);
    let folge = null;
    for (let k = 0; k < 900; k++) for (const x of sp.schritt(s, 0.1, rng)) if (x.art === 'rennen' && x.was === 'ziel') folge ??= x.folge; // mehrere Rennen lang schaut niemand hin
    assert.ok(s.zimmer[RENN].rennen.nr > nr + 1);
    const { ergebnis } = s.offen;
    assert.equal(ergebnis.faktor > 0, folge[0] === tipp);
    if (ergebnis.faktor) nah(ergebnis.faktor, rennQuote(e.vorteil, RENNEN.chancen[form[tipp]]), 1e-12, 'Quote');
    ergebnis.faktor ? gewonnen++ : verloren++;
    const vorher = s.kasse, gewinn = sp.abrechnen(s, ergebnis.faktor);
    nah((s.kasse - vorher) / e.betrag, ergebnis.faktor + e.vorteil, 1e-6, 'Gewinn und Anteil des Hauses kommen in die Kasse');
    assert.deepEqual(s.offen, { betrag: 0, zimmer: 0, vorteil: 0 });
    assert.ok(gewinn >= 0);
  }
  assert.ok(gewonnen > 3 && verloren > 30, `${gewonnen} gewonnen, ${verloren} verloren`);
  const s = haus(), rng = zufall(2);
  while (!s.zimmer[RENN].rennen?.folge) sp.schritt(s, 0.1, rng);
  assert.equal(sp.mitwetten(s, RENN, 1), false, 'auf ein laufendes Rennen wettet niemand mehr');
});
