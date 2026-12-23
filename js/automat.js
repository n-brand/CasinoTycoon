// Der Automat. Eine Runde wird fair nach der angezeigten Tabelle gezogen.
// Der Hausvorteil verändert alle Gewinnchancen im gleichen Verhältnis, die Auszahlungsquote ist genau 1 - Hausvorteil.
import { SYMBOLE, ZWEI_KIRSCHEN_FAKTOR } from './balance.js';

const FELDER = SYMBOLE.flatMap((s) => Array(s.felder).fill(s.id));
const KIRSCHE = SYMBOLE.find((s) => s.id === 'kirsche').felder / FELDER.length;

const GRUNDTABELLE = [
  ...SYMBOLE.map((s) => ({ id: s.id, name: `3 × ${s.name}`, faktor: s.faktor, chance: (s.felder / FELDER.length) ** 3 })),
  { id: 'zweiKirschen', name: '2 × Kirsche', faktor: ZWEI_KIRSCHEN_FAKTOR, chance: 3 * KIRSCHE ** 2 * (1 - KIRSCHE) },
];
const GRUNDQUOTE = GRUNDTABELLE.reduce((summe, z) => summe + z.chance * z.faktor, 0);

export function gewinntabelle(hausvorteil) {
  const skala = (1 - hausvorteil) / GRUNDQUOTE;
  return GRUNDTABELLE.map((z) => ({ ...z, chance: z.chance * skala }));
}

const gemerkt = new Map();
const tabelle = (h) => { if (!gemerkt.has(h)) gemerkt.set(h, gewinntabelle(h)); return gemerkt.get(h); };

export function auszahlungsquote(hausvorteil) {
  return gewinntabelle(hausvorteil).reduce((summe, z) => summe + z.chance * z.faktor, 0);
}

export function trefferchance(hausvorteil) {
  return gewinntabelle(hausvorteil).reduce((summe, z) => summe + z.chance, 0);
}

const zufallsfeld = (rng) => FELDER[Math.floor(rng() * FELDER.length)];

export function auswerten(walzen) {
  if (walzen[0] === walzen[1] && walzen[1] === walzen[2]) return walzen[0];
  return walzen.filter((w) => w === 'kirsche').length === 2 ? 'zweiKirschen' : null;
}

function gewinnbild(id, rng) {
  if (id !== 'zweiKirschen') return [id, id, id];
  const walzen = ['kirsche', 'kirsche', 'kirsche'];
  let anderes;
  do anderes = zufallsfeld(rng); while (anderes === 'kirsche');
  walzen[Math.floor(rng() * 3)] = anderes;
  return walzen;
}

// Nieten kommen direkt von drei unabhängigen Walzen: keine gestellten Beinahe-Gewinne.
function nietenbild(rng) {
  let walzen;
  do walzen = [zufallsfeld(rng), zufallsfeld(rng), zufallsfeld(rng)]; while (auswerten(walzen));
  return walzen;
}

export function runde(hausvorteil, rng = Math.random) {
  let rest = rng();
  for (const z of tabelle(hausvorteil)) {
    rest -= z.chance;
    if (rest < 0) return { walzen: gewinnbild(z.id, rng), faktor: z.faktor, name: z.name };
  }
  return { walzen: nietenbild(rng), faktor: 0, name: null };
}
