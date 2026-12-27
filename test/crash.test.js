import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { CRASH } from '../js/balance.js';
import { SPIELE, absturzZiehen, flugZiehen, crashRunde } from '../js/spiele.js';
import { dauer } from '../js/zahlen.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const { anlauf: ANLAUF, risiko: RISIKO, tempo: TEMPO, schub: SCHUB } = CRASH, HOECHSTENS = SCHUB.gross.at(-1)[2];
const gleichmaessig = (n) => { let k = 0; return () => (k++ % n + 0.5) / n; }; // statt gewürfelt jede Zahl genau einmal, so stimmen Anteile bis auf 1/n
const fluege = (n, seed) => { const rng = zufall(seed); return Array.from({ length: n }, () => flugZiehen(rng)); };
// Chance, dass er u Sekunden nach dem Start noch fliegt, auf der Uhr des Flugs. Sie steht, solange ein Schub läuft.
const fliegtNoch = (h, u) => { const t = Math.max(0, u - ANLAUF), x = Math.min(t, RISIKO.bis); return (1 - h) * Math.exp(-RISIKO.danach * t - (RISIKO.anfang - RISIKO.danach) * (x - x * x / 2 / RISIKO.bis)); };

// ---- Rechnung ----
test('Absturz: in Sekunden ausgelost. So oft wie der Hausvorteil hebt er gar nicht ab, danach ist das Risiko am Anfang am grössten', () => {
  const n = 100_000;
  for (const h of [0.02, 0.08, 0.25]) {
    const rng = gleichmaessig(n), a = Array.from({ length: n }, () => absturzZiehen(h, rng)).sort((x, y) => x - y);
    assert.ok(a[0] >= 0 && a.every(Number.isFinite));
    const bis = (t) => a.filter((x) => x < t).length / n;
    nah(bis(ANLAUF), h, 2 / n, 'hebt nicht ab');
    nah(bis(ANLAUF / 2), h / 2, 2 / n, 'irgendwann im Anlauf');
    for (const t of [0.5, 0.9, 1.2, 1.8, 2.5, 5, 10, 25]) nah(bis(t), 1 - fliegtNoch(h, t), 2 / n, `abgestürzt nach ${t} s`);
  }
  assert.ok(RISIKO.anfang > RISIKO.danach);
  for (const u of [0, 1e-12, 0.5, 1 - 2 ** -53]) for (const h of [0.02, 0.25]) assert.ok(absturzZiehen(h, () => u) >= 0 && Number.isFinite(absturzZiehen(h, () => u)));
});

test('Flug: Nach dem Anlauf steigt der Faktor immer, springt nie und kommt in einer Sekunde höchstens auf das 32-fache', () => {
  assert.equal(HOECHSTENS, 32);
  for (const f of fluege(300, 11)) {
    const h = Array.from({ length: 1601 }, (_, k) => f.hoehe(k / 100));
    for (let k = 1; k <= 1600; k++) {
      const t = k / 100;
      if (t <= ANLAUF) { assert.equal(h[k], 0, 'im Anlauf'); continue; }
      assert.ok(h[k] > h[k - 1], `steigt bei ${t}`);
      assert.ok(h[k] - h[k - 1] < 0.053, `springt bei ${t}`);
      if (k > 100) assert.ok(h[k] - h[k - 100] < Math.log(HOECHSTENS) + 1e-9, `${Math.exp(h[k] - h[k - 100])}-fach in einer Sekunde`);
      nah((h[k] - h[k - 1]) * 100, f.tempo(t - 0.005), 0.3, 'Tempo ist das Wachstum pro Sekunde');
      nah(f.faktor(t), Math.exp(h[k]), 1e-9 * Math.exp(h[k]), 'Faktor');
    }
  }
});

test('Flug: Es ist immer derselbe, egal in welcher Reihenfolge man ihn anschaut', () => {
  for (let seed = 1; seed < 60; seed++) {
    const a = flugZiehen(zufall(seed)), b = flugZiehen(zufall(seed)), c = flugZiehen(zufall(seed));
    b.faktor(20); c.ab(3); c.wand(9);
    for (let t = 0; t < 20; t += 0.37) assert.deepEqual([b.faktor(t), c.faktor(t)], [a.faktor(t), a.faktor(t)]);
  }
});

test('Schub: Öfters schiesst er gleich am Anfang auf das 2- bis 6-fache, selten bis gegen das 32-fache', () => {
  const rng = zufall(21), n = 60_000;
  let gleich = 0, irgendwann = 0, mega = 0, hoechster = 0;
  for (let k = 0; k < n; k++) {
    const { flug, ende } = crashRunde(0.08, Infinity, rng);
    if (ende.t > 1.6 && flug.faktor(1.6) >= 1.9) gleich++;
    let mal = 1; // so viel höher war er höchstens als eine Sekunde davor
    for (let t = 0.6; t < Math.min(ende.t, 9); t += 0.1) mal = Math.max(mal, flug.faktor(t) / flug.faktor(Math.max(0, t - 1)));
    if (mal > 1.85) irgendwann++;
    if (mal > 9) mega++;
    hoechster = Math.max(hoechster, mal);
  }
  assert.ok(gleich / n > 0.05 && gleich / n < 0.12, `gleich am Anfang ${gleich / n}`);
  assert.ok(irgendwann / n > 0.09 && irgendwann / n < 0.2, `irgendwann ${irgendwann / n}`);
  assert.ok(mega / n > 1 / 400 && mega / n < 1 / 120, `mehr als 9-fach in einer Sekunde: jeder ${n / mega}.`);
  assert.ok(hoechster > 26 && hoechster <= HOECHSTENS + 1e-6, `höchstens ${hoechster}`);
});

test('Nichts lässt sich voraussehen: Weder Tempo noch Schübe hängen mit dem Absturz zusammen', () => {
  const rng = zufall(15), n = 60_000, spalten = { start: [], spaeter: [], nach1: [], nach3: [], absturz: [] };
  for (let k = 0; k < n; k++) {
    const { flug, uhr } = crashRunde(0.08, Infinity, rng), hoch = (u) => flug.hoehe(flug.wand(u));
    spalten.start.push(flug.tempo(flug.wand(0.8))); spalten.spaeter.push(flug.tempo(flug.wand(3))); spalten.nach1.push(hoch(1)); spalten.nach3.push(hoch(3));
    spalten.absturz.push(uhr);
  }
  const mittel = (l) => l.reduce((s, x) => s + x, 0) / l.length;
  const zusammenhang = (a, b) => { const [p, q] = [mittel(a), mittel(b)]; let ab = 0, aa = 0, bb = 0; a.forEach((x, i) => { ab += (x - p) * (b[i] - q); aa += (x - p) ** 2; bb += (b[i] - q) ** 2; }); return ab / Math.sqrt(aa * bb); };
  for (const was of ['start', 'spaeter', 'nach1', 'nach3']) nah(zusammenhang(spalten[was], spalten.absturz), 0, 4.5 / Math.sqrt(n), was);
});

test('Kein Moment ist besser: Jeder Ausstieg zahlt im Schnitt genau 1 - Hausvorteil, mitten in einem Schub weniger', () => {
  const rng = zufall(16), n = 70_000, h = 0.08;
  // Jede Regel sieht nur, was der Spieler sieht: Zeit, Faktor, Tempo und ob gerade ein Schub war. true = aussteigen.
  const regeln = {
    'gleich nach dem Abheben': () => true,
    'nach 1 Sekunde': ({ u }) => u >= 1,
    'nach 3 Sekunden': ({ u }) => u >= 3,
    'ab 1.1': ({ faktor }) => faktor >= 1.1,
    'ab 2': ({ faktor }) => faktor >= 2,
    'gleich nach dem ersten Schub': ({ schub }) => schub,
    'sobald er langsam wird': ({ tempo }) => tempo < 0.045,
    'sobald er schnell wird': ({ tempo }) => tempo > 0.12,
  };
  const namen = Object.keys(regeln), summe = namen.map(() => 0), quadrate = namen.map(() => 0);
  let mitten = 0;
  for (let k = 0; k < n; k++) {
    const f = flugZiehen(rng), offen = new Set(namen.keys());
    let vorher = 1;
    // Statt Abstürze auszulosen, zählt jeder Ausstieg so viel, wie er dort noch fliegt. Das ist viel genauer.
    for (let u = ANLAUF; offen.size; u += 0.1) {
      const t = f.wand(u), faktor = f.faktor(t), tempo = f.tempo(t), schub = faktor > vorher * 1.09;
      for (const i of offen) {
        if (u < 5 && !regeln[namen[i]]({ u, faktor, tempo, schub })) continue;
        offen.delete(i);
        const wert = faktor * fliegtNoch(h, u);
        summe[i] += wert; quadrate[i] += wert * wert;
      }
      vorher = faktor;
    }
    let s;
    for (let t = ANLAUF; !s && t < 5; t += 0.15) s = f.schub(t);
    const t = s ? (s.ab + s.ende) / 2 : 5;
    mitten += f.faktor(t) * fliegtNoch(h, f.uhr(t));
  }
  namen.forEach((name, i) => { const m = summe[i] / n; nah(m, 1 - h, 4 * Math.sqrt((quadrate[i] / n - m * m) / n) + 1e-9, name); });
  assert.ok(mitten / n < 1 - h - 0.06 && mitten / n > 0.5, `mitten im ersten Schub: ${mitten / n}`);
});

test('Gäste und Automatik steigen ab einem Faktor aus, und die Tabelle sagt, wie oft das klappt', () => {
  const rng = zufall(3), zeilen = SPIELE.crash.tabelle(0.08), n = 60_000, zahl = CRASH.ab.map(() => 0);
  assert.deepEqual(zeilen.map((z) => z.name), ['Ausstieg ab 1.2×', 'Ausstieg ab 1.5×', 'Ausstieg ab 2×', 'Ausstieg ab 3×', 'Ausstieg ab 5×', 'Ausstieg ab 10×']);
  for (const z of zeilen) nah(z.chance * z.faktor, 0.92, 1e-12, z.name);
  for (let k = 0; k < n; k++) { // wie oben: gezählt wird, wie oft er dort noch fliegt
    const f = flugZiehen(rng);
    CRASH.ab.forEach(([x], i) => { const t = f.ab(x); assert.ok(f.faktor(t) >= x - 1e-9 && !f.schub(t + 1e-9)); zahl[i] += fliegtNoch(0, f.uhr(t)) / n; });
  }
  CRASH.ab.forEach(([x, chance], i) => nah(zahl[i] / chance, 1, 0.012, `Ab ${x}× neu ausgezählt: ${zahl[i].toFixed(4)}`));
  const gesehen = new Set();
  for (let k = 0; k < 20_000; k++) {
    const r = SPIELE.crash.ziehen(0.25, rng), ab = Number(r.name.match(/^Ausstieg ab ([\d.]+)×$/)[1]);
    if (r.faktor) assert.ok(r.faktor >= ab && r.kurz === `${r.faktor}×`, r.kurz);
    else assert.ok(Number(r.kurz.match(/^Crash (\d+\.\d\d)$/)[1]) >= 1, r.kurz);
    gesehen.add(ab);
  }
  assert.equal(gesehen.size, CRASH.ab.length);
});

// ---- Eine Runde ohne Uhr und Anzeige ----
const finde = (passt, h = 0.08) => { for (let seed = 1; ; seed++) if (passt(crashRunde(h, Infinity, zufall(seed)))) return { seed, neu: (ziel) => crashRunde(h, ziel, zufall(seed)) }; };
const imSchub = (r, bis = r.ende.t) => { for (let t = 0; t < bis; t += 0.05) { const s = r.flug.schub(t); if (s) return s; } }; // der erste Schub vor dem Absturz

test('Runde: Aussteigen geht vom ersten Moment an, auch mitten im Schub, und zahlt, was da steht', () => {
  const weit = finde((r) => r.ende.t > 6 && r.absturz > 3 && imSchub(r)), s = imSchub(weit.neu());
  for (const t of [0, 0.2, 0.5, 1, 2.2, (s.ab + s.ende) / 2, 5.9]) {
    const r = weit.neu();
    r.aussteigen(t);
    assert.deepEqual(r.ende, { t, faktor: r.faktor(t) }, `nach ${t} s`);
    assert.equal(r.ende.faktor, Math.round(r.flug.faktor(t) * 100) / 100);
  }
  assert.equal(weit.neu().faktor(0.3), 1, 'im Anlauf gibt es den Einsatz zurück');
  const r = weit.neu();
  assert.equal(r.ende.faktor, 0, 'ohne Ausstieg stürzt er ab');
  assert.equal(r.absturz, r.faktor(r.ende.t), 'so hoch war er dabei');
  r.aussteigen(r.ende.t + 0.2);
  assert.equal(r.ende.faktor, 0, 'nach dem Absturz ist es zu spät');
  const zweimal = weit.neu();
  zweimal.aussteigen(1); zweimal.aussteigen(2);
  assert.equal(zweimal.ende.t, 1, 'nur der erste zählt');
});

test('Runde: Die Automatik steigt genau dort aus, wo er ruhig vorbeikommt, mitten in einem Schub erst an seinem Ende', () => {
  let ruhig = 0, schub = 0, knapp = 0;
  for (let seed = 1; seed < 4000; seed++) {
    const r = crashRunde(0.08, 2, zufall(seed)), ohne = crashRunde(0.08, Infinity, zufall(seed));
    if (!r.ende.faktor) { assert.ok(ohne.absturz < 2.01, `war schon ${ohne.absturz} hoch`); knapp++; continue; }
    assert.ok(r.ende.t < ohne.ende.t && r.ende.faktor >= 2);
    if (r.ende.faktor === 2) ruhig++;
    else { schub++; const s = r.flug.schub(r.ende.t - 1e-6); assert.ok(s && Math.abs(s.ende - r.ende.t) < 1e-9 && r.flug.faktor(s.ab) < 2, 'am Ende des Schubs, der ihn darüber brachte'); }
  }
  assert.ok(ruhig > 200 && schub > 400 && knapp > 2000, `${ruhig} ruhig, ${schub} im Schub, ${knapp} abgestürzt`);
  const beide = finde((r) => r.absturz > 4 && r.ende.t > 5).neu(3), frueh = beide.ende.t / 2;
  beide.aussteigen(frueh);
  assert.equal(beide.ende.t, frueh, 'von Hand geht auch früher');
});

test('Runde: Während eines Schubs stürzt er nie ab', () => {
  const rng = zufall(8);
  let schuebe = 0;
  for (let k = 0; k < 8000; k++) {
    const r = crashRunde(0.08, Infinity, rng);
    assert.equal(r.flug.schub(r.ende.t), undefined);
    nah(r.flug.wand(r.uhr), r.ende.t, 1e-9, 'Uhr des Flugs');
    const s = imSchub(r);
    if (s) { schuebe++; assert.ok(s.ende - s.ab >= SCHUB.dauer[0] && s.ende - s.ab <= SCHUB.dauer[1] + 1e-9 && s.ende <= r.ende.t); nah(r.flug.uhr(s.ab), r.flug.uhr(s.ende), 1e-9, 'die Uhr steht'); }
  }
  assert.ok(schuebe > 2000, `${schuebe}`);
});

// ---- Im Fenster: Knöpfe, Uhr, Bild und Geld. Eine kleine Bühne statt des Browsers, die Uhr läuft nur, wenn der Test es sagt. ----
const buehne = { zeit: 0, wecker: new Map(), bilder: new Map(), nr: 0, dialog: null, hoerer: {}, groesse: null, striche: [] };
const verlauf = { addColorStop() {} };
const stift = new Proxy({}, { get: (_, was) => (...wo) => { if (was === 'clearRect') buehne.striche = []; buehne.striche.push([was, ...wo]); return verlauf; }, set: () => true }); // schreibt mit, was gezeichnet wird
function element() {
  const stellen = {}, hoerer = {};
  return {
    dataset: {}, style: {}, textContent: '', value: '', disabled: false, isConnected: true, width: 0, height: 0, offsetHeight: 69, kinder: [],
    classList: { toggle() {}, add() {}, remove() {} }, querySelector: (was) => (stellen[was] ??= element()), querySelectorAll: () => [], getContext: () => stift,
    addEventListener(art, f) { hoerer[art] = f; }, setAttribute() {}, replaceChildren(...k) { this.kinder = k; }, click() { if (!this.disabled) hoerer.click(); },
  };
}
const streichen = (menge) => (id) => { menge.delete(id); };
Object.assign(globalThis, {
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1,
  document: { hidden: false, createElement: element, querySelector: () => buehne.dialog, addEventListener(art, f) { buehne.hoerer[art] = f; }, removeEventListener(art, f) { if (buehne.hoerer[art] === f) delete buehne.hoerer[art]; } },
  ResizeObserver: class { constructor(f) { buehne.groesse = (b, h) => f([{ contentRect: { width: b, height: h } }]); } observe() {} disconnect() {} },
  requestAnimationFrame: (f) => { buehne.bilder.set(++buehne.nr, f); return buehne.nr; }, cancelAnimationFrame: streichen(buehne.bilder),
  setTimeout: (f, ms = 0) => { buehne.wecker.set(++buehne.nr, { f, um: buehne.zeit + ms }); return buehne.nr; }, clearTimeout: streichen(buehne.wecker),
});
performance.now = () => buehne.zeit;
const { spielBauen } = await import('../js/selbstspielen.js');

// sekunden lang laufen lassen, bis etwas eintritt. bilder: zeichnet der Browser? Im Hintergrund nicht, und dort kommen Wecker nur einmal pro Sekunde.
function laufen(sekunden, { bilder = true, bis } = {}) {
  const ende = buehne.zeit + sekunden * 1000, takt = bilder ? 1000 / 60 : 1000;
  while (buehne.zeit < ende - 1e-6) {
    buehne.zeit += takt;
    for (const [id, w] of [...buehne.wecker]) if (w.um <= buehne.zeit) { buehne.wecker.delete(id); w.f(); }
    if (bilder) { const da = [...buehne.bilder.values()]; buehne.bilder.clear(); for (const f of da) f(buehne.zeit); }
    if (bis?.()) return true;
  }
  return false;
}
const still = () => buehne.wecker.size + buehne.bilder.size === 0;
// Eine Runde im Fenster mit echtem Spielstand. seed bestimmt Flug und Absturz.
function fenster(seed, { auto = '', gemessen = true } = {}) {
  Object.assign(buehne, { dialog: null, hoerer: {} }); buehne.wecker.clear(); buehne.bilder.clear(); document.hidden = false;
  const s = sp.neuerSpielstand(), i = sp.nummer('crash'), feld = element(), knoepfe = element(), ergebnis = element(), gebucht = [], toene = [];
  s.kasse = 1e12;
  while (s.zimmer.length <= i) sp.zimmerKaufen(s);
  s.kasse = 1e6;
  const spiel = spielBauen('crash', { feld, knoepfe, ergebnis, einsetzen: () => sp.einsetzen(s, i, 10), abrechnen: (f) => { gebucht.push(f); return sp.abrechnen(s, f); }, klang: (name) => toene.push(name), raum() {}, design: () => 2 });
  if (gemessen) buehne.groesse(640, 300);
  feld.querySelector('select').value = auto;
  spiel.aktualisieren(true);
  const [start, raus] = knoepfe.kinder, echt = Math.random;
  return {
    s, feld, start, raus, ergebnis, gebucht, toene, runde: crashRunde(s.zimmer[i].hausvorteil, Number(auto) || Infinity, zufall(seed)),
    starten() { Math.random = zufall(seed); try { start.click(); } finally { Math.random = echt; } },
    zahl: () => Number.parseFloat(feld.querySelector('b').textContent), fertig: () => !s.offen.betrag,
  };
}
// Genau einmal gebucht, der Einsatz ist weder verloren noch doppelt da
function einmal(w, faktor) {
  laufen(3);
  assert.equal(w.gebucht.length, 1, 'einmal abgerechnet');
  nah(w.gebucht[0], faktor, 1e-9, 'Faktor');
  assert.equal(w.s.offen.betrag, 0);
  nah(w.s.kasse, 9e5 + 1e5 * (faktor + 0.08), 1, 'Kasse');
  assert.equal(w.s.statistik.selbst.runden, 1);
}
// WEIT fliegt lange und kommt über 3, KURZ stürzt bald nach dem Abheben ab, NIE hebt gar nicht ab
const WEIT = finde((r) => r.absturz > 3 && r.absturz < 6 && r.ende.t > 6 && r.flug.faktor(4) > 1.2).seed, KURZ = finde((r) => r.ende.t > 1.2 && r.ende.t < 1.8).seed, NIE = finde((r) => r.ende.t < ANLAUF && r.ende.t > 0.1).seed;

test('Fenster: Aussteigen geht gleich nach dem Start und zahlt den angezeigten Faktor', () => {
  const w = fenster(WEIT);
  assert.deepEqual([w.start.textContent, w.start.disabled, w.raus.textContent, w.raus.disabled], ['Starten', false, 'Aussteigen', true]);
  w.starten();
  assert.deepEqual([w.fertig(), w.start.disabled, w.raus.textContent, w.raus.disabled], [false, true, 'Aussteigen', false], 'sofort, ohne Sperre');
  laufen(12, { bis: () => w.zahl() >= 1.5 });
  const da = w.zahl();
  w.raus.click();
  assert.equal(w.ergebnis.className, 'ergebnis gewonnen');
  assert.match(w.ergebnis.textContent, new RegExp(`^Ausgestiegen nach [\\d.]+\\s?s bei ${da.toFixed(2)}×: `));
  einmal(w, da);
  assert.deepEqual([w.start.disabled, w.raus.textContent, w.raus.disabled], [false, 'Aussteigen', true]);
  assert.ok(still(), 'danach steht das Bild und braucht nichts mehr');
  const gleich = fenster(WEIT);
  gleich.starten(); laufen(0.2);
  assert.equal(gleich.zahl(), 1);
  gleich.raus.click();
  assert.match(gleich.ergebnis.textContent, /^Ausgestiegen nach 0\.2\s?s bei 1\.00×, .* zurück$/, 'noch nicht abgehoben: Einsatz zurück');
  einmal(gleich, 1);
});

test('Fenster: Absturz und automatischer Ausstieg enden pünktlich, auch ohne gezeichnete Bilder', () => {
  for (const bilder of [true, false]) {
    const w = fenster(KURZ);
    w.starten();
    const ab = buehne.zeit;
    assert.ok(laufen(6, { bilder, bis: w.fertig }));
    nah((buehne.zeit - ab) / 1000, w.runde.ende.t, bilder ? 0.03 : 1.01, 'Zeitpunkt');
    assert.ok(w.ergebnis.textContent.startsWith(`Abgestürzt nach ${dauer(w.runde.ende.t)} bei ${w.runde.absturz.toFixed(2)}×`), w.ergebnis.textContent);
    assert.equal(w.zahl(), w.runde.absturz);
    einmal(w, 0);
    const nie = fenster(NIE);
    nie.starten();
    assert.ok(laufen(2, { bilder, bis: nie.fertig }));
    assert.ok(nie.ergebnis.textContent.startsWith('Gar nicht erst abgehoben. Kein Gewinn'), nie.ergebnis.textContent);
    einmal(nie, 0);
    const a = fenster(WEIT, { auto: '2' });
    a.starten();
    assert.ok(laufen(20, { bilder, bis: a.fertig }));
    assert.ok(a.runde.ende.faktor >= 2);
    einmal(a, a.runde.ende.faktor);
  }
});

test('Fenster: Wer den Tab wechselt oder das Fenster schliesst, steigt sofort aus', () => {
  const verstecken = () => { document.hidden = true; buehne.hoerer.visibilitychange(); }, schliessen = () => { buehne.groesse(0, 0); laufen(1 / 60); };
  for (const weg of [verstecken, schliessen]) for (const t of [0.2, 1, 4]) {
    const w = fenster(WEIT);
    w.starten(); laufen(t);
    const da = w.zahl();
    weg();
    assert.ok(w.fertig(), `nach ${t} s`);
    nah(w.gebucht[0], da, da * 0.09, 'der Faktor in diesem Moment');
    einmal(w, w.gebucht[0]);
    assert.equal(buehne.hoerer.visibilitychange, undefined, 'hört danach nicht mehr zu');
  }
  const zuSpaet = fenster(KURZ);
  zuSpaet.starten(); laufen(6, { bis: zuSpaet.fertig }); schliessen();
  einmal(zuSpaet, 0);
});

const dialog = () => ({ zu: [], addEventListener(art, f) { assert.equal(art, 'close'); this.zu.push(f); }, schliessen(danach = null) { buehne.dialog = danach; for (const f of this.zu.splice(0)) f(); } });

test('Fenster: In der Pause und hinter jedem anderen Dialog steht der Flug still', () => {
  const w = fenster(WEIT), einstellungen = dialog(), pause = dialog();
  w.starten(); laufen(4);
  const da = w.zahl();
  buehne.dialog = einstellungen; laufen(60);
  assert.ok(still(), 'nichts läuft im Hintergrund');
  assert.equal(w.zahl(), da);
  einstellungen.schliessen(pause); laufen(60); // aus den Einstellungen gleich in die Pause
  assert.ok(!w.fertig() && still(), 'steht weiter');
  pause.schliessen(); laufen(1 / 30);
  assert.ok(!w.fertig() && w.zahl() / da < 1.2, 'es geht dort weiter, wo es stand');
  const kurz = buehne.dialog = dialog(); // geht auf und zu, bevor wieder gezeichnet wird
  for (const [id, f] of [...buehne.wecker].map(([nr, x]) => [nr, x.f])) { buehne.wecker.delete(id); f(); }
  kurz.schliessen();
  assert.deepEqual([buehne.bilder.size, buehne.wecker.size], [1, 1], 'nie zwei Schleifen nebeneinander');
  laufen(60, { bis: w.fertig });
  einmal(w, 0);
});

test('Fenster: Öffnet man die Pause mitten im Flug, geht das Fenster zu und danach zählt der Faktor, der da stand', () => {
  for (const t of [0.2, 4]) {
    const w = fenster(WEIT), pause = dialog();
    w.starten(); laufen(t);
    const da = w.zahl();
    buehne.dialog = pause; laufen(1 / 60); buehne.groesse(0, 0); laufen(60);
    assert.ok(!w.fertig() && still(), 'in der Pause wird nichts gebucht');
    pause.schliessen(); laufen(1 / 30);
    assert.ok(w.fertig());
    einmal(w, da);
  }
});

test('Fenster: Solange die Grösse noch nicht gemessen ist, gilt es nicht als geschlossen', () => {
  const w = fenster(WEIT, { gemessen: false });
  w.starten(); laufen(0.3); buehne.groesse(640, 300);
  laufen(60, { bis: w.fertig });
  einmal(w, 0);
});

test('Fenster: Steht inzwischen ein anderes Spiel im Feld, wird die alte Runde nicht mehr gebucht', () => {
  const w = fenster(WEIT);
  w.starten(); laufen(0.3);
  Object.assign(w.s, { ...sp.neuerSpielstand(), kasse: 500 }); // zurückgesetzt
  w.feld.querySelector('canvas').isConnected = false;
  buehne.groesse(0, 0); laufen(10);
  assert.deepEqual([w.gebucht.length, w.s.kasse, still()], [0, 500, true]);
});

test('Fenster: Jeder Schub rauscht genau einmal', () => {
  const w = fenster(finde((r) => { let n = 0, vorher; for (let t = 0; t < r.ende.t; t += 0.05) { const s = r.flug.schub(t)?.ab; if (s !== undefined && s !== vorher) n++; vorher = s; } return n === 3; }).seed);
  w.starten(); laufen(60, { bis: w.fertig });
  assert.equal(w.toene.filter((x) => x === 'schub').length, 3);
});

test('Bild: scharf in jeder Grösse, die Kurve ist die Bahn dieses Flugs, und das Gerät neigt sich mit', () => {
  const w = fenster(finde((r) => r.ende.t > 9 && r.absturz > 4 && imSchub(r)).seed), leinwand = w.feld.querySelector('canvas'), { flug } = w.runde;
  for (const [b, h, punkte, soll] of [[300, 200, 1, [300, 200]], [850, 420, 2, [1700, 840]], [292, 150, 3, [584, 300]], [333.4, 200.6, 1.5, [500, 301]]]) {
    globalThis.devicePixelRatio = punkte;
    buehne.groesse(b, h);
    assert.deepEqual([leinwand.width, leinwand.height], soll, `${b} x ${h} bei ${punkte}`);
  }
  globalThis.devicePixelRatio = 1; buehne.groesse(850, 420);
  w.starten();
  const ab = buehne.zeit, neigung = [];
  for (let k = 0; k < 80; k++) {
    laufen(0.1);
    const t = (buehne.zeit - ab) / 1000, geraet = buehne.striche.findIndex(([was]) => was === 'translate'), punkte = buehne.striche.slice(0, geraet).filter(([was]) => /^(move|line)To$/.test(was)).map(([, x, y]) => [x, y]).slice(0, 161);
    assert.ok(punkte.length > 100 && punkte.every(([x, y]) => x >= 0 && x <= 850 && y >= 0 && y <= 420), 'im Bild');
    const [, gx, gy] = buehne.striche[geraet], [x0, y0] = punkte[0], [ex, ey] = punkte.at(-1), winkel = buehne.striche.find(([was]) => was === 'rotate')[1];
    assert.ok(Math.hypot(gx - ex, gy - ey) < 1, 'das Gerät sitzt am Ende der Kurve');
    assert.ok(gx > 60 && gx < 790 && gy > 40 && gy < 390, `ganz zu sehen: ${gx}, ${gy}`);
    assert.ok(t < 0.8 || gx > 420, `oben links steht die Zahl, dort fliegt er nie hin, auch wenn er früh hochschiesst: ${gx} nach ${t} s`);
    if (t < 0.6) continue;
    const jeHoehe = (y0 - ey) / flug.hoehe(t), jeSekunde = (ex - x0) / t;
    for (const [x, y] of punkte) nah(y0 - y, flug.hoehe((x - x0) / jeSekunde) * jeHoehe, 0.5, 'jeder Punkt liegt auf der Bahn');
    nah(-Math.tan(winkel), flug.tempo(t) * jeHoehe / jeSekunde, 0.02 + flug.tempo(t) * 0.02, 'Neigung');
    neigung.push(-winkel);
  }
  assert.ok(Math.max(...neigung) > 0.8 && Math.min(...neigung) < 0.4, `im Schub steil, sonst flach: ${Math.min(...neigung)} bis ${Math.max(...neigung)}`);
});
