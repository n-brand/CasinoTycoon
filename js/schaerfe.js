// Hält das Bild flüssig: Kommt die Grafikkarte nicht nach, wird die Halle mit weniger Bildpunkten gezeichnet, hat sie wieder Luft, wird sie wieder scharf.
// Hilft gröber nicht, weil etwas anderes bremst, bleibt sie scharf. Reine Rechnung, geprüft in test/schaerfe.test.js.
const BILDER = 40, LANGSAM = 24, FLUESSIG = 21; // so viele Bilder werden zusammen beurteilt, Millisekunden je Bild. 21: auch ein Bildschirm mit 50 Hertz gilt als flüssig
const SCHRITT = 0.84; // Anteil je Schritt, das sind 30 % weniger Bildpunkte
const ANLAUF = 3000, GEDULD = 8000, SPERRE = 60000, LANGE = 300000; // Millisekunden: nach dem Laden, flüssig bis zum schärferen Versuch, nach vergeblichem Gröberwerden. Die letzten beiden verdoppeln sich bis LANGE.

export function schaerfeBauen() {
  let dauern = [], probe = null, fluessig = 0, geduld = GEDULD, sperre = ANLAUF, naechsteSperre = SPERRE;
  function beurteilen(mittel, tiefster) {
    const { anteil } = regler, groeber = anteil * SCHRITT < tiefster * 1.1 ? tiefster : anteil * SCHRITT;
    if (probe?.war && mittel > probe.war * 0.9) { // eben gröber geworden, aber es hilft nicht: noch ein Schritt, dann zurück
      if (!probe.nochmal && groeber < anteil) { probe.nochmal = true; return groeber; }
      sperre = naechsteSperre;
      naechsteSperre = Math.min(LANGE, naechsteSperre * 2);
      const { von } = probe;
      probe = null;
      return von;
    }
    if (probe && !probe.war) { // eben schärfer geworden
      const { von } = probe, zuFrueh = mittel > LANGSAM;
      probe = null;
      geduld = zuFrueh ? Math.min(LANGE, geduld * 2) : GEDULD;
      if (zuFrueh) return von;
    }
    probe = null;
    if (mittel > LANGSAM && sperre <= 0 && groeber < anteil) { probe = { von: anteil, war: mittel }; return groeber; }
    if (fluessig > geduld && anteil < 1) { fluessig = 0; probe = { von: anteil }; return Math.min(1, anteil / SCHRITT); }
    return anteil;
  }
  const regler = {
    anteil: 1, // der vollen Auflösung, je Richtung
    // ms: Dauer des letzten Bildes, tiefster: gröber wird es nie. Wahr, wenn sich der Anteil geändert hat.
    bild(ms, tiefster) {
      if (ms > 700) { dauern = []; return false; } // Pause, anderer Tab oder ein Fenster im Hintergrund
      dauern.push(ms);
      const zeit = dauern.reduce((a, b) => a + b, 0), n = dauern.length;
      if (n < BILDER && !(n >= 12 && zeit > 3000)) return false;
      const ohneRuckler = dauern.sort((a, b) => a - b).slice(0, -3), mittel = ohneRuckler.reduce((a, b) => a + b, 0) / ohneRuckler.length, vorher = regler.anteil; // einzelne lange Bilder entstehen beim Bau eines Zimmers
      dauern = [];
      sperre -= zeit;
      fluessig = mittel < FLUESSIG ? fluessig + zeit : 0;
      regler.anteil = Math.max(tiefster, beurteilen(mittel, tiefster));
      return regler.anteil !== vorher;
    },
  };
  return regler;
}
