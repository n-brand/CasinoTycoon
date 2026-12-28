// Spiellogik ohne Anzeige. Der Spielstand ist ein einfaches Objekt und lässt sich direkt als JSON speichern.
import {
  START, ZIMMER, START_ZIMMER, HAUSVORTEIL, GAESTE, AUSBAU, STIMMUNG, RATEN, RATE1_GAESTE, RATE3_EINSATZ, RIVALE, STAERKE, FREISPIELE, OFFLINE,
  ZUFRIEDENHEIT, VIP, PARKPLATZ, EIGENER_EINSATZ, AKTIONEN, BONUS, BONI, MEDAILLEN, TAG, DIA, DRECK, PUTZLOHN, RENNEN, spieleOrdnen,
} from './balance.js';
import { SPIELE, formZiehen, zieleinlauf, tippen, rennErgebnis } from './spiele.js';
import { ERFOLGE } from './erfolge.js';

export const VERSION = 4;
export const STUFEN = ['einsatz', 'werbung', 'getraenke', 'personal'];
// soll und ist: Summe der Auszahlungsfaktoren über "gezaehlt" Runden. Jede Runde zählt gleich, sonst würden die wachsenden Einsätze alles verzerren.
const leereQuote = () => ({ runden: 0, treffer: 0, eingesetzt: 0, ausgezahlt: 0, hoechster: 0, gezaehlt: 0, soll: 0, ist: 0 });

export const neuesZimmer = (einheiten = 1) => ({
  einheiten,
  groesse: 0,
  stufen: Object.fromEntries(STUFEN.map((id) => [id, 0])),
  hausvorteil: START.hausvorteil,
  dreck: 0, // Spieltage ohne Putzkraft, siehe DRECK
  putzkraft: false, // eingestellt?
  gaeste: [], // { id, platz (-1 = wartet), uhr, bilanz, vip, person }, beim Diamant-VIP auch dia und gebracht
  naechsterGast: 1,
  rennen: null, // nur beim Pferderennen, siehe rennenSchritt. Nach dem Laden beginnt eine neue Pause
  einnahmen: [], // letzte 60 Sekunden, für die Anzeige pro Minute
});

const keineAktionen = () => Object.fromEntries(AKTIONEN.map((a) => [a.id, 0]));
const keineBoni = () => Object.fromEntries(BONI.map((b) => [b.id, { da: 0, rest: 0 }])), OHNE_BONI = keineBoni(); // da: so viele liegen im Vorrat. rest: So viele Sekunden wirkt er noch

// wahl: Spiele für die ersten Spielräume, der erste ist gleich offen. Ohne Wahl steht alles in der üblichen Reihenfolge.
export function neuerSpielstand(wahl) {
  const gewaehlt = spieleOrdnen(wahl); // ZIMMER gehört ab jetzt zu diesem Stand
  return {
    version: VERSION,
    zeit: 0, // gespielte Sekunden
    kasse: START.kasse,
    zimmer: Array.from({ length: START_ZIMMER }, (_, i) => ({ ...neuesZimmer(ZIMMER[i].start), dreck: DRECK.hoechstens })), // nur freigeschaltete, Reihenfolge wie ZIMMER. Geerbt und lange nicht geputzt
    spiele: gewaehlt.length ? gewaehlt : [ZIMMER[0].id], // Spiele der Spielräume in ihrer Reihenfolge, die offenen und was schon gewählt ist
    aktuell: 0, // angezeigtes Zimmer
    raten: 0,
    rivale: { anteil: RIVALE.startAnteil, zeit: 0, besiegt: false },
    freispiele: 0, // restliche Sekunden
    aktionen: keineAktionen(), // restliche Sekunden je Aktion aus dem Büro
    stimmung: 0,
    offen: { betrag: 0, zimmer: 0, vorteil: 0 }, // eigener Einsatz einer laufenden Runde
    // Diamant-VIP. zeit und raus: Sekunden, seit er unterwegs ist oder wieder abgeholt wird, 0 = gerade nicht. kommt: Sekunden bis zum nächsten, 0 = gerade da.
    // artikel: Sekunden, bis die Zeitung schreibt, 0 = nichts offen. bonus: restliche Sekunden mit mehr Gästen. folgt: Die Ansicht geht mit ihm mit, bis er wieder weg ist.
    dia: { folgt: false, zeit: 0, raus: 0, kommt: DIA.alle, artikel: 0, bonus: 0 },
    leute: { naechste: 1, unterwegs: [] }, // Personen zwischen zwei Zimmern
    erfolge: Object.fromEntries(ERFOLGE.map((e) => [e.id, { erreicht: 0, geholt: 0 }])), // je Karte 0 bis 5: die höchste Stufe, die man geschafft hat, und bis zu welcher die Belohnung abgeholt ist
    boni: keineBoni(),
    statistik: {
      verdient: 0, offline: 0, cheats: 0, getraenke: 0, trinkgeld: 0, autos: 0, vips: 0, dias: 0, besucher: 0, siegZeit: null,
      gegangen: { genug: 0, voll: 0 },
      gaeste: leereQuote(), selbst: leereQuote(),
    },
  };
}

// ---- Spieluhr ----
export const spieltag = (s) => Math.floor(s.zeit / TAG.sekunden) + 1;
export function uhrzeit(s) {
  const minuten = Math.floor(((s.zeit % TAG.sekunden) / TAG.sekunden) * 24 * 60);
  return { stunde: Math.floor(minuten / 60), minute: minuten % 60 };
}

// ---- abgeleitete Werte, i = Nummer des Zimmers ----
const mehr = (id, n) => 1 + AUSBAU[id].plus * n + AUSBAU[id].mehr * n * n;
export const wirkung = (id, n) => (id === 'einsatz'
  ? AUSBAU.einsatz.faktor ** n * AUSBAU.einsatz.sprung ** Math.floor(n / AUSBAU.einsatz.sprungAlle) : mehr(id, n));

export const nummer = (id) => ZIMMER.findIndex((z) => z.id === id);
export const istSpiel = (i) => ZIMMER[i].art === 'spiel';
export const selbstMoeglich = (i) => istSpiel(i) && ZIMMER[i].selbst !== false;

// ---- Dreck und Putzkraft ----
export const dreckstufe = (s, i) => Math.min(DRECK.namen.length - 1, Math.floor(s.zimmer[i].dreck)); // 0 sauber, 1 dreckig, 2 sehr dreckig
const trotzDreck = (s, i, was) => 1 - DRECK[was] * dreckstufe(s, i); // was: 'gaeste' oder 'bleiben'
// Lohn pro Minute, wächst nur mit der Grösse. Der Eingang hat keine Zimmergrössen, er wächst mit seinen Einheiten.
export const putzlohn = (s, i) => ZIMMER[i].lohn * PUTZLOHN.jeGroesse ** (ZIMMER[i].plaetze.length > 1 ? s.zimmer[i].groesse : s.zimmer[i].einheiten - 1);
export const loehne = (s) => s.zimmer.reduce((summe, z, i) => summe + (z.putzkraft ? putzlohn(s, i) / 60 : 0), 0); // im ganzen Haus je Sekunde
export function putzkraftSetzen(s, i, ja) { s.zimmer[i].putzkraft = ja; }
// Ein Klick beim Selbstputzen, kostet nichts. Der letzte nimmt auch den kleinen Rest mit, der inzwischen dazukam.
export function selbstPutzen(s, i) { const z = s.zimmer[i]; z.dreck = z.dreck < DRECK.jeKlick * 1.5 ? 0 : z.dreck - DRECK.jeKlick; }
// So viel mehr bringt ein sauberes statt ein sehr dreckiges Zimmer dem ganzen Haus je Sekunde, der Lohn ist abgezogen
export const bringtPutzkraft = (s, i) => {
  const mit = (dreck) => erwarteteEinnahmen({ ...s, zimmer: s.zimmer.map((z, k) => (k === i ? { ...z, dreck } : z)) });
  return mit(0) - mit(DRECK.hoechstens) - putzlohn(s, i) / 60;
};
// Eine Weile vergeht: Wer eine Putzkraft hat, zahlt sie und wird sauberer, alle anderen werden dreckiger. Mehr als in der Kasse ist, kostet es nie.
export function putzen(s, dt, ereignisse = []) {
  s.zimmer.forEach((z, i) => {
    const vorher = dreckstufe(s, i);
    if (z.putzkraft) {
      ausgeben(s, Math.min(Math.max(0, s.kasse), putzlohn(s, i) / 60 * dt));
      z.dreck = Math.max(0, z.dreck - dt / DRECK.sauberIn);
    } else z.dreck = Math.min(DRECK.hoechstens, z.dreck + dt / TAG.sekunden);
    if (dreckstufe(s, i) > vorher) ereignisse.push({ art: 'dreck', zimmer: i, stufe: vorher + 1 });
  });
}

// ---- Wirkungen fürs ganze Haus: Toiletten, Eingang, Parkplatz. Jeder Ausbau zählt einfach dazu, Dreck mindert alles zusammen. ----
const WC = nummer('toiletten'), EINGANG = nummer('eingang'), PARK = nummer('parkplatz');
const HAUSWIRKUNG = { [WC]: ZUFRIEDENHEIT, [EINGANG]: VIP, [PARK]: PARKPLATZ };
// Was eine einzelne Sache beiträgt, id = 'einheit' oder eine Stufe, n = Anzahl
export function beitrag(i, id, n) {
  const w = HAUSWIRKUNG[i]?.[id];
  return !w ? 0 : id === 'einheit' ? w * n : w.plus * n + w.mehr * n * n;
}
const summe = (s, i) => {
  const z = s.zimmer[i];
  return z ? trotzDreck(s, i, 'gaeste') * (beitrag(i, 'einheit', z.einheiten) + STUFEN.reduce((plus, id) => plus + beitrag(i, id, z.stufen[id]), 0)) : 0;
};
// Was zu "gaeste", "einsatz", "vip" oder "zufriedenheit" gerade noch dazukommt: Aktionen aus dem Büro, Boni aus den Erfolgen und die Zeitung. Alles zählt einfach zusammen.
const jeArt = (liste, art) => Object.fromEntries(Object.keys(BONUS.arten).map((a) => [a, liste.filter((x) => art(x) === a)])), KARTEN = jeArt(ERFOLGE, (e) => e.bonus), BONI_VON = jeArt(BONI, (b) => b.art);
const dauerhaft = (s, was) => { let n = 0; for (const e of KARTEN[was]) if (s.erfolge[e.id].geholt >= MEDAILLEN.length) n++; return n * BONUS.dauerhaft; };
function zusatz(s, was) {
  let plus = dauerhaft(s, was) + (was === 'gaeste' && s.dia.bonus > 0 ? DIA.bonus.gaeste : 0);
  for (const a of AKTIONEN) if (a[was] && s.aktionen[a.id] > 0) plus += a[was];
  for (const b of BONI_VON[was]) if (s.boni[b.id].rest > 0) plus += b.mehr;
  return plus;
}
// Dasselbe zum Anzeigen, je Art: mehr (alles zusammen), dauerhaft (davon für immer), rest (Sekunden, bis der nächste Teil endet, 0 = nichts auf Zeit), teile (was auf Zeit wirkt)
export const wirkt = (s) => Object.keys(BONUS.arten).map((art) => {
  const teile = [
    ...AKTIONEN.filter((a) => a[art] && s.aktionen[a.id] > 0).map((a) => ({ name: a.name, mehr: a[art], rest: s.aktionen[a.id] })),
    ...BONI_VON[art].filter((b) => s.boni[b.id].rest > 0).map((b) => ({ name: `Bonus ${MEDAILLEN[b.stufe - 1]}`, mehr: b.mehr, rest: s.boni[b.id].rest })),
    ...(art === 'gaeste' && s.dia.bonus > 0 ? [{ name: 'Zeitung', mehr: DIA.bonus.gaeste, rest: s.dia.bonus }] : []),
  ];
  return { art, mehr: zusatz(s, art), dauerhaft: dauerhaft(s, art), rest: teile.length ? Math.min(...teile.map((t) => t.rest)) : 0, teile };
});
export const zufriedenheit = (s) => summe(s, WC) + zusatz(s, 'zufriedenheit');
export const trinkgeld = (s) => zufriedenheit(s) * ZUFRIEDENHEIT.trinkgeld; // Anteil vom Getränkepreis
export const vipAnteil = (s) => Math.min(1, summe(s, EINGANG) * (1 + zusatz(s, 'vip')));
export const vipRang = (s, stufe = s.zimmer[EINGANG].stufen.getraenke) => Math.min(VIP.raenge, Math.floor(stufe / VIP.rangAlle)); // Ausbau des VIP-Eingangs, 0 = noch keiner
export const vipFaktor = (s, stufe) => VIP.einsatzMal + VIP.jeRang * vipRang(s, stufe); // so viel mal mehr setzt ein VIP
export const mehrGaeste = (s) => summe(s, PARK);
const plaetzeImHaus = (s) => s.zimmer.reduce((plus, _, i) => plus + (ZIMMER[i].art === 'service' || i === PARK ? 0 : sitze(s, i)), 0);

// Alle Gäste im Haus. Am Eingang laufen sie nur durch, und auf dem Parkplatz stehen Autos.
export const gaesteImHaus = (s) => s.zimmer.reduce((n, z, i) => n + (i === EINGANG || i === PARK ? 0 : z.gaeste.length), 0);

export const plaetze = (s, i) => ZIMMER[i].plaetze[s.zimmer[i].groesse];
export const sitze = (s, i) => s.zimmer[i].einheiten * ZIMMER[i].sitze;
// Einsatz im Spielzimmer in ganzen Dollar, Getränkepreis an der Bar auf den Cent (sonst brächten die ersten Stufen nichts), bei den Toiletten 0
// Gerundet wird für das übliche Spiel an dieser Stelle und erst danach mit mal umgerechnet, sonst liefe das erste Zimmer je nach Spiel verschieden schnell.
const genau = (i, n) => (ZIMMER[i].einsatz < 10 ? Math.round(n * 100) / 100 : Math.round(n));
export const einsatz = (s, i, stufe = s.zimmer[i].stufen.einsatz) => ZIMMER[i].mal * genau(i, (ZIMMER[i].einsatz ?? 0) * wirkung('einsatz', stufe)
  * (s.raten >= 3 ? RATE3_EINSATZ : 1) * (s.rivale.besiegt ? RIVALE.beuteEinsatz : 1) * (1 + STIMMUNG.mehrEinsatz * s.stimmung) * (istSpiel(i) ? (1 + zufriedenheit(s)) * (1 + zusatz(s, 'einsatz')) : 1));
export const rundenDauer = (s, i) => ZIMMER[i].dauer / mehr('personal', s.zimmer[i].stufen.personal);
export const maxHausvorteil = (s) => (s.raten >= 2 ? HAUSVORTEIL.maxNachRate2 : HAUSVORTEIL.max);
const grundrunden = (i, h) => ({
  spiel: HAUSVORTEIL.rundenBeiNull * Math.exp(-h / HAUSVORTEIL.empfindlichkeit) * (ZIMMER[i].bleiben ?? 1), verkauf: ZIMMER[i].runden, service: 0,
})[ZIMMER[i].art];
export const rundenJeGast = (s, i, h = s.zimmer[i].hausvorteil) => Math.max(1, grundrunden(i, h) * mehr('getraenke', s.zimmer[i].stufen.getraenke) * trotzDreck(s, i, 'bleiben'));
// Durch den Eingang und zur Toilette geht jeder Gast im Haus ab und zu, sonst zählen Werbung und Parkplatz.
export const gaesteProSekunde = (s, i) => trotzDreck(s, i, 'gaeste') * (ZIMMER[i].art === 'service'
  ? plaetzeImHaus(s) / HAUSWIRKUNG[i].sekundenBisBesuch
  : (i === PARK ? 1 : 1 + mehrGaeste(s)) * (1 + zusatz(s, 'gaeste')) * GAESTE.proSekunde * mehr('werbung', s.zimmer[i].stufen.werbung) * (s.raten >= 1 ? RATE1_GAESTE : 1));

export const einnahmeJeRunde = (s, i) => einsatz(s, i) * (istSpiel(i)
  ? s.zimmer[i].hausvorteil * (1 + vipAnteil(s) * (vipFaktor(s) - 1)) : ZIMMER[i].trinkgeld ? 1 + trinkgeld(s) : 1);

export function erwarteteEinnahmen(s, i) {
  if (i === undefined) return s.zimmer.reduce((summe, _, k) => summe + erwarteteEinnahmen(s, k), 0);
  const dauer = rundenDauer(s, i), besetzt = Math.min(sitze(s, i), gaesteProSekunde(s, i) * rundenJeGast(s, i) * dauer);
  return (besetzt * einnahmeJeRunde(s, i)) / dauer;
}

const FENSTER = 60;
const schnitt = (liste) => (liste.length ? liste.reduce((a, b) => a + b, 0) / liste.length : 0);
export const einnahmenProMinute = (s, i) => 60 * (i === undefined
  ? s.zimmer.reduce((summe, z) => summe + schnitt(z.einnahmen), 0) : schnitt(s.zimmer[i].einnahmen));

// Welcher Spielraum verdient gerade am meisten, welcher am wenigsten? Bar, Eingang und Toiletten zählen nicht mit, ebenso wenig ein Raum, der noch keine drei Viertel der Messzeit offen ist: Beim Rennen kommt das Geld nur alle halbe Minute.
// Leer, solange es nur einen gibt oder alle gleich viel verdienen.
export function raumrang(s, wert = (i) => einnahmenProMinute(s, i)) {
  const l = s.zimmer.map((_, i) => i).filter((i) => istSpiel(i) && s.zimmer[i].einnahmen.length >= FENSTER * 0.75).sort((a, b) => wert(b) - wert(a)), [bester, schlechtester] = [l[0], l.at(-1)];
  return l.length > 1 && wert(bester) > wert(schlechtester) ? { bester, schlechtester } : {};
}

// Zum Testen: öffnet alle Räume, die noch gesperrt sind, ohne etwas zu bezahlen
export function allesFreischalten(s) {
  while (s.zimmer.length < ZIMMER.length) s.zimmer.push(neuesZimmer(ZIMMER[s.zimmer.length].start));
  s.spiele = ZIMMER.filter((z) => z.art === 'spiel').map((z) => z.id); // die gewählten stehen vorne, der Rest wie üblich dahinter
}

// ---- Preise ----
const grundwert = (i) => ZIMMER[i].wert ?? (ZIMMER[i].sitze * ZIMMER[i].einsatz * (istSpiel(i) ? START.hausvorteil : 1)) / ZIMMER[i].dauer; // Einnahmen pro Sekunde des ersten Automaten oder Tisches
const runden2 = (n) => { if (n < 100) return Math.round(n); const p = 10 ** (Math.floor(Math.log10(n)) - 2); return Math.round(n / p) * p; };
const gekauft = (i, einheiten) => einheiten * ZIMMER[i].gewicht - (i === 0 ? START.einheiten : 1); // gezählt in Geräten des üblichen Spiels
const einheitPreis = (i, einheiten) => grundwert(i) * AUSBAU.einheit.preis * AUSBAU.einheit.wachstum ** gekauft(i, einheiten) * ZIMMER[i].gewicht ** 2;

export function preis(s, i, id, stufe = s.zimmer[i].stufen[id]) {
  const z = s.zimmer[i];
  if (id === 'einheit') return runden2(einheitPreis(i, z.einheiten));
  if (id === 'vergroessern') return runden2(einheitPreis(i, plaetze(s, i)) * AUSBAU.vergroessern.anteil);
  return runden2(grundwert(i) * AUSBAU[id].preis * AUSBAU[id].wachstum ** stufe);
}
// 'max' = fertig ausgebaut, 'platz' = erst vergrössern, null = kaufbar
export function sperre(s, i, id) {
  const z = s.zimmer[i], letzte = z.groesse >= ZIMMER[i].plaetze.length - 1;
  if (id === 'einheit') return z.einheiten < plaetze(s, i) ? null : letzte ? 'max' : 'platz';
  if (id === 'vergroessern') return letzte ? 'max' : null;
  return !(id in ZIMMER[i].stufen) || z.stufen[id] >= AUSBAU[id].max ? 'max' : null;
}

// Wie viele Stufen für "menge" (1, 10 oder Infinity) drin sind und was sie zusammen kosten.
// Bei 1 und 10 wird der volle Preis genannt, bei Infinity so viel, wie die Kasse hergibt (mindestens eine Stufe).
export function angebot(s, i, id, menge = 1) {
  if (sperre(s, i, id)) return null;
  if (!STUFEN.includes(id)) return { anzahl: 1, preis: preis(s, i, id) };
  const ab = s.zimmer[i].stufen[id], hoechstens = Math.min(menge, AUSBAU[id].max - ab);
  let summe = preis(s, i, id, ab), anzahl = 1;
  while (anzahl < hoechstens) {
    const p = preis(s, i, id, ab + anzahl);
    if (menge === Infinity && summe + p > s.kasse) break;
    summe += p;
    anzahl++;
  }
  return { anzahl, preis: summe };
}

function ausgeben(s, betrag) {
  s.kasse -= betrag;
}

export function kaufen(s, i, id, menge = 1) {
  const a = angebot(s, i, id, menge);
  if (!a || s.kasse < a.preis) return false;
  ausgeben(s, a.preis);
  if (id === 'einheit') s.zimmer[i].einheiten += 1;
  else if (id === 'vergroessern') s.zimmer[i].groesse += 1;
  else s.zimmer[i].stufen[id] += a.anzahl;
  return true;
}

// So viel mehr Geld bringt eine Änderung voraussichtlich je Sekunde (die Anzeige rechnet auf Minuten um), im ganzen Haus gerechnet.
function unterschied(s, aendern) {
  const neu = { ...s, aktionen: { ...s.aktionen }, zimmer: s.zimmer.map((z) => ({ ...z, stufen: { ...z.stufen } })) };
  aendern(neu);
  return erwarteteEinnahmen(neu) - erwarteteEinnahmen(s);
}
export const bringtAusbau = (s, i, id, anzahl) => unterschied(s, (n) => {
  if (id === 'einheit') n.zimmer[i].einheiten += anzahl; else if (id !== 'vergroessern') n.zimmer[i].stufen[id] += anzahl;
});
// ---- Aktionen aus dem Büro ----
const aktion = (id) => AKTIONEN.find((a) => a.id === id);
export const aktionPreis = (s, id) => Math.max(aktion(id).mindestens, runden2(erwarteteEinnahmen({ ...s, aktionen: keineAktionen(), boni: OHNE_BONI }) * aktion(id).preis));
export function aktionStarten(s, id) {
  const preisJetzt = aktionPreis(s, id);
  if (s.aktionen[id] > 0 || s.kasse < preisJetzt) return false;
  ausgeben(s, preisJetzt);
  s.aktionen[id] = aktion(id).dauer;
  return true;
}
export const bringtAktion = (s, id) => unterschied(s, (n) => { n.aktionen[id] = 1; }) * aktion(id).dauer; // über die ganze Dauer
// ---- Boni aus den Erfolgen: einsetzen, wann man will. Läuft derselbe schon, wird er länger, verschiedene wirken zusammen. ----
const bonusVon = (id) => BONI.find((b) => b.id === id), mitRest = (s, id, rest) => ({ ...s, boni: { ...s.boni, [id]: { ...s.boni[id], rest } } });
export function bonusEinsetzen(s, id) {
  if (!(s.boni[id]?.da > 0)) return false;
  s.boni[id].da -= 1;
  s.boni[id].rest += bonusVon(id).dauer;
  return true;
}
export const boniVorrat = (s) => Object.values(s.boni).reduce((n, b) => n + b.da, 0);
export const bringtBonus = (s, id) => (erwarteteEinnahmen(mitRest(s, id, 1)) - erwarteteEinnahmen(mitRest(s, id, 0))) * bonusVon(id).dauer; // über die ganze Dauer
export const bringtVorteil = (s, i, h) => unterschied(s, (n) => { n.zimmer[i].hausvorteil = h; });
export const bringtZimmer = (s) => (ZIMMER[s.zimmer.length] ? unterschied(s, (n) => n.zimmer.push(neuesZimmer(ZIMMER[s.zimmer.length].start))) : 0);

// ---- Neuer Raum: Welches Spiel hineinkommt, wählt man, solange es mehr als eines gibt ----
export const freieSpiele = (s) => ZIMMER.filter((z, i) => z.art === 'spiel' && i >= s.zimmer.length).map((z) => z.id); // in keinem offenen Raum
// Steht schon fest, was als Nächstes kommt? Das zweite Spiel wählt man in der Einführung, das letzte ergibt sich. null = noch zu wählen oder alles offen
export function naechstesSpiel(s) {
  const z = ZIMMER[s.zimmer.length];
  return z && (z.art !== 'spiel' || s.spiele.includes(z.id) || freieSpiele(s).length === 1) ? z.id : null;
}
// Ohne spiel kommt, was in ZIMMER als Nächstes steht
export function zimmerKaufen(s, spiel = ZIMMER[s.zimmer.length]?.id) {
  const n = s.zimmer.length, fest = naechstesSpiel(s);
  if (!ZIMMER[n] || s.kasse < ZIMMER[n].preis || !(fest ? [fest] : freieSpiele(s)).includes(spiel)) return false;
  ausgeben(s, ZIMMER[n].preis);
  if (ZIMMER[n].art === 'spiel') s.spiele = [...new Set([...s.spiele, spiel])];
  if (ZIMMER[n].id !== spiel) spieleOrdnen(s.spiele);
  s.zimmer.push(neuesZimmer(ZIMMER[n].start));
  s.aktuell = n;
  return true;
}

export function setzeHausvorteil(s, i, wert) {
  s.zimmer[i].hausvorteil = Math.min(maxHausvorteil(s), Math.max(HAUSVORTEIL.min, Math.round(wert * 100) / 100));
}

// ---- Rivale ----
export const rivaleAktiv = (s) => s.raten >= RATEN.length && s.zimmer.length > START_ZIMMER && !s.rivale.besiegt; // erst mit einem zweiten Spielraum, egal mit welchem Spiel
export const rivaleMitAktion = (s) => s.rivale.zeit % RIVALE.aktionAlle >= RIVALE.aktionAlle - RIVALE.aktionDauer;
export const staerkeRivale = (s) => RIVALE.staerke * (rivaleMitAktion(s) ? RIVALE.aktionFaktor : 1);
export function staerke(s) {
  const spielzimmer = s.zimmer.filter((_, i) => istSpiel(i)), vorteil = spielzimmer.reduce((summe, z) => summe + z.hausvorteil, 0) / spielzimmer.length;
  let bonus = 1;
  s.zimmer.forEach((z, i) => {
    bonus += STAERKE.werbung * z.stufen.werbung + STAERKE.getraenke * z.stufen.getraenke + STAERKE.einheit * gekauft(i, z.einheiten) + STAERKE.einsatz * z.stufen.einsatz;
  });
  return 100 * bonus * Math.exp((START.hausvorteil - vorteil) / STAERKE.vorteilWirkung)
    * (1 + STAERKE.stimmung * s.stimmung) * (s.freispiele > 0 ? FREISPIELE.faktor : 1);
}
export const kundenbewegung = (s) => Math.max(-RIVALE.maxVerlust,
  Math.min(RIVALE.maxGewinn, (staerke(s) / staerkeRivale(s) - 1) * RIVALE.tempo));
export const freispielePreis = (s) => Math.max(FREISPIELE.mindestpreis, runden2(erwarteteEinnahmen(s) * FREISPIELE.sekundenEinkommen));

// ---- Ziel ----
export function naechstesZiel(s) {
  const r = RATEN[s.raten], z = ZIMMER[s.zimmer.length];
  if (r && !(z?.preis < r.betrag)) {
    return { art: 'rate', nummer: s.raten + 1, von: RATEN.length, betrag: r.betrag, belohnung: r.belohnung, fortschritt: Math.min(1, s.kasse / r.betrag) };
  }
  if (rivaleAktiv(s)) return { art: 'rivale', fortschritt: s.rivale.anteil / 100 };
  if (z) return { art: 'zimmer', zimmer: z, nummer: s.zimmer.length + 1, betrag: z.preis, fortschritt: Math.min(1, s.kasse / z.preis) };
  // Endlos: nächste Tausendermarke der gesamten Einnahmen
  const v = Math.max(1e9, s.statistik.verdient), stufe = Math.floor(Math.log10(v) / 3 + 1e-9);
  return { art: 'endlos', betrag: 10 ** (3 * (stufe + 1)), fortschritt: Math.log10(v) / 3 - stufe };
}

// Was zu tun ist, das Dringendste zuerst (Fenster „Aufgaben“, die Texte dazu stehen in anzeige.js). bereit: Es geht jetzt gleich, das Geld reicht. gesperrt: erst, wenn die Aufgabe darüber erledigt ist, das gilt für jeden Geldeintreiber nach dem ersten.
export function aufgaben(s) {
  const raum = ZIMMER[s.zimmer.length], ziel = naechstesZiel(s), anteil = (betrag) => Math.min(1, s.kasse / betrag);
  const liste = [
    ...RATEN.slice(s.raten).map(({ betrag, belohnung }, n) => ({ art: 'schulden', nummer: s.raten + 1 + n, zimmer: EINGANG, betrag, belohnung, gesperrt: n > 0, fortschritt: n ? undefined : anteil(betrag), bereit: !n && s.kasse >= betrag })),
    ...(raum ? [{ art: 'raum', zimmer: s.zimmer.length, betrag: raum.preis, fortschritt: anteil(raum.preis), bereit: s.kasse >= raum.preis }] : []),
    ...(ziel.art === 'rivale' ? [{ art: 'rivale', zimmer: EINGANG, fortschritt: ziel.fortschritt, bereit: false }] : []),
    ...s.zimmer.map((z, i) => ({ art: 'dreck', zimmer: i, stufe: dreckstufe(s, i), bereit: true })).filter(({ zimmer, stufe }) => stufe && !s.zimmer[zimmer].putzkraft),
    ...(ziel.art === 'endlos' ? [{ art: 'endlos', betrag: ziel.betrag, fortschritt: ziel.fortschritt, bereit: false }] : []),
  ];
  const rang = (a) => (a.art === 'schulden' ? 0 : a.art === 'dreck' ? 2 - a.stufe / 10 : a.bereit ? 1 : 3);
  return liste.map((a, i) => [a, i]).sort(([a, i], [b, k]) => rang(a) - rang(b) || i - k).map(([a]) => a);
}

export function rateZahlen(s) {
  const r = RATEN[s.raten];
  if (!r || s.kasse < r.betrag) return false;
  ausgeben(s, r.betrag);
  s.raten += 1;
  return true;
}

export function freispieleStarten(s) {
  if (!rivaleAktiv(s) || s.freispiele > 0 || s.kasse < freispielePreis(s)) return false;
  ausgeben(s, freispielePreis(s));
  s.freispiele = FREISPIELE.dauer;
  return true;
}

// Nur zum Testen. Zählt nicht als Einnahme. Ohne Betrag: Kasse mal 1000. Grenze, damit Zahlen speicherbar bleiben.
export function geldCheaten(s, betrag) {
  const plus = Math.max(0, Math.min(betrag ?? Math.max(1, s.kasse) * 999, 1e250 - s.kasse));
  s.kasse += plus;
  s.statistik.cheats += plus;
}

function buchen(quote, betrag, faktor, hausvorteil) {
  const gewinn = betrag * faktor;
  quote.runden += 1;
  quote.eingesetzt += betrag;
  quote.ausgezahlt += gewinn;
  quote.gezaehlt += 1;
  quote.soll += 1 - hausvorteil;
  quote.ist += faktor;
  if (faktor > 1) quote.treffer += 1;
  quote.hoechster = Math.max(quote.hoechster, gewinn);
  return gewinn;
}

// ---- Selbst spielen: erst einsetzen, dann mit dem Ergebnis abrechnen ----
// Der Hausvorteil landet wieder in der eigenen Kasse, im Schnitt kostet Selbstspielen also nichts.
export const eigenerEinsatz = (s, prozent) => {
  const roh = Math.max(0, s.kasse) * Math.min(EIGENER_EINSATZ.max, Math.max(1, prozent)) / 100;
  return roh < 100 ? Math.floor(roh * 10) / 10 : Math.min(s.kasse, runden2(roh));
};
export function einsetzen(s, i, prozent) {
  const betrag = eigenerEinsatz(s, prozent);
  if (!selbstMoeglich(i) || s.offen.betrag || !(betrag > 0)) return null;
  s.kasse -= betrag;
  s.offen = { betrag, zimmer: i, vorteil: s.zimmer[i].hausvorteil };
  return { ...s.offen };
}
export function abrechnen(s, faktor) {
  const { betrag, vorteil } = s.offen;
  if (!betrag) return 0;
  const gewinn = buchen(s.statistik.selbst, betrag, faktor, vorteil);
  s.kasse += gewinn + betrag * vorteil;
  s.offen = { betrag: 0, zimmer: 0, vorteil: 0 };
  s.stimmung = Math.min(1, s.stimmung + STIMMUNG.proRunde);
  return gewinn;
}
// Nach dem Schließen mitten in einer Runde: Einsatz zurück, damit nichts verloren geht.
export function offeneRundeErstatten(s) {
  s.kasse += s.offen.betrag;
  s.offen = { betrag: 0, zimmer: 0, vorteil: 0 };
}

// ---- Besuche: Jeder Gast ist eine Person. Sie kommt durch den Eingang, geht von Zimmer zu Zimmer und durch den Eingang wieder hinaus. ----
// Wann in einem Zimmer jemand kommt, bestimmt weiterhin nur das Zimmer. Hier wird bloss entschieden, wer es ist, am Geld ändert das nichts.
const neuePerson = (s, vip) => ({ id: s.leute.naechste++, vip, seit: s.zeit, ab: s.zeit, besuche: 0, letztes: -1, bilanz: 0 });
// Möglichst jemand, der gerade nicht aus demselben Zimmer kommt. Vorne stehen die, die am längsten unterwegs sind.
function personHolen(s, i, vip) { // vip undefined = egal
  const { unterwegs } = s.leute, frei = unterwegs.filter((p) => (vip === undefined || p.vip === vip) && s.zeit - p.ab >= GAESTE.weg), p = frei.find((x) => x.letztes !== i) ?? frei[0];
  if (!p) return neuePerson(s, vip ?? false); // war schon da, bevor man hingeschaut hat
  unterwegs.splice(unterwegs.indexOf(p), 1);
  return p;
}
function personWeiter(s, i, { person, bilanz }) {
  if (!person || person.dia) return;
  s.leute.unterwegs.push(Object.assign(person, { ab: s.zeit, letztes: i, besuche: person.besuche + (i === EINGANG ? 0 : 1), bilanz: person.bilanz + bilanz }));
}
// Es bleiben nur so viele unterwegs, dass die Zimmer jemanden finden. Wer am meisten gesehen hat, geht zuerst.
function heimgehen(s, ereignisse) {
  const { unterwegs } = s.leute, genug = 2 + GAESTE.reserve * s.zimmer.reduce((n, _, i) => n + (i === EINGANG ? 0 : gaesteProSekunde(s, i)), 0);
  while (unterwegs.length > genug) {
    const person = unterwegs.reduce((a, b) => (b.besuche > (a?.besuche ?? 0) ? b : a), null);
    if (!person) return;
    unterwegs.splice(unterwegs.indexOf(person), 1);
    ereignisse.push({ art: 'raus', person });
  }
}

// ---- Diamant-VIP: Er kommt nach Plan. Erst fährt seine Limousine vor, dann geht er hinein und spielt dort, wo die Einsätze am höchsten sind. ----
// Ist er wieder weg, schreibt etwas später die Zeitung über ihn (zeitung.js), und eine Weile kommen mehr Gäste.
export const diaDa = (s) => s.zimmer.flatMap((z) => z.gaeste).find((g) => g.dia) ?? null;
export const diaImHaus = (s) => s.dia.zeit > 0 || s.dia.raus > 0 || !!diaDa(s);
// Wo er gerade ist: { was: 'kommt', 'spielt' oder 'geht', zimmer, gast (nur solange er spielt) }, null = nicht da
export function diaOrt(s) {
  if (s.dia.zeit > 0) return { was: 'kommt', zimmer: EINGANG, gast: null };
  const zimmer = s.zimmer.findIndex((z) => z.gaeste.some((g) => g.dia));
  if (zimmer >= 0) return { was: 'spielt', zimmer, gast: diaDa(s) };
  return s.dia.raus > 0 ? { was: 'geht', zimmer: EINGANG, gast: null } : null;
}
export const diaFolgen = (s, ja) => (s.dia.folgt = ja && !!diaOrt(s)); // nur solange er da ist
export function diaRufen(s) {
  if (diaImHaus(s)) return false; // immer nur einer
  s.dia.zeit = 1e-6;
  s.dia.kommt = 0;
  return true;
}
// Dort spielt er: wo ein Gast bei einem Besuch am meisten setzt. Ein höherer Einsatz je Runde (mal) heisst auch weniger Runden, das hebt sich auf.
export const diaZimmer = (s) => s.zimmer.reduce((best, _, i) => (istSpiel(i) && einsatz(s, i) / ZIMMER[i].mal > einsatz(s, best) / ZIMMER[best].mal ? i : best), 0);
function diaSchritt(s, dt, ereignisse) {
  const { dia } = s;
  dia.bonus = Math.max(0, dia.bonus - dt);
  if (dia.artikel > 0 && !(dia.artikel -= Math.min(dt, dia.artikel))) {
    dia.bonus = DIA.bonus.dauer;
    ereignisse.push({ art: 'dia', was: 'artikel' });
  }
  if (dia.kommt > 0 && !diaImHaus(s) && !(dia.kommt -= Math.min(dt, dia.kommt)) && diaRufen(s)) ereignisse.push({ art: 'dia', was: 'unterwegs' });
  if (dia.raus > 0 && (dia.raus += dt) >= DIA.hinaus) {
    Object.assign(dia, { raus: 0, folgt: false, artikel: DIA.artikel, kommt: DIA.alle });
    ereignisse.push({ art: 'dia', was: 'weg' });
  }
  const vorher = s.dia.zeit, spielt = DIA.anfahrt + DIA.hinein;
  if (!vorher) return;
  s.dia.zeit += dt;
  if (vorher < DIA.anfahrt && s.dia.zeit >= DIA.anfahrt) ereignisse.push({ art: 'dia', was: 'ankunft' });
  if (s.dia.zeit < spielt) return;
  const zimmer = diaZimmer(s), z = s.zimmer[zimmer];
  s.dia.zeit = 0;
  z.gaeste.unshift({ id: z.naechsterGast++, platz: -1, uhr: 0, bilanz: 0, vip: true, dia: true, gebracht: 0, seit: s.zeit, person: { id: 0, vip: true, dia: true } }); // vorne in der Schlange
  s.statistik.dias += 1;
  s.statistik.besucher += 1;
  ereignisse.push({ art: 'dia', was: 'spielt', zimmer });
}

// ---- Pferderennen: ein Rennen für alle Gäste im Zimmer ----
// stand läuft von 0 bis 1 über Pause und Rennen. In der Pause (folge ist null) stehen die Quoten an der Tafel. Beim Start wird ausgelost, jeder, der schon da ist, wettet, und der Hausvorteil gilt fest. Bei 1 sind alle im Ziel.
// letztes: das vorige Rennen { nr, form, folge, saat, vorteil, einnahme: was es dem Haus brachte }. Danach laufen die Tiere aus, und wer selbst gesetzt hat, findet dort sein Ergebnis. saat: damit jedes Rennen anders verläuft (js/rennen.js)
const neuesRennen = (rng, letztes = null, stand = 0) => ({ nr: letztes ? letztes.nr + 1 : 0, stand, form: formZiehen(rng), folge: null, saat: 0, vorteil: 0, letztes });
function rennenSchritt(s, i, dt, rng, ereignisse) { // zurück: das Rennen, das gerade zu Ende ging, sonst null
  const z = s.zimmer[i], r = (z.rennen ??= neuesRennen(rng));
  r.stand += dt / rundenDauer(s, i);
  if (!r.folge && r.stand >= RENNEN.pause) {
    Object.assign(r, { folge: zieleinlauf(r.form, rng), saat: rng(), vorteil: z.hausvorteil });
    for (const g of z.gaeste) if (g.platz >= 0) g.tipp = tippen(r.form, rng);
    ereignisse.push({ art: 'rennen', was: 'start', zimmer: i, folge: r.folge });
  }
  if (r.stand < 1) return null;
  const { nr, form, folge, saat, vorteil } = r, fertig = { nr, form, folge, saat, vorteil, einnahme: 0 };
  z.rennen = neuesRennen(rng, fertig, Math.min(r.stand - 1, RENNEN.pause / 2));
  if (s.offen.betrag && s.offen.zimmer === i && s.offen.rennen === nr) s.offen.ergebnis = rennErgebnis(s.offen.tipp, fertig, s.offen.vorteil); // wartet, bis es abgerechnet wird
  ereignisse.push({ art: 'rennen', was: 'ziel', zimmer: i, folge });
  return fertig;
}
// Wer selbst mitspielt, gibt den Start frei: Das beendet nur die Pause. false = es läuft schon eines
export function rennenStarten(s, i) {
  const r = s.zimmer[i]?.rennen;
  if (!r || r.folge) return false;
  r.stand = Math.max(r.stand, RENNEN.pause);
  return true;
}

// Nach einsetzen(): Der eigene Einsatz gilt dem nächsten Rennen, und das beginnt jetzt. Das Ergebnis steht nachher in offen.ergebnis.
export function mitwetten(s, i, tipp) {
  if (!rennenStarten(s, i)) return false;
  Object.assign(s.offen, { tipp, rennen: s.zimmer[i].rennen.nr });
  return true;
}

// ---- Zeit ----
// Ein Teil jedes Einsatzes (Hausvorteil) geht in die Kasse, der Rest in den Gewinntopf, aus dem Gewinne bezahlt werden.
function zimmerSchritt(s, i, dt, rng, ereignisse) {
  const z = s.zimmer[i], spiel = SPIELE[ZIMMER[i].spiel], { art, angebot } = ZIMMER[i];
  if (rng() < gaesteProSekunde(s, i) * dt) {
    if (z.gaeste.filter((g) => g.platz < 0).length < GAESTE.maxWartend) {
      const vip = (art === 'spiel' || i === EINGANG) && rng() < vipAnteil(s); // am Eingang nur fürs Bild, dort setzt niemand etwas
      if (vip && art === 'spiel') s.statistik.vips += 1;
      z.gaeste.push({ id: z.naechsterGast++, platz: -1, uhr: 0, bilanz: 0, vip, person: i === EINGANG ? neuePerson(s, vip) : personHolen(s, i, art === 'spiel' ? vip : undefined) });
      s.statistik.besucher += 1;
    } else s.statistik.gegangen.voll += 1;
  }
  const rennen = ZIMMER[i].spiel === 'rennen', ziel = rennen ? rennenSchritt(s, i, dt, rng, ereignisse) : null;
  const belegt = new Set(z.gaeste.map((g) => g.platz)), frei = [];
  for (let p = 0; p < sitze(s, i); p++) if (!belegt.has(p)) frei.push(p);

  const dauer = rundenDauer(s, i), grundbetrag = einsatz(s, i), ende = 1 / rundenJeGast(s, i), tip = ZIMMER[i].trinkgeld ? grundbetrag * trinkgeld(s) : 0;
  z.gaeste = z.gaeste.filter((g) => {
    g.uhr += dt;
    if (g.platz < 0) {
      if (frei.length) {
        g.platz = frei.splice(Math.floor(rng() * frei.length), 1)[0];
        g.uhr = 0;
      } else if (g.uhr > GAESTE.geduld && !g.dia) {
        s.statistik.gegangen.voll += 1;
        if (i !== EINGANG) personWeiter(s, i, g); // draussen dreht er einfach um
        return false;
      }
      return true;
    }
    if (rennen ? !ziel || g.tipp === undefined : g.uhr < dauer) return true; // beim Rennen werden alle zusammen abgerechnet, wer später kam, wartet auf das nächste
    g.uhr -= rennen ? g.uhr : dauer;
    const betrag = grundbetrag * (g.vip ? vipFaktor(s) : 1) * (g.dia ? DIA.mal : 1), vorteil = ziel ? ziel.vorteil : z.hausvorteil;
    let ergebnis, gewinn = 0, einnahme = 0;
    if (art === 'spiel') {
      ergebnis = ziel ? rennErgebnis(g.tipp, ziel, vorteil) : spiel.ziehen(vorteil, rng);
      gewinn = buchen(s.statistik.gaeste, betrag, ergebnis.faktor, vorteil);
      einnahme = betrag * vorteil;
      delete g.tipp;
    } else if (art === 'verkauf') {
      ergebnis = { kurz: angebot[Math.floor(rng() * angebot.length)] };
      einnahme = betrag + tip;
      s.statistik[i === PARK ? 'autos' : 'getraenke'] += 1;
      s.statistik.trinkgeld += tip;
    } else ergebnis = { kurz: 'fertig' };
    g.bilanz += gewinn - betrag - tip;
    s.kasse += einnahme;
    s.statistik.verdient += einnahme;
    if (ziel) ziel.einnahme += einnahme; else z.einnahmen[z.einnahmen.length - 1] += einnahme;
    if (g.dia) g.gebracht += einnahme;
    ereignisse.push({ art: 'runde', zimmer: i, gast: g, ergebnis, gewinn, einsatz: betrag, einnahme });
    if (rng() >= ende) return true;
    s.statistik.gegangen.genug += 1;
    personWeiter(s, i, g);
    if (g.dia) {
      s.dia.raus = 1e-6;
      ereignisse.push({ art: 'dia', was: 'geht', zimmer: i, betrag: g.gebracht });
    }
    return false;
  });
}

// ---- Erfolge: Karten mit fünf Stufen (erfolge.js) ----
const werte = (s) => ({ gaeste: gaesteImHaus(s), tag: spieltag(s) });
// Neu erreichte Stufen als [{ id, name, stufe }], je Karte die höchste. Sie werden eingetragen, jede kommt darum nur einmal zurück, und keine geht wieder verloren.
export function erfolgePruefen(s) {
  const w = werte(s), neu = [];
  for (const { id, name, stufen, wert } of ERFOLGE) {
    const jetzt = wert(s, w), stufe = stufen.findLastIndex((ziel) => jetzt >= ziel) + 1;
    if (stufe <= s.erfolge[id].erreicht) continue;
    s.erfolge[id].erreicht = stufe;
    neu.push({ id, name, stufe });
  }
  return neu;
}
const belohnung = (e, stufe) => BONI.find((b) => b.art === e.bonus && b.stufe === stufe) ?? { art: e.bonus, stufe, mehr: BONUS.dauerhaft, dauer: 0 }; // dauer 0 = für immer
// Holt die Belohnung der nächsten erreichten Stufe. Zurück kommt, was man bekommen hat, null = nichts da
export function belohnungHolen(s, id) {
  const e = ERFOLGE.find((x) => x.id === id), lage = e && s.erfolge[id];
  if (!lage || lage.geholt >= lage.erreicht) return null;
  const b = belohnung(e, (lage.geholt += 1));
  if (b.dauer) s.boni[b.id].da += 1; // die letzte wirkt gleich und braucht keinen Platz im Vorrat
  return b;
}
export const belohnungen = (s) => ERFOLGE.reduce((n, { id }) => n + s.erfolge[id].erreicht - s.erfolge[id].geholt, 0); // so viele warten
// Wie es auf einer Karte steht. stufe: um diese geht es gerade, bereit: Ihre Belohnung wartet, sonst zeigt fortschritt, wie weit es noch ist. fertig: Alle fünf sind geholt.
export function erfolgLage(s, e) {
  const { erreicht, geholt } = s.erfolge[e.id], alle = e.stufen.length, fertig = geholt >= alle, bereit = geholt < erreicht, stufe = Math.min(alle, geholt + 1), ziel = e.stufen[stufe - 1], wert = e.wert(s, werte(s));
  return { geholt, stufe, ziel, wert, bereit, fertig, fortschritt: fertig || bereit ? 1 : Math.min(1, wert / ziel), bonus: belohnung(e, stufe) };
}
// Zum Testen: Jede Karte steigt eine Stufe
export function erfolgeCheaten(s) { for (const e of ERFOLGE) s.erfolge[e.id].erreicht = Math.min(e.stufen.length, s.erfolge[e.id].erreicht + 1); }

export function schritt(s, dt, rng = Math.random) {
  const ereignisse = [], vorher = Math.floor(s.zeit);
  s.zeit += dt;
  s.zimmer.forEach((z, i) => {
    if (Math.floor(s.zeit) === vorher && z.einnahmen.length) return;
    z.einnahmen.push((z.rennen?.letztes?.einnahme ?? 0) / rundenDauer(s, i)); // ein Rennen zahlt alles auf einmal, darum verteilt auf die Zeit bis zum nächsten. Sonst spränge die Anzeige.
    if (z.einnahmen.length > FENSTER) z.einnahmen.shift();
  });
  s.stimmung = Math.max(0, s.stimmung - dt / STIMMUNG.abbauSekunden);
  s.freispiele = Math.max(0, s.freispiele - dt);
  for (const id in s.aktionen) s.aktionen[id] = Math.max(0, s.aktionen[id] - dt);
  for (const { id } of BONI) if (s.boni[id].rest) s.boni[id].rest = Math.max(0, s.boni[id].rest - dt);
  putzen(s, dt, ereignisse);
  diaSchritt(s, dt, ereignisse);
  for (let i = 0; i < s.zimmer.length; i++) zimmerSchritt(s, i, dt, rng, ereignisse);
  heimgehen(s, ereignisse);

  if (rivaleAktiv(s)) {
    s.rivale.zeit += dt;
    s.rivale.anteil = Math.max(0, Math.min(100, s.rivale.anteil + kundenbewegung(s) * dt));
    if (s.rivale.anteil >= 100) {
      s.rivale.besiegt = true;
      s.statistik.siegZeit = s.zeit;
      ereignisse.push({ art: 'sieg' });
    }
  }
  return ereignisse;
}

export function offlineGutschreiben(s, sekunden) {
  if (!(sekunden >= OFFLINE.abSekunden)) return 0;
  const betrag = Math.floor(Math.max(0, erwarteteEinnahmen({ ...s, stimmung: 0, aktionen: keineAktionen(), boni: OHNE_BONI }) - loehne(s)) * Math.min(sekunden, OFFLINE.maxSekunden) * OFFLINE.anteil);
  s.kasse += betrag;
  s.statistik.verdient += betrag;
  s.statistik.offline += betrag;
  return betrag;
}
