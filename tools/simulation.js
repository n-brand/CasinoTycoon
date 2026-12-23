// Spielt Stockwerk 1 viele Male mit zwei Spielweisen durch und zeigt, wie lange es dauert.
import * as sp from '../js/spiel.js';
import { VERBESSERUNGEN, RATEN } from '../js/balance.js';
import { fileURLToPath } from 'node:url';

export function zufall(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function besterVorteil(s, bewertung) {
  let best = s.hausvorteil, wert = -Infinity;
  for (let h = 0.02; h <= sp.maxHausvorteil(s) + 1e-9; h += 0.01) {
    const w = bewertung({ ...s, hausvorteil: h });
    if (w > wert) { wert = w; best = h; }
  }
  sp.setzeHausvorteil(s, best);
}

export const spielweisen = {
  // Rechnet mit: kauft, was sich am schnellsten lohnt, stellt den Hausvorteil passend ein.
  geplant: {
    alle: 4,
    zug(s) {
      if (sp.rivaleAktiv(s)) {
        besterVorteil(s, sp.staerke);
        sp.freispieleStarten(s);
      } else besterVorteil(s, sp.erwarteteEinnahmen);
      const jetzt = sp.erwarteteEinnahmen(s);
      const ziel = RATEN[s.raten];
      let bestes = null;
      for (const { id } of VERBESSERUNGEN) {
        if (sp.ausgebaut(s, id)) continue;
        const nach = { ...s, stufen: { ...s.stufen, [id]: s.stufen[id] + 1 } };
        besterVorteil(nach, sp.erwarteteEinnahmen);
        const dauer = sp.preis(s, id) / Math.max(1e-6, sp.erwarteteEinnahmen(nach) - jetzt);
        if (!bestes || dauer < bestes.dauer) bestes = { id, dauer };
      }
      if (ziel && (!bestes || bestes.dauer > ziel.betrag / jetzt || s.kasse > ziel.betrag * 1.5)) sp.rateZahlen(s);
      else if (bestes) sp.kaufen(s, bestes.id);
    },
  },
  // Klickt gemütlich: kauft das Billigste, senkt den Regler erst, wenn der Rivale gewinnt, zahlt sobald es reicht.
  gemuetlich: {
    alle: 8,
    zug(s) {
      if (sp.rateZahlen(s)) return;
      if (sp.rivaleAktiv(s) && sp.kundenbewegung(s) <= 0) sp.setzeHausvorteil(s, s.hausvorteil - 0.02);
      const offen = VERBESSERUNGEN.filter((v) => !sp.ausgebaut(s, v.id)).sort((a, b) => sp.preis(s, a.id) - sp.preis(s, b.id));
      if (offen.length) sp.kaufen(s, offen[0].id);
    },
  },
};

export function durchspielen(weise, seed, maxSekunden = 7200) {
  const rng = zufall(seed), s = sp.neuerSpielstand(), marken = [];
  let naechster = 0;
  while (!s.rivale.besiegt && s.zeit < maxSekunden) {
    sp.schritt(s, 0.1, rng);
    if (s.zeit < naechster) continue;
    naechster = s.zeit + weise.alle;
    const vorher = s.raten;
    weise.zug(s);
    if (s.raten > vorher) marken.push(s.zeit);
  }
  return { s, marken: [...marken, s.zeit] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const min = (x) => (x / 60).toFixed(1).padStart(6);
  for (const [name, weise] of Object.entries(spielweisen)) {
    const laeufe = Array.from({ length: 30 }, (_, i) => durchspielen(weise, i + 1));
    const median = (i) => laeufe.map((l) => l.marken[i]).sort((a, b) => a - b)[15];
    const enden = laeufe.map((l) => l.s.zeit);
    console.log(`${name.padEnd(11)} Rate 1 ${min(median(0))}  Rate 2 ${min(median(1))}  Rate 3 ${min(median(2))}  Sieg ${min(median(3))} min`
      + `  (${min(Math.min(...enden))} bis ${min(Math.max(...enden))}, gewonnen ${laeufe.filter((l) => l.s.rivale.besiegt).length}/30)`);
    console.log('  Stufen am Ende (Lauf 1):', JSON.stringify(laeufe[0].s.stufen), 'Hausvorteil', laeufe[0].s.hausvorteil);
  }
}
