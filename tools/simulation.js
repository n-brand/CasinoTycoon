// Spielt das ganze Spiel durch und zeigt, wann welches Zimmer aufgeht.
//   node tools/simulation.js          Ablauf mit zwei Spielweisen (rechnet mit erwarteten Einnahmen)
//   node tools/simulation.js faktor   vergleicht Preisfaktoren für weitere Automaten und Tische
import * as sp from '../js/spiel.js';
import { ZIMMER, START_ZIMMER, RATEN, HAUSVORTEIL, AUSBAU, DIA } from '../js/balance.js';
import { zahl } from '../js/zahlen.js';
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

const kopie = (s) => ({ ...s, rivale: { ...s.rivale }, tag: { ...s.tag }, zimmer: s.zimmer.map((z) => ({ ...z, stufen: { ...z.stufen } })) });
function besterVorteil(s, i, bewerten = (x) => sp.erwarteteEinnahmen(x, i)) {
  if (!sp.istSpiel(i)) return;
  let best = s.zimmer[i].hausvorteil, wert = -Infinity;
  for (let h = HAUSVORTEIL.min; h <= sp.maxHausvorteil(s) + 1e-9; h += 0.01) {
    sp.setzeHausvorteil(s, i, h);
    const w = bewerten(s);
    if (w > wert) { wert = w; best = s.zimmer[i].hausvorteil; }
  }
  sp.setzeHausvorteil(s, i, best);
}

const KAEUFE = ['einheit', 'vergroessern', ...sp.STUFEN];
function moeglich(s) {
  const liste = [];
  s.zimmer.forEach((z, i) => {
    for (const id of KAEUFE) {
      const gesperrt = sp.sperre(s, i, id);
      if (gesperrt || (id === 'vergroessern' && z.einheiten < sp.plaetze(s, i))) continue;
      liste.push({ art: 'ausbau', i, id, preis: sp.preis(s, i, id), tun: (x) => sp.kaufen(x, i, id) });
    }
  });
  if (s.zimmer.length < ZIMMER.length) liste.push({ art: 'zimmer', preis: ZIMMER[s.zimmer.length].preis, tun: sp.zimmerKaufen });
  if (s.raten < RATEN.length) liste.push({ art: 'rate', preis: RATEN[s.raten].betrag, tun: sp.rateZahlen });
  return liste;
}

// Bewertet jeden möglichen Kauf: Zeit zum Ansparen plus Zeit, bis er sich lohnt.
function bewerten(s, reglerNutzen) {
  const basis = kopie(s); // mit bestem Hausvorteil verglichen, sonst wirkt jeder Kauf besser, als er ist
  if (reglerNutzen) basis.zimmer.forEach((_, i) => besterVorteil(basis, i));
  const jetzt = sp.erwarteteEinnahmen(basis);
  return moeglich(s).map((k) => {
    const n = kopie(basis);
    n.kasse = k.preis;
    k.tun(n);
    if (k.id === 'vergroessern') { n.kasse = Infinity; sp.kaufen(n, k.i, 'einheit'); }
    if (reglerNutzen && k.i !== undefined) besterVorteil(n, k.i);
    const plus = sp.erwarteteEinnahmen(n) - jetzt, kosten = k.id === 'vergroessern' ? k.preis * 1.67 : k.preis;
    return { ...k, wert: k.art === 'rate' ? Math.min((kosten / jetzt) * 3, kosten / jetzt + kosten / Math.max(1e-9, plus)) : kosten / jetzt + kosten / Math.max(1e-9, plus) };
  }).sort((a, b) => a.wert - b.wert);
}

export const spielweisen = {
  // Rechnet perfekt mit und reagiert sofort.
  geplant: { alle: 1, waehlen: (s) => bewerten(s, true)[0] },
  // Schaut alle 12 Sekunden hin, lässt den Regler stehen und nimmt von den brauchbaren Käufen den billigsten.
  gemuetlich: {
    alle: 12,
    waehlen(s) {
      const liste = bewerten(s, false), gross = liste.find((k) => k.art !== 'ausbau' && k.preis < s.kasse * 2);
      return gross ?? liste.filter((k) => k.wert < liste[0].wert * 4).sort((a, b) => a.preis - b.preis)[0];
    },
  },
};

// Was ein Besuch des Diamant-VIPs im Schnitt bringt: Er spielt dort, wo die Einsätze am höchsten sind.
function diaBesuch(s) {
  const i = s.zimmer.reduce((best, _, k) => (sp.istSpiel(k) && sp.einsatz(s, k) > sp.einsatz(s, best) ? k : best), 0);
  return sp.einsatz(s, i) * sp.vipFaktor(s) * DIA.mal * s.zimmer[i].hausvorteil * sp.rundenJeGast(s, i);
}

// Schnell: rechnet Sekunde für Sekunde mit erwarteten statt gewürfelten Einnahmen. Der Diamant-VIP kommt nach Plan, danach kommen eine Weile mehr Gäste.
export function durchspielen(name, stunden = 4) {
  const s = sp.neuerSpielstand(), marken = {}, { alle, waehlen } = spielweisen[name];
  let ziel = null, kaeufe = 0, laengstePause = 0, letzter = 0;
  while (s.zeit < stunden * 3600) {
    if (s.zeit % alle === 0) s.zimmer.forEach((z, i) => { if (!z.putzkraft && sp.dreckstufe(s, i) && sp.bringtPutzkraft(s, i) > 0) sp.putzkraftSetzen(s, i, true); });
    if (s.zeit % 5 === 0 || !ziel) { if (name === 'geplant' && !sp.rivaleAktiv(s)) s.zimmer.forEach((_, i) => besterVorteil(s, i)); ziel = waehlen(s); }
    if (sp.rivaleAktiv(s)) {
      if (name === 'geplant' || sp.kundenbewegung(s) <= 0) s.zimmer.forEach((z, i) => sp.setzeHausvorteil(s, i, 0.02));
      s.rivale.anteil = Math.max(0, s.rivale.anteil + sp.kundenbewegung(s));
      if (marken.rivaleStart === undefined) { marken.rivaleStart = s.zeit; marken.staerkeStart = sp.staerke(s); }
      if (s.rivale.anteil >= 100) { s.rivale.besiegt = true; marken.sieg = s.zeit; s.zimmer.forEach((z, i) => sp.setzeHausvorteil(s, i, 0.08)); }
    }
    const da = s.zeit > 0 && s.zeit % DIA.alle === 0, e = sp.erwarteteEinnahmen(s) + (da ? diaBesuch(s) : 0);
    s.dia.bonus = da ? DIA.bonus.dauer : Math.max(0, s.dia.bonus - 1);
    if (da) marken.dia ??= e / sp.erwarteteEinnahmen(s);
    sp.putzen(s, 1);
    s.kasse += e;
    s.statistik.verdient += e;
    s.zeit += 1;
    if (s.zeit % alle) continue;
    for (let k = 0; k < (alle === 1 ? 3 : 10) && ziel && s.kasse >= ziel.preis; k++) {
      ziel.tun(s);
      kaeufe++;
      laengstePause = Math.max(laengstePause, s.zeit - letzter);
      letzter = s.zeit;
      if (ziel.art === 'zimmer') { marken[`zimmer${s.zimmer.length}`] = s.zeit; marken[`anteil${s.zimmer.length}`] = sp.erwarteteEinnahmen(s) / e - 1; }
      if (ziel.art === 'rate') marken[`rate${s.raten}`] = s.zeit;
      ziel = waehlen(s);
    }
    if (s.zimmer.length === ZIMMER.length && s.rivale.besiegt && marken.fertig === undefined) marken.fertig = s.zeit;
  }
  return { s, marken, kaeufe, laengstePause };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const min = (x) => (x === undefined ? '   nie' : (x / 60).toFixed(1).padStart(6));
  for (const name of Object.keys(spielweisen)) {
    const { s, marken: m, kaeufe, laengstePause } = durchspielen(name, Number(process.argv[2]) || 3);
    console.log(`${name.padEnd(11)} Faktor ${AUSBAU.einheit.wachstum}  Raten ${[1, 2, 3].map((n) => min(m[`rate${n}`])).join('')}  ${ZIMMER.slice(START_ZIMMER).map((z) => z.name).join('/')} ${ZIMMER.slice(START_ZIMMER).map((_, k) => k + START_ZIMMER + 1).map((n) => min(m[`zimmer${n}`])).join('')}  Rivale ${min(m.rivaleStart)} bis ${min(m.sieg)} min`);
    console.log(`  neues Zimmer bringt sofort ${ZIMMER.slice(START_ZIMMER).map((_, k) => k + START_ZIMMER + 1).map((n) => (m[`anteil${n}`] * 100).toFixed(0) + ' %').join(', ')} dazu, Stärke am Anfang ${m.staerkeStart?.toFixed(0)}, ${kaeufe} Käufe, längste Pause ${min(laengstePause)} min, der erste Diamant-VIP bringt so viel wie ${zahl(m.dia)} Sekunden sonst`);
    console.log('  Ende:', s.zimmer.map((z) => `${z.einheiten} (E${z.stufen.einsatz} W${z.stufen.werbung} G${z.stufen.getraenke} P${z.stufen.personal})`).join('  '), sp.erwarteteEinnahmen(s).toExponential(1), '$/s');
  }
}
