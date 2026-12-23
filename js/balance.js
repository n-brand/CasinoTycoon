// Alle Zahlen, die das Spielgefühl bestimmen. Nach Änderungen: npm test und npm run simulation.

// Felder je Symbol auf jeder Walze (zusammen 20) und Gewinn als Vielfaches des Einsatzes.
export const SYMBOLE = [
  { id: 'sieben', name: 'Sieben', felder: 1, faktor: 200 },
  { id: 'diamant', name: 'Diamant', felder: 2, faktor: 60 },
  { id: 'glocke', name: 'Glocke', felder: 3, faktor: 25 },
  { id: 'stern', name: 'Stern', felder: 4, faktor: 15 },
  { id: 'zitrone', name: 'Zitrone', felder: 5, faktor: 10 },
  { id: 'kirsche', name: 'Kirsche', felder: 5, faktor: 10 },
];
export const ZWEI_KIRSCHEN_FAKTOR = 2;

export const START = { kasse: 30, einheiten: 3, hausvorteil: 0.08 };

// Die Zimmer in der Reihenfolge der Freischaltung.
// einsatz: Einsatz je Runde am Anfang. dauer: Sekunden je Runde. sitze: Gäste je Automat oder Tisch.
// plaetze: so viele Automaten oder Tische passen je Zimmergrösse hinein.
export const ZIMMER = [
  { id: 'hinterzimmer', name: 'Hinterzimmer', spiel: 'automat', einheit: 'Automat', mehrzahl: 'Automaten', artikel: 'einen',
    preis: 0, einsatz: 10, dauer: 2, sitze: 1, plaetze: [4, 6, 8, 10, 12, 14] },
  { id: 'bar', name: 'Bar', spiel: 'blackjack', einheit: 'Blackjack-Tisch', mehrzahl: 'Blackjack-Tische', artikel: 'einen',
    preis: 1000, einsatz: 30, dauer: 5, sitze: 3, plaetze: [2, 4, 6, 8] },
  { id: 'saal', name: 'Saal', spiel: 'roulette', einheit: 'Roulette-Tisch', mehrzahl: 'Roulette-Tische', artikel: 'einen',
    preis: 7000, einsatz: 400, dauer: 4, sitze: 4, plaetze: [2, 4, 6, 8] },
  { id: 'highroller', name: 'Highroller', spiel: 'crash', einheit: 'Crash-Automat', mehrzahl: 'Crash-Automaten', artikel: 'einen',
    preis: 4e6, einsatz: 300e3, dauer: 4, sitze: 1, plaetze: [3, 5, 7, 9, 12] },
  { id: 'penthouse', name: 'Penthouse', spiel: 'poker', einheit: 'Pokertisch', mehrzahl: 'Pokertische', artikel: 'einen',
    preis: 8e9, einsatz: 100e6, dauer: 6, sitze: 5, plaetze: [2, 4, 6] },
];

export const HAUSVORTEIL = {
  min: 0.02,
  max: 0.15,
  maxNachRate2: 0.25,
  // Durchschnittliche Rundenzahl eines Gastes = rundenBeiNull * e^(-Vorteil / empfindlichkeit)
  rundenBeiNull: 40,
  empfindlichkeit: 0.08,
};

export const GAESTE = { proSekunde: 0.14, maxWartend: 5, geduld: 12 };

// einheit: Jeder weitere Automat oder Tisch kostet so viel mal mehr als der vorige.
// Üblich sind 1.07 bis 1.15 je Stufe und rund 12 für eine ganz neue Einnahmequelle. Simulation: npm run simulation -- faktor

// Preis der Stufe n (ab 0) = preis * wachstum^n. preis in Sekunden Einnahmen des ersten Automaten oder Tisches im Zimmer.
// Wirkung nach n Stufen:
//   einsatz: jede Stufe +7 % auf den ganzen Betrag, bei jeder 25. Stufe zusätzlich mal 2
//   andere:  1 + plus * n + mehr * n², jede Stufe bringt also mehr als die vorige
export const AUSBAU = {
  einheit: { preis: 50, wachstum: 10 },
  vergroessern: { anteil: 1.5 }, // mal Preis des nächsten Automaten oder Tisches
  einsatz: { name: 'Höhere Einsätze', preis: 30, wachstum: 1.2, max: 1000, faktor: 1.07, sprungAlle: 25, sprung: 2 },
  werbung: { name: 'Werbung', preis: 45, wachstum: 2.2, max: 15, plus: 0.2, mehr: 0.03 },
  getraenke: { name: 'Getränke', preis: 50, wachstum: 2.2, max: 15, plus: 0.15, mehr: 0.02 },
  personal: { name: 'Personal', preis: 80, wachstum: 2.8, max: 12, plus: 0.08, mehr: 0.01 },
};

// Selbst spielen hebt die Stimmung im ganzen Haus. Bei bester Stimmung setzen alle Gäste mehr.
export const STIMMUNG = { proRunde: 0.05, abbauSekunden: 1200, mehrEinsatz: 0.5, einsatzStufen: [1, 5, 10] };

export const RATEN = [
  { betrag: 250, belohnung: 'Kein Geldeintreiber mehr vor der Tür: überall 20 % mehr Gäste' },
  { betrag: 1500, belohnung: 'Der Hausvorteil lässt sich bis 25 % einstellen' },
  { betrag: 6000, belohnung: 'Schuldenfrei: Gäste setzen überall 25 % mehr' },
];
export const RATE1_GAESTE = 1.2;
export const RATE3_EINSATZ = 1.25;

export const RIVALE = {
  name: 'Spielhalle gegenüber',
  abZimmer: 2, // so viele Zimmer braucht man, bevor es losgeht
  staerke: 360,
  startAnteil: 40, // Anteil der Kundschaft in Prozent, bei 100 gewonnen
  tempo: 2.5,
  maxVerlust: 0.5, // Prozentpunkte pro Sekunde
  maxGewinn: 0.8,
  aktionAlle: 60,
  aktionDauer: 20,
  aktionFaktor: 1.25,
  beuteEinsatz: 2, // nach dem Sieg setzen Gäste überall doppelt so viel
};
// Eigene Stärke = 100 * (1 + Boni aus allen Zimmern) * e^((8 % - Vorteil) / vorteilWirkung) * Stimmung * Freispiele
export const STAERKE = { werbung: 0.11, getraenke: 0.11, einheit: 0.06, einsatz: 0.012, vorteilWirkung: 0.12, stimmung: 0.3 };
export const FREISPIELE = { dauer: 30, faktor: 1.4, sekundenEinkommen: 40, mindestpreis: 300 };

export const OFFLINE = { maxSekunden: 3600, anteil: 0.05, abSekunden: 120 };
