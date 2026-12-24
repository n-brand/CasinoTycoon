import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/. Den Namen "three" kennt sonst nur der Browser, und Bilder für Gesichter malt hier eine leere Leinwand.
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { figurHolen, gelenkeVon, GAESTE, VIPS, DIAMANT, LEIBWAECHTER, GELDEINTREIBER, FIG_PERSONAL } = await import('../js/teile/figur.js');
const { haltung, GELENKE } = await import('../js/teile/haltung.js');

const gruppen = { Gast: GAESTE, VIP: VIPS, Diamant: [DIAMANT], Leibwächter: LEIBWAECHTER, Geldeintreiber: GELDEINTREIBER, ...FIG_PERSONAL };
const alle = Object.entries(gruppen).flatMap(([art, liste]) => liste.map((o, i) => ({ name: `${art} ${i + 1}`, o })));
const netze = (g) => { const n = []; g.traverse((o) => { if (o.isMesh) n.push(o); }); return n; };

test('Jede Figur bleibt sparsam: höchstens 12 Netze, Kopien teilen sich die Formen', (t) => {
  let meisteNetze = 0, meisteDreiecke = 0, summe = 0;
  for (const { name, o } of alle) {
    const a = netze(figurHolen(o)), b = netze(figurHolen(o)), dreiecke = a.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0);
    assert.ok(a.length <= 12, `${name}: ${a.length} Netze`);
    assert.ok(dreiecke < 9000, `${name}: ${dreiecke} Dreiecke`);
    a.forEach((m, i) => assert.ok(m.geometry === b[i].geometry && m.material === b[i].material, `${name}: eigene Kopie`));
    meisteNetze = Math.max(meisteNetze, a.length);
    meisteDreiecke = Math.max(meisteDreiecke, dreiecke);
    summe += dreiecke;
  }
  t.diagnostic(`${alle.length} Figuren, höchstens ${meisteNetze} Netze, im Mittel ${Math.round(summe / alle.length)} und höchstens ${meisteDreiecke} Dreiecke`);
});

test('Jede Figur hat alle Gelenke, steht auf dem Boden und ist so gross wie ein Mensch', () => {
  for (const { name, o } of alle) {
    const g = figurHolen(o), gelenke = gelenkeVon(g), box = new THREE.Box3();
    for (const n of ['huefte', ...GELENKE]) assert.ok(gelenke[n], `${name}: ${n} fehlt`);
    haltung({ g, gelenke }, 1 / 60, { ruhig: true });
    g.updateMatrixWorld(true);
    for (const m of netze(g)) box.expandByObject(m, true);
    assert.ok(Math.abs(box.min.y) < 0.025, `${name}: Sohle bei ${box.min.y.toFixed(3)} m`);
    assert.ok(box.max.y > 1.6 && box.max.y < 2.35, `${name}: ${box.max.y.toFixed(2)} m gross`);
    assert.ok(g.userData.mensch, `${name}: für gehen.js nicht als Mensch erkennbar`);
    g.traverse((k) => assert.ok(!k.userData.eigen, `${name}: "eigen" heisst in halle.js: beim Zimmerwechsel freigeben. Die Formen werden aber weiter gebraucht.`));
  }
});

test('Man erkennt sie: Gäste ohne Anzug, Abendkleid und Waffe, VIPs immer mit Gold, Leibwächter ohne Hut', () => {
  const gold = (o) => Object.values(o).some((w) => w === 0xe0ae35);
  for (const o of GAESTE) assert.ok(o.kleidung !== 'anzug' && !o.lang && !o.waffe && !gold(o));
  for (const o of VIPS) assert.ok((o.kleidung === 'anzug' || o.lang) && gold(o) && !o.waffe);
  for (const o of LEIBWAECHTER) assert.ok(o.waffe && !o.hut && o.brille === 'dunkel' && o.knopfimohr && !o.nadelstreifen);
  for (const o of GELDEINTREIBER) assert.ok(o.waffe && o.hut === 'hut' && o.nadelstreifen && o.brille !== 'dunkel');
  assert.ok(VIPS.length >= 6 && LEIBWAECHTER.length === 4 && GELDEINTREIBER.length === 3 && GAESTE.length >= 20);
  for (const o of [...LEIBWAECHTER, ...GELDEINTREIBER]) assert.ok(figurHolen(o).userData.merkmale.bewaffnet);
});

test('Bewaffnete haben beide Hände an der Waffe, auch beim Gehen', () => {
  for (const o of [...LEIBWAECHTER, ...GELDEINTREIBER]) {
    const g = figurHolen(o), f = { g, gelenke: gelenkeVon(g), bewaffnet: true }, hand = new THREE.Vector3(), abstand = [];
    for (let k = 0; k < 240; k++) {
      haltung(f, 1 / 60, { laeuft: k < 120 ? 0 : 1.6 });
      g.updateMatrixWorld(true);
      const [l, r] = ['L', 'R'].map((s) => f.gelenke.rumpf.worldToLocal(f.gelenke[`unterarm${s}`].localToWorld(hand.set(0, -0.33, -0.012))).clone());
      abstand.push(l.distanceTo(r));
      assert.ok(l.z < -0.13 && r.z < -0.13 && l.y > r.y + 0.05 && l.x < r.x, 'beide Hände vor der Brust, die linke weiter oben');
    }
    assert.ok(Math.max(...abstand) - Math.min(...abstand) < 0.01, 'die Hände verrutschen nicht');
  }
});
