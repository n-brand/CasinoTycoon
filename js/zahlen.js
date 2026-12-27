// Zahlen und Geld lesbar machen, auch sehr grosse.
const NAMEN = ['Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadrio.', 'Quadrd.', 'Quinti.', 'Quintd.', 'Sexti.', 'Sextd.', 'Septi.', 'Septd.', 'Okti.', 'Oktd.', 'Noni.', 'Nond.', 'Dezi.', 'Dezd.'];
const FEST = '\u00a0'; // Leerzeichen, an dem keine Zeile umbricht: „1.16 Mrd. $“ bleibt zusammen
const FORMAT = {}; // je Zahl der Stellen einmal, toLocaleString baut es sonst jedes Mal neu und ist 20-mal so langsam
const roh = (n, stellen) => (FORMAT[stellen] ??= new Intl.NumberFormat('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen })).format(n);

export function zahl(n, stellen = 0) {
  const b = Math.abs(n);
  if (b < 1e6) return roh(n, b >= 1000 ? 0 : stellen);
  const stufe = Math.floor(Math.log10(b) / 3 + 1e-9), name = NAMEN[stufe - 2];
  if (!name) return n.toExponential(2).replace('e+', 'e');
  const w = b / 10 ** (3 * stufe), st = w < 10 ? 2 : w < 100 ? 1 : 0, p = 10 ** st;
  return `${n < 0 ? '-' : ''}${roh(Math.floor(w * p + 1e-9) / p, st)}${FEST}${name}`; // abgerundet, damit nie mehr dasteht, als da ist
}
// Unter 10 $ mit Cent, unter 100 $ mit einer Stelle, nie aufgerundet. Der kleine Zuschlag fängt Rechenfehler wie 1.1399999 ab.
export const geld = (n) => {
  const stellen = n >= 100 || n % 1 === 0 ? 0 : n < 10 ? 2 : 1, p = 10 ** stellen;
  return `${zahl(Math.floor(n * p + 1e-9) / p, stellen)}${FEST}$`;
};
// Spieltag 1 ist ein Montag, der 1. Januar. 2029 beginnt an einem Montag, das Jahr wird nicht gezeigt.
export const datum = (tag) => new Date(Date.UTC(2029, 0, tag)).toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const kosten = (n) => `${zahl(Math.ceil(n))}${FEST}$`;
export const faktorText = (f) => `${f >= 100 ? roh(f, 0) : roh(f, 2)}×`;
export const prozent = (n, stellen = 1) => `${roh(n * 100, stellen)}${FEST}%`;
export const dauer = (s) => (s < 60 ? `${roh(s, s < 10 && s % 1 ? 1 : 0)}${FEST}s` : s < 3600 ? `${Math.floor(s / 60)}${FEST}min ${Math.floor(s % 60)}${FEST}s` : `${Math.floor(s / 3600)}${FEST}h ${Math.floor((s % 3600) / 60)}${FEST}min`);
