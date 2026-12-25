// Was die Zeitung über das Casino schreibt, nachdem der Diamant-VIP da war. Nur Worte, die Bewertung selbst rechnet spiel.js (diaBewerten).
import { DIA } from './balance.js';
import { diaFrueher } from './spiel.js';
import { geld, zahl } from './zahlen.js';

const TITEL = [ // ab dieser Note, je Besuch abwechselnd
  [90, ['Das beste Casino der Stadt', 'Ein Haus wie ein Diamant']],
  [70, ['Hier glänzt nicht nur der Schmuck', 'Der reichste Gast der Stadt ist begeistert']],
  [51, ['Besser als sein Ruf', 'Ein Abend, der sich gelohnt hat']],
  [30, ['Da geht noch mehr', 'Der reichste Gast der Stadt zuckt mit den Schultern']],
  [0, ['Nie wieder, sagt der reichste Gast der Stadt', 'Teurer Abend, billiger Eindruck']],
];
const passend = (stufen, wert) => stufen.find(([ab]) => wert >= ab)[1];
const minuten = (n) => (n === 1 ? 'eine Minute' : `${n} Minuten`);

// { titel, text: Sätze, folgen: was das fürs Haus heisst }
export function artikel({ note, vorteil, dreck, zufrieden, gewonnen, verloren, nummer }) {
  const v = `${zahl(vorteil * 100)} % Hausvorteil`, frueher = diaFrueher(note) / 60;
  return {
    titel: passend(TITEL, note)[nummer % 2],
    text: [
      vorteil <= 0.04 ? `Nur ${v}: So fair spielt man sonst nirgends.` : vorteil <= 0.09 ? `${v} sind in Ordnung, mehr nicht.` : vorteil <= 0.15 ? `Bei ${v} schaut man zweimal ins Portemonnaie.` : `${v}: Hier gewinnt vor allem das Haus.`,
      ['Alles war blitzblank.', 'Am Boden klebte es ein wenig.', 'Über den Müll am Boden musste er steigen.'][dreck],
      zufrieden >= 1 ? 'Sogar die Toiletten sind ein Erlebnis.' : zufrieden >= 0.4 ? 'Die Toiletten sind anständig.' : 'Um die Toiletten macht man besser einen Bogen.',
      gewonnen > verloren ? `Er ging mit ${geld(gewonnen - verloren)} Gewinn nach Hause.` : `Er liess ${geld(verloren - gewonnen)} liegen${note > 50 ? ' und lächelte trotzdem' : ''}.`,
    ],
    folgen: [
      ...(note > DIA.bonus.ab ? [`${DIA.bonus.dauer / 60} Minuten lang kommen ${DIA.bonus.gaeste * 100} % mehr Gäste.`] : []),
      frueher ? `Der nächste Diamant-VIP kommt ${minuten(frueher)} früher.` : `Der nächste Diamant-VIP kommt wie üblich nach ${DIA.alle / 60} Minuten.`,
    ],
  };
}
