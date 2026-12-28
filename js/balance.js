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

// Crash: Wann der Flieger abstürzt, wird in Sekunden ausgelost, egal wie hoch er gerade ist. Aussteigen kann man jederzeit. Alle Zeiten in Sekunden.
// anlauf: So lange rollt er an, der Faktor steht bei 1. Hier steckt der Hausvorteil: So oft hebt er gar nicht erst ab.
// risiko: Chance pro Sekunde, dass er abstürzt. Vom Abheben an sinkt sie in bis Sekunden von anfang auf danach.
// tempo: Er steigt ruhig, pro Sekunde um min bis max (0.1 = rund 10 %), und nimmt nach je so vielen Sekunden (wechsel) ein anderes Tempo an, weich im Übergang.
// schub: Dazwischen schiesst er plötzlich hoch, ohne dass etwas darauf hinweist. klein: von, bis. gross: Anteil, von, bis. dauer: vom kleinsten bis zum grössten Schub, währenddessen stürzt er nie ab.
// Wie oft Schübe kommen, rechnet spiele.js aus: Tempo und Schübe bringen zusammen im Schnitt genau so viel, wie das Risiko kostet. Am Anfang sind es mehr grosse, dafür ist dort auch das Risiko höher. immer: Dieser Teil des Risikos geht auch später in grosse.
// ab: So oft kommt er ohne Hausvorteil mindestens so hoch. Das ist ausgezählt, nach jeder Änderung hier oben nennt test/crash.test.js die neuen Zahlen.
export const CRASH = {
  anlauf: 0.4,
  risiko: { anfang: 0.56, danach: 0.2, bis: 1.4 },
  tempo: { min: 0.03, max: 0.16, wechsel: [0.4, 2], uebergang: 0.3 },
  schub: { klein: [1.12, 1.6], gross: [[0.765, 1.9, 3.2], [0.19, 3.8, 6.5], [0.045, 10, 32]], immer: 0.04, dauer: [0.2, 1] },
  ab: [[1.2, 0.5995], [1.5, 0.477], [2, 0.3595], [3, 0.2436], [5, 0.1475], [10, 0.0742]],
};

// Mines: felder verdeckte Felder in spalten Spalten. bomben: so viele kann man beim Selbstspielen wählen. gaeste: Bomben und wie viele Diamanten ein Gast findet, bevor er aussteigt, das ist auch die Tabelle im Spiel.
export const MINES = { felder: 30, spalten: 6, bomben: { von: 3, bis: 25, anfangs: 5 }, gaeste: [[3, 2], [3, 5], [5, 3], [5, 6], [8, 4], [12, 3], [20, 2]] };

export const START = { kasse: 30, einheiten: 3, hausvorteil: 0.08 };

// Die Zimmer in der üblichen Reihenfolge der Freischaltung. Mit preis 0 von Anfang an offen, das müssen die ersten sein. Sie heissen nach dem, was drin ist.
// Welches Spiel in welchem Spielraum steht, wählt man selbst (spieleOrdnen weiter unten). Die Zahlen hier gelten, wenn es an seiner üblichen Stelle steht.
// art: spiel (Gäste spielen), verkauf (Bar und Parkplatz: Gäste zahlen für etwas), service (Eingang und Toiletten: keine Einnahmen, Nutzen fürs ganze Haus).
// einsatz: Einsatz oder Getränkepreis am Anfang. dauer: Sekunden je Runde. sitze: Gäste je Automat, Tisch, Theke oder Kabine.
// selbst: false = hier kann man nicht selbst spielen, im Moment gilt das für kein Spiel.
// aus: true = das Zimmer gibt es vorerst nicht, samt seiner Wirkung. Zum Einschalten Zeile löschen und Preise neu einpassen.
// plaetze: so viele davon passen je Zimmergrösse hinein, bei nur einer Zahl lässt sich das Zimmer nicht vergrössern. stufen: welche Verbesserungen es gibt und wie sie heissen.
// kauf: so heisst der Kauf, wenn nichts dazugestellt wird. Den Eingang gibt es nur einmal, einheiten ist seine Grösse.
// lohn: Eine Putzkraft kostet so viele Dollar pro Minute, solange das Zimmer klein ist (siehe PUTZLOHN).
const SPIELSTUFEN = { einsatz: 'Höhere Einsätze', werbung: 'Werbung', getraenke: 'Gratis-Getränke', personal: 'Personal' };
const ALLE_ZIMMER = [
  { id: 'automaten', name: 'Slots', art: 'spiel', spiel: 'automat', einheit: 'Slot', mehrzahl: 'Slots', artikel: 'einen',
    preis: 0, lohn: 2, einsatz: 10, dauer: 2, sitze: 1, plaetze: [4, 6, 8, 10, 12, 14], stufen: SPIELSTUFEN },
  // Von Anfang an offen, damit das Haus belebt wirkt. Bringt am Anfang nur wenig. wert: Der Ausbau kostet mehr, als die Bar anfangs hergibt, sonst lenkt er vom nächsten Ziel ab.
  { id: 'bar', name: 'Bar', art: 'verkauf', spiel: 'bar', einheit: 'Theke', mehrzahl: 'Theken', artikel: 'eine', trinkgeld: true,
    preis: 0, lohn: 1, wert: 4, einsatz: 1, dauer: 6, runden: 2, angebot: ['Bier', 'Wein', 'Cola', 'Kaffee', 'Cocktail', 'Wasser'], sitze: 4, plaetze: [2, 4, 6], stufen: { einsatz: 'Bessere Getränke', werbung: 'Werbung', getraenke: 'Snacks', personal: 'Barkeeper' } },
  { id: 'eingang', name: 'Eingang', art: 'service', spiel: 'eingang', einheit: 'Eingang', mehrzahl: 'Eingänge', artikel: 'einen', kauf: 'Eingang vergrössern',
    preis: 0, lohn: 1, wert: 60, dauer: 3, sitze: 1, plaetze: [6], stufen: { getraenke: 'VIP-Betreuung', personal: 'Security' } },
  { id: 'toiletten', name: 'Toiletten', art: 'service', spiel: 'wc', einheit: 'Kabine', mehrzahl: 'Kabinen', artikel: 'eine',
    preis: 0, lohn: 1, wert: 100, dauer: 7, sitze: 1, plaetze: [3, 5, 8, 10], stufen: { getraenke: 'Ausstattung', personal: 'Service' } },
  { id: 'blackjack', name: 'Blackjack', art: 'spiel', spiel: 'blackjack', einheit: 'Blackjack-Tisch', mehrzahl: 'Blackjack-Tische', artikel: 'einen',
    preis: 1000, lohn: 8, einsatz: 40, dauer: 5, sitze: 3, plaetze: [2, 4, 6, 8], stufen: SPIELSTUFEN },
  { id: 'roulette', name: 'Roulette', art: 'spiel', spiel: 'roulette', einheit: 'Roulette-Tisch', mehrzahl: 'Roulette-Tische', artikel: 'einen',
    preis: 12e3, lohn: 150, einsatz: 600, dauer: 4, sitze: 4, plaetze: [2, 4, 6, 8], stufen: SPIELSTUFEN },
  { id: 'crash', name: 'Crash', art: 'spiel', spiel: 'crash', einheit: 'Crash-Automat', mehrzahl: 'Crash-Automaten', artikel: 'einen',
    preis: 150e6, lohn: 300e3, einsatz: 5e6, dauer: 4, sitze: 1, plaetze: [3, 5, 7, 9, 12], stufen: SPIELSTUFEN },
  { id: 'parkplatz', aus: true, name: 'Parkplatz', art: 'verkauf', spiel: 'parkplatz', einheit: 'Parkreihe', mehrzahl: 'Parkreihen', artikel: 'eine',
    preis: 5e9, lohn: 15e6, einsatz: 250e6, dauer: 20, runden: 1, sitze: 3, plaetze: [2, 4, 6], angebot: ['Kleinwagen', 'Limousine', 'Geländewagen', 'Taxi'],
    stufen: { einsatz: 'Parkgebühr', werbung: 'Wegweiser', personal: 'Schranke' } },
  { id: 'poker', name: 'Poker', art: 'spiel', spiel: 'poker', einheit: 'Pokertisch', mehrzahl: 'Pokertische', artikel: 'einen',
    preis: 200e12, lohn: 30e9, einsatz: 150e9, dauer: 6, sitze: 5, plaetze: [2, 4, 6], stufen: SPIELSTUFEN },
  // Alle Gäste wetten auf dasselbe Rennen (RENNEN). dauer: von einem Rennen zum nächsten, samt Pause. bleiben: nur so viele Runden wie an den Tischen, sonst sässe jemand eine Stunde da
  { id: 'rennen', name: 'Pferderennen', art: 'spiel', spiel: 'rennen', einheit: 'Tribüne', mehrzahl: 'Tribünen', artikel: 'eine',
    preis: 20e18, lohn: 1.5e15, einsatz: 36e15, dauer: 36, bleiben: 0.2, sitze: 6, plaetze: [1, 2, 3, 4, 5], stufen: SPIELSTUFEN },
  { id: 'mines', name: 'Mines', art: 'spiel', spiel: 'mines', einheit: 'Mines-Automat', mehrzahl: 'Mines-Automaten', artikel: 'einen',
    preis: 500e21, lohn: 50e18, einsatz: 1e21, dauer: 5, sitze: 1, plaetze: [3, 5, 7, 9, 12], stufen: SPIELSTUFEN },
];
export const ZIMMER = ALLE_ZIMMER.filter((z) => !z.aus).map((z, i) => ({ start: i ? 1 : START.einheiten, gewicht: 1, mal: 1, ...z }));
export const START_ZIMMER = ZIMMER.findIndex((z) => z.preis > 0); // so viele sind am Anfang offen

// ---- Welches Spiel in welchem Spielraum steht, wählt man selbst. Warum es so gerechnet wird: docs/raumwahl.md ----
// Preis, Lohn und Wert hängen nur an der Stelle, also daran, der wievielte Spielraum es ist. Die Zahlen des Spiels richten sich danach:
// gewicht: So viele Geräte des üblichen Spiels zählt eines davon. Voll ausgebaut setzt der Raum so mit jedem Spiel gleich viel um. kraft: Poker etwas weniger, es beginnt mit zwei Tischen und wäre als erster Raum sonst zu stark.
// mal: So viel mal mehr setzt ein Gast je Runde. Dafür bleibt er entsprechend weniger Runden, sein ganzer Besuch bringt überall gleich viel.
// start: Mit so vielen Geräten beginnt der Raum, mindestens anfang-mal so stark wie mit dem üblichen Spiel, höchstens mit so vielen, wie in die kleinste Grösse passen.
export const RAUMWAHL = { kraft: { poker: 0.88 }, anfang: 0.8 };
const UEBLICH = ZIMMER.filter((z) => z.art === 'spiel'), STELLEN = UEBLICH.map((z) => ZIMMER.indexOf(z));
const schoen = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; }; // zwei Stellen, nie Cents
function anStelle(z, ueblich) { // Spiel z dort, wo sonst das übliche steht
  if (z === ueblich) return z;
  const { preis, lohn, einsatz, dauer, sitze, plaetze, bleiben = 1 } = ueblich, gewicht = (RAUMWAHL.kraft[z.id] ?? 1) * plaetze.at(-1) / z.plaetze.at(-1);
  const mal = schoen(sitze * einsatz / dauer * gewicht * z.dauer / z.sitze) / einsatz;
  return { ...z, preis, lohn, einsatz, wert: sitze * einsatz * START.hausvorteil / dauer, gewicht, mal, bleiben: bleiben / mal, start: Math.min(z.plaetze[0], Math.ceil(RAUMWAHL.anfang * ueblich.start / gewicht)) };
}
// Stellt die gewählten Spiele der Reihe nach in die Spielräume, dahinter die übrigen wie üblich. Zurück kommt die Wahl ohne Unbekanntes und Doppeltes.
export function spieleOrdnen(wahl = []) {
  const gewaehlt = [...new Set(wahl)].map((id) => UEBLICH.find((z) => z.id === id)).filter(Boolean);
  [...gewaehlt, ...UEBLICH.filter((z) => !gewaehlt.includes(z))].forEach((z, k) => { ZIMMER[STELLEN[k]] = anStelle(z, UEBLICH[k]); });
  return gewaehlt.map((z) => z.id);
}

// Pferderennen. chancen: vom Favoriten bis zum Aussenseiter, vor jedem Rennen neu auf die Tiere verteilt. pause: Anteil der Zeit, in dem man wettet und die Tiere sich aufstellen.
// sieg und letzter: Anteil des Rennens, nach dem das erste und spätestens das letzte Tier im Ziel ist. tempo: Meter pro Sekunde, danach richtet sich, wie viele Runden gelaufen werden, höchstens runden.
export const RENNEN = {
  chancen: [0.26, 0.21, 0.18, 0.14, 0.12, 0.09], namen: ['Blitz', 'Karotte', 'Zuckerwürfel', 'Donner', 'Frau Möhre', 'Galoppo'],
  farben: [0xd02030, 0x2266cc, 0xe0a020, 0x1f9a4a, 0x8a3ab8, 0xf07a20], // Trikot und Nummer, überall gleich
  pause: 0.4, sieg: 0.84, letzter: 0.96, tempo: 5.5, runden: 4,
};

// Wirkungen fürs ganze Haus. Jeder Ausbau zählt einfach dazu: Anzahl * einheit, dazu je Verbesserung plus * n + mehr * n² (n = Stufe).
// Toiletten: Kundenzufriedenheit. So viel mehr setzen Gäste in den Spielzimmern, das Trinkgeld an der Bar ist trinkgeld-mal so viel.
export const ZUFRIEDENHEIT = { einheit: 0.1, getraenke: { plus: 0.04, mehr: 0.004 }, personal: { plus: 0.03, mehr: 0.003 }, trinkgeld: 2, sekundenBisBesuch: 90 };
// Eingang: Anteil der VIPs unter den Gästen, einheit = je Grösse des Eingangs. VIPs setzen in den Spielzimmern einsatzMal so viel.
// Der eigene VIP-Eingang kommt mit der VIP-Betreuung und wird alle rangAlle Stufen ausgebaut, höchstens raenge-mal. Jeder Ausbau erhöht einsatzMal um jeRang.
export const VIP = { einheit: 0.03, getraenke: { plus: 0.01, mehr: 0.0005 }, personal: { plus: 0.005, mehr: 0.0003 }, einsatzMal: 5, rangAlle: 3, raenge: 5, jeRang: 1, sekundenBisBesuch: 60 };
// Diamant-VIP: kommt alle so viele gespielte Sekunden, gezählt ab der letzten Abfahrt. Er setzt mal so viel wie ein normaler VIP, mehr also nur über die VIP-Betreuung.
// anfahrt: Sekunden vom Ruf, bis die Limousine vorfährt. hinein: Sekunden danach, bis er spielt. hinaus: So lange dauert es am Ende, bis er abgeholt ist.
// artikel: So viele Sekunden nach der Abfahrt schreibt die Zeitung über ihn. bonus: Danach kommen dauer Sekunden lang so viel mehr Gäste.
export const DIA = {
  alle: 15 * 60, mal: 10, anfahrt: 5, hinein: 16, hinaus: 22, artikel: 60,
  bonus: { gaeste: 0.5, dauer: 300 },
};
// Parkplatz: mehr Gäste in allen anderen Zimmern.
export const PARKPLATZ = { einheit: 0.1 };

// Aktionen aus dem Büro, gelten eine Zeit lang im ganzen Haus. dauer in Sekunden, preis in Sekunden der jetzigen Einnahmen.
export const AKTIONEN = [
  { id: 'kampagne', name: 'Werbekampagne', zweck: 'Plakate in der ganzen Stadt locken mehr Gäste in alle Zimmer', gaeste: 1, dauer: 300, preis: 60, mindestens: 40 },
  { id: 'gutscheine', name: 'Gutscheine', zweck: 'Gäste bekommen Spielguthaben und setzen mehr', einsatz: 0.5, dauer: 180, preis: 45, mindestens: 40 },
  { id: 'freilose', name: 'Freilose', zweck: 'Jeder Gast bekommt ein Gratislos, das macht zufrieden', zufriedenheit: 0.5, dauer: 300, preis: 60, mindestens: 40 },
];

// Boni gibt es für Erfolge (js/erfolge.js). Man hebt sie auf und setzt sie ein, wann man will. Alles von derselben Art zählt einfach zusammen, auch mit den Aktionen.
// arten: worauf sie wirken, mehr = so viel kommt dazu, für Bronze bis Platin (0.5 = +50 %). Einsätze und Zufriedenheit sind direkt mehr Geld, Gäste nur, solange Plätze frei sind, darum sind es dort mehr Prozent.
// dauer: für Bronze bis Platin in Sekunden. dauerhaft: So viel bringt die letzte Stufe, und zwar für immer.
// Setzt man jeden sofort ein, öffnen die Räume gemütlich gespielt rund ein Drittel früher. Doppelt so starke halbierten die Zeit.
export const MEDAILLEN = ['Bronze', 'Silber', 'Gold', 'Platin', 'Diamant'];
export const BONUS = {
  arten: {
    gaeste: { name: 'Gäste', mehr: [0.5, 0.75, 1, 1.5] }, einsatz: { name: 'Einsätze', mehr: [0.25, 0.35, 0.5, 0.75] },
    vip: { name: 'VIP-Gäste', mehr: [0.5, 0.75, 1, 1.5] }, zufriedenheit: { name: 'Zufriedenheit', mehr: [0.25, 0.35, 0.5, 0.75] },
  },
  dauer: [120, 180, 240, 300],
  dauerhaft: 0.1,
};
export const BONI = Object.entries(BONUS.arten).flatMap(([art, { mehr }]) => mehr.map((m, n) => ({ id: `${art}${n + 1}`, art, stufe: n + 1, mehr: m, dauer: BONUS.dauer[n] })));

export const HAUSVORTEIL = {
  min: 0.02,
  max: 0.15,
  maxNachRate2: 0.25,
  // Durchschnittliche Rundenzahl eines Gastes = rundenBeiNull * e^(-Vorteil / empfindlichkeit)
  rundenBeiNull: 40,
  empfindlichkeit: 0.08,
};

// Ein Tag im Spiel dauert so viele gespielte Sekunden. Die Uhr zeigt nur an, sonst bewirkt sie nichts.
export const TAG = { sekunden: 600 };

// weg: So viele Sekunden braucht jemand mindestens von einem Zimmer zum nächsten. reserve: für so viele Sekunden bleiben Leute im Haus unterwegs, erst wer darüber hinaus da ist, geht heim.
export const GAESTE = { proSekunde: 0.14, maxWartend: 5, geduld: 12, weg: 3, reserve: 25 };

// einheit: Jeder weitere Automat oder Tisch kostet so viel mal mehr als der vorige. Zählt einer für mehrere (gewicht), wächst der Preis entsprechend schneller, und er kostet gewicht * gewicht mal so viel.
// Üblich sind 1.07 bis 1.15 je Stufe und rund 12 für eine ganz neue Einnahmequelle. Simulation: npm run simulation -- faktor

// Preis der Stufe n (ab 0) = preis * wachstum^n. preis in Sekunden Einnahmen des ersten Automaten oder Tisches im Zimmer.
// Wirkung nach n Stufen:
//   einsatz: jede Stufe +7 % auf den ganzen Betrag, bei jeder 25. Stufe zusätzlich mal 2
//   andere:  1 + plus * n + mehr * n², jede Stufe bringt also mehr als die vorige
export const AUSBAU = {
  einheit: { preis: 50, wachstum: 10 },
  vergroessern: { anteil: 1.5 }, // mal Preis des nächsten Automaten oder Tisches
  einsatz: { preis: 30, wachstum: 1.2, max: 1000, faktor: 1.07, sprungAlle: 25, sprung: 2 },
  werbung: { preis: 45, wachstum: 2.2, max: 15, plus: 0.2, mehr: 0.03 },
  getraenke: { preis: 50, wachstum: 2.2, max: 15, plus: 0.15, mehr: 0.02 },
  personal: { preis: 80, wachstum: 2.8, max: 12, plus: 0.08, mehr: 0.01 },
};

// Wie die Geräte eines Zimmers aussehen (js/aussehen.js), am Geld ändert das nichts. durch: welche Verbesserung zählt. ab: Stufe, mit der die Generation kommt.
// Ab 25 fällt es mit dem doppelten Einsatz zusammen (AUSBAU.einsatz.sprungAlle).
export const GENERATIONEN = {
  automaten: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Blechkiste', 'Klassiker', 'Lichterkasten', 'Neon', 'Gold', 'Diamant'] },
  crash: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Papierflieger', 'Propeller', 'Düsenjet', 'Neonrakete', 'Goldrakete', 'UFO'] },
  blackjack: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Klapptisch', 'Holz und Filz', 'Lichtertisch', 'Neon', 'Gold', 'Diamant'] },
  roulette: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Rad auf dem Fass', 'Holz und Filz', 'Lichterkranz', 'Neon', 'Gold', 'Diamant'] },
  poker: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Küchentisch', 'Holz und Filz', 'Lederrand', 'Leuchtbahn', 'Gold', 'Eis'] },
  rennen: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Esel', 'Ponys', 'Rennpferde', 'Neonpferde', 'Goldpferde', 'Einhörner'] },
  mines: { durch: 'einsatz', ab: [0, 10, 25, 50, 75, 100], namen: ['Spitzhacke', 'Bombe', 'Lore', 'Neonbombe', 'Goldlore', 'Kristallbombe'] },
};
// Nach der letzten Generation geht es weiter: kleine Diamanten, die um den grossen kreisen.
export const TRABANTEN = { ab: 125, alle: 25, je: 2, hoechstens: 12 };

// Wie Wände, Boden und Licht aussehen, je Zimmergrösse. Zimmer mit weniger Grössen überspringen Stile, das kleinste ist immer ein Hinterzimmer, das grösste ein Palast.
export const STILE = ['Hinterzimmer', 'Spielhalle', 'Casino', 'Neonclub', 'Goldsaal', 'Palast'];
export const STILFOLGE = { 6: [0, 1, 2, 3, 4, 5], 5: [0, 1, 3, 4, 5], 4: [0, 2, 4, 5], 3: [0, 2, 5] };

// Der Eingang von aussen, je Grösse eine Fassade (js/teile/fassade.js).
export const FASSADEN = ['Bröckelputz', 'Ziegelhaus', 'Lichterfassade', 'Neonfassade', 'Goldportal', 'Diamantpalast'];

// Was mit Werbung, Getränken und Personal ins Zimmer kommt: [ab Stufe, was, Name]. Jede Verbesserung hat ihren festen Platz, Neues ersetzt dort oft das Alte. Die Bar hat Snacks statt Getränke, die Toiletten Ausstattung und Service.
export const SCHMUCK = {
  werbung: [[1, 'leuchtkasten', 'Leuchtkasten'], [3, 'lauflicht', 'Lauflicht ums Schild'], [6, 'laufband', 'Laufband'], [10, 'gluecksrad', 'Glücksrad'], [15, 'diamantschild', 'Diamantschild mit Scheinwerfern']],
  getraenke: [[1, 'getraenkewagen', 'Getränkewagen'], [3, 'becher', 'Becher an jedem Platz'], [6, 'sekt', 'Sektkübel'], [10, 'kellner', 'Kellner mit Tablett'], [15, 'pyramide', 'Champagner-Pyramide']],
  snacks: [[1, 'snackschalen', 'Snackschalen'], [3, 'brezeln', 'Brezelständer'], [6, 'popcorn', 'Popcornmaschine'], [10, 'vitrine', 'Vitrine'], [15, 'schokobrunnen', 'Schokoladenbrunnen']],
  ausstattung: [[1, 'spiegel', 'Spiegel'], [3, 'pflanze', 'Pflanze']],
  personal: [[1, 'aushilfe', 'Aushilfe im T-Shirt'], [3, 'weste', 'Weste und Fliege'], [6, 'pult', 'Aufsichtspult'], [9, 'wache', 'Wachmann und Kameras'], [12, 'direktor', 'Direktor im Smoking']],
  service: [[1, 'seife', 'Seife und Duft'], [3, 'blumen', 'Blumen'], [6, 'handtuecher', 'Warme Handtücher'], [9, 'schuhputzer', 'Schuhputzer'], [12, 'butler', 'WC-Butler im Frack']],
};

// Dreck, gezählt in Spieltagen ohne Putzkraft: ab 1 ist ein Zimmer dreckig, ab 2 sehr dreckig, mehr als hoechstens wird es nie. Was am Anfang offen ist, beginnt ganz oben.
// Je Stufe kommen um gaeste weniger Leute (Eingang und Toiletten nützen dem Haus so viel weniger), und sie bleiben um bleiben kürzer. sauberIn: So viele Sekunden putzt jemand am Dreck eines Tages. jeKlick: So viel macht ein Klick beim Selbstputzen weg, zehn reichen für das dreckigste Zimmer.
export const DRECK = { namen: ['Sauber', 'Dreckig', 'Sehr dreckig'], hoechstens: 3, gaeste: 0.15, bleiben: 0.1, sauberIn: 40, jeKlick: 0.3 };
// Der Lohn einer Putzkraft ist fest (lohn bei jedem Zimmer) und mit jeder Zimmergrösse so viel mal höher.
export const PUTZLOHN = { jeGroesse: 5 };

// Selbst spielen hebt die Stimmung im ganzen Haus. Bei bester Stimmung setzen alle Gäste mehr.
export const STIMMUNG = { proRunde: 0.05, abbauSekunden: 1200, mehrEinsatz: 0.5 };
// Eigener Einsatz in Prozent der Kasse. Die Grenze hält den Ausbau wichtiger als das Glück.
export const EIGENER_EINSATZ = { schnell: [1, 5, 10], max: 25 };

export const RATEN = [
  { betrag: 250, belohnung: 'Ein Geldeintreiber geht, und überall kommen 20 % mehr Gäste' },
  { betrag: 1500, belohnung: 'Noch einer geht, und der Hausvorteil lässt sich bis 25 % einstellen' },
  { betrag: 6000, belohnung: 'Der letzte geht, und Gäste setzen überall 25 % mehr' },
];
export const RATE1_GAESTE = 1.2;
export const RATE3_EINSATZ = 1.25;

export const RIVALE = {
  name: 'Spielhalle gegenüber',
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
