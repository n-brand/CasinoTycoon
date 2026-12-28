// Die Spiele der Zimmer. Jedes zahlt im Schnitt genau 1 - Hausvorteil aus.
// Beim Automaten ändert der Hausvorteil die Chancen, sonst bleiben Karten und Rad unverändert und nur die Auszahlung passt sich an.
//   tabelle(h)      -> [{ name, chance, faktor }], das ist auch die Anzeige im Spiel
//   ziehen(h, rng)  -> { faktor, name, kurz, walzen? }, eine Runde eines Gastes
//   selbst(h)       -> wie tabelle, wenn man selbst anders spielt als die Gäste (Poker mit Tauschen)
import * as automat from './automat.js';
import { RENNEN, CRASH, MINES } from './balance.js';
import { tauschTabelle } from './poker.js';
import { minesChance, minesFaktor, minesRunde } from './mines.js';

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
// Wann der Flieger abstürzt, wird in Sekunden ausgelost, unabhängig davon, wie er fliegt. Gezählt wird auf der Uhr des Flugs: Sie steht, solange ein Schub läuft, denn währenddessen stürzt er nie ab.
// Der Hausvorteil ist die Chance, dass er gar nicht erst abhebt. Danach bringt jede Sekunde im Schnitt genau so viel, wie sie riskiert. Darum ist kein Ausstieg besser als ein anderer: Im Schnitt zahlt jeder 1 - h, nur mitten in einem Schub verschenkt man den Rest davon.
const { anlauf: ANLAUF, risiko: RISIKO, tempo: TEMPO, schub: SCHUB } = CRASH, MEHR = RISIKO.anfang - RISIKO.danach;
const hundertstel = (x) => Math.round(x * 100) / 100; // so steht der Faktor da, und so wird er ausgezahlt

export function absturzZiehen(h, rng = Math.random) { // in Sekunden seit dem Start
  const u = rng();
  if (u < h) return (u / h) * ANLAUF;
  const { anfang, danach, bis } = RISIKO, viel = Math.log((1 - h) / (1 - u)), ersteZeit = ((anfang + danach) / 2) * bis; // viel: so viel Risiko hält er aus, in der ersten Zeit kommt so viel zusammen
  return ANLAUF + (viel > ersteZeit ? bis + (viel - ersteZeit) / danach : ((anfang - Math.sqrt(anfang ** 2 - (2 * MEHR * viel) / bis)) * bis) / MEHR);
}

const zwischen = ([von, bis], rng) => von * (bis / von) ** rng(); // jede Verdoppelung gleich wahrscheinlich
const bringt = ([von, bis]) => (bis - von) / Math.log(bis / von) - 1; // so viel kommt damit im Schnitt dazu
const KLEIN = bringt(SCHUB.klein), GROSS = SCHUB.gross.reduce((summe, [anteil, ...spanne]) => summe + anteil * bringt(spanne), 0);
// Schübe pro Sekunde. Sie bringen, was das ruhige Steigen vom Risiko übrig lässt: Je langsamer er gerade ist, desto eher kommt einer. t: Sekunden seit dem Abheben
const oftGross = (t) => (MEHR * Math.max(0, 1 - t / RISIKO.bis) + SCHUB.immer) / GROSS, oftKlein = (tempo) => (RISIKO.danach - SCHUB.immer - tempo) / KLEIN;
const HOECHSTENS = oftGross(0) + oftKlein(TEMPO.min);

// Ein Flug, t in Sekunden seit dem Start. Er kennt den Absturz nicht. Ausgelost wird erst, wenn er so weit ist, und immer in derselben Reihenfolge.
export function flugZiehen(rng = Math.random) {
  const { min, max, wechsel, uebergang } = TEMPO, naechster = () => -Math.log(1 - rng()) / HOECHSTENS;
  // Stücke: ab wann, was dann die Uhr des Flugs zeigt, wie hoch er dort ist (Logarithmus des Faktors) und wie lange es dauert. Dazu schub (um so viel steigt er) oder tempo und seit (ruhig, so lange hat er dieses Tempo schon)
  const stuecke = [{ ab: 0, uhr: 0, hoehe: 0, dauer: ANLAUF, tempo: { von: 0, auf: 0 }, seit: 0 }];
  let vorher = min;
  const weich = (s) => Math.min(1, s / uebergang), schnell = ({ von, auf }, s) => { const x = weich(s); return von + (auf - von) * x * x * (3 - 2 * x); };
  const gestiegen = ({ von, auf }, s) => { const x = weich(s); return von * s + (auf - von) * (s - uebergang * (x - x ** 3 + x ** 4 / 2)); }; // Summe des Tempos bis dahin
  const hoch = (a, s) => { const x = s / a.dauer; return a.hoehe + (a.schub ? a.schub * x * x * (3 - 2 * x) : gestiegen(a.tempo, a.seit + s) - gestiegen(a.tempo, a.seit)); };
  const dazu = (a) => { const v = stuecke.at(-1); stuecke.push({ ab: v.ab + v.dauer, uhr: v.uhr + (v.schub ? 0 : v.dauer), hoehe: hoch(v, v.dauer), ...a }); };
  function weiter() { // noch ein Abschnitt mit eigenem Tempo und den Schüben darin, am Schluss ist es immer ruhig
    const v = stuecke.at(-1), beginn = v.uhr + v.dauer - ANLAUF, tempo = { von: vorher, auf: zwischen([min, max], rng) }, dauer = wechsel[0] + (wechsel[1] - wechsel[0]) * rng();
    let seit = 0;
    vorher = tempo.auf;
    for (let s = naechster(); s < dauer; s += naechster()) {
      const x = rng() * HOECHSTENS, gross = oftGross(beginn + s);
      if (x >= gross + oftKlein(schnell(tempo, s))) continue;
      const spanne = x < gross ? SCHUB.gross[nachGewicht(SCHUB.gross.map(([anteil]) => anteil), rng)].slice(1) : SCHUB.klein, schub = Math.log(zwischen(spanne, rng));
      dazu({ tempo, seit, dauer: s - seit });
      dazu({ schub, dauer: SCHUB.dauer[0] + ((SCHUB.dauer[1] - SCHUB.dauer[0]) * schub) / Math.log(SCHUB.gross.at(-1)[2]) });
      seit = s;
    }
    dazu({ tempo, seit, dauer: dauer - seit });
  }
  const bei = (t) => { while (stuecke.at(-1).ab + stuecke.at(-1).dauer <= t) weiter(); const a = stuecke.findLast((x) => x.ab <= t); return [a, t - a.ab]; }, hoehe = (t) => hoch(...bei(t));
  return {
    hoehe,
    faktor: (t) => Math.exp(hoehe(t)),
    tempo(t) { const [a, s] = bei(t), x = s / a.dauer; return a.schub ? (a.schub * 6 * x * (1 - x)) / a.dauer : schnell(a.tempo, a.seit + s); }, // Wachstum pro Sekunde
    schub(t) { const [a] = bei(t); return a.schub ? { ab: a.ab, ende: a.ab + a.dauer } : undefined; }, // der Schub, der gerade läuft
    uhr(t) { const [a, s] = bei(t); return a.uhr + (a.schub ? 0 : s); },
    wand(uhr) { while (stuecke.at(-1).uhr + stuecke.at(-1).dauer <= uhr) weiter(); const a = stuecke.findLast((x) => !x.schub && x.uhr <= uhr); return a.ab + uhr - a.uhr; }, // umgekehrt: wann die Uhr des Flugs so viel zeigt
    ab(faktor, spaetestens = Infinity) { // wann er so hoch ist, mitten in einem Schub erst an seinem Ende
      const ziel = Math.log(faktor);
      for (let n = 0; ; n++) {
        if (n === stuecke.length) weiter();
        const a = stuecke[n];
        if (a.ab >= spaetestens) return Infinity;
        if (hoch(a, a.dauer) < ziel) continue;
        if (a.schub) return a.ab + a.dauer;
        let vor = 0, nach = a.dauer;
        while (nach - vor > 1e-9) { const m = (vor + nach) / 2; if (hoch(a, m) < ziel) vor = m; else nach = m; }
        return a.ab + nach;
      }
    },
  };
}

// Eine Runde ohne Uhr und Anzeige. ziel: Ab diesem Faktor steigt die Automatik aus. ende: wann und mit welchem Faktor die Runde ausgeht, 0 = abgestürzt.
export function crashRunde(h, ziel = Infinity, rng = Math.random) {
  const uhr = absturzZiehen(h, rng), flug = flugZiehen(rng), sturz = flug.wand(uhr), faktor = (t) => hundertstel(flug.faktor(t)), raus = ziel < Infinity ? flug.ab(ziel, sturz) : Infinity;
  const runde = {
    flug, uhr, faktor, absturz: faktor(sturz), // absturz: So hoch wäre er dann
    ende: raus < sturz ? { t: raus, faktor: faktor(raus) } : { t: sturz, faktor: 0 },
    aussteigen(t) { if (t < runde.ende.t) runde.ende = { t, faktor: faktor(t) }; },
  };
  return runde;
}

const crash = {
  tabelle: merken((h) => CRASH.ab.map(([x, oft]) => ({ name: `Ausstieg ab ${x}×`, chance: (1 - h) * oft, faktor: 1 / oft, schnitt: true }))), // schnitt: Schiesst er darüber hinaus, zahlt es mehr
  ziehen(h, rng) {
    const [ziel] = waehlen(CRASH.ab, rng), { ende: { faktor }, absturz } = crashRunde(h, ziel, rng);
    return { faktor, name: `Ausstieg ab ${ziel}×`, kurz: faktor ? `${faktor}×` : `Crash ${absturz.toFixed(2)}` };
  },
};

// ---- Mines ----
// Ein Gast nimmt sich vor, wie viele Diamanten er finden will, und deckt irgendwelche Felder auf. felder: [Nummer, Bombe?] der Reihe nach, so steht es auf dem Automaten.
const minesName = (bomben, diamanten) => `${diamanten} ${diamanten === 1 ? 'Diamant' : 'Diamanten'} bei ${bomben} Bomben`;
const mines = {
  tabelle: merken((h) => MINES.gaeste.map(([bomben, diamanten]) => ({ name: minesName(bomben, diamanten), chance: minesChance(bomben, diamanten), faktor: minesFaktor(h, bomben, diamanten) }))),
  ziehen(h, rng) {
    const [bomben, ziel] = waehlen(MINES.gaeste, rng), r = minesRunde(h, bomben, rng), felder = [];
    while (!r.vorbei() && r.diamanten() < ziel) {
      const i = Math.floor(rng() * MINES.felder), was = r.aufdecken(i);
      if (was) felder.push([i, was === 'bombe']);
    }
    const faktor = r.faktor();
    return { faktor, name: minesName(bomben, ziel), kurz: faktor ? `${hundertstel(faktor)}×` : 'Bombe', felder };
  },
};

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
export function blattZiehen(rng = Math.random, anzahl = 5) {
  const stapel = Array.from({ length: 52 }, (_, i) => i);
  return Array.from({ length: anzahl }, (_, i) => {
    const j = i + Math.floor(rng() * (52 - i));
    [stapel[i], stapel[j]] = [stapel[j], stapel[i]];
    return { wert: 1 + (stapel[i] % 13), farbe: Math.floor(stapel[i] / 13) };
  });
}
const poker = {
  selbst: merken(tauschTabelle),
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
  blackjack, roulette, crash, poker, rennen, mines,
};
