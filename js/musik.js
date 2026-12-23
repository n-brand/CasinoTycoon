// Ruhige Hintergrundmusik, live gespielt: sparsames Klavier über weichen Flächen, mit etwas Jazz in den Akkorden.
// Mehrere eigene Stücke in wechselnder Folge, jedes Mal leicht anders, dazwischen stille Pausen.
import { klavierton } from './klavier.js';

// Akkorde als [Grundton im Bass, Töne darüber] in Halbtönen vom Grundton des Stücks. leiter: erlaubte Töne der Melodie.
const DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10], DORISCH = [0, 2, 3, 5, 7, 9, 10];
export const STUECKE = [
  { name: 'Später Abend', grundton: 41, takt: 4.4, leiter: DUR,
    a: [[0, [4, 7, 11]], [9, [12, 16, 19]], [2, [5, 9, 12]], [7, [12, 14, 17]]], b: [[4, [7, 11, 14]], [9, [12, 16, 19]], [5, [9, 12, 16]], [7, [12, 14, 17]]] },
  { name: 'Leere Bar', grundton: 38, takt: 5, leiter: MOLL,
    a: [[0, [3, 7, 14]], [8, [12, 15, 19]], [5, [8, 12, 15]], [7, [12, 14, 17]]], b: [[3, [7, 10, 14]], [8, [12, 15, 19]], [5, [8, 12, 19]], [0, [3, 7, 10]]] },
  { name: 'Regen am Fenster', grundton: 39, takt: 4.6, leiter: DUR,
    a: [[0, [4, 11, 14]], [5, [9, 12, 16]], [0, [4, 11, 14]], [5, [9, 12, 19]]], b: [[9, [12, 16, 23]], [5, [9, 12, 16]], [2, [5, 9, 16]], [7, [12, 14, 17]]] },
  { name: 'Letzte Runde', grundton: 45, takt: 4.8, leiter: DORISCH,
    a: [[0, [3, 7, 14]], [5, [9, 12, 15]], [0, [3, 7, 10]], [5, [9, 12, 19]]], b: [[-2, [2, 5, 9]], [5, [9, 12, 15]], [3, [7, 10, 14]], [0, [3, 7, 14]]] },
  { name: 'Nach Mitternacht', grundton: 37, takt: 5.2, leiter: DUR,
    a: [[0, [4, 7, 14]], [5, [9, 12, 16]], [2, [5, 12, 16]], [7, [12, 14, 21]]], b: [[5, [9, 12, 16]], [4, [7, 11, 14]], [2, [5, 9, 12]], [7, [12, 14, 17]]] },
];
export const PAUSE = [9, 20]; // Sekunden Stille zwischen zwei Stücken

const waehlen = (liste, rng) => liste[Math.floor(rng() * liste.length)];
const klasse = (n) => ((n % 12) + 12) % 12;

// Schreibt ein Stück als Liste von Tönen: { t, midi, dauer, staerke, art }. Ohne Web Audio, damit es sich testen lässt.
export function stueckSchreiben(v, rng = Math.random) {
  const toene = [], { grundton: g, takt, leiter } = v;
  const erlaubt = [];
  for (let n = g + 26; n <= g + 43; n++) if (leiter.includes(klasse(n - g))) erlaubt.push(n);
  const locker = (t) => Math.max(0, t + (rng() - 0.5) * 0.05); // niemand spielt genau auf die Millisekunde
  const klavier = (t, midi, dauer, staerke) => toene.push({ t: locker(t), midi, dauer, staerke: staerke * (0.88 + rng() * 0.2), art: 'klavier' });

  // Ein kurzes Motiv aus drei bis vier Tönen zieht sich durch das ganze Stück.
  const motiv = Array.from({ length: 3 + Math.floor(rng() * 2) }, (_, i) => ({ schlag: [0, 1.5, 2, 3][i], schritt: i ? waehlen([-2, -1, -1, 1, 1, 2], rng) : 0 }));
  const melodie = (t, akkord, leise) => {
    const ziele = erlaubt.map((n, i) => i).filter((i) => akkord.some((h) => klasse(h) === klasse(erlaubt[i] - g)));
    let stufe = waehlen(ziele.slice(0, Math.max(3, ziele.length - 2)), rng);
    for (const m of motiv) {
      if (m.schlag && rng() < 0.22) continue; // Lücken gehören dazu
      stufe = Math.min(erlaubt.length - 1, Math.max(0, stufe + m.schritt));
      klavier(t + (m.schlag / 4) * takt, erlaubt[stufe], takt * 0.9, leise ? 0.3 : 0.42);
    }
  };

  // Vorspiel, Teil A zweimal, Teil B, wieder A, Ausklang
  const teile = [['vor', v.a.slice(0, 2)], ['a', v.a], ['a', v.a], ['b', v.b], ['a', v.a], ['aus', [v.a[0]]]];
  let t = 0, nr = 0;
  for (const [teil, akkorde] of teile) {
    for (const [bass, oben] of akkorde) {
      for (const h of oben) toene.push({ t, midi: g + 12 + h, dauer: takt * 1.25, staerke: 0.5, art: 'flaeche' });
      klavier(t, g + bass, takt * 1.1, 0.4);
      if (teil !== 'vor' && rng() < 0.55) klavier(t + takt * 0.5, g + bass + 7, takt * 0.6, 0.22);
      // Akkord leicht gebrochen, von unten nach oben
      const spaet = teil === 'vor' || teil === 'aus' ? 0.06 : waehlen([0.04, 0.25, 0.25], rng) * takt;
      oben.forEach((h, i) => klavier(t + spaet + i * (teil === 'aus' ? 0.22 : 0.09), g + 12 + h, takt, 0.24));
      if ((teil === 'a' || teil === 'b') && (nr % 2 === 0 || rng() < 0.3)) melodie(t, oben, teil === 'b');
      t += takt;
      nr++;
    }
  }
  klavier(t - takt * 0.45, g + 24 + v.a[0][1][0], takt * 1.5, 0.26);
  toene.sort((a, b) => a.t - b.t);
  return { name: v.name, toene, laenge: t + takt };
}

const hertz = (n) => 440 * 2 ** ((n - 69) / 12);

export function musikBauen(kontext, ziel) {
  const ausgang = kontext.createGain(), trocken = kontext.createGain(), hall = kontext.createConvolver(), nass = kontext.createGain(), weich = kontext.createBiquadFilter();
  ausgang.gain.value = 0;
  trocken.gain.value = 0.75;
  nass.gain.value = 0.55;
  weich.type = 'lowpass'; // nimmt dem Anschlag die Härte, wie ein Klavier mit Filz
  weich.frequency.value = 2100;
  weich.connect(trocken).connect(ausgang);
  weich.connect(hall).connect(nass).connect(ausgang);
  ausgang.connect(ziel);
  { // Raumhall: ausklingendes Rauschen, das immer dumpfer wird
    const sr = kontext.sampleRate, puffer = kontext.createBuffer(2, Math.floor(sr * 3.2), sr);
    for (let k = 0; k < 2; k++) {
      const d = puffer.getChannelData(k);
      let tief = 0;
      for (let i = 0; i < d.length; i++) {
        const u = i / d.length;
        tief += (0.5 - 0.42 * u) * (Math.random() * 2 - 1 - tief);
        d[i] = tief * (1 - u) ** 3;
      }
    }
    hall.buffer = puffer;
  }

  // Jeder dritte Ton wird berechnet, die Nachbarn entstehen durch leicht anderes Abspieltempo.
  const proben = new Map();
  function probe(midi) {
    const basis = Math.round(midi / 3) * 3;
    if (!proben.has(basis)) {
      const daten = klavierton(basis, kontext.sampleRate), p = kontext.createBuffer(1, daten.length, kontext.sampleRate);
      p.copyToChannel(daten, 0);
      proben.set(basis, p);
    }
    return [proben.get(basis), 2 ** ((midi - basis) / 12)];
  }

  const klingend = new Set();
  function merken(quelle, ab, bis) {
    klingend.add(quelle);
    quelle.onended = () => klingend.delete(quelle);
    quelle.start(ab);
    quelle.stop(bis);
  }
  function klavierSpielen({ midi, dauer, staerke }, t) {
    const [puffer, tempo] = probe(midi), q = kontext.createBufferSource(), g = kontext.createGain();
    q.buffer = puffer;
    q.playbackRate.value = tempo;
    g.gain.setValueAtTime(staerke * 0.2, t);
    g.gain.setTargetAtTime(0, t + dauer, 0.35);
    q.connect(g).connect(weich);
    merken(q, t, t + dauer + 2);
  }
  function flaecheSpielen({ midi, dauer, staerke }, t) {
    const g = kontext.createGain(), f = kontext.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 750;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(staerke * 0.05, t + dauer * 0.45);
    g.gain.linearRampToValueAtTime(0, t + dauer);
    f.connect(g).connect(weich);
    for (const verstimmt of [-5, 5]) {
      const o = kontext.createOscillator();
      o.type = 'triangle';
      o.frequency.value = hertz(midi);
      o.detune.value = verstimmt;
      o.connect(f);
      merken(o, t, t + dauer + 0.05);
    }
  }

  let uhr = null, stueck = null, beginn = 0, stelle = 0, angehalten = 0, letztes = -1;

  function naechstesStueck(ab) {
    let i;
    do i = Math.floor(Math.random() * STUECKE.length); while (i === letztes);
    letztes = i;
    stueck = stueckSchreiben(STUECKE[i]);
    beginn = ab;
    stelle = 0;
  }
  // Plant ein Stück voraus, damit gebremste Zeitgeber keine Lücken machen.
  function planen() {
    if (kontext.state !== 'running') return;
    const jetzt = kontext.currentTime;
    if (!stueck) naechstesStueck(jetzt + 0.6);
    for (; stelle < stueck.toene.length && beginn + stueck.toene[stelle].t < jetzt + 2; stelle++) {
      const ton = stueck.toene[stelle], t = Math.max(jetzt, beginn + ton.t);
      if (ton.art === 'klavier') klavierSpielen(ton, t); else flaecheSpielen(ton, t);
    }
    if (jetzt > beginn + stueck.laenge) naechstesStueck(jetzt + PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]));
  }

  return {
    starten() {
      if (uhr) return;
      if (stueck) { // an derselben Stelle weiter
        beginn = kontext.currentTime + 0.2 - angehalten;
        stelle = stueck.toene.findIndex((ton) => ton.t >= angehalten);
        if (stelle < 0) stelle = stueck.toene.length;
      }
      ausgang.gain.cancelScheduledValues(kontext.currentTime);
      ausgang.gain.setTargetAtTime(1, kontext.currentTime, 0.8);
      uhr = setInterval(planen, 400);
      planen();
    },
    anhalten() {
      if (!uhr) return;
      clearInterval(uhr);
      uhr = null;
      angehalten = kontext.currentTime - beginn;
      ausgang.gain.cancelScheduledValues(kontext.currentTime);
      ausgang.gain.setTargetAtTime(0, kontext.currentTime, 0.1);
      for (const q of klingend) q.stop(kontext.currentTime + 0.6);
    },
    laeuft: () => (uhr && stueck ? { name: stueck.name, seit: kontext.currentTime - beginn, laenge: stueck.laenge } : null),
  };
}
