// Zahlen und Geld lesbar machen, auch sehr grosse.
const NAMEN = ['Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadrio.', 'Quadrd.', 'Quinti.', 'Quintd.', 'Sexti.', 'Sextd.', 'Septi.', 'Septd.', 'Okti.', 'Oktd.', 'Noni.', 'Nond.', 'Dezi.', 'Dezd.'];
const roh = (n, stellen) => n.toLocaleString('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

export function zahl(n, stellen = 0) {
  const b = Math.abs(n);
  if (b < 1e6) return roh(n, b >= 1000 ? 0 : stellen);
  const stufe = Math.floor(Math.log10(b) / 3 + 1e-9), name = NAMEN[stufe - 2];
  if (!name) return n.toExponential(2).replace('e+', 'e');
  const w = b / 10 ** (3 * stufe), st = w < 10 ? 2 : w < 100 ? 1 : 0, p = 10 ** st;
  return `${n < 0 ? '-' : ''}${roh(Math.floor(w * p + 1e-9) / p, st)} ${name}`; // abgerundet, damit nie mehr dasteht, als da ist
}
export const geld = (n) => `${n < 100 && n % 1 ? zahl(Math.floor(n * 10) / 10, 1) : zahl(Math.floor(n))} $`;
export const kosten = (n) => `${zahl(Math.ceil(n))} $`;
export const faktorText = (f) => `${f >= 100 ? roh(f, 0) : roh(f, 2)}×`;
export const prozent = (n, stellen = 1) => `${roh(n * 100, stellen)} %`;
export const dauer = (s) => (s < 60 ? `${roh(s, s < 10 && s % 1 ? 1 : 0)} s` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`);
