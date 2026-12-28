// Fenster, in dem man Spiele auswählt: in der Einführung die ersten zwei, später eines je neuem Raum. Aussehen: spielwahl.css.
import { ZIMMER } from './balance.js';
import { RAUMBILD } from './raumbilder.js';

// Was ein Spiel ausmacht, in der üblichen Reihenfolge. Einnahmen stehen nicht dabei, denn die hängen am Raum und nicht am Spiel (docs/raumwahl.md).
export const MERKMAL = {
  automaten: 'Schnelle Runden, viele Gäste',
  blackjack: 'Karten gegen den Dealer',
  roulette: 'Rot oder Schwarz am grossen Rad',
  crash: 'Aussteigen vor dem Absturz',
  poker: 'Karten behalten oder tauschen',
  rennen: 'Alle wetten auf dasselbe Rennen',
  mines: 'Diamanten finden, Bomben meiden',
};

// Antippen wählt, noch einmal antippen wählt ab. Sind schon genug gewählt, ersetzt das neue das letzte.
export const umschalten = (gewaehlt, id, anzahl) => (gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt.slice(0, anzahl - 1), id]);

const karte = (id) => `<button type="button" class="wahlkarte" data-raum="${id}"><span class="buehne">${RAUMBILD[id]}</span><b>${ZIMMER.find((z) => z.id === id).name}</b><small>${MERKMAL[id]}</small><i></i></button>`;

// Zurück kommen die gewählten Spiele in ihrer Reihenfolge, null = nein gewählt oder mit Escape geschlossen. Ohne nein muss man sich entscheiden.
export function spieleWaehlen({ titel, text, spiele = Object.keys(MERKMAL), anzahl = 1, ja, nein }) {
  return new Promise((fertig) => {
    const f = document.createElement('dialog');
    f.className = 'spielwahl';
    f.setAttribute('aria-labelledby', 'spielwahlTitel');
    f.style.setProperty('--n', spiele.length > 6 ? 4 : spiele.length > 4 ? 3 : spiele.length); // so viele Karten stehen am PC nebeneinander, mehr als zwei Zeilen hätten auf kleinen Bildschirmen keinen Platz
    f.innerHTML = `<h2 id="spielwahlTitel">${titel}</h2><p>${text}</p><div class="wahlkarten" role="group" aria-labelledby="spielwahlTitel">${spiele.map(karte).join('')}</div><div class="knoepfe">${nein ? `<button class="klein" type="button">${nein}</button>` : ''}<button class="haupt" type="button"></button></div>`;
    const karten = [...f.querySelectorAll('.wahlkarte')], los = f.querySelector('.haupt');
    let gewaehlt = [], ergebnis = null;
    const zeigen = () => {
      karten.forEach((k, i) => { const nr = gewaehlt.indexOf(spiele[i]) + 1; k.setAttribute('aria-pressed', nr > 0); k.lastElementChild.textContent = !nr ? '' : anzahl > 1 ? nr : '✓'; });
      const fehlt = anzahl - gewaehlt.length;
      los.disabled = fehlt > 0;
      los.textContent = !fehlt ? ja : fehlt > 1 ? 'Wähle zwei Spiele' : anzahl > 1 ? 'Wähle noch eines' : 'Wähle ein Spiel';
    };
    karten.forEach((k, i) => k.addEventListener('click', () => { gewaehlt = umschalten(gewaehlt, spiele[i], anzahl); zeigen(); }));
    los.addEventListener('click', () => { ergebnis = gewaehlt; f.close(); });
    f.querySelector('.klein')?.addEventListener('click', () => f.close());
    for (const art of ['keydown', 'cancel']) f.addEventListener(art, (e) => { if (!nein && (art === 'cancel' || e.key === 'Escape')) e.preventDefault(); });
    f.addEventListener('close', () => {
      if (!ergebnis && !nein) return f.showModal(); // manche Browser schliessen beim zweiten Escape trotzdem
      f.remove();
      fertig(ergebnis);
    });
    zeigen();
    document.body.append(f);
    f.showModal();
  });
}
