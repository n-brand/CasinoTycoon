// Das Zimmer mit der Rennbahn, ohne Browser: Kommt jeder an seinen Platz, zeigt das Bild genau das Rennen aus dem Spielstand, und bleibt nichts auf der Grafikkarte liegen?
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, bewegung, laufen } from './buehne.js'; // zuerst: ersetzt Three.js und das DOM
import { ZIMMER, RENNEN, GENERATIONEN } from '../js/balance.js';
import { bahnmass } from '../js/rennen.js';
import { rennQuote } from '../js/spiele.js';
import { faktorText } from '../js/zahlen.js';
import * as sp from '../js/spiel.js';
const { halleBauen, grundriss } = await import('../js/halle.js');
const { rennbahnBauen, tribueneHolen, podesthoehe, TRIBUENE } = await import('../js/teile/rennbahn.js');
const { umgebungLesen } = await import('../js/teile/gehen.js');

const RENN = sp.nummer('rennen'), halle = halleBauen(behaelter), sechs = [0, 1, 2, 3, 4, 5], weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function haus(aendern) { // im Rennzimmer, sauber, ohne Diamant-VIP
  const s = sp.neuerSpielstand();
  s.kasse = 1e200; s.raten = 3; s.rivale.besiegt = true;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  for (const z of s.zimmer) z.dreck = 0;
  s.aktuell = RENN; s.dia.kommt = Infinity;
  aendern?.(s.zimmer[RENN], s);
  return s;
}
const wuerfel = (saat) => () => (saat = (saat * 16807) % 2147483647) / 2147483647;
function spielen(s, sekunden, { rng = wuerfel(7), je, ereignis } = {}) { let k = 0; laufen(sekunden, { je: (t) => { je?.(t); if (++k % 3 === 0) { for (const e of sp.schritt(s, 0.1, rng)) { halle.ereignis(e); ereignis?.(e); } halle.zeichnen(s); } } }); } // je sieht genau das, was eben gezeichnet wurde
const tiere = () => { const l = []; B.szene.traverse((o) => { if (o.name === 'tier') l.push(o.parent); }); return l; };
const ort = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[12], e[14], e[13]]; };
const tafel = () => { let t; B.szene.traverse((o) => { if (o.isMesh && o.material.map?.image.width === 1320) t = o.material.map.image.texte; }); return t; };
const leute = () => { const l = []; B.szene.children.forEach((o) => { if (o.userData.mensch && o.visible) l.push(o); }); return l; };

test('Plätze: Vor jeder Tribüne, auf dem Podest und auf dem Weg dorthin steht nichts, und niemand steht auf der Bahn', () => {
  for (const groesse of sechs.slice(0, 5)) {
    const plan = grundriss(RENN, { groesse, einheiten: groesse + 1 }, 0), { breite: W, tiefe: D, bahn, stellplaetze } = plan;
    assert.equal(stellplaetze.length, groesse + 1);
    assert.ok(Math.abs(stellplaetze[0][0]) < 1.6, 'die erste steht vor dem Ziel');
    for (let generation = 0; generation < 6; generation++) {
      const g = rennbahnBauen(bahn); g.anziehen(g.holen({ generation, trabanten: 0 })); g.g.userData.felder = bahn.felder();
      const { moebel } = umgebungLesen(g.g), frei = (was, x, z, platz) => { const nah = moebel.reduce((n, [a, b]) => Math.min(n, Math.hypot(a - x, b - z)), 9); assert.ok(nah >= platz, `Grösse ${groesse}, Ausführung ${generation}: ${was} bei ${x.toFixed(2)}, ${z.toFixed(2)} hat nur ${nah.toFixed(2)} m Platz`); };
      for (const [x, z] of stellplaetze) {
        assert.ok(x - TRIBUENE.breit / 2 > -W / 2 + 2.8 && x + TRIBUENE.breit / 2 < W / 2 - 1.4, 'links Platz für Getränke, rechts für die Tür');
        for (const [sx, sz] of TRIBUENE.sitze) frei('Gast', x + sx, z + sz, 0.4);
        for (const sz of [1.26, 3.1]) frei('Gang', x + TRIBUENE.gang, z + sz, 0.5);
      }
      frei('Tür', W / 2 - 0.4, D / 2 - 2.4, 0.6); frei('Personal hinten', -W / 2 + 0.8, -D / 2 + 0.95, 0.5); frei('Putzwagen', plan.putzwagen[0], plan.putzwagen[1], 0.6);
      g.wegraeumen();
    }
  }
  const alle = TRIBUENE.sitze.flatMap(([x, z]) => [-3, 0, 3].map((dx) => [x + dx, z]));
  alle.forEach((a, i) => alle.slice(0, i).forEach((b) => assert.ok(weit(a, b) > 0.7, 'zwei Plätze liegen zu nah beieinander')));
  assert.ok(podesthoehe(0.15, 1.9) === TRIBUENE.hoch && podesthoehe(0, 0.62) === 0 && podesthoehe(0.15, 3.1) === 0 && podesthoehe(TRIBUENE.gang, 1.6) === 0, 'nur die hintere Reihe steht höher');
});

test('Gäste: kommen zur Tür herein, gehen um die Bahn herum an ihren Platz und schauen dem Rennen zu, die hintere Reihe eine Stufe höher', () => {
  const s = haus((z) => { Object.assign(z, { groesse: 2, einheiten: 3 }); z.stufen.werbung = 12; }), z = s.zimmer[RENN], { bahn, stellplaetze } = grundriss(RENN, z, 0);
  halle.zeichnen(s);
  let naechste = 9, da = 0, oben = 0, gedreht = new Set();
  spielen(s, 45, { je: (t) => {
    const l = leute().map((o) => [o, ort(o)]);
    da = Math.max(da, l.length);
    l.forEach(([o, a], i) => {
      const [x, zz, y] = a;
      assert.ok(Math.hypot(Math.max(0, Math.abs(x) - bahn.g), zz - bahn.z0) > bahn.b + 0.1, `jemand steht bei ${t.toFixed(1)} s auf der Bahn: ${x.toFixed(2)}, ${zz.toFixed(2)}`);
      assert.ok(zz > bahn.z0 || Math.abs(x) > bahn.g, `jemand läuft bei ${t.toFixed(1)} s hinten herum`);
      const soll = Math.max(...stellplaetze.map(([tx, tz]) => podesthoehe(x - tx, zz - tz)));
      if (Math.abs(y - soll) > 0.02) assert.fail(`steht auf ${y.toFixed(2)} statt ${soll.toFixed(2)} m`);
      if (y > 0.29) { oben++; gedreht.add(Math.round(o.rotation.y * 10)); }
      l.slice(0, i).forEach(([, b]) => { naechste = Math.min(naechste, weit(a, b)); });
    });
  } });
  assert.ok(da >= 14, `${da} Leute gleichzeitig`);
  assert.ok(naechste > 0.45, `zwei kommen sich auf ${naechste.toFixed(2)} m nahe`);
  assert.ok(oben > 500 && gedreht.size > 3, 'oben stehen Leute und drehen sich mit den Tieren mit');
});

test('Rennen: Im Bild gewinnt, wer im Spielstand gewinnt, der Rang stimmt, und dazwischen springt kein Tier', () => {
  const s = haus((z) => { Object.assign(z, { groesse: 1, einheiten: 2 }); z.stufen.personal = 6; }), { zielX, vorne, breit } = bahnmass(1), dauer = sp.rundenDauer(s, RENN), ziele = [];
  halle.zeichnen(s); spielen(s, 1);
  let vorher = null, sprung = 0, imBild = [], rang = null;
  spielen(s, dauer * 3.1, {
    ereignis(e) { if (e.art !== 'rennen') return; if (e.was === 'start') imBild = []; else { ziele.push([e.folge, [...imBild]]); if (rang) assert.deepEqual(sechs.map((i) => rang[i]), sechs.map((i) => e.folge.indexOf(i) + 1)); } },
    je() {
      const jetzt = tiere().map((o) => ({ p: ort(o), dreh: o.rotation.y }));
      assert.equal(jetzt.length, 6);
      rang = halle.rennlage() ?? rang;
      if (vorher) jetzt.forEach(({ p }, i) => { sprung = Math.max(sprung, weit(p, vorher[i].p) * 30); });
      // Wer mit der Nase in der letzten Runde über die Linie kommt: merken, sobald das Rennen weit genug ist
      const stand = s.zimmer[RENN].rennen;
      if (stand?.folge && stand.stand > 0.86 && vorher) jetzt.forEach(({ p: [x, zz], dreh }, i) => { const nase = (k) => { const { p: [a, , ], dreh: w } = k; return a - Math.sin(w) * 1.52 * 0.9 * breit / 3.4; }; if (zz > vorne - breit - 0.2 && nase(vorher[i]) < zielX && nase({ p: [x, zz], dreh }) >= zielX && !imBild.includes(i)) imBild.push(i); });
      vorher = jetzt;
    },
  });
  assert.ok(ziele.length >= 3, 'drei Rennen');
  for (const [folge, gesehen] of ziele) assert.deepEqual(gesehen, folge, 'Reihenfolge an der Ziellinie');
  assert.ok(sprung < 11, `ein Tier springt mit ${sprung.toFixed(1)} m/s`);
});

test('Tafel: zeigt nach dem Ziel kurz den Sieger und sonst immer die Quoten des Rennens, auf das gerade gewettet wird', () => {
  const s = haus(), z = s.zimmer[RENN], quote = (h, form, i) => faktorText(rennQuote(h, RENNEN.chancen[form[i]]));
  halle.zeichnen(s); spielen(s, 0.5);
  const lesen = (i) => tafel()[tafel().length - 12 + (i - 2) * 3]; // Quote von Tier 2 bis 5, die Bühne merkt sich nur die letzten zwölf Texte
  assert.deepEqual(tafel().slice(-2), ['ZIEL', 'START']);
  assert.deepEqual([2, 3, 4, 5].map(lesen), [2, 3, 4, 5].map((i) => quote(0.08, z.rennen.form, i)));
  sp.setzeHausvorteil(s, RENN, 0.02); spielen(s, 0.2);
  assert.equal(lesen(5), quote(0.02, z.rennen.form, 5), 'folgt dem Regler bis zum Start');
  while (!z.rennen.folge) spielen(s, 0.1);
  sp.setzeHausvorteil(s, RENN, 0.15); spielen(s, 0.3);
  assert.equal(lesen(5), quote(0.02, z.rennen.form, 5), 'im Rennen gilt die Quote vom Start');
  const { folge, form } = z.rennen;
  let sieger = 0;
  while (z.rennen.nr === 0) { spielen(s, 0.1); if (tafel().includes('SIEGER')) sieger++; }
  assert.ok(folge[0] < 3 || sieger > 10, 'der Sieger steht da, sobald er im Ziel ist');
  spielen(s, sp.rundenDauer(s, RENN) * RENNEN.pause * 0.4);
  assert.ok(!tafel().includes('SIEGER'));
  assert.equal(lesen(5), quote(0.15, z.rennen.form, 5), 'dann gilt schon das nächste');
  assert.notEqual(form, z.rennen.form);
});

test('Start freigeben: Auch wenn die Tiere noch auslaufen, springt keines, sie holen nur zügig auf', () => {
  const s = haus(), z = s.zimmer[RENN];
  halle.zeichnen(s); while (z.rennen?.nr !== 1) spielen(s, 0.1);
  let vorher = null, sprung = 0;
  const je = () => { const jetzt = tiere().map(ort); if (vorher) jetzt.forEach((p, i) => { sprung = Math.max(sprung, weit(p, vorher[i]) * 30); }); vorher = jetzt; };
  spielen(s, 0.4, { je });
  assert.equal(sp.rennenStarten(s, RENN), true);
  spielen(s, 3, { je });
  assert.ok(z.rennen.folge && halle.rennlage());
  assert.ok(sprung < 16, `springt mit ${sprung.toFixed(1)} m/s`);
});

test('Ausbauen: An jeder Schwelle kommen neue Tiere, Bahn und Tribünen, das Rennen läuft dabei weiter', () => {
  const s = haus((z) => Object.assign(z, { groesse: 1, einheiten: 2 })), z = s.zimmer[RENN], formen = new Set(), effekt = () => B.szene.children.some((o) => o.visible && o.children.some((c) => c.isInstancedMesh && c.count === 30));
  halle.zeichnen(s); spielen(s, 1);
  const boden = () => umgebungLesen(B.szene).moebel.length;
  const vorher = boden();
  GENERATIONEN.rennen.ab.forEach((stufe, n) => {
    z.stufen.einsatz = stufe;
    let licht = false; spielen(s, 1.8, { je: () => { licht ||= effekt(); assert.equal(tiere().length, 6); } });
    assert.equal(licht, n > 0, `Ausführung ${n}`);
    let form; tiere()[0].traverse((o) => { form ??= o.isMesh ? o.geometry : undefined; });
    formen.add(form);
    assert.equal(boden(), vorher, 'im Weg steht in jeder Ausführung dasselbe');
  });
  assert.equal(formen.size, 6);
  assert.ok(sechs.every((n) => { const n3 = []; tribueneHolen({ generation: n }).g.traverse((o) => { if (o.isMesh) n3.push(o); }); return n3.length <= 2; }), 'eine Tribüne sind höchstens zwei Netze');
});

test('Speicher: Grössen, Ausführungen und Rennen lassen nichts auf der Grafikkarte liegen', () => {
  const runde = () => { for (const groesse of sechs.slice(0, 5)) { const s = haus((z) => { Object.assign(z, { groesse, einheiten: groesse + 1 }); z.stufen.einsatz = [0, 10, 25, 50, 75][groesse]; }); halle.zeichnen(s); spielen(s, 0.4); s.zimmer[RENN].stufen.einsatz = 100 + 25 * groesse; spielen(s, 1.7); s.aktuell = 1; halle.zeichnen(s); laufen(0.1); } return [B.formen.size, B.bilder.size]; };
  runde(); runde();
  const vorher = runde(), nachher = runde();
  assert.ok(nachher[0] <= vorher[0] && nachher[1] <= vorher[1], `Formen ${vorher[0]} -> ${nachher[0]}, Bilder ${vorher[1]} -> ${nachher[1]}`);
});

test('Weniger Bewegung: Die Tiere stehen an der Startlinie, gerechnet wird trotzdem', () => {
  bewegung.matches = true;
  try {
    const s = haus(), { auslauf, zielX } = bahnmass(0);
    halle.zeichnen(s); spielen(s, 20);
    const vorher = tiere().map(ort);
    spielen(s, 6);
    tiere().map(ort).forEach((p, i) => { assert.ok(weit(p, vorher[i]) < 1e-6); assert.ok(p[0] < zielX + auslauf && p[0] > zielX, 'hinter der Startlinie'); });
  } finally { bewegung.matches = false; }
});

test('Kamera: Beim Selbstspielen bleibt das eigene Tier neben dem Fenster im Bild, vom Start bis ins Ziel, in jeder Grösse und Fensterbreite', () => {
  const { schleife } = B, { clientWidth, clientHeight } = behaelter;
  try {
    for (const [breit, hoch, frei] of [[1920, 960, [0, 150, 640, 880]], [1366, 730, [0, 150, 372, 650]], [1024, 730, [0, 150, 276, 650]], [375, 812, [0, 0, 375, 312]]]) for (const groesse of [0, 4]) { // frei: links, oben, rechts, unten neben dem Fenster
      const [links, oben, rechts, unten] = frei;
      Object.assign(behaelter, { clientWidth: breit, clientHeight: hoch });
      const h = halleBauen(behaelter), s = haus((z) => { Object.assign(z, { groesse, einheiten: 1 }); z.stufen.personal = 6; }), rng = wuerfel(3);
      h.zeichnen(s); h.nahansicht(frei); h.rennwahl({ tier: 3, laeuft: true }); laufen(1.2);
      let k = 0, kleinste = 9, groesste = 0;
      laufen(sp.rundenDauer(s, RENN), { je: () => {
        const mitte = ort(tiere()[3]), bild = [0, 1.2].map((y) => { const p = B.kamera.position.clone().set(mitte[0], y, mitte[1]).project(B.kamera); return [(p.x + 1) / 2 * breit, (1 - p.y) / 2 * hoch]; }), [[x, fuss], [, ruecken]] = bild;
        assert.ok(x > links + 5 && x < rechts - 5 && ruecken > oben && fuss < unten, `${breit} × ${hoch}, Grösse ${groesse}: bei ${Math.round(x)}, ${Math.round(ruecken)} bis ${Math.round(fuss)}`);
        kleinste = Math.min(kleinste, (fuss - ruecken) / hoch); groesste = Math.max(groesste, (fuss - ruecken) / hoch);
        if (++k % 3 === 0) { sp.schritt(s, 0.1, rng); h.zeichnen(s); }
      } });
      assert.ok(kleinste > 0.03 && groesste < 0.3, `gut zu erkennen: ${kleinste.toFixed(2)} bis ${groesste.toFixed(2)} der Bildhöhe`);
    }
  } finally { Object.assign(behaelter, { clientWidth, clientHeight }); B.schleife = schleife; }
});
