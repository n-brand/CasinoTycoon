// Ruhige Barmusik, live gespielt: gehender Bass, weiche Akkorde, Besen und ab und zu eine kurze Melodie.
const TEMPO = 92; // Schläge pro Minute
const SCHLAG = 60 / TEMPO;
const SWING = 0.64; // Lage der zweiten Achtel im Schlag

// Grundton als MIDI-Nummer, Akkordtöne darüber
const DUR = [4, 7, 11, 14], MOLL = [3, 7, 10, 14], SEPT = [4, 10, 14, 21];
const AKKORDE = [
  [38, MOLL], [43, SEPT], [36, DUR], [45, SEPT],
  [38, MOLL], [43, SEPT], [40, MOLL], [45, SEPT],
  [41, DUR], [46, SEPT], [36, DUR], [45, SEPT],
  [38, MOLL], [43, SEPT], [36, DUR], [43, SEPT],
];
const hertz = (n) => 440 * 2 ** ((n - 69) / 12);
const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];

export function musikBauen(kontext, ziel, rauschen) {
  let uhr = null, schlag = 0, naechster = 0;

  // Eigener Ausgang, damit beim Anhalten auch schon geplante Töne verstummen.
  const ausgang = kontext.createGain();
  ausgang.connect(ziel);

  function klang(form, note, t, dauer, pegel, anstieg, tiefpass) {
    const o = kontext.createOscillator(), g = kontext.createGain(), f = kontext.createBiquadFilter();
    o.type = form;
    o.frequency.value = hertz(note);
    f.type = 'lowpass';
    f.frequency.value = tiefpass;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pegel, t + anstieg);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(f).connect(g).connect(ausgang);
    o.start(t);
    o.stop(t + dauer + 0.05);
  }
  function besen(t, pegel, dauer) {
    const q = kontext.createBufferSource(), f = kontext.createBiquadFilter(), g = kontext.createGain();
    q.buffer = rauschen;
    f.type = 'highpass';
    f.frequency.value = 6000;
    g.gain.setValueAtTime(pegel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q.connect(f).connect(g).connect(ausgang);
    q.start(t, Math.random() * 2);
    q.stop(t + dauer + 0.02);
  }

  function spielen(nummer, t) {
    const takt = Math.floor(nummer / 4), imTakt = nummer % 4;
    const [grund, toene] = AKKORDE[takt % AKKORDE.length], [folge] = AKKORDE[(takt + 1) % AKKORDE.length];
    // Bass: Grundton, Akkordtöne, dann ein Halbton vor dem nächsten Grundton
    const bass = [grund, grund + toene[0], grund + 7, folge + (folge > grund ? -1 : 1)][imTakt];
    klang('triangle', bass, t, SCHLAG * 0.95, 0.34, 0.012, 700);
    // Akkorde: auf der Eins lang, manchmal eine kurze Antwort auf "zwei und"
    if (imTakt === 0) for (const n of toene) klang('sine', grund + 12 + n, t, SCHLAG * 3, 0.055, 0.03, 1800);
    if (imTakt === 1 && takt % 2) for (const n of toene) klang('sine', grund + 12 + n, t + SCHLAG * SWING, SCHLAG * 0.7, 0.05, 0.01, 2000);
    // Besen: jeder Schlag leise, zwei und vier betont, dazu der Swing
    besen(t, imTakt % 2 ? 0.05 : 0.022, imTakt % 2 ? 0.16 : 0.07);
    if (imTakt % 2) besen(t + SCHLAG * SWING, 0.018, 0.05);
    // Melodie: nur in jedem zweiten Viererblock, aus Akkordtönen
    if (takt % 8 >= 4 && Math.random() < 0.45) {
      const note = grund + 24 + zufall(toene.slice(0, 3));
      klang('triangle', note, t, SCHLAG * 1.2, 0.06, 0.015, 2400);
      if (Math.random() < 0.4) klang('triangle', note + zufall([-2, 2, 3]), t + SCHLAG * SWING, SCHLAG * 0.8, 0.045, 0.015, 2400);
    }
  }

  // Plant immer etwas mehr als eine Sekunde voraus, damit gebremste Zeitgeber keine Lücken machen.
  function planen() {
    if (kontext.state !== 'running') return;
    if (naechster < kontext.currentTime) naechster = kontext.currentTime + 0.1;
    while (naechster < kontext.currentTime + 1.3) {
      spielen(schlag++, naechster);
      naechster += SCHLAG;
    }
  }

  return {
    starten() {
      if (uhr) return;
      naechster = Math.max(naechster, kontext.currentTime + 0.1); // schon geplante Schläge nicht doppelt spielen
      ausgang.gain.setTargetAtTime(1, kontext.currentTime, 0.3);
      uhr = setInterval(planen, 250);
      planen();
    },
    anhalten() {
      if (!uhr) return;
      clearInterval(uhr);
      uhr = null;
      ausgang.gain.setTargetAtTime(0, kontext.currentTime, 0.05);
    },
  };
}
