// Selbst putzen in der Halle: Knöpfe über dem Dreck, und ein Klick wischt genau dort. Ohne Browser, siehe buehne.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { ZIMMER, START_ZIMMER, DRECK } from '../js/balance.js';
const { Vector3 } = await import('../lib/three.module.min.js');
const { halleBauen } = await import('../js/halle.js');

const halle = halleBauen(behaelter), ebene = behaelter.children.find((e) => e.className === 'schilder'), KLICKS = Math.round(DRECK.hoechstens / DRECK.jeKlick);
const knoepfe = () => ebene.children.filter((e) => e.className === 'putzknopf' && !e.hidden);
const zeigen = (s, dunkel) => { halle.zeichnen(s, dunkel); laufen(1 / 30); };
function haus(nr = 0, dreck = DRECK.hoechstens) { // alle Zimmer offen, nur dieses ist dreckig, niemand spielt
  const s = sp.neuerSpielstand();
  s.kasse = 1e200;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  s.zimmer.forEach((z, i) => { z.dreck = i === nr ? dreck : 0; });
  s.aktuell = nr;
  halle.beiPutzen = () => { sp.selbstPutzen(s, s.aktuell); halle.zeichnen(s); };
  zeigen(s);
  laufen(0.4); // die Flecken holen den neuen Spielstand ein
  halle.zeichnen(s);
  return s;
}
// Mitten aller Flecken am Boden, die man gerade sieht
function flecken() {
  const orte = [];
  B.szene.traverseVisible((o) => {
    if (!o.isMesh || !o.material.transparent || !o.geometry.index || !Number.isFinite(o.geometry.drawRange.count) || o.isInstancedMesh) return;
    const { index, drawRange, attributes: { position: p } } = o.geometry;
    for (let i = 0; i < drawRange.count; i += 6) { let x = 0, z = 0; for (let k = 0; k < 6; k++) { x += p.getX(index.getX(i + k)) / 6; z += p.getZ(index.getX(i + k)) / 6; } orte.push([x, z]); }
  });
  return orte;
}
// Alles, was gerade vom Dreck am Boden zu sehen ist, auch Müllsäcke: je Dreieck eine Ecke
function dreckecken() {
  const orte = [];
  B.szene.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.index || !Number.isFinite(o.geometry.drawRange.count)) return; const { index, drawRange, attributes: { position: p } } = o.geometry; for (let i = 0; i < drawRange.count; i += 3) orte.push([p.getX(index.getX(i)), p.getZ(index.getX(i))]); });
  return orte;
}
const lage = (el) => el.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/).slice(1).map(Number);
const imBild = ([x, z]) => { const p = new Vector3(x, 0, z).project(B.kamera); return [(p.x + 1) / 2 * behaelter.clientWidth, (1 - p.y) / 2 * behaelter.clientHeight]; };

test('Knöpfe: höchstens vier in jedem dreckigen Zimmer, jeder über einem Fleck, keine zwei am selben Ort', () => {
  for (const nr of ZIMMER.keys()) {
    haus(nr);
    const orte = knoepfe().map(lage), da = dreckecken().map(imBild);
    assert.ok(orte.length >= 3 && orte.length <= 4, `${ZIMMER[nr].id}: ${orte.length} Knöpfe`);
    for (const [i, [x, y]] of orte.entries()) {
      assert.ok(da.some(([a, b]) => Math.hypot(a - x, b - y) < 45), `${ZIMMER[nr].id}: Knopf ${i} schwebt nicht über Dreck`);
      assert.ok(orte.every(([a, b], k) => k === i || Math.hypot(a - x, b - y) > 60), `${ZIMMER[nr].id}: zu nah beieinander`);
    }
  }
});

test('Keine Knöpfe: im sauberen Zimmer, mit Putzkraft, hinter einem Fenster und nach dem Zimmerwechsel', () => {
  let s = haus(0, 0.9);
  assert.equal(knoepfe().length, 0, 'noch sauber');
  s.zimmer[0].dreck = 1; zeigen(s);
  assert.ok(knoepfe().length > 0, 'ab „Dreckig“');
  zeigen(s, true); assert.equal(knoepfe().length, 0, 'dunkel'); zeigen(s); assert.ok(knoepfe().length > 0);
  sp.putzkraftSetzen(s, 0, true); zeigen(s); assert.equal(knoepfe().length, 0, 'mit Putzkraft');
  sp.putzkraftSetzen(s, 0, false); s.zimmer[0].dreck = 2; zeigen(s); assert.ok(knoepfe().length > 0, 'entlassen');
  s.aktuell = 1; zeigen(s); assert.equal(ebene.children.length, 0, 'im sauberen Zimmer daneben ist nichts übrig');
});

test('Ein Klick wischt die nächsten Flecken rund um den Knopf weg, alle anderen bleiben', () => {
  const s = haus(), vorher = flecken(), [knopf] = knoepfe(), [x, y] = lage(knopf);
  knopf.click();
  const nachher = flecken(), weg = vorher.filter(([a, b]) => !nachher.some(([c, d]) => Math.hypot(a - c, b - d) < 1e-6));
  assert.equal(vorher.length - nachher.length, weg.length, 'nichts kommt dafür woanders dazu');
  assert.ok(weg.length >= 2 && weg.length <= 6, `${weg.length} Flecken`);
  const nah = (o) => { const [a, b] = imBild(o); return Math.hypot(a - x, b - y); };
  assert.ok(nah(weg[0]) < 45 || weg.some((o) => nah(o) < 45), 'auch der unter dem Knopf');
  assert.ok(Math.abs(s.zimmer[0].dreck - (DRECK.hoechstens - DRECK.jeKlick)) < 1e-9);
  laufen(1); halle.zeichnen(s); laufen(0.5);
  assert.equal(flecken().length, nachher.length, 'sie kommen nicht gleich wieder');
  assert.ok(knoepfe().length >= 3, 'anderswo kommt der nächste Knopf');
  assert.ok(!knoepfe().includes(knopf));
});

test('Zehn Klicks machen jedes Zimmer blitzblank, ob klein oder gross, und solange Dreck da ist, gibt es einen Knopf', () => {
  assert.equal(KLICKS, 10);
  for (const [nr, { id, plaetze }] of ZIMMER.entries()) for (const gross of [false, true]) {
    const s = haus(nr);
    if (gross) { if (plaetze.length > 1) s.zimmer[nr].groesse = plaetze.length - 1; s.zimmer[nr].einheiten = plaetze.at(-1); zeigen(s); }
    for (let k = 1; k <= KLICKS; k++) {
      assert.ok(knoepfe().length > 0, `${id}: nach ${k - 1} Klicks kein Knopf mehr`);
      const vorher = flecken().length;
      knoepfe()[0].click(); zeigen(s);
      assert.ok(flecken().length < vorher, `${id}: Klick ${k} ändert nichts`);
    }
    assert.deepEqual([s.zimmer[nr].dreck, flecken().length, knoepfe().length], [0, 0, 0], id);
  }
});

test('Angefangen heisst: Die Knöpfe bleiben, bis alles weg ist, und kommen erst wieder, wenn es dreckig wird', () => {
  const s = haus(0, 1);
  knoepfe()[0].click(); zeigen(s);
  assert.equal(sp.dreckstufe(s, 0), 0);
  assert.ok(knoepfe().length > 0, 'der Rest lässt sich auch noch wegmachen');
  while (knoepfe().length) { knoepfe()[0].click(); zeigen(s); }
  assert.equal(s.zimmer[0].dreck, 0);
  s.zimmer[0].dreck = 0.6; zeigen(s); assert.equal(knoepfe().length, 0);
  s.zimmer[0].dreck = 1.1; zeigen(s); assert.ok(knoepfe().length > 0);
});

test('Blitzblank bleibt es danach mindestens eine halbe Minute, erst dann liegt wieder etwas da', () => {
  for (const nr of ZIMMER.keys()) {
    const s = haus(nr);
    while (knoepfe().length) { knoepfe()[0].click(); zeigen(s); }
    for (const [sekunden, da] of [[1, false], [30, false], [120, true]]) { s.zimmer[nr].dreck = 0; sp.putzen(s, sekunden); zeigen(s); laufen(0.5); assert.equal(dreckecken().length > 0, da, `${ZIMMER[nr].id} nach ${sekunden} Sekunden`); }
  }
});

test('Handy: Der Raum ragt aus dem Bild, aber jeder Knopf ist zu sehen und frei, und zehn Klicks reichen auch dort', () => {
  const andere = B.schleife, schmal = Object.assign(document.createElement('div'), { clientWidth: 375, clientHeight: 812 }), klein = halleBauen(schmal), anzeigen = 240; // so weit reichen oben die Anzeigen
  document.elementFromPoint = (x, y) => (y < anzeigen ? document.createElement('div') : schmal);
  try {
    for (const nr of ZIMMER.keys()) {
      const s = haus(nr), zeichnen = () => { klein.zeichnen(s); laufen(0.2); klein.zeichnen(s); laufen(1 / 30); }, knopf = () => schmal.children.find((e) => e.className === 'schilder').children.filter((e) => e.className === 'putzknopf');
      klein.beiPutzen = () => { sp.selbstPutzen(s, nr); klein.zeichnen(s); };
      zeichnen();
      let k = 0;
      for (; knopf().length && k < 20; k++) {
        for (const [x, y] of knopf().map(lage)) assert.ok(x >= 23 && x <= 352 && (y - 27 >= anzeigen || knopf().length === 1) && y < 812, `${ZIMMER[nr].id}, Klick ${k + 1}: Knopf bei ${x}, ${y}`);
        knopf()[0].click(); zeichnen();
      }
      assert.deepEqual([k, s.zimmer[nr].dreck], [KLICKS, 0], ZIMMER[nr].id);
    }
  } finally { delete document.elementFromPoint; B.schleife = andere; }
});

test('Handy: Vor dem Eingang liegt kein Knopf unter dem Hinweis eines Geldeintreibers oder unter einem Pfeil', () => {
  const andere = B.schleife, echt = document.createElement, B0 = 390, H0 = 844, [breit, hoch] = [116, 41];
  document.createElement = (n) => Object.assign(echt(n), { offsetWidth: breit, offsetHeight: hoch }); // so gross sind die Hinweise
  const schmal = Object.assign(echt('div'), { clientWidth: B0, clientHeight: H0 }), pfeil = echt('div'), klein = halleBauen(schmal), schildebene = schmal.children.find((e) => e.className === 'schilder');
  const imPfeil = (x, y) => (x < 48 || x > B0 - 48) && y > 393 && y < 451; // links und rechts wechseln Pfeile den Raum
  document.elementFromPoint = (x, y) => (y < 170 || y > 670 || imPfeil(x, y) ? pfeil : schmal);
  try {
    const nr = ZIMMER.findIndex((z) => z.id === 'eingang');
    let gesehen = 0;
    for (const groesse of [1, 3, 6]) for (const raten of [0, 1, 2]) {
      const s = haus(nr), alle = (klasse) => schildebene.children.filter((e) => e.className.startsWith(klasse) && !e.hidden).map(lage);
      s.raten = raten; s.zimmer[nr].einheiten = groesse;
      for (const weg of [0, nr]) { s.aktuell = weg; klein.zeichnen(s); laufen(0.3); } // frisch hingegangen
      klein.zeichnen(s); laufen(1 / 30);
      const schilder = alle('schildchen'), knoepfe = alle('putzknopf');
      assert.equal(schilder.length, 3 - raten);
      assert.ok(knoepfe.length >= 2, `${knoepfe.length} Knöpfe`);
      for (const [x, y] of knoepfe) {
        for (const [a, b] of schilder) assert.ok(x + 21 < a - breit / 2 || x - 21 > a + breit / 2 || y < b - hoch || y - 54 > b, `Knopf bei ${x}, ${y} unter dem Hinweis bei ${a}, ${b}`);
        for (const dx of [-20, 0, 20]) assert.ok(!imPfeil(x + dx, y - 27), `Knopf bei ${x}, ${y} unter einem Pfeil`);
        gesehen++;
      }
    }
    assert.ok(gesehen > 20);
  } finally { delete document.elementFromPoint; document.createElement = echt; B.schleife = andere; }
});

test('Am Anfang des Spiels lässt sich jedes offene Zimmer selbst putzen', () => {
  const s = sp.neuerSpielstand();
  halle.beiPutzen = () => { sp.selbstPutzen(s, s.aktuell); halle.zeichnen(s); };
  for (let i = 0; i < START_ZIMMER; i++) { s.aktuell = i; zeigen(s); assert.ok(knoepfe().length >= 3, ZIMMER[i].id); }
});
