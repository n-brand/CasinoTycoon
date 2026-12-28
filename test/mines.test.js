// Mines: 30 verdeckte Felder mit Diamanten und Bomben. Rechnung, Gäste und das Spielfeld zum Selbstspielen.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { MINES } from '../js/balance.js';
import { SPIELE } from '../js/spiele.js';
import { minesChance, minesFaktor, bombenLegen, minesRunde } from '../js/mines.js';
import { geld, faktorText, prozent } from '../js/zahlen.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const ueber = (n, k) => { let z = 1; for (let i = 0; i < k; i++) z = z * (n - i) / (i + 1); return z; }; // so viele Möglichkeiten, k aus n zu wählen

test('Chancen: genau so viele Möglichkeiten ohne Bombe wie überhaupt, und jeder Ausstieg zahlt im Schnitt 1 - Hausvorteil', () => {
  assert.deepEqual([MINES.felder, MINES.spalten], [30, 6]);
  for (let b = 1; b < 30; b++) for (let k = 1; k <= 30 - b; k++) {
    nah(minesChance(b, k) / (ueber(30 - b, k) / ueber(30, k)), 1, 1e-9, `${b} Bomben, ${k} Diamanten`);
    for (const h of [0.02, 0.08, 0.25]) {
      nah(minesChance(b, k) * minesFaktor(h, b, k), 1 - h, 1e-12, `Ausstieg nach ${k} bei ${b} Bomben`);
      assert.ok(k === 1 || minesFaktor(h, b, k) > minesFaktor(h, b, k - 1), 'jeder Diamant bringt mehr');
    }
  }
  assert.equal(minesFaktor(0.08, 5, 0), 1, 'vor dem ersten Diamanten ist es der Einsatz');
  assert.ok(minesFaktor(0.08, MINES.bomben.von, 1) > 1, 'schon der erste Diamant bringt beim üblichen Hausvorteil mehr als den Einsatz');
});

test('Bomben: immer genau so viele wie gewählt, jedes Feld gleich oft', () => {
  const rng = zufall(4), n = 30_000, oft = Array(30).fill(0);
  for (let k = 0; k < n; k++) { const f = bombenLegen(7, rng); assert.equal(f.length, 30); assert.equal(f.filter(Boolean).length, 7); f.forEach((x, i) => { oft[i] += x; }); }
  for (const [i, x] of oft.entries()) nah(x / n, 7 / 30, 4.5 * Math.sqrt(7 / 30 / n), `Feld ${i}`);
});

test('Runde: aufdecken, bis man aussteigt, alles gefunden hat oder eine Bombe trifft', () => {
  const r = minesRunde(0.08, 5, zufall(2)), gut = r.bombe.flatMap((b, i) => (b ? [] : [i])), schlecht = r.bombe.indexOf(true);
  assert.deepEqual([r.faktor(), r.diamanten(), r.vorbei()], [1, 0, false]);
  nah(r.chance(), 25 / 30, 1e-12, 'Chance auf den ersten');
  assert.equal(r.aufdecken(gut[0]), 'diamant');
  nah(r.faktor(), minesFaktor(0.08, 5, 1), 1e-12, 'nach einem'); nah(r.naechster(), minesFaktor(0.08, 5, 2), 1e-12, 'der nächste'); nah(r.chance(), 24 / 29, 1e-12, 'Chance auf den zweiten');
  assert.equal(r.aufdecken(gut[0]), null, 'schon offen');
  for (const i of gut.slice(1)) assert.equal(r.aufdecken(i), 'diamant');
  assert.deepEqual([r.diamanten(), r.vorbei()], [25, true]); nah(r.faktor(), minesFaktor(0.08, 5, 25), 1e-6, 'alle gefunden');
  assert.equal(r.aufdecken(schlecht), null, 'danach geht nichts mehr');
  const p = minesRunde(0.08, 5, zufall(2)); p.aufdecken(gut[3]);
  assert.equal(p.aufdecken(schlecht), 'bombe'); assert.deepEqual([p.faktor(), p.vorbei(), p.diamanten()], [0, true, 1]); assert.equal(p.aufdecken(gut[4]), null);
});

test('Keine Spielweise ist besser: egal welche Felder man nimmt und wann man aufhört', () => {
  const rng = zufall(9), n = 60_000, h = 0.08;
  const weisen = {
    'der Reihe nach, bis es doppelt so viel ist': { feld: (r) => r.offen.size, halt: (r) => r.faktor() >= 2, bomben: 5 },
    'von hinten, immer drei': { feld: (r) => 29 - r.offen.size, halt: (r) => r.offen.size >= 3, bomben: 8 },
    'zufällig, bis die Chance unter 80 % fällt': { feld: null, halt: (r) => r.offen.size && r.chance() < 0.8, bomben: 3 },
    'einer reicht': { feld: () => 13, halt: (r) => r.offen.size >= 1, bomben: 20 },
  };
  for (const [name, w] of Object.entries(weisen)) {
    let summe = 0, quadrate = 0;
    for (let k = 0; k < n; k++) {
      const r = minesRunde(h, w.bomben, rng);
      while (!r.vorbei() && !w.halt(r)) { let i = w.feld ? w.feld(r) : Math.floor(rng() * 30); while (r.offen.has(i)) i = (i + 1) % 30; r.aufdecken(i); }
      const f = r.faktor(); summe += f; quadrate += f * f;
    }
    nah(summe / n, 1 - h, 4.5 * Math.sqrt(quadrate / n / n), name);
  }
});

test('Gäste: Tabelle und gezogene Runden passen zusammen, und auf dem Automaten steht, was wirklich aufgedeckt wurde', () => {
  const rng = zufall(6), n = 80_000, h = 0.08, zeilen = SPIELE.mines.tabelle(h), zahl = new Map();
  assert.deepEqual(zeilen.map((z) => z.name).slice(0, 2), ['2 Diamanten bei 3 Bomben', '5 Diamanten bei 3 Bomben']);
  for (const z of zeilen) nah(z.chance * z.faktor, 1 - h, 1e-12, z.name);
  for (let k = 0; k < n; k++) {
    const { faktor, name, kurz, felder } = SPIELE.mines.ziehen(h, rng), z = zeilen.find((x) => x.name === name), ziel = Number(name.split(' ')[0]), e = zahl.get(name) ?? [0, 0];
    assert.equal(new Set(felder.map(([i]) => i)).size, felder.length); assert.ok(felder.every(([i]) => i >= 0 && i < 30));
    if (faktor) { nah(faktor, z.faktor, 1e-12, name); assert.ok(felder.length === ziel && felder.every(([, bombe]) => !bombe)); assert.match(kurz, /^\d+(\.\d+)?×$/); } else { assert.ok(felder.at(-1)[1] && felder.slice(0, -1).every(([, bombe]) => !bombe) && felder.length <= ziel); assert.equal(kurz, 'Bombe'); }
    e[0]++; if (faktor) e[1]++; zahl.set(name, e);
  }
  for (const z of zeilen) { const [alle, treffer] = zahl.get(z.name); nah(treffer / alle, z.chance, 4.5 * Math.sqrt(z.chance / alle), z.name); }
});

// ---- Im Fenster, mit einer kleinen Bühne statt des Browsers ----
const wecker = new Map(); let nr = 0;
function element() {
  const stellen = {}, hoerer = {}, attribute = {};
  return { dataset: {}, style: {}, attribute, textContent: '', innerHTML: '', className: '', disabled: false, kinder: [], classList: { toggle() {}, add() {}, remove() {} }, querySelector: (was) => (stellen[was] ??= element()), querySelectorAll: () => [], addEventListener(art, f) { hoerer[art] = f; }, setAttribute(k, v) { attribute[k] = String(v); }, replaceChildren(...k) { this.kinder = k; }, click() { if (!this.disabled) hoerer.click?.({}); }, ziehen(wert) { if (this.disabled) return; this.value = String(wert); hoerer.input?.({}); } };
}
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), document: { hidden: false, createElement: element, addEventListener() {}, removeEventListener() {} }, setTimeout: (f) => { wecker.set(++nr, f); return nr; }, clearTimeout: (id) => wecker.delete(id) });
const { spielBauen } = await import('../js/selbstspielen.js');
function fenster(seed, { bomben = 5, vorteil = 0.08 } = {}) {
  const s = sp.neuerSpielstand(['mines']), feld = element(), knoepfe = element(), ergebnis = element(), gebucht = [], toene = [];
  s.raten = 3; // so geht der Hausvorteil bis 25 %
  sp.setzeHausvorteil(s, 0, vorteil);
  s.kasse = 1e6;
  const spiel = spielBauen('mines', { feld, knoepfe, ergebnis, einsetzen: () => sp.einsetzen(s, 0, 10), abrechnen: (f) => { gebucht.push(f); return sp.abrechnen(s, f); }, klang: (name) => toene.push(name), raum() {}, design: () => 2, zimmer: () => s.zimmer[0] });
  spiel.aktualisieren(true);
  const [start, raus] = knoepfe.kinder, echt = Math.random, felder = feld.querySelector('.minen').kinder, regler = feld.querySelector('input');
  if (bomben !== 5) regler.ziehen(bomben);
  const bombe = bombenLegen(bomben, zufall(seed)), art = (el) => el.className.split(' ')[0];
  return {
    s, spiel, ergebnis, gebucht, toene, start, raus, felder, regler, bombe, gut: bombe.flatMap((b, i) => (b ? [] : [i])), schlecht: bombe.flatMap((b, i) => (b ? [i] : [])),
    los() { Math.random = zufall(seed); try { start.click(); } finally { Math.random = echt; } },
    sieht: () => felder.map(art), wahl: () => feld.querySelector('label b').textContent, naechster: () => ['p span', 'p b', 'p i'].map((w) => feld.querySelector(w).textContent).join(' '),
  };
}

test('Fenster: Bomben wählen, Felder aufdecken und nach jedem Diamanten auszahlen können', () => {
  for (const [seed, bomben, n] of [[1, 5, 3], [2, 3, 1], [3, 12, 4], [4, 25, 5], [5, 8, 7]]) {
    const w = fenster(seed, { bomben });
    assert.deepEqual([w.start.textContent, w.start.disabled, w.raus.textContent, w.raus.disabled], ['Starten', false, 'Auszahlen', true]);
    assert.ok(w.felder.length === 30 && w.felder.every((f) => f.disabled), 'vorher gibt es nichts aufzudecken');
    assert.match(w.wahl(), new RegExp(`^${bomben} Bomben`));
    assert.ok(w.naechster().includes(faktorText(minesFaktor(0.08, bomben, 1))), `vor dem Start steht da, was der erste bringt: ${w.naechster()}`);
    w.los();
    assert.equal(w.s.offen.betrag, 1e5);
    assert.ok(w.start.disabled && w.raus.disabled && w.regler.disabled && w.felder.every((f) => !f.disabled), 'ohne Diamant gibt es nichts auszuzahlen');
    for (let k = 1; k <= n; k++) {
      w.felder[w.gut[k - 1]].click();
      if (k === 30 - bomben) break; // alle gefunden, dann ist von selbst Schluss
      assert.deepEqual([w.gebucht.length, w.raus.disabled], [0, false]);
      assert.ok(w.raus.textContent.includes(geld(1e5 * minesFaktor(0.08, bomben, k))), `auf dem Knopf steht, was man bekommt: ${w.raus.textContent}`);
      assert.ok(w.ergebnis.textContent.includes(faktorText(minesFaktor(0.08, bomben, k))));
      assert.ok(w.naechster().includes(faktorText(minesFaktor(0.08, bomben, k + 1))) && w.naechster().includes(prozent((30 - bomben - k) / (30 - k), 0)), w.naechster());
      assert.equal(w.sieht().filter(Boolean).length, k, 'alles andere bleibt verdeckt');
    }
    w.felder[w.gut[0]].click(); // ist schon offen
    w.raus.click(); w.raus.click();
    assert.equal(w.gebucht.length, 1, 'einmal abgerechnet');
    nah(w.gebucht[0], minesFaktor(0.08, bomben, n), 1e-9 * w.gebucht[0], 'Faktor');
    assert.deepEqual(w.sieht(), w.bombe.map((b) => (b ? 'bombe' : 'diamant')), 'am Schluss sieht man, wo alles lag: genau dort, wo es von Anfang an lag');
    assert.deepEqual([w.s.offen.betrag, w.start.disabled, w.raus.disabled, w.regler.disabled, w.felder.every((f) => f.disabled)], [0, false, true, false, true]);
    assert.match(w.ergebnis.textContent, new RegExp(`^${n} Diamant(en)? bei ${bomben} Bomben: .* gewonnen$`));
    assert.ok(!w.toene.includes('bombe') && w.toene.filter((x) => x === 'diamant').length === n);
    w.los();
    assert.equal(w.sieht().filter(Boolean).length, 0, 'zur nächsten Runde liegt alles wieder verdeckt');
  }
});

test('Fenster: Bei einer Bombe ist der Einsatz weg, und man sieht, welche es war', () => {
  for (const [seed, vorher] of [[1, 0], [6, 2], [7, 6]]) {
    const w = fenster(seed);
    w.los();
    for (let k = 0; k < vorher; k++) w.felder[w.gut[k]].click();
    w.felder[w.schlecht[1]].click();
    assert.deepEqual([w.gebucht, w.s.offen.betrag, w.start.disabled, w.raus.disabled], [[0], 0, false, true]);
    assert.match(w.ergebnis.textContent, new RegExp(`^Bombe beim ${vorher + 1}\\. Feld\\. Kein Gewinn, `));
    assert.deepEqual(w.sieht(), w.bombe.map((b) => (b ? 'bombe' : 'diamant')));
    assert.deepEqual(w.felder.flatMap((f, i) => (/knall/.test(f.className) ? [i] : [])), [w.schlecht[1]], 'nur diese ging hoch');
    assert.equal(w.toene.filter((x) => x === 'bombe').length, 1);
    w.felder[w.gut[9]].click();
    assert.equal(w.gebucht.length, 1, 'danach geht nichts mehr');
  }
});

test('Fenster: Wer weniger als den Einsatz zurückbekommt, liest das auch so', () => {
  const w = fenster(3, { bomben: 3, vorteil: 0.25 }); // ein Diamant bei drei Bomben zahlt dann nur 0.83×
  w.los();
  w.felder[w.gut[0]].click();
  w.raus.click();
  nah(w.gebucht[0], 0.75 / 0.9, 1e-12, 'Faktor');
  assert.match(w.ergebnis.textContent, /^1 Diamant bei 3 Bomben: .* von .* zurück$/);
  assert.ok(!/gewonnen/.test(w.ergebnis.className + w.ergebnis.textContent));
});

test('Fenster: Die Zahl der Bomben bleibt in den Grenzen und zeigt gleich, was sich ändert, auch bei anderem Hausvorteil', () => {
  const w = fenster(1), { von, bis, anfangs } = MINES.bomben;
  assert.match(w.wahl(), new RegExp(`^${anfangs} Bomben`));
  for (const [zieht, soll] of [[von, von], [bis, bis], [99, bis], [0, von], ['', von], [10, 10]]) {
    w.regler.ziehen(zieht);
    assert.match(w.wahl(), new RegExp(`^${soll} Bomben`), `${zieht}`);
    assert.ok(w.naechster().includes(faktorText(minesFaktor(0.08, soll, 1))));
  }
  sp.setzeHausvorteil(w.s, 0, 0.2);
  w.spiel.aktualisieren(true);
  assert.ok(w.naechster().includes(faktorText(minesFaktor(0.2, 10, 1))));
});
