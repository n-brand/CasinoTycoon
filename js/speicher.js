// Spielstand in localStorage. Ein unlesbarer oder fremder Stand führt zu einem neuen Spiel, nie zu einem Absturz.
import { neuerSpielstand, VERSION, setzeHausvorteil } from './spiel.js';

const SCHLUESSEL = 'casinotycoon3d-spielstand'; // Name aus der Zeit mit zwei Versionen, bleibt wegen vorhandener Spielstände
const SCHLUESSEL_2D = 'casinotycoon-spielstand'; // alte 2D-Version, wird nur gelesen

// Übernimmt nur bekannte Felder mit passendem Typ, fehlende bekommen den Startwert.
function abgleichen(vorlage, wert) {
  if (Array.isArray(vorlage)) return Array.isArray(wert) ? wert : vorlage;
  if (vorlage && typeof vorlage === 'object') {
    const quelle = wert && typeof wert === 'object' ? wert : {};
    return Object.fromEntries(Object.keys(vorlage).map((k) => [k, abgleichen(vorlage[k], quelle[k])]));
  }
  if (vorlage === null) return Number.isFinite(wert) ? wert : null;
  if (typeof vorlage === 'number') return Number.isFinite(wert) && wert >= 0 ? wert : vorlage;
  return typeof wert === typeof vorlage ? wert : vorlage;
}

export function lesen(text) {
  try {
    const roh = JSON.parse(text);
    if (!roh || roh.stand?.version !== VERSION) return null;
    const stand = abgleichen(neuerSpielstand(), roh.stand);
    stand.gaeste = [];
    stand.einnahmen = [];
    setzeHausvorteil(stand, stand.hausvorteil);
    return { stand, gespeichert: Number(roh.gespeichert) || 0 };
  } catch {
    return null;
  }
}

export const schreiben = (stand, jetzt) => JSON.stringify({ gespeichert: jetzt, stand: { ...stand, gaeste: [], einnahmen: [] } });

export function laden() {
  try { return lesen(localStorage.getItem(SCHLUESSEL)) ?? lesen(localStorage.getItem(SCHLUESSEL_2D)); } catch { return null; }
}

export function speichern(stand) {
  try { localStorage.setItem(SCHLUESSEL, schreiben(stand, Date.now())); return true; } catch { return false; }
}
