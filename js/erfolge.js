// Erfolge: Meilensteine ohne Belohnung, die nie wieder verschwinden. Geprüft und gespeichert werden sie in spiel.js.
import { ZIMMER, START_ZIMMER, RATEN, AUSBAU } from './balance.js';
import { geld, zahl } from './zahlen.js';

const VOLL = 25, GETRAENKE = 100, PRO_MINUTE = 1000, TAGE = 7;

// da(s, w): erreicht? w enthält gerechnete Werte: gaeste im Haus, proMinute (Einnahmen), tag (Spieltag)
export const ERFOLGE = [
  { id: 'automat', name: 'Noch ein Gerät', wie: 'Kaufe in einem Spielraum ein weiteres Gerät oder einen weiteren Tisch', da: (s) => s.zimmer.some((z, i) => ZIMMER[i].art === 'spiel' && z.einheiten > ZIMMER[i].start) },
  { id: 'vip', name: 'Erster VIP', wie: 'Begrüsse einen VIP-Gast', da: (s) => s.statistik.vips > 0 },
  { id: 'selbst', name: 'Selbst gespielt', wie: 'Spiele selbst eine Runde', da: (s) => s.statistik.selbst.runden > 0 },
  { id: 'rate1', name: 'Erste Rate', wie: 'Zahle die erste Rate deiner Schulden', da: (s) => s.raten >= 1 },
  { id: 'aktion', name: 'Erste Aktion', wie: 'Starte im Büro eine Aktion', da: (s) => Object.values(s.aktionen).some((rest) => rest > 0) },
  { id: 'getraenke', name: `${GETRAENKE} Getränke`, wie: `Verkaufe ${GETRAENKE} Getränke an der Bar`, da: (s) => s.statistik.getraenke >= GETRAENKE },
  { id: 'stimmung', name: 'Beste Stimmung', wie: 'Bring die Stimmung im Haus ganz nach oben, indem du selbst spielst', da: (s) => s.stimmung > 0.99 },
  { id: 'platz', name: 'Mehr Platz', wie: 'Vergrössere ein Zimmer', da: (s) => s.zimmer.some((z) => z.groesse > 0) },
  { id: 'verdopplung', name: 'Doppelte Einsätze', wie: `Bring die Einsätze in einem Zimmer auf Stufe ${AUSBAU.einsatz.sprungAlle}`, da: (s) => s.zimmer.some((z) => z.stufen.einsatz >= AUSBAU.einsatz.sprungAlle) },
  { id: 'blackjack', name: 'Zweiter Spielraum', wie: 'Öffne deinen zweiten Spielraum', da: (s) => s.zimmer.length > START_ZIMMER }, // die id ist von früher und bleibt wegen vorhandener Spielstände
  { id: 'tausend', name: `${geld(PRO_MINUTE)}/min`, wie: `Verdiene ${geld(PRO_MINUTE)} in der Minute`, da: (s, w) => w.proMinute >= PRO_MINUTE },
  { id: 'schuldenfrei', name: 'Schuldenfrei', wie: `Zahle alle ${RATEN.length} Raten`, da: (s) => s.raten >= RATEN.length },
  { id: 'gaeste', name: 'Volles Haus', wie: `Habe ${zahl(VOLL)} Gäste gleichzeitig im Haus`, da: (s, w) => w.gaeste >= VOLL },
  { id: 'sieg', name: 'Spielhalle besiegt', wie: 'Hol dir alle Kunden der Spielhalle gegenüber', da: (s) => s.rivale.besiegt },
  { id: 'million', name: 'Erste Million auf dem Konto', wie: 'Habe 1 Mio. $ gleichzeitig auf dem Konto', da: (s) => s.kasse >= 1e6 },
  { id: 'woche', name: 'Eine Woche', wie: `Erlebe Tag ${TAGE}`, da: (s, w) => w.tag >= TAGE },
  { id: 'milliarde', name: 'Erste Milliarde auf dem Konto', wie: 'Habe 1 Mrd. $ gleichzeitig auf dem Konto', da: (s) => s.kasse >= 1e9 },
  { id: 'alleZimmer', name: 'Alle Zimmer offen', wie: 'Schalte jedes Zimmer frei', da: (s) => s.zimmer.length === ZIMMER.length },
];
