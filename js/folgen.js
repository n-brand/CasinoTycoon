// Dem Diamant-VIP folgen: Wann geht die Ansicht mit ihm mit? Reine Rechnung, geprüft in test/folgen.test.js.
// Das Spiel ist schneller als die Figuren. Darum wird erst gewechselt, wenn er aus dem Bild gegangen ist, spätestens aber nach WARTEN Sekunden, und nie, solange ein Fenster offen ist („Ausbauen“ zählt nicht, es ist immer da).
// Wer inzwischen selbst in ein anderes Zimmer geht, wird nicht zurückgeholt, erst wenn der Diamant-VIP das nächste Mal weitergeht.
const WARTEN = 6.5;

// Zurück kommt eine Funktion: ({ zimmer: wo er ist oder null, aktuell: gezeigtes Zimmer, imBild, gesperrt, zeit }) -> Zimmer, in das die Ansicht jetzt wechselt, oder null
export function folgenBauen() {
  let ort = null, seit = 0, offen = false;
  return ({ zimmer, aktuell, imBild, gesperrt, zeit }) => {
    if (zimmer !== ort) { ort = zimmer; seit = zeit; offen = zimmer !== null; }
    if (zimmer === aktuell) offen = false;
    if (!offen || gesperrt || (imBild && zeit - seit <= WARTEN)) return null;
    offen = false;
    return zimmer;
  };
}
