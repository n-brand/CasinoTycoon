// Jedes Zimmer in jeder Grösse: Boden, Wände und Schmuck dürfen niemandem im Weg stehen und bleiben im Rahmen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from './buehne.js'; // zuerst: ersetzt Three.js und das DOM
import { ZIMMER, STILE } from '../js/balance.js';
import { schmuck } from '../js/aussehen.js';
const { grundriss } = await import('../js/halle.js');
const { raumBauen } = await import('../js/teile/raum.js');
const { schmuckBauen, RADPLATZ, SCHILDFARBEN } = await import('../js/teile/schmuck.js');
const { reiheBauen } = await import('../js/teile/einrichtung.js');
const { TISCHMASS } = await import('../js/teile/tische.js');
const { TRIBUENE } = await import('../js/teile/rennbahn.js');
const { umgebungLesen } = await import('../js/teile/gehen.js');

assert.ok(B, 'Bühne');
const zimmer = ZIMMER.flatMap((d, nr) => (d.spiel === 'eingang' ? [] : d.plaetze.map((einheiten, groesse) => ({ d, nr, groesse, einheiten, plan: grundriss(nr, { groesse, einheiten }, 0) }))));
const netze = (g) => { const l = []; g.traverse((o) => { if (o.isMesh || o.isPoints) l.push(o); }); return l; }, dreiecke = (g) => netze(g).reduce((n, o) => n + (o.isMesh ? (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 : 0), 0);
const huelleVon = ({ plan }) => raumBauen({ ...plan, hoehe: 4.4, tuerZ: plan.tiefe / 2 - 2.4, platz: [[plan.tiefe * RADPLATZ, 0.95]] });
// Wo sitzt oder steht jeder Gast, und wo kommt er herein?
function plaetze({ d, plan, einheiten }) {
  const tisch = d.spiel === 'bar' ? reiheBauen('bar') : d.spiel === 'rennen' ? TRIBUENE : TISCHMASS[d.spiel];
  return [...plan.stellplaetze.slice(0, einheiten).flatMap(([x, z, dx, dz]) => (tisch ? tisch.sitze.map(([sx, sz]) => [x + sx, z + sz]) : [[x + dx * 1.2, z + dz * 1.2]])), [plan.breite / 2 - 0.4, plan.tiefe / 2 - 2.4], [plan.breite / 2 - 3.2, plan.tiefe / 2 - 2.9]];
}

test('Wände: Säulen, Vorhänge und Rohre ragen höchstens 35 cm in den Raum, vor der Tür ist nichts, und alles bleibt im Budget', () => {
  const stile = new Set();
  for (const z of zimmer) {
    const { plan: { breite: W, tiefe: D, eimer: [ex, ez], stil }, d, groesse } = z, raum = huelleVon(z), name = `${d.id} ${groesse}`;
    stile.add(stil);
    assert.equal(raum.g.name, `Stil ${stil}`);
    assert.ok(netze(raum.g).length <= 13 && dreiecke(raum.g) < 60_000, `${name}: ${netze(raum.g).length} Netze, ${dreiecke(raum.g)} Dreiecke`);
    for (const o of raum.g.children) {
      if (o.name !== 'flaeche') continue;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), zz = p.getZ(i), zurWand = Math.min(x + W / 2, W / 2 - x, zz + D / 2);
        if (y < 0.1 || y > 2.3 || (stil === 0 && Math.hypot(x - ex, zz - ez) < 0.25)) continue;
        if (zurWand > 0.35 && zz < D / 2 - 0.01) assert.fail(`${name}: ${zurWand.toFixed(2)} m vor der Wand bei ${[x, y, zz].map((v) => v.toFixed(2))}`);
        if (Math.abs(zz - (D / 2 - 2.4)) < 0.6 && x > 0 && W / 2 - x > 0.2) assert.fail(`${name}: vor der Tür`);
      }
    }
  }
  assert.equal(stile.size, STILE.length, 'jeder Stil kommt vor');
});

test('Schild: Voll ausgebaut hängt in jedem Raum das Diamantschild, blaue Schrift mit schwarzem Rand, klar zu lesen', () => {
  for (const { d, groesse, plan: { id, stil, breite, tiefe, waschtisch, putzwagen } } of zimmer) {
    const bauen = (n) => schmuckBauen({ da: schmuck(id, { werbung: n, getraenke: n, personal: n }), id, stil, name: d.name.toUpperCase(), breite, tiefe, waschtisch, putzwagen }).g, diamant = (n) => netze(bauen(n)).find((o) => o.userData.maske);
    const letzte = groesse === d.plaetze.length - 1, werbung = 'werbung' in d.stufen;
    if (letzte || werbung) assert.ok(diamant(15)?.userData.maske.image.texte.includes(d.name.toUpperCase()), `${d.id} ${groesse}: sein Name auf dem Diamantschild`);
    if (werbung || !letzte) assert.equal(diamant(14), undefined, `${d.id} ${groesse}: vorher noch nicht`);
  }
  const hell = (f) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(f.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, { stein, schrift, rand } = SCHILDFARBEN; // wie in WCAG
  for (const s of stein) { assert.ok(kontrast(rand, s) > 14, `schwarzer Rand auf ${s}`); assert.ok(kontrast(schrift[1], s) > 4.4 && schrift.every((f) => kontrast(f, s) > 2.6), `blaue Schrift auf ${s}`); }
});

test('Schmuck: Voll ausgebaut bleibt neben jedem Gästeplatz und an der Tür genug Platz', () => {
  for (const z of zimmer) {
    const { plan, d, groesse, einheiten } = z, { breite, tiefe, id, stil, waschtisch, putzwagen } = plan, name = `${d.id} ${groesse}`, tisch = d.spiel === 'rennen' ? TRIBUENE.becher : TISCHMASS[d.spiel]?.becher;
    const becher = plan.stellplaetze.slice(0, einheiten).flatMap(([x, zz, dx, dz]) => (tisch ? tisch.map(([a, y, b]) => [x + a, y, zz + b]) : [[x - dz * 0.675 + dx * 0.62, 0, zz + dx * 0.675 + dz * 0.62]]));
    for (const n of [15, 6]) { // am Schluss und in der Mitte des Ausbaus
      const da = [...schmuck(id, { werbung: n, getraenke: n, personal: n }), 'putzwagen'];
      const { g, orte } = schmuckBauen({ da, id, stil, name: d.name, breite, tiefe, becher: d.art === 'spiel' ? becher : [], theken: d.id === 'bar' ? plan.stellplaetze.slice(0, einheiten) : [], waschtisch, putzwagen }), { moebel } = umgebungLesen(g);
      assert.ok(netze(g).length <= 11 && dreiecke(g) < 40_000, `${name}: ${netze(g).length} Netze, ${Math.round(dreiecke(g))} Dreiecke`);
      for (const [x, zz] of plaetze(z)) {
        const nah = moebel.reduce((n, [a, b]) => Math.min(n, Math.hypot(a - x, b - zz)), 9);
        assert.ok(nah > (tisch || d.id === 'bar' ? 0.2 : 0.34), `${name}: Schmuck steht ${nah.toFixed(2)} m neben dem Platz bei ${x.toFixed(2)}, ${zz.toFixed(2)}`);
      }
      for (const l of Object.values(orte)) for (const [x, y, zz] of l) assert.ok(Math.abs(x) <= breite / 2 + 0.01 && Math.abs(zz) <= tiefe / 2 + 0.01 && y >= 0 && y < 4.4, `${name}: ausserhalb`);
    }
  }
});
