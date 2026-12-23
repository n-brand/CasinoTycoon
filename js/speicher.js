// Spielstand in localStorage. Ein unlesbarer oder fremder Stand führt zu einem neuen Spiel, nie zu einem Absturz.
import { neuerSpielstand, neuesZimmer, VERSION, STUFEN, setzeHausvorteil, offeneRundeErstatten } from './spiel.js';
import { ZIMMER, AUSBAU, RATEN } from './balance.js';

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

// Stand aus der Zeit mit nur einem Zimmer. Automaten sind seither viel wertvoller, darum höchstens 6.
function vonVersion1(alt) {
  const st = alt.stufen ?? {}, n = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
  return {
    ...alt,
    version: VERSION,
    rivale: alt.rivale?.besiegt === true ? alt.rivale : undefined,
    zimmer: [{
      einheiten: Math.min(6, 3 + n(st.automaten)), hausvorteil: alt.hausvorteil,
      stufen: { einsatz: Math.round(n(st.einsatz) * 3.5), werbung: n(st.werbung), getraenke: n(st.getraenke), personal: n(st.personal) },
    }],
  };
}

export function lesen(text) {
  try {
    const roh = JSON.parse(text);
    let alt = roh?.stand;
    if (alt?.version === 1) alt = vonVersion1(alt);
    if (alt?.version !== VERSION) return null;
    const stand = abgleichen(neuerSpielstand(), alt);
    const zimmer = Array.isArray(alt.zimmer) ? alt.zimmer.slice(0, ZIMMER.length) : [];
    stand.zimmer = (zimmer.length ? zimmer : stand.zimmer).map((quelle, i) => {
      const z = abgleichen(neuesZimmer(i ? 1 : 3), quelle), { plaetze } = ZIMMER[i];
      for (const id of STUFEN) z.stufen[id] = ganz(z.stufen[id], AUSBAU[id].max);
      z.einheiten = Math.max(1, ganz(z.einheiten, plaetze.at(-1)));
      z.groesse = Math.max(ganz(z.groesse, plaetze.length - 1), plaetze.findIndex((p) => p >= z.einheiten));
      return z;
    });
    stand.raten = ganz(stand.raten, RATEN.length);
    stand.aktuell = ganz(stand.aktuell, stand.zimmer.length - 1);
    stand.zimmer.forEach((z, i) => setzeHausvorteil(stand, i, z.hausvorteil));
    offeneRundeErstatten(stand);
    return { stand, gespeichert: Number(roh.gespeichert) || 0 };
  } catch {
    return null;
  }
}

export const schreiben = (stand, jetzt) => JSON.stringify({
  gespeichert: jetzt,
  stand: { ...stand, zimmer: stand.zimmer.map((z) => ({ ...z, gaeste: [], einnahmen: [] })) },
});

export function laden() {
  try { return lesen(localStorage.getItem(SCHLUESSEL)) ?? lesen(localStorage.getItem(SCHLUESSEL_2D)); } catch { return null; }
}

export function speichern(stand) {
  try { localStorage.setItem(SCHLUESSEL, schreiben(stand, Date.now())); return true; } catch { return false; }
}
