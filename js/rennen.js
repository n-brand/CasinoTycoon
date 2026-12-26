// Der Lauf beim Pferderennen: Wo ist welches Tier zu welcher Zeit? Reine Rechnung ohne DOM und Three.js, geprüft in test/rennen.test.js.
// Wer gewinnt, steht vorher fest (folge, ausgelost in spiele.js). Hier wird nur ein Rennen dazu erfunden: Jeder hat seine Zielzeit und sein eigenes Auf und Ab unterwegs. Auf Wetten kommt es dabei nie an.
import { RENNEN } from './balance.js';

const SCHRITT = 0.05; // Sekunden, in diesem Takt weichen sie einander aus
const KOERPER = { lang: 2.35, breit: 0.56 }, JE_METER = 1 / 3.4; // Pferd mit Reiter auf einer 3.4 m breiten Bahn, auf schmaleren sind alle entsprechend kleiner. So passen immer sechs nebeneinander.
const FEIN = 160; // Stützstellen für das Tempo eines Tiers

const zufallAus = (saat) => { let a = Math.floor(saat * 4294967296) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// Anteil der Strecke nach einem Anteil der eigenen Zeit: erst antraben, dann schwankt das Tempo. Manche gehen schnell an, andere kommen von hinten.
function verlauf(rng) {
  const art = (rng() - 0.5) * 0.34, wellen = [1, 2].map((n) => [n, rng() * (0.11 / n), rng() * Math.PI * 2]), weg = [0];
  const tempo = (u) => Math.min(1, 0.12 + u / 0.07) * (1 + art * (0.5 - u) + wellen.reduce((summe, [n, stark, ab]) => summe + stark * Math.sin(2 * Math.PI * n * u + ab), 0));
  for (let k = 0; k < FEIN; k++) weg.push(weg[k] + tempo((k + 0.5) / FEIN));
  const ganz = weg[FEIN], am = (u) => { const x = Math.min(1, Math.max(0, u)) * FEIN, k = Math.min(FEIN - 1, Math.floor(x)); return (weg[k] + (weg[k + 1] - weg[k]) * (x - k)) / ganz; };
  return { am, schluss: tempo(1) * FEIN / ganz }; // schluss: Tempo an der Ziellinie, 1 = Schnitt
}

// Raum und Bahn je Zimmergrösse, in Metern. Zwei Geraden, je 2 * g lang, und zwei Halbkreise um (g, z0) und (-g, z0). Gelaufen wird von oben gesehen gegen den Uhrzeigersinn. Vorne, vor den Tribünen, liegt links das Ziel (x: zielX) und rechts der Start, beide auf der Geraden.
// Strecken zählen auf der zweiten Spur von innen, dort laufen die meisten. In der Kurve ist darum schneller, wer weiter aussen läuft, und etwas langsamer, wer ganz innen ist. enge: so viel näher rücken dort innen zwei hintereinander zusammen.
export function bahnmass(groesse) {
  const breite = 13.4 + groesse * 1.5, tiefe = 12.4 + groesse * 0.95, b = (tiefe - 4.7) / 2, breit = 2.6 + (b - 3.85) * 0.526, z0 = b + 0.75 - tiefe / 2, g = breite / 2 - 0.8 - b, r = b - breit / 2;
  const dick = KOERPER.breit * breit * JE_METER, innen = r - (breit - dick) / 2, ideal = innen + dick, laenge = 4 * g + 2 * Math.PI * ideal, bogen = [0, 1, 0, 1, 0], stuecke = (R) => [g, Math.PI * R, 2 * g, Math.PI * R, g], rund = (x, n) => ((x % n) + n) % n, zielX = -0.55 * g;
  return {
    breite, tiefe, b, g, r, z0, breit, laenge, mass: breit * JE_METER, auslauf: laenge * 0.14, enge: ideal / innen, vorne: z0 + b, zielX,
    platz: (k) => ((2 * k) / 5 - 1) * (breit - dick) / 2, // Startplatz 0 bis 5 von innen, als Meter neben der Bahnmitte
    // Alles innerhalb des äusseren Geländers und der schmale Streifen dahinter an der Wand als Punkte [x, z]: Dort geht niemand (gehen.js), sonst liefen Gäste im Gedränge hinten herum
    felder() {
      const punkte = [], aussen = b + 0.12, halb = breite / 2;
      for (let x = -halb; x <= halb; x += 0.2) for (let z = z0 - aussen; z <= z0 + aussen; z += 0.1) if (Math.hypot(Math.max(0, Math.abs(x) - g), z - z0) <= aussen) punkte.push([x, z]);
      for (let x = -g; x <= g; x += 0.2) for (let z = -tiefe / 2; z < z0 - b; z += 0.2) punkte.push([x, z]);
      return punkte;
    },
    // Punkt [x, z] auf der Bahn. p: Meter ab der Ziellinie, quer: Meter neben der Bahnmitte, minus = innen, vor: noch so viele Meter weiter auf derselben Spur
    ort(p, quer = 0, vor = 0) {
      const R = r + quer, spur = stuecke(R), mass = stuecke(ideal);
      let s = rund(p + zielX, laenge), k = 0, weg = 0;
      while (k < 4 && s > mass[k]) { weg += spur[k]; s -= mass[k++]; }
      s = rund(weg + s * (bogen[k] ? R / ideal : 1) + vor, 4 * g + 2 * Math.PI * R);
      for (k = 0; k < 4 && s > spur[k]; k++) s -= spur[k];
      const w = s / R;
      return [[s, z0 + R], [g + Math.sin(w) * R, z0 + Math.cos(w) * R], [g - s, z0 - R], [-g - Math.sin(w) * R, z0 - Math.cos(w) * R], [s - g, z0 + R]][k];
    },
  };
}

// folge: Tiere in der Reihenfolge im Ziel. sekunden: so lange dauert das Rennen, pause: danach bis zum nächsten Start. laenge: Meter einer Runde, auslauf: Meter von der Ziellinie bis zur Startlinie, breit: Breite der Bahn.
// enge: siehe bahnmass. bahnen: Startplatz je Tier, 0 = innen. Zurück: lage(Sekunden seit dem Start) -> je Tier { p: Meter seit der Startlinie, quer: Meter neben der Bahnmitte, minus = innen, tempo }, ziel: Meter bis zur Ziellinie
export function rennplan(rennen) { // Kommen sie sich so in die Quere, dass jemand zur Seite springen müsste, verläuft das Rennen etwas anders. Die Reihenfolge bleibt.
  for (let versuch = 0; ; versuch++) { const plan = planen({ ...rennen, saat: (rennen.saat + versuch * 0.1373) % 1 }); if (plan.glatt || versuch > 7) return plan; }
}
function planen({ folge, saat, sekunden, pause, laenge, auslauf, breit, enge = 1, bahnen }) {
  const rng = zufallAus(saat), mass = breit * JE_METER, koerper = { lang: KOERPER.lang * mass, breit: KOERPER.breit * mass }, n = folge.length;
  const runden = Math.max(1, Math.min(RENNEN.runden, Math.round((sekunden * RENNEN.sieg * RENNEN.tempo + auslauf) / laenge))), ziel = runden * laenge - auslauf, ende = sekunden + pause * 0.9; // dann stehen alle wieder an der Linie
  let spaeter = 0;
  const abstand = folge.map((_, i) => (spaeter += i ? 0.3 + 1.1 * rng() ** 1.6 : 0)), zeit = [], tiere = [];
  folge.forEach((tier, i) => { zeit[tier] = sekunden * (RENNEN.sieg + (RENNEN.letzter - RENNEN.sieg) * abstand[i] / (1.4 * (n - 1))); });
  for (let i = 0; i < n; i++) tiere.push(verlauf(rng));
  const p = (i, t) => {
    if (t <= zeit[i]) return ziel * tiere[i].am(t / zeit[i]);
    const x = Math.min(1, (t - zeit[i]) / (ende - zeit[i])), bremst = Math.max(1.6, ziel / zeit[i] * tiere[i].schluss * (ende - zeit[i]) / auslauf); // läuft über die Linie und bremst bis zur Startlinie ab
    return ziel + auslauf * (1 - (1 - x) ** bremst);
  };

  // Seitwärts. Erst die Reihung von innen nach aussen: Wer von hinten neben einen anderen kommt, geht aussen vorbei. Geht das nicht, weil dort schon jemand läuft, macht der Vordere innen Platz.
  const rand = (breit - koerper.breit) / 2, platz = (k) => -rand + (2 * rand * k) / (n - 1), alle = folge.map((_, i) => i), schritte = Math.ceil((sekunden + pause) / SCHRITT) + 2, schlussAb = Math.floor(ende / SCHRITT);
  const reihung = [...alle].sort((a, b) => bahnen[a] - bahnen[b]), neben = []; // neben: je Schritt alle, die nebeneinander laufen, [innen, aussen]
  let vorher = null;
  for (let k = 0; k < schritte; k++) {
    const weg = alle.map((i) => p(i, k * SCHRITT)), nah = (a, b) => Math.abs(weg[a] - weg[b]) < koerper.lang * enge, jetzt = new Set();
    for (const a of alle) for (const b of alle) if ((weg[a] < weg[b] || (weg[a] === weg[b] && a < b)) && nah(a, b)) { // a kommt von hinten
      jetzt.add(a * n + b).add(b * n + a);
      const von = reihung.indexOf(a), bei = reihung.indexOf(b);
      if (!vorher || vorher.has(a * n + b) || von > bei) continue;
      const dazwischen = reihung.slice(von + 1, bei);
      if (!dazwischen.some((x) => nah(a, x))) { reihung.splice(von, 1); reihung.splice(bei, 0, a); } else if (!dazwischen.some((x) => nah(b, x))) { reihung.splice(bei, 1); reihung.splice(von, 0, b); }
    }
    neben.push(reihung.flatMap((a, x) => reihung.slice(x + 1).filter((b) => nah(a, b)).map((b) => [a, b])));
    vorher = jetzt;
  }
  // Dann so weit innen wie möglich, aber nie schneller zur Seite als flink: Aus jeder Engstelle folgt, wie weit draussen man schon vorher sein muss. Das wird vorwärts und rückwärts gerechnet, bis alles stimmt.
  const bahnenDanach = [], spuren = [];
  let glatt = false;
  reihung.forEach((i, k) => { bahnenDanach[i] = k; });
  for (const flink of [1.1, 1.6, 2.3]) {
    const hoechstens = flink * mass * SCHRITT, Q = neben.map((_, k) => alle.map((i) => (k >= schlussAb ? platz(bahnenDanach[i]) : k ? -rand : platz(bahnen[i]))));
    const abgleichen = (k, zuvor) => {
      let neu = false;
      for (const i of alle) if (Q[zuvor]?.[i] - hoechstens > Q[k][i] + 1e-9) { Q[k][i] = Q[zuvor][i] - hoechstens; neu = true; }
      for (const [innen, aussen] of neben[k]) if (Q[k][innen] + koerper.breit > Q[k][aussen] + 1e-9) { Q[k][aussen] = Q[k][innen] + koerper.breit; neu = true; }
      return neu;
    };
    for (let runde = 0, neu = true; neu && runde < 40; runde++) { neu = false; for (let k = 0; k < schritte; k++) neu = abgleichen(k, k - 1) || neu; for (let k = schritte - 1; k >= 0; k--) neu = abgleichen(k, k + 1) || neu; }
    spuren.splice(0, spuren.length, ...Q);
    glatt = Q.every((zeile) => zeile.every((x) => x <= rand + 1e-6)) && alle.every((i) => Q[0][i] <= platz(bahnen[i]) + 1e-6);
    if (glatt) break;
  }
  const quer = (i, t) => { const x = Math.min(spuren.length - 1.001, Math.max(0, t / SCHRITT)), k = Math.floor(x); return spuren[k][i] + (spuren[k + 1][i] - spuren[k][i]) * (x - k); };
  return {
    glatt, runden, ziel, auslauf, koerper, mass, bahnenDanach, zielzeit: (i) => zeit[i],
    lage: (t) => alle.map((i) => { const ist = p(i, Math.max(0, t)); return { p: ist, quer: quer(i, t), tempo: Math.max(0, p(i, Math.max(0, t) + 0.05) - ist) / 0.05 }; }),
  };
}
