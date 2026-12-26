// Das Haus von aussen in allen sechs Grössen, mit und ohne VIP-Eingang: Nichts darf vor den Türen, auf den Wegen oder dort stehen, wo jemand seinen Platz hat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, bewegung, laufen } from './buehne.js'; // zuerst: ersetzt Three.js und das DOM
import { FASSADEN } from '../js/balance.js';
import * as sp from '../js/spiel.js';
const { grundriss, halleBauen, WACHPLAETZE, BUSCH } = await import('../js/halle.js');
const { fassadeBauen, GEHWEG } = await import('../js/teile/fassade.js');
const { umgebungLesen } = await import('../js/teile/gehen.js');

const EINGANG = sp.nummer('eingang');
const alle = FASSADEN.flatMap((name, i) => [0, 1, 3, 5].map((rang) => ({ n: i + 1, rang, name: `${name}${rang ? `, VIP-Eingang ${rang}` : ''}`, plan: grundriss(EINGANG, { groesse: 0, einheiten: i + 1 }, rang) })));
const netze = (g) => { const l = []; g.traverse((o) => { if (o.isMesh || o.isPoints) l.push(o); }); return l; }, dreiecke = (g) => netze(g).reduce((n, o) => n + (o.isMesh ? (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 : 0), 0);

test('Fassade: Türen, Wege und die Plätze von Gästen und Personal bleiben frei', () => {
  for (const { name, plan } of alle) {
    const { breite: W, tiefe: D, tor, vip } = plan, z0 = -D / 2, { g, wagen } = fassadeBauen(plan), { moebel } = umgebungLesen(g);
    const frei = (was, x, z, weit) => { const nah = moebel.reduce((n, [a, b]) => Math.min(n, Math.hypot(a - x, b - z)), 9); assert.ok(nah >= weit, `${name}: ${was} bei ${x.toFixed(2)}, ${(z - z0).toFixed(2)} hat nur ${nah.toFixed(2)} m Platz`); };
    for (const { x, dz } of tor.rein) { frei('wartender Gast', x, z0 + tor.vorn + dz, 0.4); frei('wer dazukommt', x, z0 + tor.vorn + 2.6, 0.4); }
    for (const { x } of tor.raus) for (let z = 0.6; z < tor.vorn + 2.4; z += 0.3) frei('Weg hinaus', x, z0 + z, 0.3);
    for (const t of tor.tueren) for (let z = 0.4; z < 3; z += 0.3) frei('Weg zur Tür', t.x, z0 + z, 0.6);
    for (const [s, dx, dz] of WACHPLAETZE) frei('Security', s * (tor.breite / 2 + dx), z0 + dz, 0.35);
    for (const s of [-1, 1]) frei('Buchsbaum', s * (tor.breite / 2 + BUSCH(tor)), z0 + 0.75, 0.24);
    if (vip) { for (let z = 0.5; z < 7; z += 0.4) for (const dx of [-0.4, 0.38]) if (z < GEHWEG - 0.8) frei('VIP-Teppich', vip.x + dx, z0 + z, 0.35); frei('Empfang', vip.x + vip.breite / 2 + 1.15, z0 + 2.5, 0.7); if (vip.rang > 1) for (const s of [-1, 1]) frei('Türsteher', vip.x + s * (vip.breite / 2 + 0.72), z0 + 1.35, 0.3); }
    for (let k = 0; k < 3; k++) frei('Geldeintreiber', -W / 2 - 1.2 + k * 1.5, z0 + 2.6 + (k % 2) * 0.7, 0.5);
    frei('Putzwagen', wagen[0], z0 + wagen[1], 0.42);
    assert.ok(Math.abs(wagen[0] + tor.breite / 2 + BUSCH(tor)) > 0.75, `${name}: Der Putzwagen steht im Buchsbaum`);
    for (let x = -W / 2 - 6; x < W / 2 + 6; x += 0.5) frei('Gehweg', x, z0 + GEHWEG - 1.1, 0.35);
  }
});

test('Fassade: Vordach, Markise und Schild hängen hoch genug, und in den Türen ist nichts', () => {
  for (const { name, plan: { tor, vip, ...plan } } of alle) {
    const { haus, g } = fassadeBauen({ ...plan, tor, vip });
    g.position.z = 0;
    g.updateMatrixWorld(true);
    for (const o of netze(haus)) {
      if (o.isPoints) continue;
      const { index, attributes: { position: p } } = o.geometry, m = o.matrixWorld;
      for (let k = 0; k < (index ?? p).count; k++) {
        const i = index ? index.getX(k) : k, [x, y, z] = [0, 1, 2].map((k) => m.elements[k] * p.getX(i) + m.elements[4 + k] * p.getY(i) + m.elements[8 + k] * p.getZ(i) + m.elements[12 + k]);
        if (z < -0.02 || y < 0.05) continue;
        if (y < 2.5 && Math.abs(x) < tor.breite / 2 - 0.02) assert.fail(`${name}: etwas hängt vor der Tür bei ${[x, y, z].map((v) => v.toFixed(2))}`);
        if (vip && y < vip.hoch - 0.02 && Math.abs(x - vip.x) < vip.breite / 2 - 0.02) assert.fail(`${name}: etwas hängt vor dem VIP-Eingang bei ${[x, y, z].map((v) => v.toFixed(2))}`);
      }
    }
  }
});

test('Fassade: bleibt im Budget', () => {
  for (const { name, plan } of alle) { const { g } = fassadeBauen(plan); assert.ok(netze(g).length <= 26 && dreiecke(g) < 75_000, `${name}: ${netze(g).length} Netze, ${Math.round(dreiecke(g))} Dreiecke`); }
});

// ---- Zusammen mit der Halle ----
const halle = halleBauen(behaelter), haus = () => { let h; B.szene.traverse((o) => { if (o.name.startsWith('Fassade ')) h = o; }); return h; };
function stand(n, aendern) { const s = sp.neuerSpielstand(); s.aktuell = EINGANG; s.zimmer[EINGANG].einheiten = n; aendern?.(s); return s; }
function zeigen(s, sekunden, { dunkel = false, je } = {}) { let k = 0; laufen(sekunden, { je: () => { if (++k % 3 === 0) halle.zeichnen(s, dunkel); je?.(); } }); }

test('Eingang vergrössern: Das neue Haus wächst hinter den Türen aus dem Boden und steht nach gut einer Sekunde gerade', () => {
  const s = stand(1);
  halle.zeichnen(s); zeigen(s, 0.4);
  assert.equal(haus().name, 'Fassade 1');
  assert.equal(haus().scale.y, 1, 'beim Betreten steht es schon');
  for (let n = 2; n <= FASSADEN.length; n++) {
    s.zimmer[EINGANG].einheiten = n;
    const hoehen = [];
    zeigen(s, 1.4, { je: () => { if (haus().name === `Fassade ${n}`) hoehen.push(haus().scale.y); } });
    assert.ok(hoehen[0] < 0.75 && Math.max(...hoehen) < 1.3, `${FASSADEN[n - 1]} beginnt bei ${hoehen[0].toFixed(2)}`);
    assert.equal(hoehen.at(-1), 1);
  }
  let klein = false;
  const je = () => { klein ||= haus() ? haus().scale.y !== 1 : false; };
  s.zimmer[EINGANG].stufen.getraenke = 3; zeigen(s, 0.4, { je });
  assert.ok(!klein, 'der VIP-Eingang baut das Haus nicht neu auf');
  s.aktuell = 0; zeigen(s, 0.3, { je }); s.aktuell = EINGANG; zeigen(s, 0.3, { je });
  assert.ok(!klein, 'beim Zimmerwechsel wächst nichts');
  s.zimmer[EINGANG].einheiten = 3; zeigen(s, 0.3); s.zimmer[EINGANG].einheiten = 4; zeigen(s, 0.5, { dunkel: true, je });
  assert.ok(!klein && haus().name === 'Fassade 4', 'unter einem dunklen Fenster gleich fertig');
  bewegung.matches = true;
  try { s.zimmer[EINGANG].einheiten = 5; zeigen(s, 0.3, { je }); assert.ok(!klein && haus().name === 'Fassade 5', 'weniger Bewegung'); } finally { bewegung.matches = false; }
});

test('Speicher: Alle Grössen mit und ohne VIP-Eingang lassen nichts liegen', () => {
  const runde = () => { for (let n = 1; n <= FASSADEN.length; n++) for (const vip of [0, 15]) { const s = stand(n, (x) => { x.zimmer[EINGANG].stufen.getraenke = vip; }); halle.zeichnen(s); laufen(0.1); } return [B.formen.size, B.bilder.size]; };
  runde(); runde();
  const vorher = runde(), nachher = runde();
  assert.ok(nachher[0] <= vorher[0] && nachher[1] <= vorher[1], `Formen ${vorher[0]} -> ${nachher[0]}, Bilder ${vorher[1]} -> ${nachher[1]}`);
});

test('Kamera: Neben dem offenen „Ausbauen“ sind Portal, VIP-Eingang und Dach auch in schmalen Fenstern zu sehen', () => {
  const { schleife } = B, { clientWidth, clientHeight } = behaelter, PANEL = 484;
  try {
    for (const breit of [821, 900, 1024, 1180, 1366, 1600, 1920]) for (const n of [1, 6]) {
      Object.assign(behaelter, { clientWidth: breit, clientHeight: 730 });
      const h = halleBauen(behaelter), s = stand(n, (x) => { x.zimmer[EINGANG].stufen.getraenke = 15; }), { tor, vip, tiefe } = grundriss(EINGANG, s.zimmer[EINGANG], 5);
      h.platzMachen(PANEL, 0); h.zeichnen(s); laufen(1.2);
      B.kamera.updateMatrixWorld(); B.kamera.updateProjectionMatrix();
      for (const [was, x, y] of [['Portal links', -tor.breite / 2, 1], ['Dach', 0, 6], ['VIP-Tür', vip.x, 1]]) {
        const p = B.kamera.position.clone().set(x, y, -tiefe / 2).project(B.kamera), px = (p.x + 1) / 2 * breit, py = (1 - p.y) / 2 * 730;
        assert.ok(p.z < 1, `${breit} px, Grösse ${n}: ${was} ist weiter weg, als die Kamera sieht`);
        assert.ok(px > -10 && px < breit - PANEL + 30 && py > 0 && py < 600, `${breit} px, Grösse ${n}: ${was} bei ${Math.round(px)}, ${Math.round(py)}`);
      }
    }
  } finally { Object.assign(behaelter, { clientWidth, clientHeight }); B.schleife = schleife; }
});
