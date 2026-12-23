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

export const START = { kasse: 30, automaten: 3, hausvorteil: 0.08 };

export const HAUSVORTEIL = {
  min: 0.02,
  max: 0.15,
  maxNachRate2: 0.25,
  // Durchschnittliche Rundenzahl eines Gastes = rundenBeiNull * e^(-Vorteil / empfindlichkeit)
  rundenBeiNull: 40,
  empfindlichkeit: 0.08,
};

export const GAESTE = {
  proSekunde: 0.14,
  rundenDauer: 2,
  einsatz: 10,
  maxWartend: 5,
  geduld: 12, // Sekunden Warten auf einen freien Automaten
};

// Preis der Stufe n (ab 0) = preis * wachstum^n
export const VERBESSERUNGEN = [
  { id: 'automaten', name: 'Automat kaufen', text: '1 Platz mehr für Gäste', preis: 20, wachstum: 1.6, max: 9 },
  { id: 'einsatz', name: 'Bessere Automaten', text: 'Einsatz je Runde +40 %', preis: 35, wachstum: 1.8, max: 10, faktor: 1.4 },
  { id: 'werbung', name: 'Werbung', text: '20 % mehr Gäste kommen', preis: 20, wachstum: 1.6, max: 10, faktor: 1.2 },
  { id: 'getraenke', name: 'Getränke', text: 'Gäste bleiben 15 % länger', preis: 25, wachstum: 1.6, max: 10, faktor: 1.15 },
  { id: 'personal', name: 'Personal', text: 'Runden laufen 10 % schneller', preis: 45, wachstum: 1.7, max: 10, faktor: 1.1 },
];

// Selbst spielen hebt die Stimmung, gute Stimmung lockt Gäste an.
export const STIMMUNG = { proRunde: 0.1, abbauProSekunde: 0.02, mehrGaeste: 0.5, einsatzStufen: [1, 5, 10] };

export const RATEN = [
  { betrag: 250, belohnung: 'Kein Geldeintreiber mehr vor der Tür: 20 % mehr Gäste' },
  { betrag: 1500, belohnung: 'Der Hausvorteil lässt sich bis 25 % einstellen' },
  { betrag: 6000, belohnung: 'Schuldenfrei. Jetzt geht es gegen die Spielhalle gegenüber' },
];
export const RATE1_GAESTE = 1.2;

export const RIVALE = {
  name: 'Spielhalle gegenüber',
  staerke: 420,
  startAnteil: 40, // Anteil der Kundschaft in Prozent, bei 100 gewonnen
  tempo: 2.5,
  maxVerlust: 0.5, // Prozentpunkte pro Sekunde
  maxGewinn: 0.8,
  aktionAlle: 60,
  aktionDauer: 20,
  aktionFaktor: 1.25,
  beuteAutomaten: 3,
};
// Eigene Stärke = 100 * (1 + Boni) * e^((8 % - Vorteil) / vorteilWirkung) * Stimmung * Freispiele
export const STAERKE = { werbung: 0.12, getraenke: 0.12, automat: 0.06, vorteilWirkung: 0.12, stimmung: 0.3 };
export const FREISPIELE = { dauer: 30, faktor: 1.4, sekundenEinkommen: 40, mindestpreis: 300 };

export const OFFLINE = { maxSekunden: 3600, anteil: 0.05, abSekunden: 120 };
