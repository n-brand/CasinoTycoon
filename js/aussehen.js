// Welches Aussehen gehört zu welchem Ausbau? Reine Rechnung aus den Stufen, im Spielstand steht nichts davon.
import { GENERATIONEN, TRABANTEN } from './balance.js';

// 0 bis 5, null = dieses Zimmer hat keine Generationen
export function generation(id, stufen) {
  const g = GENERATIONEN[id];
  return g ? g.ab.findLastIndex((ab) => stufen[g.durch] >= ab) : null;
}

export function trabanten(id, stufen) {
  const g = GENERATIONEN[id], { ab, alle, je, hoechstens } = TRABANTEN, stufe = g ? stufen[g.durch] : 0;
  return stufe < ab ? 0 : Math.min(hoechstens, (Math.floor((stufe - ab) / alle) + 1) * je);
}

// Was als Nächstes dazukommt: { ab: Stufe, name }, null = nichts mehr oder diese Verbesserung ändert das Aussehen nicht
export function naechstesNeues(id, verbesserung, stufe) {
  const g = GENERATIONEN[id];
  if (g?.durch !== verbesserung) return null;
  const n = g.ab.findIndex((ab) => ab > stufe);
  if (n > 0) return { ab: g.ab[n], name: g.namen[n] };
  const { ab, alle, je, hoechstens } = TRABANTEN, naechste = Math.max(ab, ab + (Math.floor((stufe - ab) / alle) + 1) * alle);
  return naechste <= ab + (hoechstens / je - 1) * alle ? { ab: naechste, name: `${je} kleine Diamanten mehr` } : null;
}
