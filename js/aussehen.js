// Welches Aussehen gehört zu welchem Ausbau? Reine Rechnung aus Stufen und Grösse, im Spielstand steht nichts davon.
import { ZIMMER, GENERATIONEN, TRABANTEN, STILE, STILFOLGE, SCHMUCK, FASSADEN } from './balance.js';

// Geräte: 0 bis 5, null = dieses Zimmer hat keine Generationen
export function generation(id, stufen) {
  const g = GENERATIONEN[id];
  return g ? g.ab.findLastIndex((ab) => stufen[g.durch] >= ab) : null;
}

// Wie das Fenster zum Selbstspielen aussieht, 0 bis 5. Tische haben im Raum noch keine Generationen, ihr Fenster wächst mit denselben Schwellen schon mit.
export const spieldesign = (id, stufen) => generation(id, stufen) ?? GENERATIONEN.automaten.ab.findLastIndex((ab) => stufen.einsatz >= ab);

export function trabanten(id, stufen) {
  const g = GENERATIONEN[id], { ab, alle, je, hoechstens } = TRABANTEN, stufe = g ? stufen[g.durch] : 0;
  return stufe < ab ? 0 : Math.min(hoechstens, (Math.floor((stufe - ab) / alle) + 1) * je);
}

// Wände, Boden und Licht: 0 bis 5 je Zimmergrösse (ab 0), null = Zimmer, die sich nicht vergrössern lassen
export const stil = (id, groesse) => STILFOLGE[ZIMMER.find((z) => z.id === id).plaetze.length]?.[groesse] ?? null;

// Welche Liste in SCHMUCK gilt für diese Verbesserung in diesem Zimmer?
const ANDERE = { bar: { getraenke: 'snacks' }, toiletten: { getraenke: 'ausstattung', personal: 'service' }, eingang: { getraenke: 'nichts', personal: 'nichts' } };
const liste = (id, verbesserung) => SCHMUCK[ANDERE[id]?.[verbesserung] ?? verbesserung] ?? [];

// Alles, was mit diesem Ausbau im Zimmer steht
export const schmuck = (id, stufen) => ['werbung', 'getraenke', 'personal'].flatMap((v) => liste(id, v).filter(([ab]) => stufen[v] >= ab).map(([, was]) => was));

// Was als Nächstes dazukommt: { ab: Stufe, name }, null = nichts mehr oder diese Verbesserung ändert das Aussehen nicht. Beim Vergrössern zählt die Grösse ab 0, beim Eingang (einheit) ab 1.
export function naechstesNeues(id, verbesserung, stufe) {
  if (verbesserung === 'einheit') return id === 'eingang' && FASSADEN[stufe] ? { ab: stufe + 1, name: FASSADEN[stufe] } : null;
  if (verbesserung === 'vergroessern') { const n = stil(id, stufe + 1); return n === null ? null : { ab: stufe + 1, name: STILE[n] }; }
  const g = GENERATIONEN[id];
  if (g?.durch !== verbesserung) { const neu = liste(id, verbesserung).find(([ab]) => ab > stufe); return neu ? { ab: neu[0], name: neu[2] } : null; }
  const n = g.ab.findIndex((ab) => ab > stufe);
  if (n > 0) return { ab: g.ab[n], name: g.namen[n] };
  const { ab, alle, je, hoechstens } = TRABANTEN, naechste = Math.max(ab, ab + (Math.floor((stufe - ab) / alle) + 1) * alle);
  return naechste <= ab + (hoechstens / je - 1) * alle ? { ab: naechste, name: `${je} kleine Diamanten mehr` } : null;
}
