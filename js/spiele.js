// Die Spiele der Zimmer. Jedes zahlt im Schnitt genau 1 - Hausvorteil aus.
// Beim Automaten ändert der Hausvorteil die Chancen, sonst bleiben Karten und Rad unverändert und nur die Auszahlung passt sich an.
//   tabelle(h)      -> [{ name, chance, faktor }], das ist auch die Anzeige im Spiel
//   ziehen(h, rng)  -> { faktor, name, kurz, walzen? }, eine Runde eines Gastes
import * as automat from './automat.js';
import { RENNEN, CRASH } from './balance.js';

const waehlen = (liste, rng) => liste[Math.floor(rng() * liste.length)];
const merken = (f) => { const m = new Map(); return (h) => { if (!m.has(h)) m.set(h, f(h)); return m.get(h); }; };

// ---- Karten ----
const FARBEN = ['♠', '♥', '♦', '♣'], WERTE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
export const karteZiehen = (rng = Math.random) => ({ wert: 1 + Math.floor(rng() * 13), farbe: Math.floor(rng() * 4) });
export const karteText = (k) => WERTE[k.wert] + FARBEN[k.farbe];
export const karteRot = (k) => k.farbe === 1 || k.farbe === 2;

// ---- Blackjack ----
// Vereinfacht: sehr viele Decks, Karte oder Halten, Dealer bleibt ab 17 stehen, Ass und Bild zählen als normale 21.
export function handWert(karten) {
  let summe = 0, asse = 0;
  for (const k of karten) { summe += Math.min(10, k.wert); if (k.wert === 1) asse++; }
  const weich = asse > 0 && summe + 10 <= 21;
  return { summe: weich ? summe + 10 : summe, weich };
}
const KARTEN = Array.from({ length: 10 }, (_, i) => [i + 1, i === 9 ? 4 / 13 : 1 / 13]);
const dazu = (summe, weich, wert) => { // Summe zählt ein weiches Ass schon als 11
  let hart = weich ? summe - 10 : summe;
  const ass = weich || wert === 1;
  hart += wert;
  return ass && hart + 10 <= 21 ? [hart + 10, true] : [hart, false];
};
const dealerEnde = (() => { // Chancen des Dealers auf 17 bis 21 oder überkauft (0), je Zustand
  const m = new Map();
  const f = (summe, weich) => {
    const k = summe * 2 + weich;
    if (m.has(k)) return m.get(k);
    const e = {};
    if (summe > 21) e[0] = 1;
    else if (summe >= 17) e[summe] = 1;
    else for (const [w, p] of KARTEN) for (const [end, q] of Object.entries(f(...dazu(summe, weich, w)))) e[end] = (e[end] ?? 0) + p * q;
    m.set(k, e);
    return e;
  };
  return f;
})();
const blackjackWerte = (() => { // beste Spielweise bei normaler Auszahlung 2 zu 1
  const m = new Map();
  const halten = (summe, offen) => {
    let gewonnen = 0, gleich = 0;
    for (const [end, p] of Object.entries(dealerEnde(...dazu(0, false, offen)))) {
      if (+end < summe) gewonnen += p; else if (+end === summe) gleich += p;
    }
    return { gewonnen, gleich, karte: false };
  };
  const f = (summe, weich, offen) => {
    if (summe > 21) return { gewonnen: 0, gleich: 0, karte: false };
    const k = `${summe}${weich}${offen}`;
    if (m.has(k)) return m.get(k);
    const h = halten(summe, offen), z = { gewonnen: 0, gleich: 0, karte: true };
    if (summe < 21) for (const [w, p] of KARTEN) {
      const n = f(...dazu(summe, weich, w), offen);
      z.gewonnen += p * n.gewonnen;
      z.gleich += p * n.gleich;
    }
    const best = 2 * z.gewonnen + z.gleich > 2 * h.gewonnen + h.gleich ? z : h;
    m.set(k, best);
    return best;
  };
  return f;
})();
export const blackjackTipp = (karten, offen) => {
  const { summe, weich } = handWert(karten);
  return summe < 21 && blackjackWerte(summe, weich, Math.min(10, offen.wert)).karte;
};
const BLACKJACK = (() => {
  let gewonnen = 0, gleich = 0;
  for (const [a, pa] of KARTEN) for (const [b, pb] of KARTEN) for (const [d, pd] of KARTEN) {
    const e = blackjackWerte(...dazu(...dazu(0, false, a), b), d);
    gewonnen += pa * pb * pd * e.gewonnen;
    gleich += pa * pb * pd * e.gleich;
  }
  return { gewonnen, gleich };
})();
export const blackjackFaktor = (h) => (1 - h - BLACKJACK.gleich) / BLACKJACK.gewonnen;
export function dealerSpielen(karten, rng) {
  while (handWert(karten).summe < 17) karten.push(karteZiehen(rng));
  return karten;
}
export function blackjackErgebnis(spieler, dealer, h) {
  const s = handWert(spieler).summe, d = handWert(dealer).summe;
  if (s > 21) return { faktor: 0, name: 'Überkauft' };
  if (d > 21 || s > d) return { faktor: blackjackFaktor(h), name: d > 21 ? 'Dealer überkauft' : 'Gewonnen' };
  return s === d ? { faktor: 1, name: 'Unentschieden' } : { faktor: 0, name: 'Dealer gewinnt' };
}
const blackjack = {
  tabelle: merken((h) => [
    { name: 'Gewonnen', chance: BLACKJACK.gewonnen, faktor: blackjackFaktor(h) },
    { name: 'Unentschieden, Einsatz zurück', chance: BLACKJACK.gleich, faktor: 1 },
  ]),
  ziehen(h, rng) {
    const spieler = [karteZiehen(rng), karteZiehen(rng)], dealer = [karteZiehen(rng)];
    while (blackjackTipp(spieler, dealer[0])) spieler.push(karteZiehen(rng));
    if (handWert(spieler).summe <= 21) dealerSpielen(dealer, rng);
    const e = blackjackErgebnis(spieler, dealer, h);
    return { ...e, kurz: `${handWert(spieler).summe} : ${handWert(dealer).summe}` };
  },
};

// ---- Roulette ----
export const ROT = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const RAD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const WETTEN = {
  rot: { name: 'Rot', felder: 18, trifft: (z) => ROT.has(z) },
  schwarz: { name: 'Schwarz', felder: 18, trifft: (z) => z > 0 && !ROT.has(z) },
  gerade: { name: 'Gerade', felder: 18, trifft: (z) => z > 0 && z % 2 === 0 },
  ungerade: { name: 'Ungerade', felder: 18, trifft: (z) => z % 2 === 1 },
  dutzend1: { name: '1 bis 12', felder: 12, trifft: (z) => z >= 1 && z <= 12 },
  dutzend2: { name: '13 bis 24', felder: 12, trifft: (z) => z >= 13 && z <= 24 },
  dutzend3: { name: '25 bis 36', felder: 12, trifft: (z) => z >= 25 },
};
export const wetteAuf = (id) => WETTEN[id] ?? { name: `Zahl ${id}`, felder: 1, trifft: (z) => z === Number(id) };
export const rouletteFaktor = (h, felder) => ((1 - h) * 37) / felder;
export const kugelWerfen = (rng = Math.random) => Math.floor(rng() * 37);
export function rouletteErgebnis(id, zahl, h) {
  const w = wetteAuf(id);
  return { faktor: w.trifft(zahl) ? rouletteFaktor(h, w.felder) : 0, name: w.name };
}
const roulette = {
  tabelle: merken((h) => [['Rot, Schwarz, Gerade, Ungerade', 18], ['Ein Dutzend', 12], ['Eine einzelne Zahl', 1]]
    .map(([name, felder]) => ({ name, chance: felder / 37, faktor: rouletteFaktor(h, felder) }))),
  ziehen(h, rng) {
    const id = rng() < 0.15 ? String(kugelWerfen(rng)) : waehlen(Object.keys(WETTEN), rng), zahl = kugelWerfen(rng);
    return { ...rouletteErgebnis(id, zahl, h), kurz: String(zahl), zahl };
  },
};

// ---- Crash ----
// Der Faktor steigt ab 1. Die Chance, ihn bis x zu erleben, ist für jeden möglichen Ausstieg (1 - h) / x. Darum ist jeder Ausstieg gleich gut.
// Wer es nicht bis zum ersten Ausstieg schafft, stürzt kurz davor ab, gleichmässig verteilt.
export function absturzZiehen(h, rng = Math.random) {
  const { absturz, ausstieg } = CRASH, u = 1 - rng(), weiter = (1 - h) / ausstieg; // weiter: Anteil, der bis zum ersten Ausstieg kommt
  return u <= weiter ? (1 - h) / u : ausstieg - (ausstieg - absturz) * (u - weiter) / (1 - weiter);
}
const hundertstel = (x) => Math.floor(x * 100 + 1e-9) / 100; // so steht der Faktor da, und so wird er ausgezahlt
const AUSSTIEGE = [CRASH.ausstieg, 1.5, 2, 3, 5, 10];
const crash = {
  tabelle: merken((h) => AUSSTIEGE.map((x) => ({ name: `Ausstieg bei ${x}`, chance: (1 - h) / x, faktor: x }))),
  ziehen(h, rng) {
    const ziel = waehlen(AUSSTIEGE, rng), absturz = absturzZiehen(h, rng), da = absturz >= ziel;
    return { faktor: da ? ziel : 0, name: `Ausstieg bei ${ziel}`, kurz: da ? `${ziel}×` : `Crash ${hundertstel(Math.min(99, absturz)).toFixed(2)}` };
  },
};

// Ein Flug zum Selbstspielen, t in Sekunden. Er hebt mit seinem eigenen Tempo ab, danach geht es im Wechsel schneller und langsamer, weich im Übergang. Tempo ist das Wachstum pro Sekunde, der Faktor steigt also immer.
// Der Flug kennt den Absturz nicht und bekommt eigene Zufallszahlen: Das Tempo verrät nichts.
export function flugZiehen(rng = Math.random) {
  const { min, max, start, schnell, langsam, wechsel, uebergang } = CRASH.tempo, zwischen = (a, b) => a * (b / a) ** rng();
  const grund = zwischen(...start), teile = [{ ab: 0, hoehe: 0, von: grund, auf: grund, dauer: zwischen(...wechsel) }]; // hoehe: Logarithmus des Faktors am Anfang des Abschnitts
  let hoch = rng() < 0.5;
  const tempo = ({ von, auf }, s) => { const x = Math.min(1, s / uebergang); return von + (auf - von) * x * x * (3 - 2 * x); };
  const gestiegen = ({ von, auf }, s) => { const x = Math.min(1, s / uebergang); return von * s + (auf - von) * (s - uebergang * (x - x ** 3 + x ** 4 / 2)); }; // Summe des Tempos bis dahin
  function teil(t) { // gewürfelt wird erst, wenn der Flug so weit ist
    let a = teile.at(-1);
    while (a.ab + a.dauer < t) {
      a = { ab: a.ab + a.dauer, hoehe: a.hoehe + gestiegen(a, a.dauer), von: a.auf, auf: hoch ? zwischen(grund * schnell, max) : zwischen(min, grund * langsam), dauer: zwischen(...wechsel) };
      teile.push(a);
      hoch = !hoch;
    }
    return teile.findLast((x) => x.ab <= t);
  }
  const hoehe = (t) => { const a = teil(t); return a.hoehe + gestiegen(a, t - a.ab); };
  return {
    hoehe,
    faktor: (t) => Math.exp(hoehe(t)),
    tempo: (t) => { const a = teil(t); return tempo(a, t - a.ab); },
    zeit(faktor) { // wann er so hoch ist
      const ziel = Math.log(faktor);
      let t = ziel / max, bis = ziel / min;
      while (bis - t > 1e-9) { const m = (t + bis) / 2; if (hoehe(m) < ziel) t = m; else bis = m; }
      return bis;
    },
  };
}

// Eine eigene Runde, ohne Uhr und Anzeige. ziel: automatischer Ausstieg. ende: wann und mit welchem Faktor sie ausgeht, 0 = abgestürzt.
export function crashRunde(h, ziel = Infinity, rng = Math.random) {
  const absturz = hundertstel(absturzZiehen(h, rng)), flug = flugZiehen(rng);
  const enden = () => (ziel <= absturz ? { t: flug.zeit(ziel), faktor: ziel } : { t: flug.zeit(absturz + 0.01), faktor: 0 }); // stürzt ab, sobald mehr dastünde als sein Absturz
  const runde = {
    absturz, flug, ende: enden(),
    faktor: (t) => hundertstel(flug.faktor(t)),
    aussteigen(t) { // vor dem ersten möglichen Ausstieg gilt es erst dort, etwa wenn man mittendrin weggeht
      ziel = Math.min(ziel, Math.max(CRASH.ausstieg, runde.faktor(t)));
      runde.ende = enden();
    },
  };
  return runde;
}

// ---- Poker: fünf Karten, bezahlt wird nach Blatt ----
const ALLE = 2598960; // mögliche Blätter aus 52 Karten
const BLAETTER = [
  ['Royal Flush', 4, 2500], ['Straight Flush', 36, 500], ['Vierling', 624, 100], ['Full House', 3744, 30], ['Flush', 5108, 20],
  ['Strasse', 10200, 15], ['Drilling', 54912, 5], ['Zwei Paare', 123552, 2.5], ['Ein Paar', 1098240, 1.3],
];
const POKER_GRUND = BLAETTER.reduce((summe, [, n, f]) => summe + (n / ALLE) * f, 0);
export function pokerBlatt(karten) {
  const zahl = {};
  for (const k of karten) zahl[k.wert] = (zahl[k.wert] ?? 0) + 1;
  const gruppen = Object.values(zahl).sort((a, b) => b - a), werte = Object.keys(zahl).map(Number).sort((a, b) => a - b);
  const flush = karten.every((k) => k.farbe === karten[0].farbe), hoch = werte.join() === '1,10,11,12,13';
  const strasse = werte.length === 5 && (hoch || werte[4] - werte[0] === 4);
  if (strasse && flush) return hoch ? 'Royal Flush' : 'Straight Flush';
  if (gruppen[0] === 4) return 'Vierling';
  if (gruppen[0] === 3 && gruppen[1] === 2) return 'Full House';
  if (flush) return 'Flush';
  if (strasse) return 'Strasse';
  if (gruppen[0] === 3) return 'Drilling';
  if (gruppen[0] === 2) return gruppen[1] === 2 ? 'Zwei Paare' : 'Ein Paar';
  return null;
}
export function blattZiehen(rng = Math.random) {
  const stapel = Array.from({ length: 52 }, (_, i) => i);
  return Array.from({ length: 5 }, (_, i) => {
    const j = i + Math.floor(rng() * (52 - i));
    [stapel[i], stapel[j]] = [stapel[j], stapel[i]];
    return { wert: 1 + (stapel[i] % 13), farbe: Math.floor(stapel[i] / 13) };
  });
}
const poker = {
  tabelle: merken((h) => BLAETTER.map(([name, n, f]) => ({ name, chance: n / ALLE, faktor: (f * (1 - h)) / POKER_GRUND }))),
  auswerten(karten, h) {
    const name = pokerBlatt(karten);
    return { name, faktor: poker.tabelle(h).find((z) => z.name === name)?.faktor ?? 0 };
  },
  ziehen(h, rng) {
    const e = poker.auswerten(blattZiehen(rng), h);
    return { ...e, kurz: e.name ?? 'nichts' };
  },
};

// ---- Pferderennen ----
// form: welches Tier welche der Chancen hat. Die Reihenfolge im Ziel wird nur danach ausgelost, worauf jemand setzt, spielt keine Rolle.
export const rennQuote = (h, chance) => (1 - h) / chance;
const nachGewicht = (gewichte, rng) => { let x = rng() * gewichte.reduce((a, b) => a + b, 0), k = 0; while (k < gewichte.length - 1 && (x -= gewichte[k]) >= 0) k++; return k; };
export function formZiehen(rng = Math.random) {
  const form = RENNEN.chancen.map((_, i) => i);
  for (let i = form.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [form[i], form[j]] = [form[j], form[i]]; }
  return form;
}
export function zieleinlauf(form, rng = Math.random) { // erst der Sieger nach den Chancen, dann der Zweite unter den übrigen und so weiter
  const rest = form.map((_, tier) => tier), folge = [];
  while (rest.length) folge.push(...rest.splice(nachGewicht(rest.map((tier) => RENNEN.chancen[form[tier]]), rng), 1));
  return folge;
}
export const tippen = (form, rng = Math.random) => nachGewicht(form.map((n) => RENNEN.chancen[n]), rng); // Favoriten sind beliebter
export function rennErgebnis(tipp, { form, folge }, h) {
  const gewonnen = folge[0] === tipp;
  return { faktor: gewonnen ? rennQuote(h, RENNEN.chancen[form[tipp]]) : 0, name: `${RENNEN.namen[folge[0]]} gewinnt`, kurz: `${tipp + 1} ${gewonnen ? '✓' : '✗'}`, tipp };
}
const rennen = {
  tabelle: merken((h) => ['Favorit', 'Zweiter Favorit', 'Gute Chancen', 'Mittelfeld', 'Geheimtipp', 'Aussenseiter'].map((name, i) => ({ name, chance: RENNEN.chancen[i], faktor: rennQuote(h, RENNEN.chancen[i]) }))),
  ziehen(h, rng) { const form = formZiehen(rng), folge = zieleinlauf(form, rng); return rennErgebnis(tippen(form, rng), { form, folge }, h); },
};

export const SPIELE = {
  automat: { tabelle: merken(automat.gewinntabelle), ziehen: (h, rng) => ({ ...automat.runde(h, rng), kurz: '' }) },
  blackjack, roulette, crash, poker, rennen,
};
