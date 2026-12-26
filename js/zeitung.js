// Was die Gotham Newspaper (Name nach Batverse) schreibt, nachdem der Diamant-VIP da war: acht Artikel der Reihe nach, beim neunten Besuch geht es wieder von vorne los.
// Kein Artikel nennt ein bestimmtes Spiel, denn welche es im Haus gibt, wählt man selbst.
import { DIA } from './balance.js';

export const ARTIKEL = [
  ['Limousine blockiert halbe Strasse', 'Der reichste Gast der Stadt hat das Casino besucht. Drei Taxis mussten umkehren, weil seine Limousine länger ist als der ganze Gehweg. Er selbst hat davon nichts bemerkt.'],
  ['Vier Leibwächter, ein Lächeln', 'Ohne Begleitung geht der reichste Gast der Stadt nirgends hin. Im Casino standen seine vier Leibwächter die ganze Zeit stramm. Einer soll kurz gelächelt haben, er streitet es ab.'],
  ['Trinkgeld mit zu vielen Nullen', 'Das Personal zählte dreimal nach und holte dann einen Taschenrechner. Der reichste Gast der Stadt fand den Betrag ganz normal. „Das ist mein Kleingeld“, sagte er beim Hinausgehen.'],
  ['Er kam, sah und setzte', 'Kaum war er durch die Tür, wurde es im ganzen Haus still. Dann setzte der reichste Gast der Stadt so viel, dass nebenan jemand das Getränk fallen liess. Er bestellte ihm ein neues.'],
  ['Wer funkelt denn da?', 'Passanten hielten das Licht vor dem Casino für ein Feuerwerk. Es war aber nur der Schmuck des reichsten Gastes der Stadt. Zwei Leute kauften sich danach eine Sonnenbrille.'],
  ['Autogramm auf der Serviette', 'Ein Fan bat den reichsten Gast der Stadt um ein Autogramm. Er unterschrieb auf einer Serviette, aus Gewohnheit mit einem Betrag dazu. Die Bank prüft noch, ob sie gilt.'],
  ['Nächstes Mal kommt der Hund mit', 'Der reichste Gast der Stadt möchte seinen Hund mitbringen. Das Tier trägt ein Halsband mit mehr Steinen als mancher Juwelier. Das Casino hat schon einen Napf bestellt, vergoldet.'],
  ['Der kürzeste Kommentar des Jahres', 'Wir wollten vom reichsten Gast der Stadt wissen, warum er gerade dieses Casino mag. Er überlegte lange. „Der Teppich“, sagte er dann und stieg in die Limousine.'],
];

// nummer: sein wievielter Besuch das war. folgen: was der Artikel fürs Haus heisst
export function artikel(nummer) {
  const [titel, text] = ARTIKEL[(Math.max(1, nummer) - 1) % ARTIKEL.length];
  return { titel, text, folgen: `Jetzt wollen es alle sehen: ${DIA.bonus.dauer / 60} Minuten lang kommen ${DIA.bonus.gaeste * 100} % mehr Gäste.` };
}
