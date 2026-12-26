// Die Renntiere: ein Körperbau für sechs Arten, jedes Tier samt Reiter ein einziges Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import './buehne.js'; // zuerst: ersetzt Three.js und das DOM
import { GENERATIONEN, RENNEN } from '../js/balance.js';
const { tierHolen, galopp, ARTEN } = await import('../js/teile/tiere.js');
const THREE = await import('three');

const netz = (g) => { const l = []; g.traverse((o) => { if (o.isMesh) l.push(o); }); return l; };
// Jede Ecke dort, wo sie die Grafikkarte zeichnet
function ecken(g) {
  g.updateMatrixWorld(true);
  const [m] = netz(g), { position, skinIndex } = m.geometry.attributes, { bones, boneInverses } = m.skeleton, lage = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, boneInverses[i])), p = new THREE.Vector3(), aus = [];
  for (let i = 0; i < position.count; i++) aus.push(p.fromBufferAttribute(position, i).applyMatrix4(lage[skinIndex.getX(i)]).toArray());
  return aus;
}

test('Tiere: jede Generation hat ihre Art, jedes Tier ist ein Netz mit höchstens 5000 Dreiecken wie die Automaten und teilt es mit seinen Kopien', () => {
  assert.equal(ARTEN.length, GENERATIONEN.rennen.namen.length);
  const formen = new Set();
  for (let art = 0; art < ARTEN.length; art++) for (let nr = 0; nr < RENNEN.namen.length; nr++) {
    const { g } = tierHolen(art, nr), alle = netz(g), [m] = alle, n = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    assert.equal(alle.length, 1);
    assert.ok(m.isSkinnedMesh && n > 800 && n < 5000, `${ARTEN[art].name} ${nr + 1}: ${n} Dreiecke`);
    formen.add(m.geometry);
    const zweite = tierHolen(art, nr).g;
    assert.ok(netz(zweite)[0].geometry === m.geometry && zweite !== g && netz(zweite)[0].skeleton !== m.skeleton);
  }
  assert.equal(formen.size, 36, 'jedes Tier sieht anders aus');
});

test('Tiere: Beim Galopp und im Stehen berührt immer ein Huf den Boden oder fast, und keiner steckt darin', () => {
  for (let art = 0; art < ARTEN.length; art++) {
    const { g, gelenke } = tierHolen(art, 2);
    for (const kraft of [0, 0.4, 1]) for (let takt = 0; takt < 1; takt += 0.05) {
      galopp(gelenke, takt, kraft, 3 + takt);
      const tief = Math.min(...ecken(g).map(([, y]) => y));
      assert.ok(tief > -0.035 && tief < (kraft ? 0.14 : 0.02), `${ARTEN[art].name}, Kraft ${kraft}, Takt ${takt.toFixed(2)}: tiefster Punkt ${tief.toFixed(3)}`);
    }
  }
});

test('Tiere: passen mit Reiter auf ihren Platz, sechs nebeneinander', () => {
  for (let art = 0; art < ARTEN.length; art++) {
    const { g, gelenke } = tierHolen(art, 4);
    galopp(gelenke, 0.3, 1, 0);
    const p = ecken(g), breit = Math.max(...p.map(([x]) => x)) - Math.min(...p.map(([x]) => x)), hoch = Math.max(...p.map(([, y]) => y));
    assert.ok(breit < 0.7, `${ARTEN[art].name}: ${breit.toFixed(2)} m breit`);
    assert.ok(hoch > 1.6 && hoch < 2.5, `${ARTEN[art].name}: ${hoch.toFixed(2)} m hoch`);
  }
});
