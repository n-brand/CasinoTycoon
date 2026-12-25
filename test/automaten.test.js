import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/, und Bilder malt hier eine leere Leinwand (wie in figur.test.js).
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { sammler, einfaerben, STOFF, licht, rund, drehteil, vorne } = await import('../js/teile/bausatz.js');

const netze = (g) => { const n = []; g.traverse((o) => { if (o.isMesh) n.push(o); }); return n; };

test('Bausatz: viele Teile werden zu einem Netz für Flächen, einem für Lichter und einem je Bild', () => {
  const s = sammler(), g = new THREE.Group(), a = new THREE.MeshBasicMaterial(), b = new THREE.MeshBasicMaterial();
  s.put(STOFF.chrom, rund(1, 1, 1), 2, 0, 0);
  s.put(STOFF.gold, drehteil([[0.1, 0], [0.1, 1]], 'y', 12));
  s.put(STOFF.lack, new THREE.BoxGeometry(1, 1, 1), 0, 3, 0);
  s.put(licht(0xff0000), new THREE.SphereGeometry(0.1, 6, 4));
  s.put(licht(0x00ff00, 'lauf', 1), new THREE.SphereGeometry(0.1, 6, 4));
  s.put({ bild: a }, vorne(1, 1));
  s.put({ bild: b }, vorne(1, 1));
  s.put({ bild: a }, vorne(1, 1), 0, 0, -1);
  s.fertig(g);
  assert.deepEqual(netze(g).map((n) => n.name).sort(), ['bild', 'bild', 'flaeche', 'licht']);
  const box = new THREE.Box3().setFromObject(g);
  assert.ok(Math.abs(box.max.x - 2.5) < 1e-6 && Math.abs(box.max.y - 3.5) < 1e-6, 'Teile liegen, wo man sie hinlegt');
});

test('Bausatz: eine Untergruppe wird mit ihrer Lage eingebaut', () => {
  const s = sammler(), pult = sammler(), gruppe = new THREE.Group(), g = new THREE.Group();
  pult.put(STOFF.schwarz, new THREE.BoxGeometry(1, 1, 1));
  gruppe.position.set(0, 5, 0);
  s.dazu(pult, gruppe);
  s.fertig(g);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(g).min.y - 4.5) < 1e-6);
});

test('Bausatz: Dreiecke ohne Fläche fallen weg, etwa an der Spitze eines Kegels', () => {
  const s = sammler(), g = new THREE.Group();
  s.put(STOFF.chrom, new THREE.ConeGeometry(1, 1, 6, 1, true));
  s.fertig(g);
  const { position, normal, color, glanz } = netze(g)[0].geometry.attributes;
  assert.deepEqual([position, normal, color, glanz].map((a) => a.count), [18, 18, 18, 18]);
});

test('Bausatz: umfärben rechnet nur die Farben des Lacks neu, die Form teilen sich alle', () => {
  const s = sammler(), g = new THREE.Group();
  s.put(STOFF.chrom, new THREE.BoxGeometry(1, 1, 1));
  s.put(STOFF.lack, new THREE.BoxGeometry(1, 1, 1));
  s.fertig(g);
  const rot = einfaerben(g, 0xff0000), blau = einfaerben(g, 0x0000ff), [r, b] = [rot, blau].map((x) => netze(x)[0].geometry);
  assert.equal(r.attributes.position, b.attributes.position);
  assert.notEqual(r.attributes.color, b.attributes.color);
  assert.deepEqual([...r.attributes.color.array.slice(0, 3)], [...b.attributes.color.array.slice(0, 3)], 'Chrom bleibt');
  assert.deepEqual([...r.attributes.color.array.slice(-3)], [1, 0, 0]);
  assert.deepEqual([...b.attributes.color.array.slice(-3)], [0, 0, 1]);
  assert.equal(netze(einfaerben(g, 0xff0000))[0].geometry, r, 'dieselbe Farbe wird nur einmal gerechnet');
});

const { automatHolen } = await import('../js/teile/automaten.js');
const { GENERATIONEN } = await import('../js/balance.js');
const alle = Object.keys(GENERATIONEN).flatMap((id) => GENERATIONEN[id].namen.flatMap((name, gen) => [false, true].map((eigen) => ({ was: `${name}${eigen ? ', eigener' : ''}`, spiel: id === 'crash' ? 'crash' : 'automat', gen, eigen }))));
const dreiecke = (g) => netze(g).reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0);

test('Automaten: in der Reihe schmal, niedrig genug für das Schild und sparsam, der eigene darf mehr', (t) => {
  for (const { was, spiel, gen, eigen } of alle) {
    const { g } = automatHolen({ generation: gen, farbe: 0xb01028, spiel, eigen, trabanten: gen === 5 ? 12 : 0 }), fest = new THREE.Box3();
    g.updateMatrixWorld(true);
    for (const n of netze(g)) if (!n.userData.schein) fest.expandByObject(n); // Lichtschein zählt nicht als Körper
    const { x, y, z } = fest.getSize(new THREE.Vector3()), d = dreiecke(g), n = netze(g).length;
    t.diagnostic(`${was}: ${x.toFixed(2)} x ${y.toFixed(2)} x ${z.toFixed(2)} m, ${Math.round(d)} Dreiecke, ${n} Netze`);
    assert.ok(Math.abs(fest.min.y) < 0.03, `${was} steht auf dem Boden: ${fest.min.y}`);
    assert.ok(d <= (eigen ? 70_000 : 5000), `${was}: ${Math.round(d)} Dreiecke`);
    assert.ok(n <= (eigen ? 14 : gen === 5 ? 10 : 9), `${was}: ${n} Netze`); // die kleinen Diamanten kreisen für sich, das kostet eines mehr
    if (eigen) continue;
    assert.ok(x <= 1.3 && y <= 3.0 && z <= 1.35, `${was}: ${x.toFixed(2)} x ${y.toFixed(2)} x ${z.toFixed(2)} m`);
  }
});

test('Automaten: jeder hat Hebel und Anzeige, und jede Generation ist grösser oder prächtiger als die erste', () => {
  for (const { was, spiel, gen, eigen } of alle) {
    const a = automatHolen({ generation: gen, farbe: 0x1a4ab0, spiel, eigen, trabanten: 0 });
    let oben = a.hebel;
    while (oben?.parent) oben = oben.parent;
    assert.equal(oben, a.g, `${was}: Hebel hängt am Automaten`);
    assert.ok(a.anzeige?.isMesh && a.anzeige.geometry.attributes.uv, `${was}: Anzeige`);
    assert.ok(['fenster', 'schirm', 'riss', 'walzen', 'neon'].includes(a.art), `${was}: ${a.art}`);
    assert.ok(a.hoehe > 1.5 && a.hoehe < 4.2, `${was}: Höhe ${a.hoehe}`);
  }
});

test('Automaten: zwei gleiche teilen sich alle Formen, auch Podest und kleine Diamanten', () => { // sonst wächst der Speicher mit jedem Zimmerwechsel
  for (const gen of [0, 1, 2, 3, 4, 5]) for (const eigen of [false, true]) {
    const [a, b] = [0, 1].map(() => automatHolen({ generation: gen, farbe: 0x0f7a4a, spiel: 'automat', eigen, trabanten: gen === 5 ? 4 : 0 }));
    assert.notEqual(a.g, b.g);
    netze(a.g).forEach((n, i) => assert.equal(n.geometry, netze(b.g)[i].geometry, `Generation ${gen}, Netz ${n.name}`));
  }
});

test('Automaten: beim Wechsel kann man sie dehnen, das Podest des eigenen bleibt dabei liegen', () => {
  const hoehe = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).max.y; };
  for (const eigen of [false, true]) {
    const a = automatHolen({ generation: 1, farbe: 0x1a4ab0, spiel: 'automat', eigen }), vorher = hoehe(a.g), breit = eigen && new THREE.Box3().setFromObject(a.g.children.at(-1)).max.x;
    a.dehnen(1.1, 0.5);
    assert.ok(hoehe(a.g) < vorher * 0.6);
    if (eigen) assert.equal(new THREE.Box3().setFromObject(a.g.children.at(-1)).max.x, breit);
    a.dehnen(1, 1);
    assert.ok(Math.abs(hoehe(a.g) - vorher) < 1e-9, 'wieder wie vorher');
  }
});

const { funkenBauen } = await import('../js/teile/funken.js');
test('Funken: sprühen nach oben, verglühen von selbst und lassen nichts zurück', () => {
  const f = funkenBauen();
  assert.equal(f.g.visible, false, 'am Anfang ist nichts zu sehen');
  f.zuenden(2, -3, 2.6, 0xffb040);
  f.schritt(0.05);
  assert.equal(f.g.visible, true);
  const punkte = f.g.children.find((o) => o.isPoints), p = punkte.geometry.attributes.position, an = Array.from({ length: p.count }, (_, i) => i).filter((i) => punkte.geometry.attributes.color.getX(i) > 0);
  assert.ok(an.length > 10 && an.every((i) => Math.hypot(p.getX(i) - 2, p.getZ(i) + 3) < 1.6 && p.getY(i) > 0), 'alle beim Gerät');
  for (let t = 0; t < 2; t += 0.05) f.schritt(0.05);
  assert.equal(f.g.visible, false);
});
test('Funken: dreissig Geräte auf einmal sprengen den Vorrat nicht, und beim Leeren ist sofort Schluss', () => {
  const f = funkenBauen();
  for (let i = 0; i < 30; i++) f.zuenden(i, 0, 3, 0x9fe0ff);
  f.schritt(0.1);
  f.g.traverse((o) => { for (const a of Object.values(o.geometry?.attributes ?? {})) assert.ok(a.array.every(Number.isFinite)); if (o.isInstancedMesh) assert.ok(o.count <= o.instanceMatrix.count && o.instanceMatrix.array.every(Number.isFinite)); });
  f.leeren();
  assert.equal(f.g.visible, false);
});

test('Automaten: beim Bewegen dreht sich nur, was sich drehen soll, und nichts wird kaputt', () => {
  for (const { was, spiel, gen, eigen } of alle) {
    const a = automatHolen({ generation: gen, farbe: 0x1a4ab0, spiel, eigen, trabanten: gen === 5 ? 4 : 0 });
    for (let t = 0; t < 3; t += 0.5) a.bewegen?.(t);
    a.g.updateMatrixWorld(true);
    for (const n of netze(a.g)) assert.ok(n.matrixWorld.elements.every(Number.isFinite), was);
  }
});
