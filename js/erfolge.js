// Erfolge: Karten mit fünf Stufen von Bronze bis Diamant (MEDAILLEN in balance.js). Was erreicht ist, bleibt es für immer, und für jede Stufe gibt es einen Bonus (BONUS). Geprüft, abgeholt und eingesetzt wird in spiel.js.
import { ZIMMER } from './balance.js';
import { geld } from './zahlen.js';

const spielraeume = (s) => s.zimmer.filter((_, i) => ZIMMER[i].art === 'spiel'), summe = (liste, wert) => liste.reduce((n, z) => n + wert(z), 0);

// wie: was gezählt wird. bonus: welche Art Bonus es gibt. stufen: so viel braucht es für Bronze bis Diamant.
// wert(s, w): wie viel es jetzt gerade ist, w enthält gerechnete Werte: gaeste im Haus und tag (Spieltag). text: So wird es angezeigt, sonst als einfache Zahl.
export const ERFOLGE = [
  { id: 'konto', name: 'Kontostand', wie: 'Geld, das gleichzeitig auf dem Konto liegt', bonus: 'einsatz', stufen: [1e6, 1e9, 1e15, 1e21, 1e24], wert: (s) => s.kasse, text: (n) => geld(n).replace(/\.0+(?=\s)/, '') },
  { id: 'gaeste', name: 'Volles Haus', wie: 'Gäste, die gleichzeitig im Haus sind', bonus: 'gaeste', stufen: [10, 25, 50, 100, 150], wert: (s, w) => w.gaeste },
  { id: 'raeume', name: 'Spielräume', wie: 'Offene Räume, in denen gespielt wird', bonus: 'gaeste', stufen: [2, 3, 4, 5, 7], wert: (s) => spielraeume(s).length },
  { id: 'einsaetze', name: 'Hohe Einsätze', wie: 'Höchste Stufe in einem deiner Spielräume', bonus: 'einsatz', stufen: [10, 25, 50, 75, 100], wert: (s) => Math.max(...spielraeume(s).map((z) => z.stufen.einsatz)) },
  { id: 'geraete', name: 'Geräte und Tische', wie: 'Alle zusammen in deinen Spielräumen', bonus: 'gaeste', stufen: [5, 10, 20, 40, 60], wert: (s) => summe(spielraeume(s), (z) => z.einheiten) },
  { id: 'platz', name: 'Mehr Platz', wie: 'So oft hast du Räume vergrössert', bonus: 'zufriedenheit', stufen: [1, 5, 10, 18, 25], wert: (s) => summe(s.zimmer, (z) => z.groesse) },
  { id: 'vips', name: 'VIP-Gäste', wie: 'So viele haben schon bei dir gespielt', bonus: 'vip', stufen: [10, 100, 500, 2000, 10000], wert: (s) => s.statistik.vips },
  { id: 'dias', name: 'Diamant-VIP', wie: 'So oft war er schon zu Besuch', bonus: 'vip', stufen: [1, 3, 6, 10, 15], wert: (s) => s.statistik.dias },
  { id: 'getraenke', name: 'Getränke', wie: 'An der Bar verkauft', bonus: 'zufriedenheit', stufen: [100, 1000, 10000, 30000, 100000], wert: (s) => s.statistik.getraenke },
  { id: 'putzkraft', name: 'Sauberes Haus', wie: 'Räume, in denen eine Putzkraft arbeitet', bonus: 'zufriedenheit', stufen: [1, 3, 5, 8, 10], wert: (s) => s.zimmer.filter((z) => z.putzkraft).length },
  { id: 'selbst', name: 'Selbst gespielt', wie: 'Runden, die du selbst gespielt hast', bonus: 'einsatz', stufen: [10, 50, 200, 500, 1000], wert: (s) => s.statistik.selbst.runden },
  { id: 'tage', name: 'Spieltage', wie: 'So viele Tage gibt es dein Casino schon', bonus: 'gaeste', stufen: [3, 7, 14, 21, 30], wert: (s, w) => w.tag },
];
