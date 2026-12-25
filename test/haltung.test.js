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
  for (const tempo of [0.8, 1.4, 2.2, 2.6]) for (const rock of [undefined, { saum: -0.42, platz: 0.2 }, { saum: -0.82, platz: 0.265 }]) {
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

// Kurzer Rock und Abendkleid. gelenke.rock.stoff: um wie viel der Saum vorne und hinten weiter ist als im Stehen, saum(): wie weit er damit reicht
const KURZ = { saum: -0.42, platz: 0.2 }, LANG = { saum: -0.82, platz: 0.265 }, IM_ROCK = [[KURZ, 0.8], [KURZ, 1.6], [KURZ, 2.4], [LANG, 0.8], [LANG, 1.4], [LANG, 1.75]]; // schneller geht im Abendkleid niemand
function imRock(rock) {
  const f = { ...figur(), rock };
  f.gelenke.rock = { rotation: dreh(), position: dreh(), stoff: [0, 0] };
  return { f, saum: () => f.gelenke.rock.stoff.map((w) => rock.platz * (1 + w)) };
}
test('Ein Rock gibt beim Gehen so weit nach, dass die Beine darunter bleiben', () => {
  for (const [rock, laeuft] of IM_ROCK) {
    const { f, saum } = imRock(rock), l = MASSE.ansatz - rock.saum;
    let heraus = 0, weiteste = 0;
    lauf(f, 5, { laeuft }, () => {
      const [vorne, hinten] = saum(), G = f.gelenke;
      weiteste = Math.max(weiteste, vorne / rock.platz, hinten / rock.platz);
      for (const s of ['L', 'R']) { // Bein auf Höhe des Saums, ein angehobener Fuss zählt mit. Am echten Modell prüft es figur.test.js.
        const h = G[`bein${s}`].rotation.x, u = h + G[`knie${s}`].rotation.x, a = Math.min(l / Math.cos(h), MASSE.schenkel), vor = a * Math.sin(h) + Math.min((l - a * Math.cos(h)) / Math.cos(u), MASSE.wade) * Math.sin(u);
        heraus = Math.max(heraus, vor + 0.06 - vorne, 0.06 - vor - hinten);
      }
    });
    assert.ok(heraus < 0.001, `Saum ${rock.saum}, ${laeuft} m/s: Bein ragt ${(heraus * 100).toFixed(1)} cm heraus`);
    assert.ok(weiteste < 1.8, `Rock wird ${weiteste.toFixed(2)}-mal so weit`);
  }
});
test('Ein Rock schwingt weich: er steht beim Gehen nie still, springt nicht und kommt beim Anhalten ruhig zur Ruhe', () => mitZufall(3, () => {
  for (const [rock, laeuft] of IM_ROCK.filter(([, tempo]) => tempo > 1)) {
    const { f, saum } = imRock(rock), bahn = [], wer = `Saum ${rock.saum}, ${laeuft} m/s`;
    const messen = (sekunden, tempo) => { bahn.length = 0; lauf(f, sekunden, { laeuft: tempo }, () => bahn.push(saum())); };
    const weg = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])), ruck = () => Math.max(...bahn.slice(2).map((c, i) => Math.max(...[0, 1].map((n) => Math.abs(c[n] - 2 * bahn[i + 1][n] + bahn[i][n])))));
    lauf(f, 1, {});
    messen(1, laeuft);
    assert.ok(ruck() < 0.008, `${wer}: beim Losgehen ruckt er um ${(ruck() * 100).toFixed(1)} cm von Bild zu Bild`);
    messen(3, laeuft);
    assert.ok(ruck() < 0.006, `${wer}: im Gehen ruckt er um ${(ruck() * 100).toFixed(1)} cm von Bild zu Bild`);
    const still = bahn.slice(1).filter((b, i) => weg(b, bahn[i]) < 0.0003).length / (bahn.length - 1);
    assert.ok(still < 0.12, `${wer}: steht in ${Math.round(still * 100)} % der Bilder still`);
    messen(1.5, 0);
    assert.ok(ruck() < 0.008, `${wer}: beim Anhalten ruckt er um ${(ruck() * 100).toFixed(1)} cm von Bild zu Bild`);
    assert.ok(f.gelenke.rock.stoff.every((w) => Math.abs(w) < 1e-6), `${wer}: hängt im Stehen gerade herunter`);
  }
}));
