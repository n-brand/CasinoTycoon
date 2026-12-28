// Mines: verdeckte Felder mit Diamanten und Bomben, wie viele Bomben es sind, wählt man. Jeder Diamant erhöht den Faktor, aussteigen kann man nach jedem. Reine Rechnung, kein DOM.
// Die Bomben liegen fest, bevor man das erste Feld aufdeckt. Der Hausvorteil ändert nur den Gewinn, nie die Bomben.
import { MINES } from './balance.js';

const { felder: FELDER } = MINES;

// Chance, so viele Diamanten hintereinander zu finden, ohne eine Bombe zu treffen
export function minesChance(bomben, diamanten) {
  let p = 1;
  for (let i = 0; i < diamanten; i++) p *= (FELDER - bomben - i) / (FELDER - i);
  return p;
}
// Darum ist jeder Ausstieg gleich gut: Chance mal Faktor ist immer 1 - h.
export const minesFaktor = (h, bomben, diamanten) => (diamanten ? (1 - h) / minesChance(bomben, diamanten) : 1);

// Je Feld: Liegt dort eine Bombe? Jedes Feld ist gleich wahrscheinlich.
export function bombenLegen(bomben, rng = Math.random) {
  const nummern = Array.from({ length: FELDER }, (_, i) => i), bombe = Array(FELDER).fill(false);
  for (let i = 0; i < bomben; i++) {
    const j = i + Math.floor(rng() * (FELDER - i));
    [nummern[i], nummern[j]] = [nummern[j], nummern[i]];
    bombe[nummern[i]] = true;
  }
  return bombe;
}

export function minesRunde(h, bomben, rng = Math.random) {
  const bombe = bombenLegen(bomben, rng), offen = new Set();
  let geplatzt = false;
  const diamanten = () => offen.size - Number(geplatzt);
  const runde = {
    bomben, bombe, offen, diamanten,
    faktor: () => (geplatzt ? 0 : minesFaktor(h, bomben, diamanten())),
    naechster: () => minesFaktor(h, bomben, diamanten() + 1),
    chance: () => (FELDER - bomben - offen.size) / (FELDER - offen.size), // dass das nächste Feld ein Diamant ist
    vorbei: () => geplatzt || diamanten() === FELDER - bomben,
    aufdecken(i) { // 'diamant', 'bombe' oder null, wenn dort nichts mehr geht
      if (offen.has(i) || runde.vorbei()) return null;
      offen.add(i);
      geplatzt = bombe[i];
      return geplatzt ? 'bombe' : 'diamant';
    },
  };
  return runde;
}
