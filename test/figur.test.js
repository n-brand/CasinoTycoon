import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/. Den Namen "three" kennt sonst nur der Browser, und Bilder für Gesichter malt hier eine leere Leinwand.
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { figurHolen, gelenkeVon, STIEL, GAESTE, VIPS, DIAMANT, LEIBWAECHTER, GELDEINTREIBER, FIG_PERSONAL } = await import('../js/teile/figur.js');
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

test('Putzkräfte: beide Hände am Stiel, und der Mopp bleibt beim Gehen und Wischen am Boden', () => {
  assert.ok(FIG_PERSONAL.putzkraft.length >= 4 && FIG_PERSONAL.putzkraft.some((o) => o.frau) && FIG_PERSONAL.putzkraft.some((o) => !o.frau));
  const [oben, unten] = STIEL.map((p) => new THREE.Vector3(...p)), stiel = new THREE.Line3(oben, unten), hand = new THREE.Vector3(), nah = new THREE.Vector3();
  for (const [i, o] of FIG_PERSONAL.putzkraft.entries()) {
    const g = figurHolen(o), f = { g, gelenke: gelenkeVon(g) };
    let links = 9, rechts = -9;
    for (let k = 0; k < 360; k++) {
      f.wischt = k > 180;
      haltung(f, 1 / 60, { laeuft: k > 60 && k < 180 ? 1.8 : 0, art: 'putzkraft' });
      if (k < 30) continue;
      g.updateMatrixWorld(true);
      for (const n of ['L', 'R']) {
        f.gelenke.rumpf.worldToLocal(f.gelenke[`unterarm${n}`].localToWorld(hand.set(0, -0.345, -0.012)));
        const weg = stiel.closestPointToPoint(hand, true, nah).distanceTo(hand);
        assert.ok(weg < 0.045, `Putzkraft ${i + 1}, ${n}: Hand ${(weg * 100).toFixed(1)} cm neben dem Stiel`);
      }
      const { x, y } = f.gelenke.rumpf.localToWorld(hand.copy(unten));
      assert.ok(y > -0.03 && y < 0.11, `Putzkraft ${i + 1}: Mopp bei ${y.toFixed(3)} m`);
      if (k > 240) { links = Math.min(links, x); rechts = Math.max(rechts, x); }
    }
    assert.ok(rechts - links > 0.35, `wischt nur ${(rechts - links).toFixed(2)} m weit`);
  }
});

test('Röcke: der Bund bleibt an der Hüfte, nur der Stoff darunter gibt nach, und jede Kopie schwingt für sich', () => {
  let roecke = 0;
  for (const { name, o } of alle) {
    const a = gelenkeVon(figurHolen(o)).rock, b = gelenkeVon(figurHolen(o)).rock;
    if (!a) continue;
    roecke++;
    const { saum } = figurHolen(o).userData.merkmale.rock, { geometry: { attributes: { position: p }, morphAttributes, morphTargetsRelative } } = a.children[0], [vorne, hinten] = morphAttributes.position;
    assert.ok(morphTargetsRelative && a.children.length === 1, name);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i), dz = vorne.getZ(i) + hinten.getZ(i);
      if (y > -0.04) assert.equal(dz, 0, `${name}: am Bund bewegt sich nichts`);
      if (Math.abs(y - saum) < 0.004) assert.ok(Math.abs(dz - z) < 0.004, `${name}: unten gibt der Stoff ganz nach`);
      assert.ok(vorne.getZ(i) <= 0 && hinten.getZ(i) >= 0 && !vorne.getX(i) && !vorne.getY(i), `${name}: vorne nur nach vorne, hinten nur nach hinten`);
    }
    a.stoff[0] = 0.3;
    assert.deepEqual([a.children[0].morphTargetInfluences, b.children[0].morphTargetInfluences], [[0.3, 0], [0, 0]], name);
  }
  assert.ok(roecke >= 8, `${roecke} Röcke`);
});

test('Röcke im Gehen: kein Bein kommt durch den Stoff, und oben bleibt der Rock unter Gürtel oder Bluse', () => {
  const beide = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), strahl = new THREE.Raycaster(), p = new THREE.Vector3(), mitte = new THREE.Vector3(), nach = new THREE.Matrix4();
  // Liegt jeder Punkt innerhalb der Hülle? Gemessen von der Achse nach aussen, zurück kommt, wie weit der schlimmste herausragt.
  const ragtHeraus = (punkte, huelle) => punkte.reduce((schlimm, q) => {
    strahl.set(mitte.set(0, q.y, 0), p.set(q.x, 0, q.z).normalize());
    const treffer = strahl.intersectObject(huelle, false);
    return treffer.length ? Math.max(schlimm, Math.hypot(q.x, q.z) - treffer.at(-1).distance) : schlimm;
  }, -1);
  // Alle Ecken eines Netzes in den Massen eines Gelenks
  const ecken = (netz, gelenk) => { nach.copy(gelenk.matrixWorld).invert().multiply(netz.matrixWorld); return Array.from({ length: netz.geometry.attributes.position.count }, (_, i) => netz.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(nach)); };
  for (const { name, o } of alle) {
    const g = figurHolen(o), f = { g, gelenke: gelenkeVon(g) }, { rock } = f.gelenke;
    if (!rock) continue;
    g.scale.setScalar(1);
    const { saum, bund } = g.userData.merkmale.rock, stoff = rock.children[0], tempo = 2.3 * (o.tempo ?? 1);
    let bein = -1, naht = -1;
    for (let k = 0; k < 150; k++) {
      haltung(f, 1 / 60, { laeuft: tempo });
      if (k < 60 || k % 5) continue;
      g.updateMatrixWorld(true);
      const huelle = new THREE.Mesh(stoff.geometry, beide); huelle.morphTargetInfluences = stoff.morphTargetInfluences; // in den Massen des Rocks
      for (const n of ['knieL', 'knieR']) bein = Math.max(bein, ragtHeraus(ecken(f.gelenke[n].children[0], stoff).filter((q, i) => i % 3 === 0 && q.y > saum + 0.002), huelle));
      const oben = new THREE.Mesh(f.gelenke.rumpf.children[0].geometry, beide);
      naht = Math.max(naht, ragtHeraus(ecken(stoff, f.gelenke.rumpf.children[0]).filter((q) => q.y > bund - 0.015 && q.y < bund + 0.03), oben));
    }
    assert.ok(bein < 0, `${name}: Bein ragt ${(bein * 100).toFixed(1)} cm durch den Rock`);
    assert.ok(naht < 0, `${name}: Rock ragt am Bund ${(naht * 100).toFixed(1)} cm heraus`);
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
