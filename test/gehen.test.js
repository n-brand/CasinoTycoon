import test from 'node:test';
import assert from 'node:assert/strict';
import { leuteBauen, umgebungLesen, ABSTAND } from '../js/teile/gehen.js';
import { zufall } from '../tools/simulation.js';

const p = (x, z) => ({ x, z });
const mensch = (x, z, mehr = {}) => ({ ort: p(x, z), ...mehr });
const weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Lässt die Zeit laufen und misst bei jedem Bild den kleinsten Abstand zwischen allen, die gerade da sind.
function laufen(leute, menschen, sekunden, { steht = [], jeBild } = {}) {
  let kleinster = Infinity;
  for (let k = 1; k <= sekunden * 60; k++) {
    leute.schritt(1 / 60);
    jeBild?.(k / 60);
    const orte = [...[...menschen].filter((m) => m.da).map((m) => m.ort), ...steht];
    for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) kleinster = Math.min(kleinster, weit(orte[i], orte[j]));
  }
  return kleinster;
}
const genugAbstand = (d) => assert.ok(d >= ABSTAND - 1e-6, `kleinster Abstand ${d.toFixed(3)} m`);

test('Zwei gehen aufeinander zu: beide kommen genau an und kommen sich nicht zu nah', () => {
  const leute = leuteBauen([-5, -3, 5, 3]), a = mensch(-4, 0), b = mensch(4, 0);
  leute.schicken(a, [p(4, 0)]);
  leute.schicken(b, [p(-4, 0)]);
  genugAbstand(laufen(leute, [a, b], 7));
  assert.deepEqual([a.ort, b.ort], [p(4, 0), p(-4, 0)]);
  assert.equal(leute.ausnahmen, 0);
});

test('Wer steht, bleibt stehen, die anderen gehen einen kleinen Bogen', () => {
  const leute = leuteBauen([-5, -3, 5, 3]), steht = [p(0, 0)], wartet = mensch(1.5, 0.1), a = mensch(-4, 0);
  leute.einrichten({ steht });
  leute.schicken(wartet, [p(1.5, 0.1)], { gleich: true });
  leute.schicken(a, [p(4, 0)]);
  let strecke = 0, vorher = p(-4, 0), seite = 0;
  genugAbstand(laufen(leute, [a, wartet], 6, { steht, jeBild: () => { strecke += weit(a.ort, vorher); vorher = { ...a.ort }; seite = Math.max(seite, Math.abs(a.ort.z)); } }));
  assert.deepEqual([a.ort, wartet.ort], [p(4, 0), p(1.5, 0.1)]);
  assert.ok(strecke < 9 && seite < 1.4, `Umweg: ${strecke.toFixed(2)} m statt 8 m, ${seite.toFixed(2)} m zur Seite`);
});

test('Engstelle: es passt nur einer durch, der andere lässt ihn vor', () => {
  // Links und rechts sitzen Spieler, dazwischen 1.3 m wie zwischen zwei Pokertischen
  const leute = leuteBauen([-4, -5, 4, 5]), steht = [p(-0.65, 0), p(0.65, 0)];
  leute.einrichten({ steht, moebel: [[-2.6, 0, 1.6, 1], [2.6, 0, 1.6, 1]] });
  const a = mensch(0, 4), b = mensch(0, -4), c = mensch(0.7, 4);
  leute.schicken(a, [p(0, -4)]);
  leute.schicken(b, [p(0, 4)]);
  leute.schicken(c, [p(0.7, -4)]);
  genugAbstand(laufen(leute, [a, b, c], 9, { steht }));
  assert.deepEqual([a.ort, b.ort, c.ort], [p(0, -4), p(0, 4), p(0.7, -4)]);
  assert.equal(leute.ausnahmen, 0);
});

test('Möbel stehen im Weg: niemand läuft hindurch, auch nicht beim Ausweichen', () => {
  const leute = leuteBauen([-5, -5, 5, 5]), a = mensch(-4, 0), b = mensch(4, 0.4), tisch = [0, 0.8, 1.2, 1.5];
  leute.einrichten({ moebel: [tisch] });
  leute.schicken(a, [p(4, 0.4)]);
  leute.schicken(b, [p(-4, 0)]);
  let nah = Infinity;
  genugAbstand(laufen(leute, [a, b], 9, { jeBild: () => { for (const { ort } of [a, b]) nah = Math.min(nah, Math.hypot(Math.max(0, Math.abs(ort.x - tisch[0]) - tisch[2]), Math.max(0, Math.abs(ort.z - tisch[1]) - tisch[3]))); } }));
  assert.ok(nah > 0.2, `Abstand zum Tisch ${nah.toFixed(2)} m`);
  assert.deepEqual([a.ort, b.ort], [p(4, 0.4), p(-4, 0)]);
});

test('Durch eine Tür: dort zählen Möbel nicht, auch nicht auf dem Rückweg', () => {
  // Kabine mit geschlossener Tür wie bei den Toiletten
  const leute = leuteBauen([-4, -4, 4, 4]), a = mensch(3, 3);
  leute.einrichten({ moebel: [[-0.65, -3, 0.03, 0.75], [0.65, -3, 0.03, 0.75], [0, -2.26, 0.65, 0.03]] });
  leute.schicken(a, [p(0, -1.7), p(0, -3)], { tuer: true });
  laufen(leute, [a], 6);
  assert.deepEqual(a.ort, p(0, -3));
  leute.schicken(a, [p(0, -1.7), p(3, 3)], { verschwindet: true });
  laufen(leute, [a], 6);
  assert.equal(a.da, false);
  assert.equal(leute.ausnahmen, 0);
});

test('Aus der Halle hinaus auf die Strasse: die erste Strecke führt durch die geschlossene Tür', () => {
  // Fünf erscheinen fast gleichzeitig hinter der Glasfront, gehen durch die Tür, um einen Wartenden herum und verschwinden am Ende. tuer zählt vom Ende her, darum hier alle Strecken.
  const leute = leuteBauen([-5, -4, 5, 4]), steht = [p(0.1, 1.2)], gruppe = Array.from({ length: 5 }, () => mensch(0, -3));
  leute.einrichten({ steht, moebel: [[0, -1, 5, 0.05]] });
  gruppe.forEach((m) => { const weg = [p(0, 0), p(0, 2), p(4, 2)]; leute.schicken(m, weg, { erscheint: true, verschwindet: true, tuer: weg.length }); });
  let gesehen = 0, durch = 0;
  genugAbstand(laufen(leute, gruppe, 12, { steht, jeBild: () => { for (const m of gruppe) { if (m.da) gesehen |= 1 << gruppe.indexOf(m); if (m.da && Math.abs(m.ort.z + 1) < 0.05) durch = Math.max(durch, Math.abs(m.ort.x)); } } }));
  assert.equal(gesehen, 31, 'alle fünf waren zu sehen');
  assert.ok(gruppe.every((m) => !m.da && !m.unterwegs) && durch < 0.25, `durch die Tür, höchstens ${durch.toFixed(2)} m daneben`);
  assert.equal(leute.ausnahmen, 0);
});

test('Von der Strasse auf den Gehweg und zurück: auch wer ausserhalb der Fläche startet oder ankommt, findet hin', () => {
  // Fünf steigen am Strassenrand aus, zwei Leute stehen im Weg. Danach gehen sie zurück zum Wagen.
  const leute = leuteBauen([-6, -3, 6, 1]), steht = [p(0, 0), p(-1, -1)], wagen = (k) => p(-1.6 + k * 0.8, 2.6), gruppe = Array.from({ length: 5 }, (_, k) => mensch(wagen(k).x, wagen(k).z));
  leute.einrichten({ steht });
  gruppe.forEach((m, k) => leute.schicken(m, [p(0, 0.6), p(-3 + (k % 2) * 0.9, -2 + k * 0.4)]));
  genugAbstand(laufen(leute, gruppe, 9, { steht }));
  gruppe.forEach((m, k) => assert.deepEqual(m.ort, p(-3 + (k % 2) * 0.9, -2 + k * 0.4)));
  gruppe.forEach((m, k) => leute.schicken(m, [p(0, 0.6), wagen(k)], { verschwindet: true }));
  genugAbstand(laufen(leute, gruppe, 9, { steht }));
  assert.ok(gruppe.every((m) => !m.da) && leute.ausnahmen === 0, `${leute.ausnahmen} Ausnahmen`);
});

test('Tür: zwanzig kommen und gehen fast gleichzeitig, keiner erscheint in einem anderen', () => {
  const leute = leuteBauen([-7, -5, 7, 5]), herein = p(6.4, 1.7), hinaus = p(6.4, 2.3), menschen = [], ziele = new Map();
  const platz = (k) => p(-5 + (k % 5) * 1.3, -3 + Math.floor(k / 5) * 1.4);
  for (let k = 0; k < 10; k++) { const m = mensch(platz(k).x, platz(k).z); leute.schicken(m, [m.ort], { gleich: true }); menschen.push(m); }
  laufen(leute, menschen, 0.5);
  menschen.forEach((m) => leute.schicken(m, [p(3.8, 2.1), hinaus], { verschwindet: true }));
  for (let k = 0; k < 10; k++) { // neue Gäste auf dieselben Plätze
    const m = mensch(herein.x, herein.z), ziel = platz(k);
    leute.schicken(m, [p(3.8, 2.1), ziel], { erscheint: true });
    menschen.push(m);
    ziele.set(m, ziel);
  }
  let erster = 0, fertig = 0;
  genugAbstand(laufen(leute, menschen, 20, { jeBild: (t) => {
    if (!erster && menschen.slice(10).some((m) => m.da)) erster = t;
    if (!fertig && menschen.slice(0, 10).every((m) => !m.da) && [...ziele].every(([m, z]) => weit(m.ort, z) === 0)) fertig = t;
  } }));
  assert.ok(erster > 0 && erster < 1.5, `der erste kommt nach ${erster} s herein`);
  assert.ok(fertig > 0 && fertig < 14, `nach ${fertig.toFixed(1)} s ist alles aufgelöst`);
  assert.equal(leute.ausnahmen, 0);
});

test('Wer noch vor der Tür wartet, bleibt draussen, bis sie frei ist, auch mit neuem Ziel', () => {
  const leute = leuteBauen([-5, -3, 5, 3]), imWeg = mensch(4, 0.2), a = mensch(4, 0), b = mensch(4, 0);
  leute.schicken(imWeg, [p(4, 0.2)], { gleich: true });
  leute.schicken(a, [p(-3, 0)], { erscheint: true });
  leute.schicken(b, [p(-3, 1)], { erscheint: true });
  laufen(leute, [a, b, imWeg], 0.5);
  leute.schicken(a, [p(-3, -1)]);
  leute.schicken(b, [p(4, 0)], { verschwindet: true });
  laufen(leute, [a, b, imWeg], 0.5);
  assert.deepEqual([a.da, b.da, b.unterwegs], [false, false, false]);
  leute.schicken(imWeg, [p(0, 2)]);
  genugAbstand(laufen(leute, [a, b, imWeg], 6));
  assert.deepEqual([a.ort, a.da], [p(-3, -1), true]);
  assert.equal(leute.ausnahmen, 0);
});

test('Neues Ziel unterwegs: man dreht um und bleibt dabei auf Abstand', () => {
  // b folgt a dicht, als a umkehrt. c kommt beiden entgegen und biegt vor ihnen ab.
  const leute = leuteBauen([-6, -4, 6, 4]), a = mensch(-4, 0), b = mensch(-5, 0), c = mensch(5, 0.3);
  leute.schicken(a, [p(5, 0)]);
  leute.schicken(b, [p(5, 1.2)]);
  leute.schicken(c, [p(-5, 0.6)]);
  const bisher = laufen(leute, [a, b, c], 1.4);
  leute.schicken(a, [p(-5, 0)]);
  leute.schicken(c, [p(-1, -3)]);
  let sprung = 0, vorher = { ...a.ort };
  genugAbstand(Math.min(bisher, laufen(leute, [a, b, c], 8, { jeBild: () => { sprung = Math.max(sprung, weit(a.ort, vorher)); vorher = { ...a.ort }; } })));
  assert.deepEqual([a.ort, b.ort, c.ort], [p(-5, 0), p(5, 1.2), p(-1, -3)]);
  assert.ok(sprung < 0.08, `niemand springt: höchstens ${sprung.toFixed(3)} m je Bild`);
});

test('Aufrücken in der Warteschlange: auch wer noch geht, hält Abstand, bis der Vordere wirklich weg ist', () => {
  // b geht um a herum zum zweiten Warteplatz. Gerade dann soll a weiter (kann aber noch nicht, sein Ziel ist besetzt), und b bekommt den ersten Platz.
  for (let x = 1; x > -0.5; x -= 0.1) for (const z of [-0.9, -0.5]) {
    const leute = leuteBauen([-5, -4, 5, 4]), a = mensch(0, 0), c = mensch(0, 3), b = mensch(3, z);
    leute.schicken(a, [p(0, 0)], { gleich: true });
    leute.schicken(c, [p(0, 3)], { gleich: true });
    leute.schicken(b, [p(-0.85, 0)]);
    let kleinster = Infinity;
    for (let k = 0; k < 200 && b.ort.x > x; k++) kleinster = Math.min(kleinster, laufen(leute, [a, b, c], 1 / 60));
    leute.schicken(a, [p(0, 3)]);
    leute.schicken(b, [p(0, 0)]);
    genugAbstand(Math.min(kleinster, laufen(leute, [a, b, c], 1.2)));
  }
});

test('Neues Ziel neben jemandem, der gerade zur Tür hinausgeht: bis er weg ist, zählt er', () => {
  // a verschwindet in der Mitte. b soll kurz danach dort vorbei und wird knapp vorher umgeschickt: Start x, z, erstes Ziel x, z, neues Ziel x, z, nach so vielen Sekunden
  const faelle = [[-2, -1.3, 1.7, 1.3, -3.1, 0.1, 1.267], [0.6, 2.5, 0, -2.6, -2.9, 1.5, 1.233], [2.8, -0.2, -3.6, 0.1, -3.7, 1, 1.233], [-0.6, -2.6, 0.7, 3.3, -1.6, -1.5, 1.483],
    [-1.3, -2, 0.8, 2.6, -3.4, -1.6, 1.383], [-2.5, 1, 2.1, -1, 2.5, -1.9, 1.267], [2.3, -0.1, -3.6, -0.4, -0.8, 3.6, 1.317], [-0.4, 2.9, 0.7, -3, 0, 2.6, 1.45]];
  for (const [x, z, nx, nz, zx, zz, wann] of faelle) {
    const leute = leuteBauen([-5, -4, 5, 4]), a = mensch(-3, 0), b = mensch(x, z);
    leute.schicken(a, [p(0, 0)], { verschwindet: true });
    leute.schicken(b, [p(nx, nz)]);
    const bisher = laufen(leute, [a, b], wann);
    leute.schicken(b, [p(zx, zz)]);
    genugAbstand(Math.min(bisher, laufen(leute, [a, b], 1)));
  }
});

test('Stellt sich jemand neu in den Weg, weichen auch die aus, die schon gehen', () => {
  const leute = leuteBauen([-6, -4, 6, 4]), a = mensch(-5, 0), steht = [p(1, 0)];
  leute.schicken(a, [p(5, 0)]);
  laufen(leute, [a], 1);
  leute.einrichten({ steht, moebel: [[3, 1, 0.5, 0.9]] });
  genugAbstand(laufen(leute, [a], 6, { steht }));
  assert.deepEqual(a.ort, p(5, 0));
});

test('Wer angehalten wird, bleibt sofort stehen, und alle anderen gehen um ihn herum', () => {
  const leute = leuteBauen([-6, -3, 6, 3]), a = mensch(-4, 0), b = mensch(-5.2, 0), c = mensch(5, 0);
  leute.schicken(a, [p(5, 1)]);
  leute.schicken(b, [p(4, 0)]);
  leute.schicken(c, [p(-5, 0)]);
  const bisher = laufen(leute, [a, b, c], 1.5);
  leute.anhalten(a);
  const hier = { ...a.ort };
  genugAbstand(Math.min(bisher, laufen(leute, [a, b, c], 7)));
  assert.deepEqual([a.ort, b.ort, c.ort], [hier, p(4, 0), p(-5, 0)]);
  assert.ok(a.da && !a.unterwegs && !a.laeuft);
  leute.schicken(a, [p(5, 1)]); // und geht auf Wunsch wieder weiter
  laufen(leute, [a, b, c], 6);
  assert.deepEqual(a.ort, p(5, 1));
});

test('Wer in die andere Richtung schaut, dreht sich um, bevor er losgeht', () => {
  const weg = (dreh) => {
    const leute = leuteBauen([-5, -3, 5, 3]), a = mensch(0, 0, { dreh });
    leute.schicken(a, [p(0, 0)], { gleich: true });
    leute.schicken(a, [p(4, 0)]);
    laufen(leute, [a], 0.3);
    return { gegangen: weit(a.ort, p(0, 0)), richtung: a.richtung };
  };
  const vor = weg(-Math.PI / 2), zurueck = weg(Math.PI / 2); // vorne ist -z, nach +x schaut man also bei -90 Grad
  assert.ok(vor.gegangen > 0.15 && zurueck.gegangen < 0.08, `${vor.gegangen.toFixed(2)} und ${zurueck.gegangen.toFixed(2)} m`);
  for (const { richtung } of [vor, zurueck]) assert.ok(Math.abs(richtung + Math.PI / 2) < 0.1, 'die Richtung steht schon vor dem ersten Schritt fest');
});

test('Umgebung lesen: Möbel und Stehende kommen aus dem gebauten Raum, Teppich und Lampen zählen nicht', () => {
  // Nachgebaute Three.js-Objekte: ein Kasten aus zwölf Dreiecken, irgendwo im Raum
  const objekt = (x, z, mehr = {}) => ({ visible: true, userData: {}, children: [], matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1] }, ...mehr });
  const kasten = (x, z, b, y0, y1, t, mehr) => {
    const e = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? b : -b, i & 2 ? y1 : y0, i & 4 ? t : -t]);
    const ecken = [[0, 1, 3, 0, 3, 2], [4, 6, 7, 4, 7, 5], [0, 4, 5, 0, 5, 1], [2, 3, 7, 2, 7, 6], [0, 2, 6, 0, 6, 4], [1, 5, 7, 1, 7, 3]].flat().map((i) => e[i]);
    return objekt(x, z, { isMesh: true, geometry: { index: null, attributes: { position: { count: ecken.length, getX: (i) => ecken[i][0], getY: (i) => ecken[i][1], getZ: (i) => ecken[i][2] } } }, ...mehr });
  };
  const figur = (x, z, mehr) => objekt(x, z, { userData: { mensch: true }, children: [kasten(x, z, 0.2, 0, 1.8, 0.2)], ...mehr });
  const raum = objekt(0, 0, { children: [
    kasten(0, 0, 1.5, 0, 0.9, 0.7), kasten(-3, 0, 1, 0, 0.05, 2), kasten(3, 0, 0.5, 2.4, 2.6, 0.5), kasten(0, 2.5, 0.4, 0, 1, 0.4, { visible: false }),
    figur(0, -1.1), objekt(0, 0, { children: [figur(3, 2)] }), figur(-4, 2, { visible: false }),
  ] });
  const { moebel, steht } = umgebungLesen(raum);
  assert.deepEqual(steht, [p(0, -1.1), p(3, 2)]);
  const am = (x, z) => moebel.some(([mx, mz, b, t]) => Math.abs(x - mx) <= b + 0.05 && Math.abs(z - mz) <= t + 0.05);
  for (const [x, z] of [[-1.5, -0.7], [1.5, 0.7], [0, 0], [1.4, -0.3], [-0.7, 0.65]]) assert.ok(am(x, z), `Tisch bei ${x}, ${z}`);
  for (const [x, z] of [[1.8, 0], [0, 1], [-3, 0], [3, 0], [0, 2.5], [0, -1.1]]) assert.ok(!am(x, z), `frei bei ${x}, ${z}`);
});

test('Umgebung: ein Gerät mit eigenem Umriss zählt als einfaches Rechteck, seine vielen Teile werden nicht gelesen', () => {
  const teil = { visible: true, isMesh: true, userData: {}, children: [], get geometry() { throw new Error('Teile gelesen'); } };
  const automat = { visible: true, userData: { umriss: [-0.5, -0.8, 0.5, 0.4] }, children: [teil], matrixWorld: { elements: [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1] } }; // bei (2, 1), um 90 Grad gedreht: vorne (-z) zeigt nach -x
  const { moebel } = umgebungLesen({ visible: true, userData: {}, children: [automat], matrixWorld: automat.matrixWorld }), x = moebel.map((m) => m[0]), z = moebel.map((m) => m[1]);
  const nah = (a, b) => assert.ok(Math.abs(a - b) < 0.06, `${a} statt ${b}`);
  nah(Math.min(...x), 1.2); nah(Math.max(...x), 2.4); nah(Math.min(...z), 0.5); nah(Math.max(...z), 1.5);
  for (let a = 1.25; a < 2.4; a += 0.1) for (let b = 0.55; b < 1.5; b += 0.1) assert.ok(moebel.some(([mx, mz]) => Math.abs(mx - a) <= 0.1 && Math.abs(mz - b) <= 0.1), `Lücke bei ${a}, ${b}`);
});

test('Umgebung: ein Tisch gibt seine belegten Punkte an, nur der Croupier daran wird noch gelesen', () => {
  const matrixWorld = { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, -2, 1] }, teil = { visible: true, isMesh: true, userData: {}, children: [], get geometry() { throw new Error('Teile gelesen'); } };
  const croupier = { visible: true, userData: { mensch: true }, children: [teil], matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, -3, 1] } };
  const tisch = { visible: true, userData: { felder: [[0, 0], [0.5, 0], [0, 0.5]] }, children: [{ visible: true, userData: {}, children: [teil] }, croupier], matrixWorld };
  const { moebel, steht } = umgebungLesen({ visible: true, userData: {}, children: [tisch], matrixWorld });
  assert.deepEqual(moebel.map(([x, z]) => [x, z]).sort(), [[3, -1.5], [3, -2], [3.5, -2]]);
  assert.deepEqual(steht, [p(3, -3)]);
});

test('Begehbar: neben Möbeln ist Abstand für den Körper, Menschen zählen nicht, ausserhalb ist nichts', () => {
  const leute = leuteBauen([-5, -3, 5, 3]);
  leute.einrichten({ moebel: [[0, 0, 0.5, 0.5]], steht: [p(3, 0)] });
  for (const [x, z, soll] of [[0, 0, false], [0.6, 0, false], [1, 0, true], [3, 0, true], [9, 0, false]]) assert.equal(leute.begehbar(p(x, z)), soll, `${x}, ${z}`);
});

test('Niemand hängt fest: ist der Platz dauerhaft besetzt, geht es nach ein paar Sekunden trotzdem weiter', () => {
  const leute = leuteBauen([-5, -3, 5, 3]), a = mensch(-4, 0), stur = mensch(3, 0);
  leute.schicken(stur, [p(3, 0)], { gleich: true });
  leute.schicken(a, [p(3, 0)]);
  laufen(leute, [a, stur], 9);
  assert.deepEqual(a.ort, p(3, 0));
  assert.equal(leute.ausnahmen, 1);
});

test('Ein Schritt mit grosser Pause bringt niemanden durcheinander', () => {
  const leute = leuteBauen([-5, -3, 5, 3]), a = mensch(-4, 0), b = mensch(4, 0);
  leute.schicken(a, [p(4, 0)]);
  leute.schicken(b, [p(-4, 0)], { verschwindet: true });
  leute.schritt(0.1);
  leute.schritt(60);
  assert.deepEqual(a.ort, p(4, 0));
  assert.equal(b.da, false);
  assert.ok(!a.laeuft && !a.unterwegs);
});

// ---- Volle Zimmer über längere Zeit. Masse wie in halle.js und einrichtung.js. ----
// Kleiner Ersatz für Spiel und Halle: Gäste kommen, warten auf einen freien Platz, bleiben eine Weile und gehen wieder.
function betrieb({ leute, steht, tuer, hinaus = tuer, treff, plaetze, warteplatz, minuten, jeSekunde, bleiben, seed }) {
  const rng = zufall(seed), gaeste = [], figuren = new Set(), dauer = [];
  let kleinster = Infinity, stillstand = 0, meiste = 0, rechnen = 0, laengste = 0, uhr = 0;
  const los = (g, weg, opt) => { g.ziel = weg.at(-1); g.seit = uhr; leute.schicken(g, weg, opt); };
  for (let k = 0; k < minuten * 3600; k++) {
    uhr = k / 60;
    if (k % 6 === 0) { // die Spiellogik rechnet zehnmal pro Sekunde
      const wartend = () => gaeste.filter((g) => g.platz === null);
      if (rng() < jeSekunde / 10 && wartend().length < 5) { const g = mensch(tuer.x, tuer.z, { platz: null, reihe: -1, neu: true, tempo: 2 + rng() * 0.5 }); gaeste.push(g); figuren.add(g); }
      for (const g of [...gaeste]) if (g.platz !== null && uhr > g.bis) { // fertig: aufstehen und hinaus
        gaeste.splice(gaeste.indexOf(g), 1);
        const { weg, ende } = plaetze[g.platz];
        los(g, ende ?? [...weg].reverse().concat(treff, hinaus), { verschwindet: true, tuer: ende?.length });
      }
      const belegt = new Set(gaeste.map((g) => g.platz)), frei = plaetze.map((_, i) => i).filter((i) => !belegt.has(i));
      wartend().forEach((g) => {
        if (!frei.length) return;
        g.platz = frei.splice(Math.floor(rng() * frei.length), 1)[0];
        g.bis = uhr + bleiben * (0.3 + 1.4 * rng());
        los(g, [...(g.neu ? [treff] : []), ...plaetze[g.platz].weg, plaetze[g.platz].ort], { erscheint: g.neu });
        g.neu = false;
      });
      wartend().forEach((g, i) => { if (g.reihe !== i) { los(g, [...(g.neu ? [treff] : []), warteplatz(i)], { erscheint: g.neu }); g.reihe = i; g.neu = false; } });
    }
    const vorher = performance.now();
    leute.schritt(1 / 60);
    const ms = performance.now() - vorher;
    rechnen += ms;
    laengste = Math.max(laengste, ms);
    for (const g of figuren) {
      g.still = g.unterwegs && g.da && g.laeuft < 0.05 ? (g.still ?? 0) + 1 / 60 : 0;
      stillstand = Math.max(stillstand, g.still);
      if (g.unterwegs || g.fertig === g.seit) continue;
      g.fertig = g.seit;
      dauer.push(uhr - g.seit);
      if (g.da) assert.ok(weit(g.ort, g.ziel) === 0, 'steht genau an seinem Platz');
      else figuren.delete(g);
    }
    const orte = [...[...figuren].filter((g) => g.da).map((g) => g.ort), ...steht];
    meiste = Math.max(meiste, orte.length);
    for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) kleinster = Math.min(kleinster, weit(orte[i], orte[j]));
  }
  for (const g of figuren) assert.ok(!g.unterwegs || uhr - g.seit < 25, 'niemand ist ewig unterwegs');
  dauer.sort((a, b) => a - b);
  return { kleinster, stillstand, meiste, wege: dauer.length, median: dauer[Math.floor(dauer.length / 2)], laengster: dauer.at(-1), ausnahmen: leute.ausnahmen, rechnen: rechnen / minuten / 60, laengste };
}
const melden = (t, name, r) => t.diagnostic(`${name}: ${r.wege} Wege, bis zu ${r.meiste} Menschen, kleinster Abstand ${r.kleinster.toFixed(3)} m, Ausnahmen ${r.ausnahmen}, Weg im Mittel ${r.median.toFixed(1)} s, längster ${r.laengster.toFixed(1)} s, längster Halt ${r.stillstand.toFixed(1)} s, Rechenzeit ${r.rechnen.toFixed(1)} ms je Sekunde, höchstens ${r.laengste.toFixed(1)} ms am Stück`);

const TISCHE = {
  poker: { abstand: 5.4, sitze: [[-1.1, 1.25], [0, 1.4], [1.1, 1.25], [-2.05, 0.2], [2.05, 0.2]], croupier: [0, -1.25], moebel: [0, 0, 1.3, 0.96] },
  roulette: { abstand: 5.4, sitze: [[-0.2, 1.2], [0.6, 1.2], [1.4, 1.2], [2.05, 0]], croupier: [0.3, -1.1], moebel: [0, 0, 1.65, 0.8] },
  blackjack: { abstand: 4.2, sitze: [-0.95, 0, 0.95].map((a) => [Math.sin(a) * 1.62, Math.cos(a) * 1.62]), croupier: [0, -0.42], moebel: [0, 0.5, 1, 0.6] },
};
function spielzimmer(art, n) {
  const { abstand, sitze, croupier, moebel } = TISCHE[art], spalten = Math.ceil(Math.sqrt(n)), reihen = Math.ceil(n / spalten);
  const W = Math.max(11, spalten * abstand + 2.4), D = reihen * 3.7 + 5.4, gang = abstand / 2 + 0.1;
  const tische = Array.from({ length: n }, (_, k) => [((k % spalten) - (spalten - 1) / 2) * abstand, -D / 2 + 2.3 + Math.floor(k / spalten) * 3.7]);
  const personal = [[-W / 2 + 0.5, D / 2 - 2.7], [-W / 2 + 0.8, -D / 2 + 0.95], [W / 2 - 0.5, D / 2 - 0.95], [-W / 2 + 0.5, D / 2 - 1.7], [-W / 2 + 0.5, D / 2 - 0.75]];
  const steht = [...tische.map(([x, z]) => p(x + croupier[0], z + croupier[1])), ...personal.map(([x, z]) => p(x, z))], leute = leuteBauen([-W / 2, -D / 2, W / 2, D / 2]);
  leute.einrichten({ steht, moebel: tische.map(([x, z]) => [x + moebel[0], z + moebel[1], moebel[2], moebel[3]]) });
  const plaetze = tische.flatMap(([x, z]) => sitze.map(([sx, sz]) => { const seite = x + (sx < 0 ? -gang : gang); return { ort: p(x + sx, z + sz), weg: [p(seite, D / 2 - 2.9), p(seite, z + 2.05)] }; }));
  return { leute, steht, plaetze, tuer: p(W / 2 - 0.4, D / 2 - 2.7), hinaus: p(W / 2 - 0.4, D / 2 - 2.1), treff: p(W / 2 - 3.2, D / 2 - 2.9), warteplatz: (i) => p(W / 2 - 3.6 - i * 0.85, D / 2 - 0.35) };
}

for (const [art, n, jeSekunde, bleiben] of [['poker', 6, 1.4, 18], ['roulette', 8, 1.4, 18], ['blackjack', 8, 1.6, 12]]) {
  test(`Volles Zimmer mit ${n} Tischen, ${art}: acht Minuten Kommen und Gehen`, (t) => {
    const r = betrieb({ ...spielzimmer(art, n), minuten: 8, jeSekunde, bleiben, seed: 31 });
    melden(t, art, r);
    genugAbstand(r.kleinster);
    assert.ok(r.wege > 1000, `${r.wege} Wege`);
    assert.ok(r.ausnahmen <= r.wege / 500, `${r.ausnahmen} Ausnahmen`);
    assert.ok(r.laengster < 20 && r.stillstand < 6, `längster Weg ${r.laengster.toFixed(1)} s, längster Halt ${r.stillstand.toFixed(1)} s`);
  });
}

test('Eingang von aussen: Andrang auf dem Gehweg vor zwei Schiebetüren', (t) => {
  // Je Tür warten zwei Gäste versetzt nebeneinander, 0.8 bis 1 m auseinander. Sie gehen durch die Glasflügel und verschwinden erst in der Halle dahinter.
  // Wer noch keinen Platz hat, steht nur 40 cm neben dem Laufweg.
  const W = 14, D = 11, vorne = -D / 2 + 7.4, z = -D / 2 + 0.12, tueren = [-1.7, 1.7], leute = leuteBauen([-W / 2 - 6, -D / 2 - 3.6, W / 2 + 5, vorne - 0.2]);
  const steht = [...[-1, 1].flatMap((s) => [p(s * 3.6, z + 1.9), p(s * 3.6, z + 0.8)]), p(W / 2 - 0.7, -D / 2 + 2.35), ...[0, 1, 2].map((k) => p(-W / 2 - 0.3 + k * 0.85, -D / 2 + 2.6 + (k % 2) * 0.5))];
  leute.einrichten({ steht, moebel: [
    [0, -D / 2, W / 2 + 6, 0.05], [0, z, 2.7, 0.03], // Wand und Glas, auch die Türflügel sind zu, solange niemand davor steht
    [W / 2 - 0.7, -D / 2 + 3, 0.43, 0.28], ...[-1, 0, 1].map((s) => [s * 3, z + 3.2, 0.05, 1.6]),
  ] });
  const plaetze = tueren.flatMap((x) => [-1, 1].map((s) => ({ ort: p(x + s * 0.42, z + (s < 0 ? 3 : 3.5)), weg: [p(x + s * 0.42, z + 5.6)], ende: [p(x + s * 0.36, z + 0.9), p(x + s * 0.36, z - 3.1)] })));
  const r = betrieb({ leute, steht, plaetze, tuer: p(W / 2 + 3.5, vorne - 1.4), treff: p(W / 2 - 0.5, vorne - 1.1), warteplatz: (i) => p(W / 2 - 0.5 - i * 0.85, vorne - 0.7), minuten: 5, jeSekunde: 1.6, bleiben: 2.5, seed: 7 });
  melden(t, 'Eingang', r);
  genugAbstand(r.kleinster);
  assert.ok(r.wege > 400, `${r.wege} Wege`);
  assert.ok(r.ausnahmen <= r.wege / 500, `${r.ausnahmen} Ausnahmen`);
  assert.ok(r.stillstand < 6, `längster Halt ${r.stillstand.toFixed(1)} s`);
});
