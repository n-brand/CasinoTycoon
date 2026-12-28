// Spielstand in localStorage. Ein unlesbarer oder fremder Stand führt zu einem neuen Spiel, nie zu einem Absturz.
import { neuerSpielstand, neuesZimmer, VERSION, STUFEN, setzeHausvorteil, offeneRundeErstatten } from './spiel.js';
import { ZIMMER, START_ZIMMER, AUSBAU, RATEN, DRECK, DIA, spieleOrdnen } from './balance.js';
import { ERFOLGE } from './erfolge.js';

const SCHLUESSEL = 'casinotycoon3d-spielstand'; // Name aus der Zeit mit zwei Versionen, bleibt wegen vorhandener Spielstände
const SCHLUESSEL_2D = 'casinotycoon-spielstand'; // alte 2D-Version, wird nur gelesen

// Übernimmt nur bekannte Felder mit passendem Typ, fehlende bekommen den Startwert.
function abgleichen(vorlage, wert) {
  if (Array.isArray(vorlage)) return vorlage; // Listen werden einzeln behandelt
  if (vorlage && typeof vorlage === 'object') {
    const quelle = wert && typeof wert === 'object' ? wert : {};
    return Object.fromEntries(Object.keys(vorlage).map((k) => [k, abgleichen(vorlage[k], quelle[k])]));
  }
  if (vorlage === null) return Number.isFinite(wert) ? wert : null;
  if (typeof vorlage === 'number') return Number.isFinite(wert) && wert >= 0 ? wert : vorlage;
  return typeof wert === typeof vorlage ? wert : vorlage;
}
const ganz = (n, max) => Math.min(max, Math.floor(n));

// Reihenfolge der Zimmer in alten Ständen, die noch keine id gespeichert haben
const FRUEHER = { 2: ['automaten', 'blackjack', 'roulette', 'crash', 'poker'], 3: ['automaten', 'blackjack', 'bar', 'roulette', 'toiletten', 'crash', 'poker'] };
// Ordnet Zimmer nach id. Kommt später ein Zimmer dazwischen neu dazu, bekommt es geschenkt, wer schon weiter war.
// Welches Spiel wo steht, sagt spiele. Im Zweifel gilt, was offen ist. Stände von früher haben keine Wahl gespeichert, dort steht alles in der üblichen Reihenfolge.
function zimmerOrdnen(alt) {
  const gewaehlt = spieleOrdnen(Array.isArray(alt.spiele) ? alt.spiele : []);
  const liste = (Array.isArray(alt.zimmer) ? alt.zimmer : []).map((z, n) => ({ ...z, id: z?.id ?? FRUEHER[alt.version]?.[n] ?? ZIMMER[n]?.id }));
  if (Array.isArray(alt.spiele)) spieleOrdnen([...liste.map((z) => z.id), ...gewaehlt]);
  const bis = Math.max(START_ZIMMER - 1, ZIMMER.findLastIndex((z) => liste.some((x) => x.id === z.id))), offen = ZIMMER.slice(0, bis + 1);
  return { zimmer: offen.map((z) => liste.find((x) => x.id === z.id) ?? {}), aktuell: Math.max(0, ZIMMER.findIndex((z) => z.id === liste[alt.aktuell]?.id)), spiele: [...offen.filter((z) => z.art === 'spiel').map((z) => z.id), ...gewaehlt] };
}

// Stand aus der Zeit mit nur einem Zimmer. Automaten sind seither viel wertvoller, darum höchstens 6.
function vonVersion1(alt) {
  const st = alt.stufen ?? {}, n = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
  return {
    ...alt,
    version: 2,
    rivale: alt.rivale?.besiegt === true ? alt.rivale : undefined,
    zimmer: [{
      einheiten: Math.min(6, 3 + n(st.automaten)), hausvorteil: alt.hausvorteil,
      stufen: { einsatz: Math.round(n(st.einsatz) * 3.5), werbung: n(st.werbung), getraenke: n(st.getraenke), personal: n(st.personal) },
    }],
  };
}

// Bis Ende 2026 waren Erfolge einzelne Meilensteine ohne Stufen, gespeichert als { million: Spieltag, ... }, 0 = nicht erreicht. Was sich nicht mehr ablesen lässt, kommt von dort: Wer einmal so viel Geld oder so viele Gäste hatte, behält es.
// Was ein Raum kostete, lag beim Kauf auch auf dem Konto. Alles andere holt erfolgePruefen beim Start nach.
function erfolgeUebernehmen(stand, frueher) {
  if (!Number.isFinite(frueher?.million)) return;
  const konto = Math.max(frueher.milliarde > 0 ? 1e9 : frueher.million > 0 ? 1e6 : 0, ZIMMER[stand.zimmer.length - 1].preis);
  for (const [id, wert] of [['konto', konto], ['gaeste', frueher.gaeste > 0 ? 25 : 0]]) stand.erfolge[id].erreicht = ERFOLGE.find((e) => e.id === id).stufen.filter((ziel) => wert >= ziel).length;
}

export function lesen(text) {
  try {
    const roh = JSON.parse(text);
    let alt = roh?.stand;
    if (alt?.version === 1) alt = vonVersion1(alt);
    if (![2, 3, VERSION].includes(alt?.version)) return null;
    alt = { ...alt, ...zimmerOrdnen(alt), version: VERSION };
    const stand = abgleichen(neuerSpielstand(alt.spiele), alt); // die Spiele kommen von hier, ohne Doppeltes
    stand.zimmer = alt.zimmer.map((quelle, i) => {
      const z = abgleichen(neuesZimmer(ZIMMER[i].start), quelle), { plaetze } = ZIMMER[i];
      for (const id of STUFEN) z.stufen[id] = id in ZIMMER[i].stufen ? ganz(z.stufen[id], AUSBAU[id].max) : 0;
      z.einheiten = Math.max(1, ganz(z.einheiten, plaetze.at(-1)));
      z.groesse = Math.max(ganz(z.groesse, plaetze.length - 1), plaetze.findIndex((p) => p >= z.einheiten));
      z.dreck = Math.min(DRECK.hoechstens, z.dreck);
      return z;
    });
    const { dia } = stand;
    dia.folgt = false; // nach dem Laden schaut man erst einmal nur dieses Zimmer an
    if (!dia.zeit && !dia.raus && !dia.kommt) dia.kommt = DIA.alle; // der Diamant-VIP spielte gerade, der nächste kommt nach Plan
    stand.raten = ganz(stand.raten, RATEN.length);
    stand.aktuell = ganz(stand.aktuell, stand.zimmer.length - 1);
    stand.zimmer.forEach((z, i) => setzeHausvorteil(stand, i, z.hausvorteil));
    for (const { id, stufen } of ERFOLGE) { const e = stand.erfolge[id]; e.erreicht = ganz(e.erreicht, stufen.length); e.geholt = ganz(e.geholt, e.erreicht); }
    for (const b of Object.values(stand.boni)) b.da = Math.floor(b.da);
    erfolgeUebernehmen(stand, alt.erfolge);
    offeneRundeErstatten(stand);
    return { stand, gespeichert: Number(roh.gespeichert) || 0 };
  } catch {
    return null;
  }
}

export const schreiben = (stand, jetzt) => JSON.stringify({
  gespeichert: jetzt,
  stand: { ...stand, leute: { ...stand.leute, unterwegs: [] }, zimmer: stand.zimmer.map((z, i) => ({ ...z, id: ZIMMER[i].id, gaeste: [], einnahmen: [] })) },
});

export function laden() {
  try { return lesen(localStorage.getItem(SCHLUESSEL)) ?? lesen(localStorage.getItem(SCHLUESSEL_2D)); } catch { return null; }
}

export function speichern(stand) {
  try { localStorage.setItem(SCHLUESSEL, schreiben(stand, Date.now())); return true; } catch { return false; }
}
