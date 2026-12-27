// Poker zum Selbstspielen: fünf Karten, jede darf man behalten oder einmal tauschen, bezahlt wird nach Blatt. Reine Rechnung, kein DOM. Die Gäste spielen ohne Tauschen (spiele.js), mit derselben Quote.
// Name, Gewinn ohne Hausvorteil und wie oft es mit der besten Spielweise vorkommt, ausgezählt über alle Blätter und alles, was man dazu ziehen kann (zusammen ALLE). test/poker.test.js spielt es nach.
const GEWINNE = [
  ['Royal Flush', 800, 493512264], ['Straight Flush', 50, 2178883296], ['Vierling', 25, 47093167764], ['Full House', 9, 229475482596], ['Flush', 6, 219554786160],
  ['Strasse', 4, 223837565784], ['Drilling', 3, 1484003070324], ['Zwei Paare', 2, 2576946164148], ['Paar ab Buben', 1, 4277372890968],
], ALLE = 19933230517200, PAAR = GEWINNE.length - 1;

// Ein Paar ab Buben bringt immer genau den Einsatz zurück. Alles darüber zahlt so viel, dass im Schnitt genau 1 - h herauskommt, wenn man dem Tipp folgt.
const zahltOhne = GEWINNE.slice(0, PAAR).reduce((summe, [, gewinn, oft]) => summe + (gewinn * oft) / ALLE, 0);
const faktor = (k, h) => (k === PAAR ? 1 : (GEWINNE[k][1] * (1 - h - GEWINNE[PAAR][2] / ALLE)) / zahltOhne);
export const tauschTabelle = (h) => GEWINNE.map(([name, , oft], k) => ({ name, chance: oft / ALLE, faktor: faktor(k, h) }));

// ---- Blatt erkennen, schnell genug für ein paar hunderttausend Blätter je Tipp. Karten als Nummer: Farbe * 13 + Wert - 1, das Ass ist 0. ----
const nummer = ({ wert, farbe }) => farbe * 13 + wert - 1;
const EINSEN = new Uint8Array(8192), REIHE = new Uint8Array(8192); // je Bitmuster der dreizehn Werte: wie viele verschiedene, und ob sie eine Reihe bilden
for (let m = 1; m < 8192; m++) EINSEN[m] = EINSEN[m >> 1] + (m & 1);
for (let k = 0; k < 9; k++) REIHE[31 << k] = 1;
REIHE[(15 << 9) | 1] = 2; // 10 bis Ass
const HOCH = 1 | (7 << 10); // Ass, Bube, Dame, König
function blatt(a, b, c, d, e) { // Zeile in GEWINNE oder -1
  const p = a % 13, q = b % 13, r = c % 13, s = d % 13, t = e % 13, alle = (1 << p) | (1 << q) | (1 << r) | (1 << s) | (1 << t), einzeln = (1 << p) ^ (1 << q) ^ (1 << r) ^ (1 << s) ^ (1 << t); // einzeln: Werte, die ein- oder dreimal da sind
  switch (EINSEN[alle]) {
    case 5: {
      const f = Math.floor(a / 13), flush = f === Math.floor(b / 13) && f === Math.floor(c / 13) && f === Math.floor(d / 13) && f === Math.floor(e / 13), reihe = REIHE[alle];
      return flush ? (reihe === 2 ? 0 : reihe ? 1 : 4) : reihe ? 5 : -1;
    }
    case 4: return alle & ~einzeln & HOCH ? PAAR : -1;
    case 3: return EINSEN[einzeln] === 1 ? 7 : 6;
    default: { const gleich = (p === q) + (p === r) + (p === s) + (p === t); return gleich === 1 || gleich === 2 ? 3 : 2; } // zwei Werte: 3 und 2 oder 4 und 1
  }
}
export function tauschErgebnis(karten, h) {
  const k = blatt(...karten.map(nummer));
  return k < 0 ? { name: null, faktor: 0 } : { name: GEWINNE[k][0], faktor: faktor(k, h) };
}

// ---- Tipp: Welche Karten behält man am besten? Für alle 32 Möglichkeiten genau gerechnet. ----
const PREIS = [...GEWINNE.map(([, gewinn]) => gewinn), 0]; // PREIS.at(-1) für „nichts“
const preis = (a, b, c, d, e) => { const k = blatt(a, b, c, d, e); return k < 0 ? 0 : PREIS[k]; };
const EINE = [108268, 70558, 71622, 72686, 73750, 73750, 73750, 73750, 73750, 74500, 110396, 109332, 108268], KEINE = 875504; // Summen für eine bestimmte Karte (je Wert, Ass zuerst) und für gar keine, vorgerechnet
const zwei = new Map(); // für zwei Karten hängt sie nur an den Werten und daran, ob die Farbe gleich ist
function summe(k) { // was alle Blätter zusammen zahlen, in denen diese Karten vorkommen
  const [a, b, c, d, e] = k, n = k.length;
  if (n === 5) return preis(a, b, c, d, e);
  if (n < 2) return n ? EINE[a % 13] : KEINE;
  const art = n === 2 ? `${Math.min(a % 13, b % 13)}/${Math.max(a % 13, b % 13)}/${Math.floor(a / 13) === Math.floor(b / 13)}` : '';
  if (n === 2 && zwei.has(art)) return zwei.get(art);
  const frei = Array.from({ length: 52 }, (_, i) => i).filter((i) => !k.includes(i)), viele = frei.length;
  let s = 0;
  if (n === 4) for (const x of frei) s += preis(a, b, c, d, x);
  else for (let i = 1; i < viele; i++) for (let j = 0; j < i; j++) if (n === 3) s += preis(a, b, c, frei[i], frei[j]); else for (let m = 0; m < j; m++) s += preis(a, b, frei[i], frei[j], frei[m]);
  if (n === 2) zwei.set(art, s);
  return s;
}
const MOEGLICH = [1, 47, 1081, 16215, 178365, 1533939]; // so viele Möglichkeiten gibt es, so viele Karten zu tauschen
export function tauschTipp(karten) { // je Karte: behalten?
  const k = karten.map(nummer), teile = Array.from({ length: 32 }, (_, m) => summe(k.filter((_, i) => (m >> i) & 1)));
  let beste = 0, wert = -1;
  for (let m = 0; m < 32; m++) { // m: behaltene Karten als Bits. Gezählt werden die Blätter mit ihnen, aber ohne die weggelegten, das geht mit Zu- und Abziehen
    const weg = 31 ^ m;
    let s = 0;
    for (let t = weg; ; t = (t - 1) & weg) { s += (EINSEN[t] & 1 ? -1 : 1) * teile[m | t]; if (!t) break; }
    s /= MOEGLICH[EINSEN[weg]];
    if (s > wert + 1e-9) { wert = s; beste = m; }
  }
  return k.map((_, i) => !!((beste >> i) & 1));
}
