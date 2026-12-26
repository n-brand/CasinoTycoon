import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { CRASH } from '../js/balance.js';
import { SPIELE, absturzZiehen, flugZiehen, crashRunde } from '../js/spiele.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const { absturz: FRUEHSTENS, ausstieg: AB, tempo: TEMPO } = CRASH;
const gleichmaessig = (n) => { let k = 0; return () => (k++ % n + 0.5) / n; }; // statt gewürfelt jede Zahl genau einmal, so stimmen Anteile bis auf 1/n
const fluege = (n, seed) => { const rng = zufall(seed); return Array.from({ length: n }, () => flugZiehen(rng)); };

// ---- Rechnung ----
test('Absturz: nie unter 1.2, und jeder Ausstieg ab 1.3 zahlt im Schnitt genau 1 - Hausvorteil', () => {
  assert.deepEqual([FRUEHSTENS, AB], [1.2, 1.3]);
  const n = 100_000;
  for (const h of [0.02, 0.08, 0.25]) {
    const rng = gleichmaessig(n), a = Array.from({ length: n }, () => absturzZiehen(h, rng)).sort((x, y) => x - y);
    assert.ok(a[0] >= FRUEHSTENS && a.every(Number.isFinite), `frühestens ${a[0]}`);
    let k = 0;
    for (let x = 130; x <= 2000; x++) { // jeder Faktor, bei dem man aussteigen kann
      while (a[k] < x / 100) k++;
      nah((n - k) / n * (x / 100), 1 - h, 2 * x / 100 / n, `Ausstieg bei ${x / 100}, Vorteil ${h}`);
    }
    const kurz = a.filter((x) => x < AB); // wer es nicht bis 1.3 schafft, stürzt gleichmässig verteilt dazwischen ab
    nah(kurz.length / n, 1 - (1 - h) / AB, 2 / n, 'Anteil vor dem ersten Ausstieg');
    for (const teil of [0.25, 0.5, 0.75]) nah(kurz[Math.floor(kurz.length * teil)], FRUEHSTENS + (AB - FRUEHSTENS) * teil, 1e-4, `verteilt, ${teil}`);
  }
  for (const u of [0, 1e-12, 0.5, 1 - 2 ** -53]) assert.ok(absturzZiehen(0.25, () => u) >= FRUEHSTENS && Number.isFinite(absturzZiehen(0.25, () => u)));
});

test('Gäste steigen frühestens bei 1.3 aus, ihre Abstürze liegen nie unter 1.2', () => {
  const rng = zufall(3), zeilen = SPIELE.crash.tabelle(0.08);
  assert.equal(Math.min(...zeilen.map((z) => z.faktor)), AB);
  assert.equal(zeilen[0].name, 'Ausstieg bei 1.3');
  for (const z of zeilen) nah(z.chance * z.faktor, 0.92, 1e-12, z.name);
  for (let k = 0; k < 50_000; k++) {
    const r = SPIELE.crash.ziehen(0.25, rng);
    if (r.faktor) assert.ok(r.faktor >= AB && r.kurz === `${r.faktor}×`);
    else assert.ok(Number(r.kurz.match(/^Crash (\d+\.\d\d)$/)[1]) >= FRUEHSTENS, r.kurz);
  }
});

test('Flug: Der Faktor steigt immer, mal schnell, mal langsam, und nie sprunghaft', () => {
  for (const f of fluege(300, 11)) {
    let vorher = 1, tempo = f.tempo(0);
    assert.equal(f.faktor(0), 1);
    for (let k = 1; k <= 1500; k++) {
      const t = k / 100, jetzt = f.faktor(t), r = f.tempo(t);
      assert.ok(jetzt > vorher, `steigt bei ${t}`);
      assert.ok(r >= TEMPO.min - 1e-9 && r <= TEMPO.max + 1e-9, `Tempo ${r}`);
      assert.ok(Math.abs(r - tempo) < 0.012, `weich: ${tempo} auf ${r} in einer Hundertstelsekunde`);
      nah(Math.log(jetzt / vorher) * 100, (r + tempo) / 2, 1e-3, 'Tempo ist das Wachstum pro Sekunde');
      vorher = jetzt; tempo = r;
    }
    for (const x of [1.01, AB, 2, 37.5, 1e6]) nah(f.faktor(f.zeit(x)) / x, 1, 1e-6, `Zeitpunkt von ${x}`);
  }
  assert.equal(flugZiehen(zufall(1)).zeit(1), 0);
});

test('Flug: 1.3 ist spätestens nach rund 3 Sekunden da, 2 nach etwa 2.5 bis 9, und jeder Flug ist anders', () => {
  const f = fluege(20_000, 12), start = f.map((x) => x.tempo(0)), [ab, zwei] = [AB, 2].map((x) => f.map((q) => q.zeit(x)));
  const von = (l) => Math.min(...l), hoch = (l) => Math.max(...l);
  assert.ok(hoch(ab) <= 3.05 && von(ab) >= 1, `1.3 nach ${von(ab)} bis ${hoch(ab)} s`);
  assert.ok(von(zwei) >= 2.45 && hoch(zwei) <= 9, `2 nach ${von(zwei)} bis ${hoch(zwei)} s`);
  assert.ok(hoch(zwei) / von(zwei) > 2.2, 'manche Flüge sind viel schneller als andere');
  assert.ok(hoch(start) / von(start) > 1.6 && new Set(start).size > 19_900, 'eigenes Grundtempo');
});

test('Flug: Alle ein bis drei Sekunden ändert sich das Tempo deutlich', () => {
  for (const f of fluege(400, 13)) {
    const halt = []; // Tempo, das gerade gehalten wird
    let seit = 0;
    for (let t = 0.02, vorher = f.tempo(0); t < 25; t += 0.02) {
      const r = f.tempo(t), steht = Math.abs(r - vorher) < 1e-9;
      if (steht && !(Math.abs(r - halt.at(-1)) < 1e-6)) {
        if (halt.length) {
          assert.ok(t - seit > 0.9 && t - seit < 3.8, `nach ${t - seit} s`);
          assert.ok(Math.max(r / halt.at(-1), halt.at(-1) / r) > 1.4, `von ${halt.at(-1)} auf ${r}`);
        }
        halt.push(r); seit = t;
      }
      vorher = r;
    }
    assert.ok(halt.length >= 8, `${halt.length} Wechsel`);
  }
});

test('Das Tempo verrät nichts: kein Zusammenhang mit dem Absturz', () => {
  const rng = zufall(15), n = 60_000, spalten = { start: [], spaeter: [], bis13: [], bis2: [], absturz: [] };
  for (let k = 0; k < n; k++) {
    const { flug, absturz } = crashRunde(0.08, Infinity, rng);
    spalten.start.push(flug.tempo(0)); spalten.spaeter.push(flug.tempo(3)); spalten.bis13.push(flug.zeit(AB)); spalten.bis2.push(flug.zeit(2));
    spalten.absturz.push(1 / absturz); // Kehrwert, sonst bestimmen ein paar riesige Flüge das Ergebnis
  }
  const mittel = (l) => l.reduce((s, x) => s + x, 0) / l.length;
  const zusammenhang = (a, b) => { const [p, q] = [mittel(a), mittel(b)]; let ab = 0, aa = 0, bb = 0; a.forEach((x, i) => { ab += (x - p) * (b[i] - q); aa += (x - p) ** 2; bb += (b[i] - q) ** 2; }); return ab / Math.sqrt(aa * bb); };
  for (const was of ['start', 'spaeter', 'bis13', 'bis2']) nah(zusammenhang(spalten[was], spalten.absturz), 0, 4.5 / Math.sqrt(n), was);
});

test('Wer nach Tempo und Zeit aussteigt, bekommt im Schnitt auch genau 1 - Hausvorteil', () => {
  const rng = zufall(16), n = 60_000, h = 0.08, schritt = 0.1;
  // Jede Regel sieht nur, was der Spieler sieht: Zeit, Faktor und Tempo. true = aussteigen. Vor 1.3 geht es nicht, dann wartet sie.
  const regeln = {
    'nach 4 Sekunden': ({ t }) => t >= 4,
    'sobald es langsamer wird': ({ tempo, vorher }) => tempo < vorher - 0.005,
    'sobald es schneller wird': ({ tempo, vorher }) => tempo > vorher + 0.005,
    'solange es schnell ist': ({ tempo }) => tempo > 0.25,
    'schnelle Flüge früh, langsame spät': ({ start, faktor }) => faktor >= (start > 0.155 ? AB : 2.5),
    'langsame Flüge früh, schnelle spät': ({ start, faktor }) => faktor >= (start < 0.155 ? AB : 2.5),
  };
  const namen = Object.keys(regeln), summe = namen.map(() => 0), quadrate = namen.map(() => 0);
  for (let k = 0; k < n; k++) {
    const r = crashRunde(h, Infinity, rng), start = r.flug.tempo(0), offen = new Set(namen.keys());
    let vorher = start;
    for (let t = 0; offen.size; t += schritt) {
      const faktor = r.faktor(t), tempo = r.flug.tempo(t);
      if (faktor >= AB) for (const i of offen) {
        if (t < 14 && !regeln[namen[i]]({ t, faktor, tempo, vorher, start })) continue;
        offen.delete(i);
        const gewinn = faktor <= r.absturz ? faktor : 0;
        summe[i] += gewinn; quadrate[i] += gewinn * gewinn;
      }
      vorher = tempo;
    }
  }
  namen.forEach((name, i) => nah(summe[i] / n, 1 - h, 4.5 * Math.sqrt(quadrate[i] / n / n), name));
});

// ---- Eine Runde ohne Uhr und Anzeige ----
const finde = (passt, h = 0.08) => { for (let seed = 1; ; seed++) if (passt(crashRunde(h, Infinity, zufall(seed)))) return { seed, neu: (ziel) => crashRunde(h, ziel, zufall(seed)) }; };

test('Runde: automatischer Ausstieg, eigener Ausstieg und Absturz', () => {
  const weit = finde((r) => r.absturz > 3.2 && r.absturz < 4), kurz = finde((r) => r.absturz < AB);
  assert.deepEqual([weit.neu(2).ende.faktor, weit.neu(5).ende.faktor, kurz.neu(2).ende.faktor], [2, 0, 0]);
  const r = weit.neu();
  nah(r.flug.faktor(weit.neu(2).ende.t), 2, 1e-6, 'steigt genau bei 2 aus');
  assert.equal(r.ende.faktor, 0);
  assert.equal(r.faktor(r.ende.t - 1e-6), r.absturz, 'bis zuletzt steht da, was man bekäme');
  const t = r.flug.zeit(2.5);
  r.aussteigen(t);
  assert.ok(r.ende.t <= t && r.ende.faktor === r.faktor(t) && Math.abs(r.ende.faktor - 2.5) < 0.011, `zahlt, was da stand: ${r.ende.faktor}`);
  const spaet = weit.neu();
  spaet.aussteigen(spaet.ende.t + 0.2);
  assert.equal(spaet.ende.faktor, 0, 'nach dem Absturz ist es zu spät');
  const beide = weit.neu(2);
  beide.aussteigen(beide.flug.zeit(3));
  assert.equal(beide.ende.faktor, 2, 'der automatische Ausstieg war früher');
});

test('Runde: Wer vor 1.3 weggeht, steigt bei 1.3 aus, falls der Flug so weit kommt', () => {
  const weit = finde((r) => r.absturz > 2).neu(), kurz = finde((r) => r.absturz < AB).neu();
  for (const r of [weit, kurz]) {
    const t = r.flug.zeit(1.1);
    r.aussteigen(t);
    assert.ok(r.ende.t > t, 'fliegt noch weiter');
  }
  assert.deepEqual([weit.ende.faktor, kurz.ende.faktor], [AB, 0]);
  nah(weit.ende.t, weit.flug.zeit(AB), 1e-9, 'und zwar genau dort');
  assert.ok(kurz.absturz >= FRUEHSTENS);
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
  const s = sp.neuerSpielstand(), i = sp.nummer('crash'), feld = element(), knoepfe = element(), ergebnis = element(), gebucht = [];
  s.kasse = 1e12;
  while (s.zimmer.length <= i) sp.zimmerKaufen(s);
  s.kasse = 1e6;
  const spiel = spielBauen('crash', { feld, knoepfe, ergebnis, einsetzen: () => sp.einsetzen(s, i, 10), abrechnen: (f) => { gebucht.push(f); return sp.abrechnen(s, f); }, klang() {}, raum() {}, design: () => 2 });
  if (gemessen) buehne.groesse(640, 300);
  feld.querySelector('select').value = auto;
  spiel.aktualisieren(true);
  const [start, raus] = knoepfe.kinder, echt = Math.random;
  return {
    s, feld, start, raus, ergebnis, gebucht, runde: crashRunde(s.zimmer[i].hausvorteil, Number(auto) || Infinity, zufall(seed)),
    starten() { Math.random = zufall(seed); try { start.click(); } finally { Math.random = echt; } },
    zahl: () => Number.parseFloat(feld.querySelector('b').textContent), fertig: () => !s.offen.betrag, frei: () => !raus.disabled,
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
const GESPERRT = 'Aussteigen ab\u00a01.3×', WEIT = finde((r) => r.absturz > 3 && r.absturz < 4).seed, KURZ = finde((r) => r.absturz < AB).seed;

test('Fenster: Aussteigen ist bis 1.3 gesperrt und sagt das, danach zahlt es den angezeigten Faktor', () => {
  const w = fenster(WEIT);
  assert.deepEqual([w.start.textContent, w.start.disabled, w.raus.textContent, w.raus.disabled], ['Starten', false, GESPERRT, true]);
  w.starten();
  assert.ok(!w.fertig() && w.start.disabled);
  do {
    assert.deepEqual([w.raus.textContent, w.raus.disabled], [GESPERRT, true], `noch gesperrt bei ${w.zahl()}`);
    laufen(1 / 60);
  } while (w.zahl() < AB);
  assert.deepEqual([w.raus.textContent, w.raus.disabled], ['Aussteigen', false]);
  assert.equal(w.raus.style.minHeight, '69px', 'bleibt so hoch wie mit dem längeren Text, sonst rutscht er unter dem Finger weg');
  assert.ok(w.zahl() < 1.32, `gleich ab 1.3 offen, nicht erst bei ${w.zahl()}`);
  laufen(12, { bis: () => w.zahl() >= 2 });
  const da = w.zahl();
  w.raus.click();
  assert.equal(w.ergebnis.className, 'ergebnis gewonnen');
  assert.ok(w.ergebnis.textContent.startsWith(`Ausgestiegen bei ${da.toFixed(2)}×`), w.ergebnis.textContent);
  einmal(w, da);
  assert.deepEqual([w.start.disabled, w.raus.textContent, w.raus.disabled], [false, GESPERRT, true]);
  assert.ok(still(), 'danach steht das Bild und braucht nichts mehr');
});

test('Fenster: Absturz und automatischer Ausstieg enden pünktlich, auch ohne gezeichnete Bilder', () => {
  for (const bilder of [true, false]) {
    const w = fenster(KURZ);
    w.starten();
    const ab = buehne.zeit;
    assert.ok(laufen(6, { bilder, bis: w.fertig }));
    nah((buehne.zeit - ab) / 1000, w.runde.ende.t, bilder ? 0.03 : 1.01, 'Zeitpunkt');
    assert.ok(w.ergebnis.textContent.startsWith(`Abgestürzt bei ${w.runde.absturz.toFixed(2)}×`), w.ergebnis.textContent);
    assert.equal(w.zahl(), w.runde.absturz);
    einmal(w, 0);
    const a = fenster(WEIT, { auto: '2' });
    a.starten();
    assert.ok(laufen(12, { bilder, bis: a.fertig }));
    einmal(a, 2);
  }
});

test('Fenster: Wer den Tab wechselt, steigt sofort aus, vor 1.3 erst bei 1.3', () => {
  const verstecken = () => { document.hidden = true; buehne.hoerer.visibilitychange(); };
  const spaet = fenster(WEIT);
  spaet.starten(); laufen(12, { bis: spaet.frei }); laufen(0.4);
  verstecken();
  assert.ok(spaet.fertig() && spaet.gebucht[0] > AB && spaet.gebucht[0] < 1.6);
  einmal(spaet, spaet.gebucht[0]);
  for (const [seed, faktor] of [[WEIT, AB], [KURZ, 0]]) {
    const w = fenster(seed);
    w.starten(); laufen(0.3); verstecken();
    assert.ok(!w.fertig() && !w.frei() && /1\.3/.test(w.ergebnis.textContent), 'fliegt weiter und sagt, was gilt');
    assert.ok(laufen(6, { bilder: false, bis: w.fertig }));
    einmal(w, faktor);
    assert.equal(buehne.hoerer.visibilitychange, undefined, 'hört danach nicht mehr zu');
  }
});

test('Fenster: Schliesst man es mitten im Flug, gilt dasselbe wie beim Tabwechsel', () => {
  const spaet = fenster(WEIT);
  spaet.starten(); laufen(12, { bis: spaet.frei });
  buehne.groesse(0, 0); laufen(1 / 60);
  assert.ok(spaet.fertig() && spaet.gebucht[0] >= AB && spaet.gebucht[0] < 1.4);
  einmal(spaet, spaet.gebucht[0]);
  for (const [seed, faktor] of [[WEIT, AB], [KURZ, 0]]) {
    const w = fenster(seed);
    w.starten(); laufen(0.3); buehne.groesse(0, 0);
    assert.ok(!w.fertig());
    laufen(6, { bis: w.fertig });
    einmal(w, faktor);
  }
});

const dialog = () => ({ zu: [], addEventListener(art, f) { assert.equal(art, 'close'); this.zu.push(f); }, schliessen(danach = null) { buehne.dialog = danach; for (const f of this.zu.splice(0)) f(); } });

test('Fenster: In der Pause und hinter jedem anderen Dialog steht der Flug still', () => {
  const w = fenster(WEIT), einstellungen = dialog(), pause = dialog();
  w.starten(); laufen(12, { bis: w.frei });
  const da = w.zahl();
  buehne.dialog = einstellungen; laufen(60);
  assert.ok(still(), 'nichts läuft im Hintergrund');
  assert.equal(w.zahl(), da);
  einstellungen.schliessen(pause); laufen(60); // aus den Einstellungen gleich in die Pause
  assert.ok(!w.fertig() && still(), 'steht weiter');
  pause.schliessen(); laufen(1 / 30);
  assert.ok(!w.fertig() && w.zahl() - da < 0.04, 'es geht dort weiter, wo es stand');
  const kurz = buehne.dialog = dialog(); // geht auf und zu, bevor wieder gezeichnet wird
  for (const [id, f] of [...buehne.wecker].map(([nr, x]) => [nr, x.f])) { buehne.wecker.delete(id); f(); }
  kurz.schliessen();
  assert.deepEqual([buehne.bilder.size, buehne.wecker.size], [1, 1], 'nie zwei Schleifen nebeneinander');
  laufen(20, { bis: w.fertig });
  einmal(w, 0);
});

test('Fenster: Öffnet man die Pause mitten im Flug, geht das Fenster zu und danach zählt der Faktor, der da stand', () => {
  for (const [seed, frei] of [[WEIT, true], [WEIT, false], [KURZ, false]]) {
    const w = fenster(seed), pause = dialog();
    w.starten(); laufen(...(frei ? [12, { bis: w.frei }] : [0.3]));
    const da = w.zahl();
    buehne.dialog = pause; laufen(1 / 60); buehne.groesse(0, 0); laufen(60);
    assert.ok(!w.fertig() && still(), 'in der Pause wird nichts gebucht');
    pause.schliessen(); laufen(1 / 30);
    assert.equal(w.fertig(), frei, 'vor 1.3 fliegt er noch bis dorthin');
    laufen(6, { bis: w.fertig });
    einmal(w, frei ? da : seed === WEIT ? AB : 0);
  }
});

test('Fenster: Solange die Grösse noch nicht gemessen ist, gilt es nicht als geschlossen', () => {
  const w = fenster(WEIT, { gemessen: false });
  w.starten(); laufen(0.3); buehne.groesse(640, 300);
  laufen(20, { bis: w.fertig });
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

test('Bild: scharf in jeder Grösse, die Kurve ist die Bahn dieses Flugs, und das Gerät neigt sich mit', () => {
  const w = fenster(finde((r) => r.absturz > 8).seed), leinwand = w.feld.querySelector('canvas');
  for (const [b, h, punkte, soll] of [[300, 200, 1, [300, 200]], [850, 420, 2, [1700, 840]], [292, 150, 3, [584, 300]], [333.4, 200.6, 1.5, [500, 301]]]) {
    globalThis.devicePixelRatio = punkte;
    buehne.groesse(b, h);
    assert.deepEqual([leinwand.width, leinwand.height], soll, `${b} x ${h} bei ${punkte}`);
  }
  globalThis.devicePixelRatio = 1; buehne.groesse(850, 420);
  w.starten();
  const ab = buehne.zeit, neigung = [];
  for (let k = 0; k < 16; k++) {
    laufen(0.5);
    const t = (buehne.zeit - ab) / 1000, geraet = buehne.striche.findIndex(([was]) => was === 'translate'), punkte = buehne.striche.slice(0, geraet).filter(([was]) => /^(move|line)To$/.test(was)).map(([, x, y]) => [x, y]);
    assert.ok(punkte.length > 40 && punkte.every(([x, y]) => x >= 0 && x <= 850 && y >= 0 && y <= 420), 'im Bild');
    const [, gx, gy] = buehne.striche[geraet], [ex, ey] = punkte.at(-1), winkel = buehne.striche.find(([was]) => was === 'rotate')[1];
    assert.ok(Math.hypot(gx - ex, gy - ey) < 1, 'das Gerät sitzt am Ende der Kurve');
    assert.ok(gx > 60 && gx < 790 && gy > 40 && gy < 390, `ganz zu sehen: ${gx}, ${gy}`);
    // Steil, wo er schnell war, flach, wo er langsam war: Steigung und Tempo gehen überall im gleichen Verhältnis
    const steil = punkte.slice(1).map(([x, y], n) => (punkte[n][1] - y) / (x - punkte[n][0])), mal = steil.map((m, n) => m / w.runde.flug.tempo(((n + 0.5) / steil.length) * t));
    assert.ok(Math.max(...mal) / Math.min(...mal) < 1.12, `Steigung passt zum Tempo: ${Math.min(...mal)} bis ${Math.max(...mal)}`);
    nah(-Math.tan(winkel) / w.runde.flug.tempo(t) / mal[0], 1, 0.12, 'Neigung');
    neigung.push(-winkel);
  }
  assert.ok(Math.max(...neigung) / Math.min(...neigung) > 1.8, 'man sieht den Unterschied');
});
