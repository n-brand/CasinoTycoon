import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/, und Bilder malt hier eine leere Leinwand (wie in figur.test.js).
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { sammler, einfaerben, STOFF, licht, leuchtzeit, rund, drehteil, vorne } = await import('../js/teile/bausatz.js');
const { DARUNTER, anzeigeMalen, LEINWAND } = await import('../js/teile/automatenbild.js');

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
const { GENERATIONEN, SYMBOLE } = await import('../js/balance.js');
const alle = Object.entries({ automaten: 'automat', crash: 'crash', mines: 'mines' }).flatMap(([id, spiel]) => GENERATIONEN[id].namen.map((was, gen) => ({ was, spiel, gen })));
const dreiecke = (g) => netze(g).reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0);

test('Automaten: schmal, niedrig genug für das Schild und sparsam', (t) => {
  for (const { was, spiel, gen } of alle) {
    const { g } = automatHolen({ generation: gen, farbe: 0xb01028, spiel, trabanten: gen === 5 ? 12 : 0 }), fest = new THREE.Box3();
    g.updateMatrixWorld(true);
    for (const n of netze(g)) if (!n.userData.schein) fest.expandByObject(n); // Lichtschein zählt nicht als Körper
    const { x, y, z } = fest.getSize(new THREE.Vector3()), d = dreiecke(g), n = netze(g).length;
    t.diagnostic(`${was}: ${x.toFixed(2)} x ${y.toFixed(2)} x ${z.toFixed(2)} m, ${Math.round(d)} Dreiecke, ${n} Netze`);
    assert.ok(Math.abs(fest.min.y) < 0.03, `${was} steht auf dem Boden: ${fest.min.y}`);
    assert.ok(d <= 5000, `${was}: ${Math.round(d)} Dreiecke`);
    assert.ok(n <= (gen === 5 ? 10 : 9), `${was}: ${n} Netze`); // die kleinen Diamanten kreisen für sich, das kostet eines mehr
    assert.ok(x <= 1.3 && y <= 3.0 && z <= 1.35, `${was}: ${x.toFixed(2)} x ${y.toFixed(2)} x ${z.toFixed(2)} m`);
  }
});

// Woran man eine Generation erkennt: wie ihre Anzeige gemalt wird, ob sie am Boden leuchtet, ob sich etwas bewegt und wie gross sie ist
const MERKMALE = {
  automat: [['fenster', 0, false], ['schirm', 0, false], ['walzen', 1, false], ['neon', 1, false], ['walzen', 1, false], ['walzen', 1, true]],
  crash: [['riss', 0, false], ['schirm', 0, true], ['schirm', 1, false], ['neon', 1, false], ['schirm', 1, false], ['schirm', 1, true]],
  mines: [['riss', 0, false], ['schirm', 0, false], ['schirm', 1, false], ['neon', 1, false], ['schirm', 1, false], ['schirm', 1, true]],
};
test('Automaten: jeder hat Hebel und Anzeige, jede Generation sieht anders aus, die erste ist klein und schlicht', () => {
  for (const { was, spiel, gen } of alle) {
    const a = automatHolen({ generation: gen, farbe: 0x1a4ab0, spiel, trabanten: 0 }), [art, leuchten, bewegt] = MERKMALE[spiel][gen], hoch = new THREE.Box3();
    a.g.updateMatrixWorld(true);
    for (const n of netze(a.g)) if (!n.userData.schein) hoch.expandByObject(n);
    assert.equal(a.art, art, `${was}: Anzeige`);
    assert.equal(netze(a.g).filter((n) => n.userData.schein).length, leuchten, `${was}: Lichtschein am Boden`);
    assert.equal(!!a.bewegen, bewegt, `${was}: bewegt sich`);
    assert.ok(Math.abs(hoch.max.y - a.hoehe) < 0.15, `${was}: ${hoch.max.y.toFixed(2)} m hoch, gemeldet ${a.hoehe.toFixed(2)}`);
    assert.ok(gen ? a.hoehe > 2.4 : a.hoehe < 2, `${was}: ${a.hoehe}`);
    let oben = a.hebel;
    while (oben?.parent) oben = oben.parent;
    assert.equal(oben, a.g, `${was}: Hebel hängt am Automaten`);
    assert.ok(a.anzeige?.isMesh && a.anzeige.geometry.attributes.uv, `${was}: Anzeige`);
  }
  for (const spiel of ['automat', 'crash', 'mines']) {
    const formen = [0, 1, 2, 3, 4, 5].map((generation) => netze(automatHolen({ generation, farbe: 1, spiel }).g).map((n) => n.geometry.attributes.position.count).join());
    assert.equal(new Set(formen).size, 6, `${spiel}: sechs verschiedene Modelle`);
  }
});

test('Automaten: mit jeder weiteren Verdopplung kreisen mehr kleine Diamanten, aber nur um den grossen', () => {
  for (const spiel of ['automat', 'crash', 'mines']) {
    const viele = (generation, trabanten) => dreiecke(automatHolen({ generation, farbe: 1, spiel, trabanten }).g), [ohne, zwei, zwoelf] = [0, 2, 12].map((n) => viele(5, n));
    assert.ok(ohne < zwei && zwei < zwoelf, `${ohne}, ${zwei}, ${zwoelf}`);
    assert.ok(Math.abs((zwoelf - ohne) / (zwei - ohne) - 6) < 0.01, 'zwölf sind sechsmal so viele wie zwei');
    assert.equal(viele(4, 12), viele(4, 0), 'Gold hat keine');
  }
});

test('Lichter: Lauflicht, Balken und Farbwechsel laufen im Shader mit der gemeinsamen Uhr', () => {
  const s = sammler(), g = new THREE.Group();
  s.put(licht(0xffffff, 'lauf', 1), new THREE.BoxGeometry(1, 1, 1));
  s.fertig(g);
  const [netz] = netze(g), shader = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  netz.material.onBeforeCompile(shader);
  assert.deepEqual([...netz.geometry.attributes.takt.array.slice(0, 2)], [1, 1], 'Art und Wert stehen an jeder Ecke');
  assert.match(shader.vertexShader, /attribute vec2 takt;[\s\S]*uniform float zeit;[\s\S]*takt\.x > 0\.5[^;]*floor\(zeit/, 'Three.js hat die Stellen zum Einsetzen noch');
  leuchtzeit(12.5);
  assert.equal(shader.uniforms.zeit.value, 12.5);
});

test('Walzen: Was unter der Gewinnlinie steht, wirkt nie wie ein knapp verpasster Gewinn', () => {
  const ids = SYMBOLE.map((s) => s.id);
  assert.deepEqual(Object.keys(DARUNTER).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(DARUNTER)).size, ids.length, 'jedes hat ein anderes darunter: drei gleiche unten gibt es nur bei drei gleichen auf der Linie');
  const felder = Object.fromEntries(SYMBOLE.map((s) => [s.id, s.felder])), ueberSieben = ids.find((id) => DARUNTER[id] === 'sieben');
  assert.ok(felder[ueberSieben] <= 2, `die Sieben steht nur unter einem seltenen Symbol, nicht unter ${ueberSieben}`);
});

test('Mines-Automat: Auf dem Bildschirm liegt genau das, was der Gast aufgedeckt hat, an derselben Stelle, der Rest bleibt verdeckt', () => {
  for (const art of ['riss', 'schirm', 'neon']) {
    const bilder = [], c = new Proxy({ drawImage: (bild, x, y, b, h) => bilder.push({ bild, x: x + b / 2, y: y + h / 2 }) }, { get: (o, k) => o[k] ?? (() => nichts), set: () => true });
    anzeigeMalen(c, art, { felder: [[0, false], [5, false], [29, true]], zeile: '-5', gewinn: false });
    assert.equal(bilder.length, 3, `${art}: nichts von den verdeckten`);
    const [a, b, bombe] = bilder;
    assert.ok(a.bild === b.bild && a.bild !== bombe.bild, `${art}: zwei Diamanten und eine Bombe`);
    assert.ok(a.y === b.y && b.x > a.x && Math.abs(bombe.x - b.x) < 1e-9 && bombe.y > b.y, `${art}: Feld 0 links oben, 5 rechts oben, 29 rechts unten`);
    for (const { x, y } of bilder) assert.ok(x > 0 && x < LEINWAND[0] && y > 0 && y < 185, `${art}: im Bild und über der Bilanz`);
    bilder.length = 0;
    anzeigeMalen(c, art, { felder: [], zeile: 'frei', an: false });
    assert.equal(bilder.length, 0, `${art}: am Anfang ist alles verdeckt`);
  }
});

test('Automaten: zwei gleiche teilen sich alle Formen, auch die kleinen Diamanten', () => { // sonst wächst der Speicher mit jedem Zimmerwechsel
  for (const gen of [0, 1, 2, 3, 4, 5]) {
    const [a, b] = [0, 1].map(() => automatHolen({ generation: gen, farbe: 0x0f7a4a, spiel: 'automat', trabanten: gen === 5 ? 4 : 0 }));
    assert.notEqual(a.g, b.g);
    netze(a.g).forEach((n, i) => assert.equal(n.geometry, netze(b.g)[i].geometry, `Generation ${gen}, Netz ${n.name}`));
  }
});

test('Automaten: beim Wechsel kann man sie dehnen, danach stehen sie wieder wie vorher', () => {
  const hoehe = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).max.y; }, a = automatHolen({ generation: 1, farbe: 0x1a4ab0, spiel: 'automat' }), vorher = hoehe(a.g);
  a.dehnen(1.1, 0.5);
  assert.ok(hoehe(a.g) < vorher * 0.6);
  a.dehnen(1, 1);
  assert.ok(Math.abs(hoehe(a.g) - vorher) < 1e-9);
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

test('Automaten: beim Bewegen drehen sich nur Propeller, Diamant, UFO und die kleinen Diamanten, das Gehäuse steht still', () => {
  for (const { was, spiel, gen } of alle) {
    const a = automatHolen({ generation: gen, farbe: 0x1a4ab0, spiel, trabanten: gen === 5 ? 4 : 0 }), lage = () => { a.g.updateMatrixWorld(true); return netze(a.g).map((n) => [...n.matrixWorld.elements]); };
    a.bewegen?.(0);
    const vorher = lage();
    a.bewegen?.(1.3);
    const nachher = lage(), bewegt = vorher.map((m, i) => m.some((w, k) => Math.abs(w - nachher[i][k]) > 1e-6)), n = bewegt.filter(Boolean).length;
    assert.ok(nachher.flat().every(Number.isFinite), was);
    assert.equal(n > 0, !!a.bewegen, `${was}: ${n} Teile bewegen sich`);
    assert.ok(n <= 3, `${was}: ${n} Teile bewegen sich`);
    netze(a.g).forEach((netz, i) => { if (netz.name === 'anzeige' || netz.userData.schein) assert.ok(!bewegt[i], `${was}: ${netz.name} steht still`); });
    assert.ok(!bewegt[0], `${was}: das Gehäuse steht still`);
  }
});
