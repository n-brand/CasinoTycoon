// Alle Klänge und die Musik, live im Browser erzeugt, keine Dateien. Der Ton startet erst nach dem ersten Klick oder Tastendruck.
import { musikBauen } from './musik.js';

const SCHLUESSEL = { an: 'casinotycoon-ton', laut: 'casinotycoon-lautstaerken' };
const STANDARD = { gesamt: 0.8, musik: 0.4, effekte: 0.8 };
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const merke = (k, v) => { try { localStorage.setItem(k, v); } catch { /* gilt dann nur bis zum Schließen */ } };

// Nimmt nur bekannte Regler mit Werten von 0 bis 1 an, alles andere bekommt den Standard.
export function lautstaerkenLesen(text) {
  let roh = null;
  try { roh = JSON.parse(text); } catch { /* unlesbar: Standard */ }
  return Object.fromEntries(Object.entries(STANDARD).map(([k, standard]) => [k, roh?.[k] >= 0 && roh[k] <= 1 ? Number(roh[k]) : standard]));
}

let an = lies(SCHLUESSEL.an) !== 'aus';
const laut = lautstaerkenLesen(lies(SCHLUESSEL.laut));
let kontext = null, regler = null, haupt = null, rauschen = null, musik = null, walzen = null, halle = null, rennen = null, letzterGast = 0;

export const tonAn = () => an;
export const lautstaerken = () => ({ ...laut });

function pegeln() {
  if (!kontext) return;
  for (const name in regler) regler[name].gain.setTargetAtTime(name === 'gesamt' && !an ? 0 : laut[name] ** 1.6, kontext.currentTime, 0.02);
  if (an && laut.gesamt && laut.musik) musik.starten(); else musik.anhalten();
}
export function tonUmschalten() {
  an = !an;
  merke(SCHLUESSEL.an, an ? 'an' : 'aus');
  pegeln();
  return an;
}
export function setzeLautstaerke(name, wert) {
  laut[name] = Math.min(1, Math.max(0, wert));
  merke(SCHLUESSEL.laut, JSON.stringify(laut));
  pegeln();
}

// Wie laut und festlich ein Gewinn klingt. Bekommt man höchstens den Einsatz zurück, ist es kein Gewinn und bleibt still.
export function gewinnKlang(gewinn, einsatz) {
  const faktor = gewinn / einsatz;
  if (!(faktor > 1)) return null;
  if (faktor < 10) return 'gewinnKlein';
  if (faktor < 25) return 'gewinnMittel';
  return faktor < 200 ? 'gewinnGross' : 'gewinnHaupt';
}

let pause = false; // in der Pause bleibt es still, auch wenn man klickt
function stilleSetzen() {
  if (!kontext) return;
  if (document.hidden || pause) kontext.suspend(); else kontext.resume();
}
export function tonPause(ja) {
  pause = ja;
  stilleSetzen();
}

function starten() {
  if (kontext) { if (kontext.state === 'suspended') stilleSetzen(); return; }
  try { kontext = new AudioContext(); } catch { return; }
  regler = { gesamt: kontext.createGain(), musik: kontext.createGain(), effekte: kontext.createGain() };
  for (const r of Object.values(regler)) r.gain.value = 0;
  const grenze = kontext.createDynamicsCompressor(); // fängt viele gleichzeitige Klänge ab
  regler.musik.connect(regler.gesamt);
  regler.effekte.connect(regler.gesamt);
  const verstaerkung = kontext.createGain();
  verstaerkung.gain.value = 1.6;
  regler.gesamt.connect(verstaerkung).connect(grenze).connect(kontext.destination);
  haupt = regler.effekte;
  rauschen = kontext.createBuffer(1, kontext.sampleRate * 3, kontext.sampleRate);
  const daten = rauschen.getChannelData(0);
  for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
  musik = musikBauen(kontext, regler.musik);
  pegeln();
}
if (typeof window !== 'undefined') {
  for (const art of ['click', 'keydown']) window.addEventListener(art, starten, { capture: true });
  document.addEventListener('visibilitychange', stilleSetzen);
}

// ---- Bausteine ----
function huelle(start, dauer, pegel, anstieg = 0.004) {
  const g = kontext.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(pegel, start + anstieg);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  g.connect(haupt);
  return g;
}
function note(hoehe, nach, dauer, { pegel = 0.16, form = 'triangle', bis = hoehe } = {}) {
  const t = kontext.currentTime + nach, o = kontext.createOscillator();
  o.type = form;
  o.frequency.setValueAtTime(hoehe, t);
  if (bis !== hoehe) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  o.connect(huelle(t, dauer, pegel));
  o.start(t);
  o.stop(t + dauer + 0.02);
}
function geraeusch(nach, dauer, { pegel = 0.2, hoehe = 1500, guete = 1 } = {}) {
  const t = kontext.currentTime + nach, q = kontext.createBufferSource(), f = kontext.createBiquadFilter();
  q.buffer = rauschen;
  f.type = 'bandpass';
  f.frequency.value = hoehe;
  f.Q.value = guete;
  q.connect(f).connect(huelle(t, dauer, pegel, 0.002));
  q.start(t, Math.random() * 2);
  q.stop(t + dauer + 0.02);
}
const glocke = (hoehe, nach, dauer = 0.5, pegel = 0.13) => {
  note(hoehe, nach, dauer, { pegel, form: 'sine' });
  note(hoehe * 2.76, nach, dauer * 0.45, { pegel: pegel * 0.3, form: 'sine' });
};
const folge = (toene, abstand, spielen) => toene.forEach((h, i) => spielen(h, i * abstand, i === toene.length - 1));

const KLAENGE = {
  hebel() {
    geraeusch(0, 0.05, { pegel: 0.35, hoehe: 900 });
    note(190, 0, 0.16, { bis: 70, pegel: 0.3 });
    geraeusch(0.17, 0.05, { pegel: 0.25, hoehe: 1800 });
  },
  walzenAn() {
    clearInterval(walzen);
    const tick = () => geraeusch(0, 0.022, { pegel: 0.1, hoehe: 2300 + Math.random() * 500, guete: 3 });
    tick();
    const seit = performance.now();
    walzen = setInterval(() => { if (performance.now() - seit > 4000) clearInterval(walzen); else tick(); }, 55);
  },
  walzenAus() { clearInterval(walzen); },
  walze() {
    note(150, 0, 0.09, { bis: 85, pegel: 0.32 });
    geraeusch(0, 0.035, { pegel: 0.25, hoehe: 1200 });
  },
  karte() { geraeusch(0, 0.05, { pegel: 0.3, hoehe: 2600, guete: 0.8 }); geraeusch(0.03, 0.03, { pegel: 0.15, hoehe: 1100 }); },
  gewinnKlein() { folge([659, 880], 0.09, (h, t) => glocke(h, t, 0.3)); },
  gewinnMittel() { folge([523, 659, 784, 1047], 0.09, (h, t, ende) => glocke(h, t, ende ? 0.7 : 0.35)); },
  gewinnGross() {
    folge([523, 659, 784, 1047, 1319, 1568], 0.085, (h, t, ende) => glocke(h, t, ende ? 1 : 0.4, 0.15));
    for (let i = 0; i < 10; i++) glocke(1900 + (i % 3) * 260, 0.6 + i * 0.065, 0.16, 0.05);
  },
  gewinnHaupt() {
    for (let r = 0; r < 3; r++) folge([523, 659, 784, 1047, 1319, 1568], 0.08, (h, t) => glocke(h * 1.122 ** r, r * 0.52 + t, 0.45, 0.15));
    for (const h of [587, 740, 880, 1175]) note(h, 1.6, 1.5, { pegel: 0.09 });
    for (let i = 0; i < 26; i++) glocke(1900 + (i % 4) * 230, 0.5 + i * 0.075, 0.16, 0.045);
  },
  schub() { // beim Crash schiesst der Flieger hoch: ein Rauschen, das hochzieht. Wie weit es geht, hört man nicht
    for (let i = 0; i < 4; i++) geraeusch(i * 0.07, 0.17, { pegel: 0.1 + i * 0.03, hoehe: 700 * 1.6 ** i, guete: 0.9 });
    note(160, 0, 0.38, { bis: 640, pegel: 0.08, form: 'sawtooth' });
  },
  belohnung() { // eine Belohnung abgeholt: ein Dreiklang nach oben, danach glitzert es
    folge([523, 659, 784, 1047], 0.07, (h, t, ende) => note(h, t, ende ? 0.6 : 0.2, { pegel: 0.13 }));
    for (let i = 0; i < 6; i++) glocke(1568 + (i % 3) * 392, 0.26 + i * 0.07, 0.3, 0.05);
  },
  diamant(wievielter = 1) { const h = 880 * 2 ** (Math.min(wievielter - 1, 18) / 12); glocke(h, 0, 0.3, 0.11); glocke(h * 1.498, 0.06, 0.4, 0.07); }, // Mines: jeder weitere klingt etwas höher
  bombe() { // Mines: ein dumpfer Knall, der ausrollt
    geraeusch(0, 0.12, { pegel: 0.5, hoehe: 900, guete: 0.5 });
    for (let i = 0; i < 4; i++) geraeusch(i * 0.09, 0.4, { pegel: 0.42 - i * 0.09, hoehe: 260 - i * 45, guete: 0.6 });
    note(110, 0, 0.7, { bis: 34, pegel: 0.45, form: 'sine' });
  },
  wischen() { geraeusch(0, 0.13, { pegel: 0.2, hoehe: 1500, guete: 0.7 }); geraeusch(0.12, 0.17, { pegel: 0.24, hoehe: 2400, guete: 0.7 }); }, // zwei Züge mit dem Besen
  sauber() { KLAENGE.wischen(); folge([1175, 1568], 0.1, (h, t) => glocke(h, 0.3 + t, 0.4, 0.09)); },
  rennglocke() { // die Boxen gehen auf, dazu schellt es
    geraeusch(0, 0.09, { pegel: 0.3, hoehe: 700 });
    for (let i = 0; i < 11; i++) glocke(1390, 0.03 + i * 0.075, 0.24, 0.07);
  },
  kauf() {
    geraeusch(0, 0.03, { pegel: 0.2, hoehe: 3200 });
    glocke(988, 0.03, 0.12);
    glocke(1319, 0.1, 0.4);
  },
  schulden() { // Stempel, dann ein ruhiger Dreiklang
    note(120, 0, 0.16, { bis: 55, pegel: 0.4 });
    geraeusch(0, 0.07, { pegel: 0.3, hoehe: 500 });
    folge([392, 494, 587, 784], 0.13, (h, t, ende) => note(h, 0.28 + t, ende ? 0.9 : 0.4, { pegel: 0.15 }));
  },
  sieg() {
    [[392, 0, 0.16], [392, 0.18, 0.16], [392, 0.36, 0.16], [523, 0.54, 0.5], [466, 1.04, 0.3], [523, 1.36, 0.2], [659, 1.58, 1.5]].forEach(([h, t, d]) => {
      note(h, t, d, { pegel: 0.13, form: 'sawtooth' });
      note(h * 1.5, t, d, { pegel: 0.09 });
      note(h / 2, t, d, { pegel: 0.13 });
    });
    for (let i = 0; i < 14; i++) glocke(1568 + (i % 4) * 260, 1.6 + i * 0.09, 0.25, 0.05);
  },
};

export function ton(name, wert) {
  if (name && kontext && kontext.state !== 'closed') KLAENGE[name]?.(wert);
}

// Pferderennen: Hufschlag und Publikum, beide von 0 (still) bis 1. Das Publikum wird laut, wenn es spannend wird, unabhängig davon, wer gewinnt.
function rennklangBauen() {
  const rate = kontext.sampleRate, takt = 2.4, puffer = kontext.createBuffer(1, Math.round(rate * takt), rate), daten = puffer.getChannelData(0);
  for (let tier = 0; tier < 6; tier++) for (let n = 5 + (tier % 2), sprung = 0; sprung < n; sprung++) for (const [k, versatz] of [0, 0.13, 0.44, 0.57].entries()) { // vier Hufe im Galopp, jedes Tier etwas anders
    const ab = Math.floor((((sprung + versatz + tier * 0.29) / n) % 1) * daten.length), stark = 0.16 + 0.1 * ((tier * 5 + k * 3) % 4) / 3, tief = 62 + ((tier * 7 + k * 11) % 5) * 9;
    let dumpf = 0;
    for (let i = 0; i < rate * 0.09; i++) { const t = i / rate; dumpf += ((Math.random() * 2 - 1) - dumpf) * 0.12; daten[(ab + i) % daten.length] += stark * Math.exp(-t * 48) * (Math.sin(2 * Math.PI * tief * t * (1 - t * 2)) + dumpf * 1.5); }
  }
  const schleife = (kette, tempo = 1) => { const q = kontext.createBufferSource(), g = kontext.createGain(); q.loop = true; q.playbackRate.value = tempo; g.gain.value = 0; g.connect(haupt); kette(q, g); q.start(0, Math.random() * 2); return g; };
  return {
    hufe: schleife((q, g) => { q.buffer = puffer; q.connect(g); }),
    jubel: schleife((q, g) => { q.buffer = rauschen; for (const [hoehe, guete, pegel, wackeln] of [[520, 2.4, 0.6, 3.3], [880, 3, 0.7, 4.7], [1350, 3.4, 0.45, 5.9]]) { const f = kontext.createBiquadFilter(), p = kontext.createGain(), w = kontext.createOscillator(), tiefe = kontext.createGain(); f.type = 'bandpass'; f.frequency.value = hoehe; f.Q.value = guete; p.gain.value = pegel; w.frequency.value = wackeln; tiefe.gain.value = pegel * 0.5; w.connect(tiefe).connect(p.gain); q.connect(f).connect(p).connect(g); w.start(); } }, 0.9),
  };
}
export function rennklang(hufe, jubel) {
  if (!kontext || (!rennen && !hufe && !jubel)) return;
  rennen ??= rennklangBauen();
  rennen.hufe.gain.setTargetAtTime(0.75 * hufe, kontext.currentTime, 0.12);
  rennen.jubel.gain.setTargetAtTime(0.42 * jubel, kontext.currentTime, 0.3);
}

// Leises Klingeln aus der Halle, nur wenn ein Gast wirklich mehr als seinen Einsatz gewinnt.
export function gastGewinn(faktor) {
  if (!kontext || !(faktor > 1) || kontext.currentTime - letzterGast < 0.35) return;
  letzterGast = kontext.currentTime;
  const hoehe = 1175 * 2 ** (Math.floor(Math.random() * 5) / 6);
  glocke(hoehe, 0, 0.22, 0.03);
  if (faktor >= 10) glocke(hoehe * 1.335, 0.09, 0.35, 0.04);
}

// Stimmengemurmel, lauter mit mehr Gästen: gefiltertes Rauschen, dessen Pegel in Sprechtempo schwankt.
export function atmosphaere(gaeste) {
  if (!kontext) return;
  if (!halle) {
    halle = kontext.createGain();
    halle.gain.value = 0;
    halle.connect(haupt);
    for (const [hoehe, guete, pegel, tempo] of [[130, 0.7, 0.5, 0.11], [420, 2.2, 0.55, 2.3], [640, 2.8, 0.4, 3.1], [980, 3, 0.2, 3.9]]) {
      const q = kontext.createBufferSource(), f = kontext.createBiquadFilter(), g = kontext.createGain(), welle = kontext.createOscillator(), tiefe = kontext.createGain();
      q.buffer = rauschen;
      q.loop = true;
      q.playbackRate.value = 0.7 + hoehe / 2500; // unterschiedlich schnell, damit sich keine Schleife heraushört
      f.type = 'bandpass';
      f.frequency.value = hoehe;
      f.Q.value = guete;
      g.gain.value = pegel;
      welle.frequency.value = tempo;
      tiefe.gain.value = pegel * 0.45;
      welle.connect(tiefe).connect(g.gain);
      q.connect(f).connect(g).connect(halle);
      q.start(0, Math.random() * 2);
      welle.start();
    }
  }
  halle.gain.setTargetAtTime(0.1 + 0.25 * Math.min(1, gaeste / 15), kontext.currentTime, 1.2);
}
