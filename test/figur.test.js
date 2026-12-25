import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/. Den Namen "three" kennt sonst nur der Browser, und Bilder für Gesichter malt hier eine leere Leinwand.
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { figurHolen, gelenkeVon, buildFigur, schattenBauen, STIEL, GAESTE, VIPS, DIAMANT, LEIBWAECHTER, GELDEINTREIBER, FIG_PERSONAL } = await import('../js/teile/figur.js');
const { haltung, GELENKE } = await import('../js/teile/haltung.js');
const { WEISS } = await import('../js/teile/kopf.js');

const gruppen = { Gast: GAESTE, VIP: VIPS, Diamant: [DIAMANT], Leibwächter: LEIBWAECHTER, Geldeintreiber: GELDEINTREIBER, ...FIG_PERSONAL };
const alle = Object.entries(gruppen).flatMap(([art, liste]) => liste.map((o, i) => ({ name: `${art} ${i + 1}`, o })));
const netze = (g) => { const n = []; g.traverse((o) => { if (o.isMesh) n.push(o); }); return n; };

// Welche Ecken eines Netzes hängen an welchem Gelenk?
const ecken = (netz, gelenk) => { const nr = netz.skeleton.bones.indexOf(gelenk), { skinIndex, position } = netz.geometry.attributes; return Array.from({ length: position.count }, (_, i) => i).filter((i) => skinIndex.getX(i) === nr); };

test('Jede Figur ist ein einziges Netz, Kopien teilen sich Form und Stoff, aber nicht die Gelenke', (t) => {
  let meisteDreiecke = 0, meisteEcken = 0;
  for (const { name, o } of alle) {
    const [[a, ...mehr], [b]] = [netze(figurHolen(o)), netze(figurHolen(o))], dreiecke = a.geometry.index.count / 3;
    assert.equal(mehr.length, 0, `${name}: ${mehr.length + 1} Netze`);
    assert.ok(dreiecke < 9000, `${name}: ${dreiecke} Dreiecke`);
    assert.ok(a.isSkinnedMesh && a.geometry === b.geometry && a.material === b.material, `${name}: Form und Stoff gemeinsam`);
    assert.ok(a.skeleton !== b.skeleton && a.skeleton.bones.every((k, i) => k !== b.skeleton.bones[i]), `${name}: eigene Gelenke`);
    meisteDreiecke = Math.max(meisteDreiecke, dreiecke);
    meisteEcken = Math.max(meisteEcken, a.geometry.attributes.position.count);
  }
  t.diagnostic(`${alle.length} Figuren, höchstens ${meisteDreiecke} Dreiecke und ${meisteEcken} Ecken`);
});

test('Das eine Netz sieht genau so aus und bewegt sich genau so wie die Einzelteile, aus denen es entsteht', () => {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), farbe = new THREE.Color(), knochen = new THREE.Matrix4(), licht = new THREE.Matrix3(), echt = Math.random;
  for (const { name, o } of alle) {
    const einzeln = buildFigur(o), g = figurHolen(o), [netz] = netze(g), gelenke = gelenkeVon(g), { index, attributes: { position, normal, color, uv, skinIndex } } = netz.geometry, { bones, boneInverses } = netz.skeleton;
    for (const f of [{ g: { userData: { merkmale: einzeln.userData } }, gelenke: gelenkeVon(einzeln) }, { g, gelenke }]) { // beide mitten im Schritt, mit demselben Zufall
      let saat = 7;
      Math.random = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 40; k++) haltung(f, 1 / 30, { laeuft: 1.5, art: o.rolle });
    }
    Math.random = echt;
    gelenke.rock?.stoff.fill(0); // die Einzelteile können nicht nachgeben
    einzeln.updateMatrixWorld(true);
    g.updateMatrixWorld(true);
    let i = 0, d = 0; // so viele Ecken und Dreiecke sind schon verglichen
    einzeln.traverse((m) => {
      if (!m.isMesh) return;
      const { index: folge, attributes: alt } = m.geometry, n = alt.position.count, { map } = m.material;
      for (let k = 0; k < (folge?.count ?? n); k++, d++) if (index.getX(d) !== i + (folge ? folge.getX(k) : k)) assert.fail(`${name}: Dreiecke`);
      licht.getNormalMatrix(m.matrixWorld);
      for (let k = 0; k < n; k++, i++) {
        p.fromBufferAttribute(alt.position, k).applyMatrix4(m.matrixWorld);
        netz.getVertexPosition(i, q).applyMatrix4(netz.matrixWorld);
        if (p.distanceTo(q) > 1e-4) assert.fail(`${name}: Ecke ${i} liegt ${(p.distanceTo(q) * 100).toFixed(2)} cm daneben`);
        const nr = skinIndex.getX(i);
        p.fromBufferAttribute(alt.normal, k).applyMatrix3(licht).normalize();
        q.fromBufferAttribute(normal, i).transformDirection(knochen.multiplyMatrices(bones[nr].matrixWorld, boneInverses[nr]));
        if (p.lengthSq() > 0.5 && p.distanceTo(q) > 1e-3) assert.fail(`${name}: Ecke ${i} wird anders beleuchtet`);
        const [u, v, r] = [uv.getX(i), uv.getY(i), color.getX(i)];
        if (map ? r !== 1 || Math.abs(u - alt.uv.getX(k)) + Math.abs(v - alt.uv.getY(k)) > 1e-5 : u !== WEISS[0] || v !== WEISS[1] || farbe.fromBufferAttribute(color, i).getHex() !== m.material.color.getHex()) assert.fail(`${name}: Farbe von Ecke ${i}`);
      }
    });
    assert.deepEqual([i, d], [position.count, index.count], `${name}: nichts zu viel oder zu wenig`);
    assert.ok(netz.material.map.isTexture, `${name}: Gesicht`);
  }
});

test('Wer aus dem Raum geht, gibt seine Gelenke auf der Grafikkarte frei', () => {
  const raum = new THREE.Group(), g = figurHolen(GAESTE[0]), [netz] = netze(g);
  raum.add(g);
  netz.skeleton.computeBoneTexture();
  let frei = 0;
  netz.skeleton.boneTexture.addEventListener('dispose', () => frei++);
  raum.remove(g);
  assert.equal(frei, 1);
  assert.equal(netz.skeleton.boneTexture, null);
});

test('Schatten: ein Netz für alle, jeder liegt unter seiner Figur, Unsichtbare haben keinen', () => {
  const s = schattenBauen(3), raum = new THREE.Group(), leute = [0, 1, 2, 3].map((i) => { const g = figurHolen(GAESTE[i]); g.position.set(i * 2, 0, -i); raum.add(g); return g; }), m = new THREE.Matrix4(), p = new THREE.Vector3();
  leute[1].visible = false;
  s.stellen(leute.slice(0, 3));
  assert.equal(s.netz.count, 2);
  for (const [nr, i] of [[0, 0], [1, 2]]) { s.netz.getMatrixAt(nr, m); p.setFromMatrixPosition(m); assert.ok(Math.abs(p.x - i * 2) < 1e-6 && Math.abs(p.z + i) < 1e-6 && p.y > 0.005 && p.y < 0.03); }
  leute[1].visible = true;
  s.stellen([...leute, ...leute]);
  assert.ok(s.netz.count >= 8, 'wird bei Bedarf grösser');
  raum.visible = false;
  s.stellen(leute);
  assert.equal(s.netz.count, 0, 'auch wenn nur der Raum darum unsichtbar ist');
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

test('Kellner: Das Tablett bleibt beim Stehen und Gehen waagrecht, auf Schulterhöhe und neben dem Kopf', () => {
  const p = new THREE.Vector3(), farbe = new THREE.Color(0xd9dde4), eine = new THREE.Color();
  for (const o of FIG_PERSONAL.kellner) {
    const g = figurHolen(o), f = { g, gelenke: gelenkeVon(g) }, [netz] = netze(g), { color } = netz.geometry.attributes, rand = ecken(netz, f.gelenke.unterarmL).filter((i) => eine.fromBufferAttribute(color, i).getHex() === farbe.getHex());
    assert.ok(rand.length > 50);
    for (let k = 0; k < 200; k++) {
      haltung(f, 1 / 60, { laeuft: k < 60 ? 0 : 1.6, art: 'kellner' });
      if (k < 30 || k % 5) continue;
      g.updateMatrixWorld(true);
      const orte = rand.map((i) => netz.getVertexPosition(i, p).applyMatrix4(netz.matrixWorld).toArray()), hoehen = orte.map((q) => q[1]), schief = Math.max(...hoehen) - Math.min(...hoehen);
      assert.ok(schief < 0.075, `${(schief * 100).toFixed(1)} cm Höhenunterschied`);
      assert.ok(Math.min(...hoehen) > 1.2 && Math.max(...hoehen) < 1.75, `Höhe ${Math.min(...hoehen).toFixed(2)}`);
      f.gelenke.kopf.getWorldPosition(p);
      assert.ok(orte.every(([x, , z]) => Math.hypot(x - p.x, z - p.z) > 0.12), 'nicht durch den Kopf');
    }
  }
});

test('Röcke: der Bund bleibt an der Hüfte, nur der Stoff darunter gibt nach, und jede Kopie schwingt für sich', () => {
  let roecke = 0;
  for (const { name, o } of alle) {
    const a = gelenkeVon(figurHolen(o)).rock, b = gelenkeVon(figurHolen(o)).rock;
    if (!a) continue;
    roecke++;
    const g = figurHolen(o), [netz] = netze(g), { saum } = g.userData.merkmale.rock, { attributes: { position: p }, morphAttributes, morphTargetsRelative } = netz.geometry, [vorne, hinten] = morphAttributes.position, amRock = new Set(ecken(netz, gelenkeVon(g).rock)), hoehe = gelenkeVon(g).huefte.position.y;
    assert.ok(morphTargetsRelative && amRock.size > 50, name);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - hoehe, z = p.getZ(i), dz = vorne.getZ(i) + hinten.getZ(i);
      if (!amRock.has(i)) { assert.equal(dz, 0, `${name}: nur der Rock gibt nach`); continue; }
      if (y > -0.04) assert.equal(dz, 0, `${name}: am Bund bewegt sich nichts`);
      if (Math.abs(y - saum) < 0.004) assert.ok(Math.abs(dz - z) < 0.004, `${name}: unten gibt der Stoff ganz nach`);
      assert.ok(vorne.getZ(i) <= 0 && hinten.getZ(i) >= 0 && !vorne.getX(i) && !vorne.getY(i), `${name}: vorne nur nach vorne, hinten nur nach hinten`);
    }
    a.stoff[0] = 0.3;
    assert.deepEqual([a.stoff, b.stoff], [[0.3, 0], [0, 0]], name);
    assert.equal(gelenkeVon(g).rock.stoff, netz.morphTargetInfluences, `${name}: haltung.js bewegt den Stoff des Netzes`);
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
  // Alle Ecken eines Gelenks in den Massen eines anderen, und alles, was an einem Gelenk hängt, als eigene Hülle in seinen Massen
  const punkte = (netz, nummern, gelenk) => { nach.copy(gelenk.matrixWorld).invert().multiply(netz.matrixWorld); return nummern.map((i) => netz.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(nach)); };
  const alsHuelle = (netz, nummern, gelenk) => { const neu = new Map(nummern.map((i, k) => [i, k])), { index } = netz.geometry, dreiecke = []; for (let i = 0; i < index.count; i += 3) if (neu.has(index.getX(i))) dreiecke.push(...[0, 1, 2].map((k) => neu.get(index.getX(i + k)))); return new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(punkte(netz, nummern, gelenk)).setIndex(dreiecke), beide); };
  for (const { name, o } of alle) {
    const g = figurHolen(o), f = { g, gelenke: gelenkeVon(g) }, { rock } = f.gelenke;
    if (!rock) continue;
    g.scale.setScalar(1);
    const { saum, bund } = g.userData.merkmale.rock, tempo = 2.3 * (o.tempo ?? 1), [netz] = netze(g), { rumpf } = f.gelenke, [amRock, amRumpf, ...waden] = [rock, rumpf, f.gelenke.knieL, f.gelenke.knieR].map((k) => ecken(netz, k));
    let bein = -1, naht = -1;
    for (let k = 0; k < 150; k++) {
      haltung(f, 1 / 60, { laeuft: tempo });
      if (k < 60 || k % 5) continue;
      g.updateMatrixWorld(true);
      const huelle = alsHuelle(netz, amRock, rock), oben = alsHuelle(netz, amRumpf, rumpf);
      for (const wade of waden) bein = Math.max(bein, ragtHeraus(punkte(netz, wade, rock).filter((q) => q.y > saum + 0.002), huelle));
      naht = Math.max(naht, ragtHeraus(punkte(netz, amRock, rumpf).filter((q) => q.y > bund - 0.015 && q.y < bund + 0.03), oben));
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
