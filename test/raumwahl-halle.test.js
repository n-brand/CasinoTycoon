// Der gezeigte Raum passt immer zum gewählten Spiel: nach einem Neuanfang mit anderem erstem Spiel, bei jedem Spiel als erstem Raum und nach der Wahl für einen neuen Raum.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { ZIMMER, spieleOrdnen } from '../js/balance.js';
import { zufall } from '../tools/simulation.js';
const { halleBauen } = await import('../js/halle.js');

const halle = halleBauen(behaelter), SPIELE = ZIMMER.filter((z) => z.art === 'spiel').map((z) => z.id), NAMEN = new Map(ZIMMER.map((z) => [z.id, z.name.toUpperCase()]));
function lesen() { // alles, was irgendwo geschrieben steht
  const texte = new Set();
  B.szene.traverse((o) => { for (const m of [o.material].flat()) for (const t of m?.map?.image?.texte ?? []) texte.add(t); });
  return texte;
}
function imRaum() { // was auf dem Schild steht, und wie viele Automaten, Tische oder Tribünen dastehen
  const texte = lesen();
  let geraete = 0;
  B.szene.traverse((o) => { if (o.userData.umriss || o.userData.felder) geraete++; });
  return { schild: SPIELE.filter((id) => texte.has(NAMEN.get(id))), geraete };
}
const stimmt = ({ schild, geraete }, wahl, einheiten) => { // höchstens eines mehr: der eigene Automat oder die Rennbahn
  assert.deepEqual(schild, [wahl], `${wahl}: Schild`);
  assert.ok(geraete === einheiten || geraete === einheiten + 1, `${wahl}: ${geraete} Geräte statt ${einheiten}`);
};

test('Neuanfang: Jedes Spiel kann im ersten Raum stehen, und nach dem Zurücksetzen steht wirklich das neue da', () => {
  for (const wahl of [...SPIELE, 'automaten', 'rennen']) {
    const s = sp.neuerSpielstand([wahl]), rng = zufall(3);
    halle.zeichnen(s);
    laufen(0.1);
    stimmt(imRaum(), wahl, s.zimmer[0].einheiten);
    for (let n = 0; n < 900; n++) { for (const e of sp.schritt(s, 0.1, rng)) halle.ereignis(e); if (n % 3 === 0) { halle.zeichnen(s); laufen(0.1); } }
    assert.ok(s.statistik.gaeste.runden > 0 && s.kasse > 30, `${wahl}: nach anderthalb Minuten hat jemand gespielt, Kasse ${s.kasse}`);
  }
});

test('Eingang: Die Plakate am Haus werben für die eigenen Spiele und die Bar, nie für eines, das man nicht hat', () => {
  const plakate = (wahl, mehr = []) => {
    const s = sp.neuerSpielstand(wahl), i = sp.nummer('eingang');
    s.kasse = 1e30;
    for (const spiel of mehr) assert.ok(sp.zimmerKaufen(s, spiel));
    s.zimmer[i].einheiten = 3; // Lichterfassade mit Schaukästen
    s.aktuell = i;
    halle.zeichnen(s);
    laufen(0.1);
    const texte = lesen();
    return [...SPIELE, 'bar'].filter((id) => texte.has(id === 'automaten' ? 'SLOTS' : id.toUpperCase()));
  };
  assert.deepEqual(plakate(['rennen', 'crash']), ['crash', 'rennen', 'bar']);
  halle.zeichnen(sp.neuerSpielstand());
  assert.deepEqual(plakate(['poker', 'crash'], ['crash', 'automaten', 'roulette']), ['automaten', 'roulette', 'crash', 'bar'], 'höchstens vier, die neuesten');
  spieleOrdnen();
});

test('Neuer Raum: Nach der Wahl steht das gewählte Spiel da, die offenen Räume bleiben, wie sie sind', () => {
  const s = sp.neuerSpielstand(['rennen', 'crash']);
  s.kasse = 1e30;
  halle.zeichnen(s); laufen(0.1);
  for (const wahl of ['crash', 'poker', 'blackjack']) {
    assert.ok(sp.zimmerKaufen(s, wahl));
    halle.zeichnen(s); laufen(0.1);
    stimmt(imRaum(), wahl, s.zimmer.at(-1).einheiten);
  }
  for (const [i, wahl] of [[0, 'rennen'], [4, 'crash'], [5, 'poker']]) { s.aktuell = i; halle.zeichnen(s); laufen(0.1); assert.deepEqual(imRaum().schild, [wahl]); }
  spieleOrdnen();
});
