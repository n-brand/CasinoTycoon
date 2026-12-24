import test from 'node:test';
import assert from 'node:assert/strict';
import { haltung, GELENKE, MASSE } from '../js/teile/haltung.js';
import { zufall } from '../tools/simulation.js';

const dreh = () => ({ x: 0, y: 0, z: 0 });
const figur = () => ({ gelenke: Object.fromEntries(['huefte', ...GELENKE].map((n) => [n, { rotation: dreh(), position: dreh() }])) });
const BILD = 1 / 60;
// Jeder Test läuft mit festen Zufallsreihen, sonst wäre er mal grün und mal rot.
const mitZufall = (reihen, tun) => { const echt = Math.random; try { for (let n = 1; n <= reihen; n++) { Math.random = zufall(n); tun(); } } finally { Math.random = echt; } };
// Ferse und Spitze beider Schuhe: Höhe über dem Boden und wie weit vor der Körpermitte
function sohlen({ huefte, ...G }) {
  const { schenkel, wade, ferse, spitze, ansatz } = MASSE;
  return ['L', 'R'].flatMap((n) => [-ferse, spitze].map((punkt) => {
    const h = G[`bein${n}`].rotation.x, s = h + G[`knie${n}`].rotation.x;
    return { hoehe: huefte.position.y + ansatz - schenkel * Math.cos(h) - wade * Math.cos(s) + punkt * Math.sin(s), vor: schenkel * Math.sin(h) + wade * Math.sin(s) + punkt * Math.cos(s) };
  }));
}
const alle = (f) => Object.values(f.gelenke).flatMap(({ rotation: r, position: p }) => [r.x, r.y, r.z, p.x, p.y]);
const lauf = (f, sekunden, was, jeBild) => { for (let k = 0; k < sekunden * 60; k++) { haltung(f, BILD, was); jeBild?.(k * BILD); } };

test('Gehen: immer steht ein Fuss fest am Boden, und keiner versinkt', () => {
  for (const tempo of [0.8, 1.4, 2.2, 2.6]) for (const rock of [undefined, { saum: -0.42, platz: 0.2 }, { saum: -0.88, platz: 0.275 }]) {
    if (rock?.saum < -0.6 && tempo > 1.6) continue; // im Abendkleid geht niemand schnell
    const f = { ...figur(), rock }, wer = `${tempo} m/s${rock ? ` Saum ${rock.saum}` : ''}`;
    lauf(f, 2, { laeuft: tempo });
    let tiefster = 9, rutscht = 0, luft = 0, bilder = 0, vorher = null;
    lauf(f, 4, { laeuft: tempo }, () => {
      const jetzt = sohlen(f.gelenke);
      tiefster = Math.min(tiefster, ...jetzt.map((q) => q.hoehe));
      if (vorher) { // Der Körper geht um tempo * BILD voran, ein fester Fuss bleibt um genau so viel zurück.
        const fest = jetzt.map((q, i) => (Math.abs(q.hoehe) < 0.012 ? Math.abs(q.vor - vorher[i].vor + tempo * BILD) : null)).filter((w) => w !== null);
        bilder++;
        if (fest.length) rutscht += Math.min(...fest) / (tempo * BILD); else luft++;
      }
      vorher = jetzt;
    });
    assert.ok(tiefster > -0.035, `${wer}: ein Fuss versinkt ${(-tiefster * 100).toFixed(1)} cm`);
    assert.ok(luft / bilder < 0.05, `${wer}: ${(luft / bilder * 100).toFixed(0)} % der Zeit in der Luft`);
    assert.ok(rutscht / bilder < 0.12, `${wer}: Füsse rutschen ${(rutscht / bilder * 100).toFixed(0)} % des Weges`);
  }
});

test('Gehen: Knie und Ellbogen beugen sich in die richtige Richtung, Arme schwingen gegengleich', () => {
  const f = figur(), spanne = {};
  let gegen = 0, bilder = 0;
  lauf(f, 1, { laeuft: 2.2 });
  lauf(f, 3, { laeuft: 2.2 }, () => {
    for (const [n, { rotation: { x } }] of Object.entries(f.gelenke)) { spanne[n] ??= [9, -9]; spanne[n] = [Math.min(spanne[n][0], x), Math.max(spanne[n][1], x)]; }
    const { armL, armR, beinL, beinR } = f.gelenke;
    if (Math.abs(beinL.rotation.x - beinR.rotation.x) > 0.3) { bilder++; if (Math.sign(armL.rotation.x - armR.rotation.x) === -Math.sign(beinL.rotation.x - beinR.rotation.x)) gegen++; }
  });
  for (const s of ['L', 'R']) {
    assert.ok(spanne[`knie${s}`][1] <= 0 && spanne[`knie${s}`][0] < -0.7, `Knie ${s}: ${spanne[`knie${s}`]}`);
    assert.ok(spanne[`unterarm${s}`][0] > 0.05 && spanne[`unterarm${s}`][1] < 1.3, `Ellbogen ${s}: ${spanne[`unterarm${s}`]}`);
    assert.ok(spanne[`bein${s}`][1] > 0.3 && spanne[`bein${s}`][0] < -0.3, `Bein ${s}: ${spanne[`bein${s}`]}`);
  }
  assert.ok(gegen / bilder > 0.9, `${gegen} von ${bilder}`);
});

test('Losgehen, anhalten, spielen: kein Gelenk springt', () => mitZufall(12, () => {
  const f = figur();
  let vorher = null, groesster = 0;
  const namen = Object.keys(f.gelenke);
  let wo = '';
  const messen = () => { const jetzt = alle(f); if (vorher) jetzt.forEach((w, i) => { const d = Math.abs(w - vorher[i]); if (d > groesster) { groesster = d; wo = `${namen[Math.floor(i / 5)]} ${'xyzxy'[i % 5]}`; } }); vorher = jetzt; };
  for (const [sekunden, was] of [[4, {}], [2, { laeuft: 2.4 }], [0.4, {}], [1, { laeuft: 1.2 }], [3, { art: 'spielen' }], [1.5, { laeuft: 2.2 }], [30, {}]]) lauf(f, sekunden, was, messen);
  assert.ok(groesster < 0.18, `grösste Änderung in einem Bild ${groesster.toFixed(3)} (${wo})`);
}));

test('Am Automaten und am Tisch bleibt die Spielhaltung', () => mitZufall(3, () => {
  const f = figur(), { armL, armR, unterarmL, unterarmR } = f.gelenke, nah = (a, b) => assert.ok(Math.abs(a - b) < 0.03, `${a} statt ${b}`);
  lauf(f, 3, { art: 'spielen' });
  for (let k = 0; k < 20; k++) { lauf(f, 1, { art: 'spielen' }); nah(armL.rotation.x, 0.75); nah(armR.rotation.x, 0.7); nah(unterarmL.rotation.x, 0.35); nah(unterarmR.rotation.x, 0.35); }
  haltung(f, BILD, { art: 'spielen', zug: 1 });
  nah(armR.rotation.x, 1.5);
}));

test('Stehen: ruhig, aber abwechslungsreich, und nicht alle gleich', () => mitZufall(8, () => {
  const [a, b] = [figur(), figur()], kopf = [];
  let bewegt = 0, vorher = null, verschieden = 0;
  lauf(a, 60, {}, () => { haltung(b, BILD, {}); kopf.push(a.gelenke.kopf.rotation.y); const jetzt = alle(a); if (vorher) bewegt += Math.max(...jetzt.map((w, i) => Math.abs(w - vorher[i]))); vorher = jetzt; if (Math.abs(a.gelenke.kopf.rotation.y - b.gelenke.kopf.rotation.y) > 0.1) verschieden++; });
  assert.ok(Math.max(...kopf) - Math.min(...kopf) > 0.5, 'schaut sich um');
  assert.ok(bewegt / 60 < 1.2, `zappelt nicht: ${(bewegt / 60).toFixed(2)} rad pro Sekunde`);
  assert.ok(verschieden > 600, 'zwei Leute bewegen sich nicht im Gleichtakt');
}));

test('Mit „weniger Bewegung“ stehen alle still', () => {
  for (const art of ['stehen', 'personal', 'security', 'croupier', 'spielen']) {
    const f = figur();
    lauf(f, 2, { art, ruhig: true });
    const vorher = alle(f);
    lauf(f, 20, { art, ruhig: true });
    alle(f).forEach((w, i) => assert.ok(Math.abs(w - vorher[i]) < 1e-3, art));
  }
});

test('Bewaffnete halten beide Arme fest, im Stehen und im Gehen, und schauen sich dabei um', () => mitZufall(6, () => {
  const f = { ...figur(), bewaffnet: true }, kopf = [], arme = [], beine = [];
  lauf(f, 3, { art: 'eintreiber' });
  for (const [sekunden, was] of [[25, { art: 'eintreiber' }], [8, { laeuft: 1.6 }], [3, {}]]) lauf(f, sekunden, was, () => {
    const { armL, armR, unterarmL, unterarmR, kopf: k, beinL } = f.gelenke;
    arme.push([armL, armR, unterarmL, unterarmR].flatMap(({ rotation: r }) => [r.x, r.y, r.z]));
    kopf.push(k.rotation.y);
    beine.push(beinL.rotation.x);
  });
  arme[0].forEach((_, i) => { const w = arme.map((a) => a[i]); assert.ok(Math.max(...w) - Math.min(...w) < 0.03, `Arm ${i} bewegt sich um ${(Math.max(...w) - Math.min(...w)).toFixed(3)}`); });
  assert.ok(Math.max(...kopf) - Math.min(...kopf) > 0.5, 'der Kopf bleibt frei');
  assert.ok(Math.max(...beine) - Math.min(...beine) > 0.6, 'die Beine gehen normal');
}));

test('Stock oder Tasche: die linke Hand hält sie immer, die rechte spielt', () => mitZufall(4, () => {
  for (const was of ['stock', 'tasche']) {
    const f = { ...figur(), [was]: true }, links = [];
    lauf(f, 3, {});
    for (const [sekunden, wie] of [[8, {}], [3, { laeuft: 1.5 }], [4, { art: 'spielen' }]]) lauf(f, sekunden, wie, () => { const { armL, unterarmL } = f.gelenke; links.push(armL.rotation.x + unterarmL.rotation.x); });
    assert.ok(Math.max(...links) - Math.min(...links) < 0.12, `${was} schwankt um ${(Math.max(...links) - Math.min(...links)).toFixed(2)}`);
    haltung(f, BILD, { art: 'spielen', zug: 1 });
    assert.ok(Math.abs(f.gelenke.armR.rotation.x - 1.5) < 0.05, 'die rechte zieht den Hebel');
  }
}));

test('Ein Rock wird beim Gehen so weit, dass die Beine darunter bleiben', () => {
  for (const rock of [{ saum: -0.42, platz: 0.2 }, { saum: -0.88, platz: 0.275 }]) {
    const { saum, platz } = rock, f = { ...figur(), rock };
    f.gelenke.rock = { rotation: dreh(), position: dreh(), scale: { x: 1, y: 1, z: 1 } };
    lauf(f, 1, { laeuft: 1.6 });
    let heraus = 0, weiteste = 0;
    lauf(f, 4, { laeuft: 1.6 }, () => {
      const { rock, ...G } = f.gelenke;
      weiteste = Math.max(weiteste, rock.scale.z);
      for (const s of ['L', 'R']) { // Bein auf Höhe des Saums
        const h = G[`bein${s}`].rotation.x, l = MASSE.ansatz - saum, vor = l <= MASSE.schenkel ? l * Math.sin(h) : MASSE.schenkel * Math.sin(h) + (l - MASSE.schenkel) * Math.sin(h + G[`knie${s}`].rotation.x);
        heraus = Math.max(heraus, Math.abs(vor + rock.position.z) + 0.06 - platz * rock.scale.z);
      }
    });
    assert.ok(heraus < 0.001, `Saum ${saum}: Bein ragt ${(heraus * 100).toFixed(1)} cm heraus`);
    assert.ok(weiteste < 1.6, `Rock wird ${weiteste.toFixed(2)}-mal so weit`);
  }
});
