// Poker zum Selbstspielen: fünf Karten, einmal tauschen, bezahlt wird nach Blatt.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { ZIMMER } from '../js/balance.js';
import { SPIELE, blattZiehen, karteText } from '../js/spiele.js';
import { tauschErgebnis, tauschTabelle, tauschTipp } from '../js/poker.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const WERT = { A: 1, B: 11, D: 12, K: 13 }, blatt = (text) => text.split(' ').map((x) => ({ wert: WERT[x.slice(0, -1)] ?? Number(x.slice(0, -1)), farbe: 'phkc'.indexOf(x.at(-1)) })); // p Pik, h Herz, k Karo, c Kreuz
const behaelt = (text) => { const karten = blatt(text), tipp = tauschTipp(karten); return karten.filter((_, i) => tipp[i]).map((k) => text.split(' ')[karten.indexOf(k)]).join(' '); };

test('Blatt: Bezahlt wird ab einem Paar Buben, das kleinste Blatt bringt nur den Einsatz zurück', () => {
  for (const [text, name] of [['10p Bp Dp Kp Ap', 'Royal Flush'], ['Ah 2h 3h 4h 5h', 'Straight Flush'], ['9p 9h 9k 9c 2p', 'Vierling'], ['Ap Ah Ak 2c 2p', 'Full House'], ['2p 9p 4p 7p Dp', 'Flush'], ['Ap 2h 3p 4p 5p', 'Strasse'], ['10h Bp Dp Kp Ap', 'Strasse'],
    ['9p 9h 9k 3c 2p', 'Drilling'], ['2p 2h 3k 3c Ap', 'Zwei Paare'], ['Bp Bh 3k 4c 2p', 'Paar ab Buben'], ['Ap Ah 3k 4c 2p', 'Paar ab Buben'], ['Kp Kh 3k 4c 2p', 'Paar ab Buben'], ['10p 10h 3k 4c 2p', null], ['2p 2h Ak Kc Dp', null], ['Dp Kh Ap 2p 3p', null], ['Ap Kh 9p 5p 3p', null]]) {
    for (const h of [0.02, 0.25]) { const { faktor, name: ist } = tauschErgebnis(blatt(text), h); assert.equal(ist, name, text); assert.ok(name === null ? faktor === 0 : name === 'Paar ab Buben' ? faktor === 1 : faktor > 1.3, `${text}: ${faktor}`); }
  }
});

test('Tabelle: Wer dem Tipp folgt, bekommt im Schnitt genau 1 - Hausvorteil, und jedes bessere Blatt zahlt mehr', () => {
  for (const h of [0.02, 0.08, 0.17, 0.25]) {
    const zeilen = tauschTabelle(h);
    assert.equal(zeilen.length, 9);
    nah(zeilen.reduce((s, z) => s + z.chance * z.faktor, 0), 1 - h, 1e-12, `Vorteil ${h}`);
    for (let i = 1; i < 9; i++) assert.ok(zeilen[i].faktor < zeilen[i - 1].faktor, zeilen[i].name);
    assert.equal(zeilen[8].faktor, 1);
    assert.deepEqual(zeilen, SPIELE.poker.selbst(h), 'die steht auch im Fenster');
  }
  nah(SPIELE.poker.tabelle(0.08).reduce((s, z) => s + z.chance * z.faktor, 0), 0.92, 1e-9, 'die Gäste spielen weiter ohne Tauschen');
});

test('Tipp: das, was erfahrene Spieler auch behalten würden', () => {
  for (const [text, soll] of [['Bp Bh 4k 7c 9p', 'Bp Bh'], ['2p 2h Ak Kc 9p', '2p 2h'], ['10p Bp Dp Kp 3p', '10p Bp Dp Kp'], ['10p Bp Dp Kp 9p', '10p Bp Dp Kp 9p'], ['2p 7p 9p Kp 3h', '2p 7p 9p Kp'], ['Ap 4h 8k 9c 2p', 'Ap'], ['2p 4h 7k 9c 10h', ''],
    ['9p 9h 9k 3c 2p', '9p 9h 9k'], ['3p 3h 4k 4c 2p', '3p 3h 4k 4c'], ['5p 6h 7p 8k Dc', '5p 6h 7p 8k'], ['7p 7h 7k 7c 2p', '7p 7h 7k 7c'], ['2p 4p 6p 8p Kp', '2p 4p 6p 8p Kp'], ['Dh Kh Ac 3k 5p', 'Dh Kh']]) {
    const ist = behaelt(text);
    assert.ok(ist === soll || (soll.startsWith('7p 7h 7k 7c') && ist === text), `${text}: behält ${ist || 'nichts'} statt ${soll || 'nichts'}`);
  }
});

// Alle Möglichkeiten nachgerechnet, ohne Abkürzung: so viel bringt es im Schnitt, diese Karten zu behalten
function nachrechnen(karten, maske) {
  const nr = (k) => k.farbe * 13 + k.wert, weg = new Set(karten.map(nr)), stapel = []; for (let farbe = 0; farbe < 4; farbe++) for (let wert = 1; wert < 14; wert++) if (!weg.has(farbe * 13 + wert)) stapel.push({ wert, farbe });
  const fest = karten.filter((_, i) => maske >> i & 1), grund = tauschTabelle(0.004560956304877505); // ohne Abzug: genau so viel bringt die beste Spielweise bei 800, 50, 25, 9, 6, 4, 3, 2, 1
  let summe = 0, n = 0;
  (function dazu(ab, hand) { if (hand.length === 5) { n++; const { name } = tauschErgebnis(hand, 0.08); summe += name ? grund.find((z) => z.name.startsWith(name)).faktor : 0; return; } for (let i = ab; i < stapel.length; i++) dazu(i + 1, [...hand, stapel[i]]); })(0, fest);
  return summe / n;
}
test('Tipp: Besser geht es nicht, von Hand nachgerechnet', () => {
  const rng = zufall(5);
  for (let k = 0; k < 14; k++) {
    const karten = blattZiehen(rng), tipp = tauschTipp(karten).reduce((m, x, i) => m | x << i, 0), wert = nachrechnen(karten, tipp);
    for (let m = 0; m < 32; m++) if ([3, 4, 5].includes([0, 1, 2, 3, 4].filter((i) => m >> i & 1).length)) assert.ok(nachrechnen(karten, m) <= wert + 1e-9, `${karten.map(karteText)}: ${m} statt ${tipp}`);
  }
});

test('Gespielt: Wer dem Tipp folgt, bekommt die Blätter so oft, wie die Tabelle sagt', () => {
  const rng = zufall(31), n = 15_000, zahl = new Map(), h = 0.08;
  for (let k = 0; k < n; k++) {
    const zehn = blattZiehen(rng, 10), karten = zehn.slice(0, 5), tipp = tauschTipp(karten), { name } = tauschErgebnis(karten.map((x, i) => (tipp[i] ? x : zehn[5 + i])), h);
    zahl.set(name, (zahl.get(name) ?? 0) + 1);
  }
  for (const { name, chance } of tauschTabelle(h)) { const ist = [...zahl].find(([x]) => x && name.startsWith(x))?.[1] ?? 0; nah(ist / n, chance, 4.5 * Math.sqrt(chance / n) + 1 / n, name); }
});

test('Zehn Karten kommen aus einem einzigen Deck', () => {
  const rng = zufall(2);
  for (let k = 0; k < 2000; k++) assert.equal(new Set(blattZiehen(rng, 10).map(karteText)).size, 10);
  assert.equal(blattZiehen(rng).length, 5);
});

// ---- Im Fenster, mit einer kleinen Bühne statt des Browsers ----
const wecker = new Map(); let nr = 0;
function element() {
  const stellen = {}, hoerer = {}, attribute = {};
  return { dataset: {}, style: {}, attribute, textContent: '', innerHTML: '', className: '', disabled: false, kinder: [], classList: { toggle() {}, add() {}, remove() {} }, querySelector: (was) => (stellen[was] ??= element()), querySelectorAll: () => [], addEventListener(art, f) { hoerer[art] = f; }, setAttribute(k, v) { attribute[k] = String(v); }, replaceChildren(...k) { this.kinder = k; }, click() { if (!this.disabled) hoerer.click(); } };
}
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), document: { hidden: false, createElement: element, addEventListener() {}, removeEventListener() {} }, setTimeout: (f) => { wecker.set(++nr, f); return nr; }, clearTimeout: (id) => wecker.delete(id) });
const { spielBauen } = await import('../js/selbstspielen.js');
const bald = async () => { for (let k = 0; k < 60; k++) { await null; const da = [...wecker]; wecker.clear(); for (const [, f] of da) f(); } };
function fenster(seed) {
  const s = sp.neuerSpielstand(), i = sp.nummer('poker'), feld = element(), knoepfe = element(), ergebnis = element(), gebucht = [];
  s.kasse = 1e200; while (s.zimmer.length <= i) sp.zimmerKaufen(s);
  s.kasse = 1e6;
  const spiel = spielBauen('poker', { feld, knoepfe, ergebnis, einsetzen: () => sp.einsetzen(s, i, 10), abrechnen: (f) => { gebucht.push(f); return sp.abrechnen(s, f); }, klang() {}, raum() {}, design: () => 2 });
  spiel.aktualisieren(true);
  const [geben, tauschen] = knoepfe.kinder, echt = Math.random, karten = feld.querySelector('.fuenf').kinder;
  return { s, spiel, ergebnis, gebucht, geben, tauschen, karten, gewaehlt: () => karten.map((k) => k.attribute['aria-pressed'] === 'true'), start() { Math.random = zufall(seed); try { geben.click(); } finally { Math.random = echt; } } };
}

test('Fenster: Geben, antippen, was man behält, tauschen, abrechnen', async () => {
  assert.ok(sp.selbstMoeglich(sp.nummer('poker')), 'Poker kann man selbst spielen');
  let gewonnen = 0, zurueck = 0, nichts = 0;
  for (let seed = 1; seed < 30; seed++) {
    const w = fenster(seed), zehn = blattZiehen(zufall(seed), 10);
    assert.deepEqual([w.geben.textContent, w.geben.disabled, w.tauschen.textContent, w.tauschen.disabled], ['Geben', false, 'Tauschen', true]);
    assert.ok(w.karten.length === 5 && w.karten.every((k) => k.disabled), 'vorher gibt es nichts zu wählen');
    w.start(); await bald();
    assert.equal(w.s.offen.betrag, 1e5);
    assert.ok(w.geben.disabled && !w.tauschen.disabled && w.karten.every((k) => !k.disabled));
    zehn.slice(0, 5).forEach((k, i) => assert.ok(w.karten[i].innerHTML.includes(karteText(k).slice(0, -1)), 'zeigt die ausgeteilten Karten'));
    assert.deepEqual(w.gewaehlt(), [false, false, false, false, false]); assert.equal(w.tauschen.textContent, '5 tauschen');
    const tipp = tauschTipp(zehn.slice(0, 5)), n = tipp.filter(Boolean).length;
    assert.match(w.ergebnis.textContent, n === 5 ? /^Tipp: alle behalten$/ : n ? /^Tipp: .+ behalten$/ : /^Tipp: alle tauschen$/);
    tipp.forEach((x, i) => { if (x) w.karten[i].click(); });
    assert.deepEqual(w.gewaehlt(), tipp); assert.equal(w.tauschen.textContent, n === 5 ? 'Alle behalten' : `${5 - n} tauschen`);
    w.karten[0].click(); w.karten[0].click(); assert.deepEqual(w.gewaehlt(), tipp, 'nochmals antippen nimmt es zurück');
    w.tauschen.click(); w.tauschen.click(); w.karten[1].click(); await bald();
    const soll = tauschErgebnis(zehn.slice(0, 5).map((k, i) => (tipp[i] ? k : zehn[5 + i])), 0.08);
    assert.equal(w.gebucht.length, 1, 'einmal abgerechnet'); nah(w.gebucht[0], soll.faktor, 1e-12, 'Faktor');
    assert.deepEqual([w.s.offen.betrag, w.geben.disabled, w.tauschen.disabled, w.tauschen.textContent], [0, false, true, 'Tauschen']);
    nah(w.s.kasse, 9e5 + 1e5 * (soll.faktor + 0.08), 1, 'Kasse');
    if (soll.faktor > 1) { gewonnen++; assert.match(w.ergebnis.textContent, new RegExp(`^${soll.name}: .* gewonnen$`)); } else if (soll.faktor === 1) { zurueck++; assert.match(w.ergebnis.textContent, /^Paar ab Buben, .* zurück$/); } else { nichts++; assert.match(w.ergebnis.textContent, /^Kein Paar ab Buben\. Kein Gewinn/); }
  }
  assert.ok(gewonnen > 3 && zurueck > 2 && nichts > 8, `${gewonnen} gewonnen, ${zurueck} zurück, ${nichts} nichts`);
  assert.equal(ZIMMER[sp.nummer('poker')].name, 'Poker');
});
