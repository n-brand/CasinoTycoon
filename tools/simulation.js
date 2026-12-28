// Spielt das ganze Spiel durch und zeigt, wann welches Zimmer aufgeht.
//   node tools/simulation.js                 Ablauf mit zwei Spielweisen (rechnet mit erwarteten Einnahmen), eine Zahl dahinter: so viele Stunden
//   node tools/simulation.js rennen,crash    dasselbe, wenn man diese Spiele der Reihe nach wählt, danach kommen die übrigen wie üblich
//   node tools/simulation.js reihenfolgen    500 der 5040 Reihenfolgen der sieben Spiele, immer dieselben, verglichen mit der üblichen (docs/raumwahl.md). Mit einer Zahl dahinter mehr oder weniger, 5040 sind alle. Nur eine Spielweise: reihenfolgen geplant
//   node tools/simulation.js faktor          vergleicht Preisfaktoren für weitere Automaten und Tische
import * as sp from '../js/spiel.js';
import { ZIMMER, START_ZIMMER, RATEN, HAUSVORTEIL, AUSBAU, DIA } from '../js/balance.js';
import { zahl } from '../js/zahlen.js';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

export function zufall(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const kopie = (s) => ({ ...s, zimmer: s.zimmer.map((z) => ({ ...z, stufen: { ...z.stufen } })) }), summe = (liste) => liste.reduce((a, b) => a + b, 0);
// Dasselbe wie sp.erwarteteEinnahmen(s, i) mit jedem Hausvorteil. Er ändert nur den Anteil am Einsatz und die Runden je Gast, der Rest wird darum nur einmal gerechnet, sonst dauerte alles viermal so lange.
function besterVorteil(s, i) {
  if (!sp.istSpiel(i)) return;
  const dauer = sp.rundenDauer(s, i), sitze = sp.sitze(s, i), gaeste = sp.gaesteProSekunde(s, i), einsatz = sp.einsatz(s, i), vip = 1 + sp.vipAnteil(s) * (sp.vipFaktor(s) - 1);
  let best = s.zimmer[i].hausvorteil, wert = -Infinity;
  for (let n = Math.round(HAUSVORTEIL.min * 100); n <= Math.round(sp.maxHausvorteil(s) * 100); n++) {
    const h = n / 100, w = (Math.min(sitze, gaeste * sp.rundenJeGast(s, i, h) * dauer) * (einsatz * (h * vip))) / dauer;
    if (w > wert) { wert = w; best = h; }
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

// Bewertet jeden möglichen Kauf: Zeit zum Ansparen plus Zeit, bis er sich lohnt. Ein Ausbau in einem Zimmer mit Einnahmen ändert nur dieses, sonst wird das ganze Haus neu gerechnet.
function bewerten(s, reglerNutzen) {
  const basis = kopie(s); // mit bestem Hausvorteil verglichen, sonst wirkt jeder Kauf besser, als er ist
  if (reglerNutzen) basis.zimmer.forEach((_, i) => besterVorteil(basis, i));
  const einzeln = basis.zimmer.map((_, i) => sp.erwarteteEinnahmen(basis, i)), jetzt = summe(einzeln);
  return moeglich(s).map((k) => {
    const n = { ...basis, zimmer: [...basis.zimmer], kasse: k.preis };
    if (k.i !== undefined) n.zimmer[k.i] = { ...n.zimmer[k.i], stufen: { ...n.zimmer[k.i].stufen } };
    k.tun(n);
    if (k.id === 'vergroessern') { n.kasse = Infinity; sp.kaufen(n, k.i, 'einheit'); }
    if (reglerNutzen && k.i !== undefined) besterVorteil(n, k.i);
    const neu = k.i !== undefined && ZIMMER[k.i].art !== 'service' ? summe(einzeln.with(k.i, sp.erwarteteEinnahmen(n, k.i))) : sp.erwarteteEinnahmen(n);
    const plus = neu - jetzt, kosten = k.id === 'vergroessern' ? k.preis * 1.67 : k.preis;
    return { ...k, wert: k.art === 'rate' ? Math.min((kosten / jetzt) * 3, kosten / jetzt + kosten / Math.max(1e-9, plus)) : kosten / jetzt + kosten / Math.max(1e-9, plus) };
  }).sort((a, b) => a.wert - b.wert);
}

export const spielweisen = {
  // Rechnet perfekt mit und reagiert sofort.
  geplant: { alle: 1, waehlen: (s) => bewerten(s, true)[0] },
  // Schaut alle 12 Sekunden hin, entscheidet erst dann, lässt den Regler stehen und nimmt von den brauchbaren Käufen den billigsten.
  gemuetlich: {
    alle: 12,
    waehlen(s) {
      const liste = bewerten(s, false), gross = liste.find((k) => k.art !== 'ausbau' && k.preis < s.kasse * 2);
      return gross ?? liste.filter((k) => k.wert < liste[0].wert * 4).sort((a, b) => a.preis - b.preis)[0];
    },
  },
};

// Was ein Besuch des Diamant-VIPs im Schnitt bringt
function diaBesuch(s) {
  const i = sp.diaZimmer(s);
  return sp.einsatz(s, i) * sp.vipFaktor(s) * DIA.mal * s.zimmer[i].hausvorteil * sp.rundenJeGast(s, i);
}

// Schnell: rechnet Sekunde für Sekunde mit erwarteten statt gewürfelten Einnahmen. Der Diamant-VIP kommt nach Plan, danach kommen eine Weile mehr Gäste.
// spiele: die gewählten Spiele der Reihe nach. nurBisOffen: aufhören, sobald alle Räume offen sind
export function durchspielen(name, stunden = 4, spiele = [], nurBisOffen = false) {
  const s = sp.neuerSpielstand(spiele), marken = {}, { alle, waehlen } = spielweisen[name];
  let ziel = null, kaeufe = 0, laengstePause = 0, letzter = 0;
  while (s.zeit < stunden * 3600 && !(nurBisOffen && marken.fertig)) {
    if (s.zeit % alle === 0) s.zimmer.forEach((z, i) => { if (!z.putzkraft && sp.dreckstufe(s, i) && sp.bringtPutzkraft(s, i) > 0) sp.putzkraftSetzen(s, i, true); });
    if ((alle === 1 && s.zeit % 5 === 0) || !ziel) { if (name === 'geplant' && !sp.rivaleAktiv(s)) s.zimmer.forEach((_, i) => besterVorteil(s, i)); ziel = waehlen(s); }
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
    if (alle > 1) ziel = waehlen(s); // mit der Kasse von jetzt. Sonst entschiede der Zufall, ob er die dritte Rate zahlt oder gleich auf den dritten Raum spart
    for (let k = 0; k < (alle === 1 ? 3 : 10) && ziel && s.kasse >= ziel.preis; k++) {
      const vorher = sp.erwarteteEinnahmen(s);
      ziel.tun(s);
      kaeufe++;
      laengstePause = Math.max(laengstePause, s.zeit - letzter);
      letzter = s.zeit;
      if (ziel.art === 'zimmer') { marken[`zimmer${s.zimmer.length}`] = s.zeit; marken[`anteil${s.zimmer.length}`] = sp.erwarteteEinnahmen(s) / vorher - 1; }
      if (ziel.art === 'rate') marken[`rate${s.raten}`] = s.zeit;
      ziel = waehlen(s);
    }
    if (s.zimmer.length === ZIMMER.length && s.rivale.besiegt && marken.fertig === undefined) marken.fertig = s.zeit;
  }
  return { s, marken, kaeufe, laengstePause };
}

// ---- Viele Reihenfolgen: mehrere Rechner nebeneinander, höchstens auf der Hälfte der Kerne ----
const permutationen = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => permutationen(l.toSpliced(i, 1)).map((r) => [x, ...r])));
const RAEUME = ZIMMER.slice(START_ZIMMER).map((_, k) => START_ZIMMER + 1 + k); // Raum 2 bis zum letzten, so viele Zimmer sind dann offen
function stichprobe(ueblich, viele) { // zuerst die übliche, dann zufällig, aber jedes Mal dieselben
  const alle = permutationen(ueblich), rng = zufall(20);
  for (let i = 1; i < alle.length; i++) { const j = i + Math.floor(rng() * (alle.length - i)); [alle[i], alle[j]] = [alle[j], alle[i]]; }
  return alle.slice(0, viele);
}
export function messen(name, spiele) {
  const { marken: m, laengstePause } = durchspielen(name, 4, spiele, true);
  return { spiele, zeiten: RAEUME.map((n) => m[`zimmer${n}`] / 60), anteile: RAEUME.map((n) => m[`anteil${n}`]), pause: laengstePause / 60 };
}
async function vieleReihenfolgen(name, ueblich, viele) {
  const offen = stichprobe(ueblich, viele), fertig = [];
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, () => new Promise((ja, nein) => {
    const w = new Worker(new URL(import.meta.url), { workerData: 'reihenfolgen' }), weiter = () => (offen.length ? w.postMessage({ name, spiele: offen.pop() }) : w.terminate().then(ja));
    w.on('error', nein).on('message', (m) => { fertig.push(m); weiter(); });
    weiter();
  })));
  return fertig;
}
async function vergleichen(name, viele) {
  const ueblich = ZIMMER.filter((z) => z.art === 'spiel').map((z) => z.id), alle = await vieleReihenfolgen(name, ueblich, viele), heute = alle.find((r) => r.spiele.join() === ueblich.join());
  const min = (x) => x.toFixed(1).padStart(5), pz = (x) => `${(x * 100).toFixed(0)} %`.padStart(6), von = (l) => [Math.min(...l), Math.max(...l)];
  console.log(`\n${name}, ${alle.length} Reihenfolgen, verglichen mit ${ueblich.join(', ')}`);
  RAEUME.forEach((_, k) => {
    const neben = alle.map((r) => r.zeiten[k] / heute.zeiten[k] - 1), [a, b] = von(neben), [c, d] = von(alle.map((r) => r.zeiten[k])), anteile = alle.map((r) => r.anteile[k]).sort((x, y) => x - y), ueber = (n) => neben.filter((x) => Math.abs(x) > n).length;
    console.log(`  Raum ${k + 2} öffnet nach ${min(heute.zeiten[k])} min, in allen Reihenfolgen nach ${min(c)} bis ${min(d)} (${pz(a)} bis ${pz(b)}), mehr als 15 % daneben: ${ueber(0.15)}, mehr als 25 %: ${ueber(0.25)}. Bringt sofort ${pz(heute.anteile[k])}, sonst ${pz(anteile[0])} bis ${pz(anteile.at(-1))}, meist ${pz(anteile[Math.floor(alle.length * 0.1)])} bis ${pz(anteile[Math.floor(alle.length * 0.9)])}`);
  });
  const pausen = von(alle.map((r) => r.pause)), ende = alle.toSorted((x, y) => x.zeiten.at(-1) - y.zeiten.at(-1)), zeile = (r) => `${r.spiele.join(', ')} (${r.zeiten.map((x) => x.toFixed(1)).join(', ')} min)`;
  console.log(`  Längste Zeit zwischen zwei Käufen ${min(heute.pause)} min, in allen Reihenfolgen ${min(pausen[0])} bis ${min(pausen[1])}`);
  console.log(`  Schnellste: ${zeile(ende[0])}\n  Langsamste: ${zeile(ende.at(-1))}`);
}

if (!isMainThread && workerData === 'reihenfolgen') parentPort.on('message', ({ name, spiele }) => parentPort.postMessage(messen(name, spiele)));
else if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === 'reihenfolgen') {
  const mehr = process.argv.slice(3), nur = mehr.filter((x) => x in spielweisen);
  for (const name of Object.keys(spielweisen)) if (!nur.length || nur.includes(name)) await vergleichen(name, mehr.map(Number).find((n) => n > 0) ?? 500);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const min = (x) => (x === undefined ? '   nie' : (x / 60).toFixed(1).padStart(6)), wahl = process.argv.slice(2).filter((x) => /[a-z]/.test(x)).flatMap((x) => x.split(',')), stunden = process.argv.slice(2).map(Number).find((n) => n > 0) ?? 3;
  for (const name of Object.keys(spielweisen)) {
    const { s, marken: m, kaeufe, laengstePause } = durchspielen(name, stunden, wahl);
    console.log(`${name.padEnd(11)} Faktor ${AUSBAU.einheit.wachstum}  Raten ${[1, 2, 3].map((n) => min(m[`rate${n}`])).join('')}  ${ZIMMER.slice(START_ZIMMER).map((z) => z.name).join('/')} ${ZIMMER.slice(START_ZIMMER).map((_, k) => k + START_ZIMMER + 1).map((n) => min(m[`zimmer${n}`])).join('')}  Rivale ${min(m.rivaleStart)} bis ${min(m.sieg)} min`);
    console.log(`  neues Zimmer bringt sofort ${ZIMMER.slice(START_ZIMMER).map((_, k) => k + START_ZIMMER + 1).map((n) => (m[`anteil${n}`] * 100).toFixed(0) + ' %').join(', ')} dazu, Stärke am Anfang ${m.staerkeStart?.toFixed(0)}, ${kaeufe} Käufe, längste Pause ${min(laengstePause)} min, der erste Diamant-VIP bringt so viel wie ${zahl(m.dia)} Sekunden sonst`);
    console.log('  Ende:', s.zimmer.map((z) => `${z.einheiten} (E${z.stufen.einsatz} W${z.stufen.werbung} G${z.stufen.getraenke} P${z.stufen.personal})`).join('  '), sp.erwarteteEinnahmen(s).toExponential(1), '$/s');
  }
}
