import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { DIA, ZIMMER } from '../js/balance.js';
import { lesen, schreiben } from '../js/speicher.js';
import { artikel } from '../js/zeitung.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const laufen = (s, sekunden, rng, tun) => { for (let i = 0; i < sekunden * 10; i++) for (const e of sp.schritt(s, 0.1, rng)) tun?.(e); };
const MIN = 60;
// Läuft, bis etwas mit dem Diamant-VIP passiert, zurück kommt das Ereignis mit seiner Zeit
function bis(s, was, rng, hoechstens = 40 * MIN) {
  for (let i = 0; i < hoechstens * 10; i++) for (const e of sp.schritt(s, 0.1, rng)) if (e.art === 'dia' && e.was === was) return { ...e, zeit: s.zeit };
  assert.fail(`${was} kommt nicht`);
}
const haus = ({ vorteil = 0.08, dreck = 0, zufrieden = 1 } = {}) => { // sauber oder dreckig, mit so viel Kundenzufriedenheit
  const s = sp.neuerSpielstand();
  s.kasse = 1e6;
  s.zimmer.forEach((z, i) => Object.assign(z, { dreck, putzkraft: !dreck, einheiten: ZIMMER[i].id === 'toiletten' ? Math.round(zufrieden * 10) : z.einheiten, hausvorteil: vorteil }));
  return s;
};

test('Zeitplan: der erste kommt nach 15 Minuten, danach alle 15 Minuten, und man sieht immer, wann', () => {
  const s = haus({ vorteil: 0.25, dreck: 3, zufrieden: 0 }), rng = zufall(3);
  assert.deepEqual(sp.diaNaechster(s), { wann: 15 * MIN });
  laufen(s, 5 * MIN, rng);
  nah(sp.diaNaechster(s).wann, 10 * MIN, 0.2, 'die Zeit läuft');
  const erster = bis(s, 'unterwegs', rng);
  nah(erster.zeit, 15 * MIN, 0.2, 'erster Besuch');
  assert.deepEqual(sp.diaNaechster(s), { da: true });
  const weg = bis(s, 'weg', rng), zweiter = bis(s, 'unterwegs', rng);
  assert.ok(s.dia.note <= 50, `schlechte Bewertung: ${s.dia.note}`);
  nah(zweiter.zeit - weg.zeit, 15 * MIN, 0.2, 'zweiter Besuch, ab dem Moment, in dem der erste weg ist');
});

test('Zeitung: eine Minute nach der Abfahrt, bis dahin ist der nächste Besuch unbekannt', () => {
  const s = haus({ vorteil: 0.02 }), rng = zufall(4);
  sp.diaRufen(s);
  const weg = bis(s, 'weg', rng);
  assert.deepEqual(sp.diaNaechster(s), { unbekannt: true });
  laufen(s, 59, rng, (e) => assert.notEqual(e.was, 'artikel', 'zu früh'));
  assert.deepEqual(sp.diaNaechster(s), { unbekannt: true });
  const zeitung = bis(s, 'artikel', rng, 5);
  nah(zeitung.zeit - weg.zeit, MIN, 0.2, 'eine Minute später');
  assert.ok(sp.diaNaechster(s).wann > 0);
});

test('Bewertung: hängt am Hausvorteil, dazu Sauberkeit und Kundenzufriedenheit', () => {
  const note = (o) => { const s = haus(o), rng = zufall(5); sp.diaRufen(s); bis(s, 'geht', rng); return s.dia.note; };
  assert.equal(note({ vorteil: 0.02 }), 100, 'fair, sauber und zufrieden: volle Punktzahl');
  assert.ok(note({ vorteil: 0.25, dreck: 3, zufrieden: 0 }) < 10, 'Abzocke im Dreck');
  const reihe = [0.02, 0.05, 0.08, 0.12, 0.15, 0.2, 0.25].map((vorteil) => note({ vorteil }));
  for (let i = 1; i < reihe.length; i++) assert.ok(reihe[i] < reihe[i - 1], `mehr Hausvorteil, schlechtere Note: ${reihe}`);
  assert.ok(reihe[0] - reihe.at(-1) >= 50, 'der Hausvorteil zählt am meisten');
  assert.ok(note({ dreck: 1.5 }) < note({}) && note({ dreck: 3 }) < note({ dreck: 1.5 }), 'Dreck');
  assert.ok(note({ zufrieden: 0.3 }) < note({}), 'Kundenzufriedenheit');
});

test('Bewertung: es zählt der Hausvorteil, solange er spielt, nicht was vorher oder nachher eingestellt war', () => {
  const s = haus({ vorteil: 0.02 }), rng = zufall(6);
  sp.diaRufen(s);
  for (const z of s.zimmer) z.hausvorteil = 0.25; // beim Vorfahren
  bis(s, 'spielt', rng);
  for (const z of s.zimmer) z.hausvorteil = 0.02;
  bis(s, 'geht', rng);
  for (const z of s.zimmer) z.hausvorteil = 0.25;
  bis(s, 'artikel', rng);
  assert.equal(s.dia.note, 100);
  const t = haus({ vorteil: 0.02 }); // mitten im Spiel verstellt: der Schnitt zählt
  sp.diaRufen(t);
  bis(t, 'spielt', rng);
  let runden = 0;
  for (let i = 0; i < 40 * MIN * 10 && sp.diaDa(t); i++) for (const e of sp.schritt(t, 0.1, rng)) if (e.art === 'runde' && e.gast.dia && ++runden === 4) for (const z of t.zimmer) z.hausvorteil = 0.25;
  assert.ok(runden > 5 && t.dia.note < 100 && t.dia.note > 20, `${runden} Runden, ${t.dia.note} %`);
});

test('Folgen: über 50 % kommen 5 Minuten lang 50 % mehr Gäste, je 10 % mehr kommt der nächste eine Minute früher', () => {
  for (const [note, frueher] of [[0, 0], [50, 0], [59, 0], [60, 1], [75, 2], [99, 4], [100, 5]]) {
    const s = haus(), rng = () => 0.9999999, vorher = sp.gaesteProSekunde(s, 0);
    Object.assign(s.dia, { kommt: 0, raus: DIA.hinaus - 0.05, note });
    bis(s, 'weg', rng);
    const weg = s.zeit;
    assert.equal(sp.gaesteProSekunde(s, 0), vorher, 'vor dem Artikel ändert sich nichts');
    bis(s, 'artikel', rng);
    nah(sp.gaesteProSekunde(s, 0) / vorher, note > 50 ? 1.5 : 1, 1e-9, `${note} %: Gäste`);
    nah(sp.diaNaechster(s).wann, (14 - frueher) * MIN, 0.3, `${note} %: noch so lange`);
    laufen(s, 5 * MIN - 1, rng);
    nah(sp.gaesteProSekunde(s, 0) / vorher, note > 50 ? 1.5 : 1, 1e-9, `${note} %: kurz vor Schluss`);
    laufen(s, 2, rng);
    assert.equal(sp.gaesteProSekunde(s, 0), vorher, `${note} %: danach wieder normal`);
    nah(bis(s, 'unterwegs', rng).zeit - weg, (15 - frueher) * MIN, 0.3, `${note} %: nächster Besuch`);
  }
});

test('Zeitungsartikel: nennt Note, Gründe und Folgen, und lobt nie, was schlecht war', () => {
  const gut = artikel({ note: 100, vorteil: 0.02, dreck: 0, zufrieden: 1.2, gewonnen: 5e6, verloren: 0, nummer: 1 }), schlecht = artikel({ note: 5, vorteil: 0.25, dreck: 2, zufrieden: 0, gewonnen: 0, verloren: 3e6, nummer: 2 });
  for (const a of [gut, schlecht]) { assert.ok(a.titel && a.text.length >= 3 && a.folgen.length); assert.ok(!JSON.stringify(a).match(/undefined|NaN|null/)); }
  assert.match(gut.folgen.join(' '), /50 % mehr Gäste.*5 Minuten früher/);
  assert.doesNotMatch(schlecht.folgen.join(' '), /mehr Gäste/);
  assert.match(schlecht.folgen.join(' '), /15 Minuten/);
  assert.match(gut.text.join(' '), /2 % Hausvorteil/);
  assert.match(schlecht.text.join(' '), /25 % Hausvorteil/);
  assert.notEqual(gut.titel, schlecht.titel);
  assert.match(artikel({ note: 60, vorteil: 0.08, dreck: 0, zufrieden: 0.4, gewonnen: 0, verloren: 10, nummer: 1 }).folgen.join(' '), /eine Minute früher/);
});

test('Speichern: Zeitplan, Bonus und offener Artikel bleiben, wer beim Speichern gerade spielte, kommt wieder nach Plan', () => {
  const s = haus({ vorteil: 0.02 }), rng = zufall(9), geladen = () => lesen(schreiben(s, 0)).stand;
  laufen(s, 100, rng);
  nah(geladen().dia.kommt, 15 * MIN - 100, 0.2, 'Zeitplan');
  sp.diaRufen(s);
  bis(s, 'spielt', rng);
  assert.deepEqual(sp.diaNaechster(geladen()), { wann: 15 * MIN }, 'mitten im Spiel gespeichert');
  bis(s, 'weg', rng);
  const g = geladen();
  assert.deepEqual(g.dia, s.dia);
  assert.equal(bis(g, 'artikel', rng, 70).note, 100);
  assert.ok(g.dia.bonus > 0);
  const alt = JSON.parse(schreiben(s, 0));
  alt.stand.dia = { zeit: 0, raus: 0 };
  assert.deepEqual(sp.diaNaechster(lesen(JSON.stringify(alt)).stand), { wann: 15 * MIN }, 'Spielstand von früher');
});

test('Diamant-VIP: fährt nach 5 Sekunden vor, spielt im teuersten Zimmer und setzt 10-mal so viel wie ein VIP', () => {
  const s = sp.neuerSpielstand(), rng = zufall(17), zeiten = {};
  s.kasse = 1e6;
  sp.zimmerKaufen(s);
  const bj = sp.nummer('blackjack');
  s.zimmer[bj].gaeste = Array.from({ length: 6 }, (_, id) => ({ id: 1000 + id, platz: id < 3 ? id : -1, uhr: 0, bilanz: 0, vip: false })); // alles besetzt, andere warten schon
  s.zimmer[sp.nummer('eingang')].stufen.getraenke = 6;
  assert.equal(sp.diaRufen(s), true);
  assert.equal(sp.diaRufen(s), false, 'es ist schon einer unterwegs');
  let einsatz = 0, gebracht = 0, kasseNur = 0;
  for (let k = 0; k < 6000 && !zeiten.geht; k++) {
    for (const e of sp.schritt(s, 0.1, rng)) {
      if (e.art === 'dia') { zeiten[e.was] = s.zeit; if (e.was === 'spielt') assert.equal(e.zimmer, bj); if (e.was === 'geht') gebracht = e.betrag; }
      if (e.art === 'runde' && e.gast.dia) { einsatz = e.einsatz / sp.einsatz(s, bj); kasseNur += e.einnahme; }
    }
  }
  nah(zeiten.ankunft, DIA.anfahrt, 0.11, 'Ankunft');
  assert.equal(DIA.anfahrt, 5);
  assert.ok(zeiten.spielt > zeiten.ankunft && zeiten.geht > zeiten.spielt);
  nah(einsatz, 10 * sp.vipFaktor(s), 1e-9, 'Einsatz');
  nah(gebracht, kasseNur, 1e-6, 'gemeldeter Betrag');
  assert.equal(s.statistik.dias, 1);
  assert.equal(sp.diaDa(s), null);
  assert.ok(s.dia.raus > 0, 'draussen wird er noch abgeholt');
  assert.equal(sp.diaRufen(s), false, 'so lange kommt kein anderer');
  laufen(s, DIA.hinaus + 1, rng);
  assert.equal(s.dia.raus, 0);
  assert.equal(sp.diaRufen(s), true, 'danach darf wieder einer kommen');
  assert.ok(lesen(schreiben(s, 0)).stand.statistik.dias === 1 && lesen(schreiben(s, 0)).stand.dia.zeit > 0);
});
