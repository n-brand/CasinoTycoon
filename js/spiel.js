// Spiellogik ohne Anzeige. Der Spielstand ist ein einfaches Objekt und lässt sich direkt als JSON speichern.
import {
  START, HAUSVORTEIL, GAESTE, VERBESSERUNGEN, STIMMUNG, RATEN, RATE1_GAESTE, RIVALE, STAERKE, FREISPIELE, OFFLINE,
} from './balance.js';
import { runde } from './automat.js';

export const VERSION = 1;
const V = Object.fromEntries(VERBESSERUNGEN.map((v) => [v.id, v]));
const leereQuote = () => ({ runden: 0, treffer: 0, eingesetzt: 0, ausgezahlt: 0, erwartet: 0, hoechster: 0 });

export function neuerSpielstand() {
  return {
    version: VERSION,
    zeit: 0, // gespielte Sekunden
    kasse: START.kasse,
    hausvorteil: START.hausvorteil,
    stufen: Object.fromEntries(VERBESSERUNGEN.map((v) => [v.id, 0])),
    beuteAutomaten: 0,
    raten: 0,
    rivale: { anteil: RIVALE.startAnteil, zeit: 0, besiegt: false },
    freispiele: 0, // restliche Sekunden
    stimmung: 0,
    gaeste: [], // { id, platz (-1 = wartet), uhr, bilanz }
    naechsterGast: 1,
    einnahmen: [], // letzte Sekunden, für die Anzeige pro Sekunde
    statistik: {
      verdient: 0, offline: 0, cheats: 0, besucher: 0, siegZeit: null,
      gegangen: { genug: 0, voll: 0 },
      gaeste: leereQuote(), selbst: leereQuote(),
    },
  };
}

// ---- abgeleitete Werte ----
export const automaten = (s) => START.automaten + s.stufen.automaten + s.beuteAutomaten;
export const einsatz = (s) => Math.round(GAESTE.einsatz * V.einsatz.faktor ** s.stufen.einsatz);
export const rundenDauer = (s) => GAESTE.rundenDauer / V.personal.faktor ** s.stufen.personal;
export const maxHausvorteil = (s) => (s.raten >= 2 ? HAUSVORTEIL.maxNachRate2 : HAUSVORTEIL.max);
export const rundenJeGast = (s, h = s.hausvorteil) => Math.max(1,
  HAUSVORTEIL.rundenBeiNull * Math.exp(-h / HAUSVORTEIL.empfindlichkeit) * V.getraenke.faktor ** s.stufen.getraenke);
export const gaesteProSekunde = (s) => GAESTE.proSekunde * V.werbung.faktor ** s.stufen.werbung
  * (s.raten >= 1 ? RATE1_GAESTE : 1) * (1 + STIMMUNG.mehrGaeste * s.stimmung);
export const preis = (s, id) => Math.round(V[id].preis * V[id].wachstum ** s.stufen[id]);
export const ausgebaut = (s, id) => s.stufen[id] >= V[id].max;

export function erwarteteEinnahmen(s) {
  const besetzt = Math.min(automaten(s), gaesteProSekunde(s) * rundenJeGast(s) * rundenDauer(s));
  return (besetzt * einsatz(s) * s.hausvorteil) / rundenDauer(s);
}

const FENSTER = 15;
export const einnahmenProSekunde = (s) => (s.einnahmen.length
  ? s.einnahmen.reduce((a, b) => a + b, 0) / s.einnahmen.length : 0);

// ---- Rivale ----
export const rivaleAktiv = (s) => s.raten >= RATEN.length && !s.rivale.besiegt;
export const rivaleMitAktion = (s) => s.rivale.zeit % RIVALE.aktionAlle >= RIVALE.aktionAlle - RIVALE.aktionDauer;
export const staerkeRivale = (s) => RIVALE.staerke * (rivaleMitAktion(s) ? RIVALE.aktionFaktor : 1);
export const staerke = (s) => 100
  * (1 + STAERKE.werbung * s.stufen.werbung + STAERKE.getraenke * s.stufen.getraenke
    + STAERKE.automat * (automaten(s) - START.automaten))
  * Math.exp((START.hausvorteil - s.hausvorteil) / STAERKE.vorteilWirkung)
  * (1 + STAERKE.stimmung * s.stimmung)
  * (s.freispiele > 0 ? FREISPIELE.faktor : 1);
export const kundenbewegung = (s) => Math.max(-RIVALE.maxVerlust,
  Math.min(RIVALE.maxGewinn, (staerke(s) / staerkeRivale(s) - 1) * RIVALE.tempo));
export const freispielePreis = (s) => Math.max(FREISPIELE.mindestpreis,
  Math.round(erwarteteEinnahmen(s) * FREISPIELE.sekundenEinkommen));

// ---- Ziel ----
export function naechstesZiel(s) {
  if (s.raten < RATEN.length) {
    const r = RATEN[s.raten];
    return { art: 'rate', nummer: s.raten + 1, von: RATEN.length, betrag: r.betrag, belohnung: r.belohnung,
      fortschritt: Math.min(1, s.kasse / r.betrag) };
  }
  if (!s.rivale.besiegt) return { art: 'rivale', fortschritt: s.rivale.anteil / 100 };
  return { art: 'fertig', fortschritt: 1 };
}

// ---- Aktionen des Spielers ----
export function kaufen(s, id) {
  if (ausgebaut(s, id) || s.kasse < preis(s, id)) return false;
  s.kasse -= preis(s, id);
  s.stufen[id] += 1;
  return true;
}

export function setzeHausvorteil(s, wert) {
  s.hausvorteil = Math.min(maxHausvorteil(s), Math.max(HAUSVORTEIL.min, Math.round(wert * 100) / 100));
}

export function rateZahlen(s) {
  const r = RATEN[s.raten];
  if (!r || s.kasse < r.betrag) return false;
  s.kasse -= r.betrag;
  s.raten += 1;
  return true;
}

export function freispieleStarten(s) {
  if (!rivaleAktiv(s) || s.freispiele > 0 || s.kasse < freispielePreis(s)) return false;
  s.kasse -= freispielePreis(s);
  s.freispiele = FREISPIELE.dauer;
  return true;
}

// Nur zum Testen. Zählt nicht als Einnahme.
export function geldCheaten(s, betrag) {
  s.kasse += betrag;
  s.statistik.cheats += betrag;
}

function buchen(quote, betrag, ergebnis, hausvorteil) {
  const gewinn = betrag * ergebnis.faktor;
  quote.runden += 1;
  quote.eingesetzt += betrag;
  quote.ausgezahlt += gewinn;
  quote.erwartet += betrag * (1 - hausvorteil);
  if (gewinn) quote.treffer += 1;
  quote.hoechster = Math.max(quote.hoechster, gewinn);
  return gewinn;
}

// Eigene Runde: Der Hausvorteil landet wieder in der eigenen Kasse, im Schnitt kostet Selbstspielen also nichts.
export function selbstSpielen(s, stufe, rng = Math.random) {
  const betrag = einsatz(s) * stufe;
  if (!STIMMUNG.einsatzStufen.includes(stufe) || s.kasse < betrag) return null;
  const ergebnis = runde(s.hausvorteil, rng);
  const gewinn = buchen(s.statistik.selbst, betrag, ergebnis, s.hausvorteil);
  s.kasse += gewinn - betrag + betrag * s.hausvorteil;
  s.stimmung = Math.min(1, s.stimmung + STIMMUNG.proRunde);
  return { ...ergebnis, einsatz: betrag, gewinn };
}

// ---- Zeit ----
// Gäste: Ein Teil jedes Einsatzes (Hausvorteil) geht in die Kasse, der Rest in den Gewinntopf, aus dem Gewinne bezahlt werden.
export function schritt(s, dt, rng = Math.random) {
  const ereignisse = [];
  const vorher = Math.floor(s.zeit);
  s.zeit += dt;
  if (Math.floor(s.zeit) !== vorher || !s.einnahmen.length) {
    s.einnahmen.push(0);
    if (s.einnahmen.length > FENSTER) s.einnahmen.shift();
  }
  s.stimmung = Math.max(0, s.stimmung - STIMMUNG.abbauProSekunde * dt);
  s.freispiele = Math.max(0, s.freispiele - dt);

  if (rng() < gaesteProSekunde(s) * dt) {
    const wartend = s.gaeste.filter((g) => g.platz < 0).length;
    if (wartend < GAESTE.maxWartend) {
      s.gaeste.push({ id: s.naechsterGast++, platz: -1, uhr: 0, bilanz: 0 });
      s.statistik.besucher += 1;
    } else s.statistik.gegangen.voll += 1;
  }

  const belegt = new Set(s.gaeste.map((g) => g.platz));
  const frei = [];
  for (let p = 0; p < automaten(s); p++) if (!belegt.has(p)) frei.push(p);

  const dauer = rundenDauer(s);
  const bleibt = [];
  for (const g of s.gaeste) {
    g.uhr += dt;
    if (g.platz < 0) {
      if (frei.length) {
        g.platz = frei.splice(Math.floor(rng() * frei.length), 1)[0];
        g.uhr = 0;
      } else if (g.uhr > GAESTE.geduld) {
        s.statistik.gegangen.voll += 1;
        ereignisse.push({ art: 'gegangen', gast: g, grund: 'voll' });
        continue;
      }
    } else if (g.uhr >= dauer) {
      g.uhr -= dauer;
      const betrag = einsatz(s);
      const ergebnis = runde(s.hausvorteil, rng);
      const gewinn = buchen(s.statistik.gaeste, betrag, ergebnis, s.hausvorteil);
      const einnahme = betrag * s.hausvorteil;
      g.bilanz += gewinn - betrag;
      s.kasse += einnahme;
      s.statistik.verdient += einnahme;
      s.einnahmen[s.einnahmen.length - 1] += einnahme;
      ereignisse.push({ art: 'runde', gast: g, walzen: ergebnis.walzen, gewinn, einnahme });
      if (rng() < 1 / rundenJeGast(s)) {
        s.statistik.gegangen.genug += 1;
        ereignisse.push({ art: 'gegangen', gast: g, grund: 'genug' });
        continue;
      }
    }
    bleibt.push(g);
  }
  s.gaeste = bleibt;

  if (rivaleAktiv(s)) {
    s.rivale.zeit += dt;
    s.rivale.anteil = Math.max(0, Math.min(100, s.rivale.anteil + kundenbewegung(s) * dt));
    if (s.rivale.anteil >= 100) {
      s.rivale.besiegt = true;
      s.beuteAutomaten = RIVALE.beuteAutomaten;
      s.statistik.siegZeit = s.zeit;
      ereignisse.push({ art: 'sieg' });
    }
  }
  return ereignisse;
}

export function offlineGutschreiben(s, sekunden) {
  if (!(sekunden >= OFFLINE.abSekunden)) return 0;
  const betrag = Math.floor(erwarteteEinnahmen({ ...s, stimmung: 0 })
    * Math.min(sekunden, OFFLINE.maxSekunden) * OFFLINE.anteil);
  s.kasse += betrag;
  s.statistik.verdient += betrag;
  s.statistik.offline += betrag;
  return betrag;
}
