import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { DIA, ZIMMER } from '../js/balance.js';
import { lesen, schreiben } from '../js/speicher.js';
import { artikel, ARTIKEL } from '../js/zeitung.js';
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

test('Zeitplan: der erste kommt nach 15 Minuten, danach alle 15 Minuten, egal wie es im Haus aussieht', () => {
  for (const o of [{ vorteil: 0.25, dreck: 3, zufrieden: 0 }, { vorteil: 0.02 }]) {
    const s = haus(o), rng = zufall(3);
    laufen(s, 5 * MIN, rng);
    nah(s.dia.kommt, 10 * MIN, 0.2, 'die Zeit läuft');
    nah(bis(s, 'unterwegs', rng).zeit, 15 * MIN, 0.2, 'erster Besuch');
    assert.ok(sp.diaImHaus(s));
    const weg = bis(s, 'weg', rng);
    assert.ok(!sp.diaImHaus(s));
    nah(bis(s, 'unterwegs', rng).zeit - weg.zeit, 15 * MIN, 0.2, 'zweiter Besuch, ab dem Moment, in dem der erste weg ist');
  }
});

test('Zeitung: eine Minute nach der Abfahrt', () => {
  const s = haus(), rng = zufall(4);
  sp.diaRufen(s);
  const weg = bis(s, 'weg', rng);
  laufen(s, 59, rng, (e) => assert.notEqual(e.was, 'artikel', 'zu früh'));
  nah(bis(s, 'artikel', rng, 5).zeit - weg.zeit, MIN, 0.2, 'eine Minute später');
});

test('Bonus: Nach jedem Besuch kommen 5 Minuten lang 50 % mehr Gäste, auch bei viel Hausvorteil', () => {
  for (const vorteil of [0.02, 0.25]) {
    const s = haus({ vorteil }), rng = () => 0.9999999, vorher = sp.gaesteProSekunde(s, 0);
    Object.assign(s.dia, { kommt: 0, raus: DIA.hinaus - 0.05 });
    bis(s, 'weg', rng);
    assert.equal(sp.gaesteProSekunde(s, 0), vorher, 'vor dem Artikel ändert sich nichts');
    bis(s, 'artikel', rng);
    nah(sp.gaesteProSekunde(s, 0) / vorher, 1.5, 1e-9, 'mehr Gäste');
    laufen(s, 5 * MIN - 1, rng);
    nah(sp.gaesteProSekunde(s, 0) / vorher, 1.5, 1e-9, 'kurz vor Schluss');
    laufen(s, 2, rng);
    assert.equal(sp.gaesteProSekunde(s, 0), vorher, 'danach wieder normal');
  }
});

test('Zeitungsartikel: acht verschiedene der Reihe nach, ab dem neunten Besuch wieder von vorne', () => {
  const alle = Array.from({ length: 17 }, (_, n) => artikel(n + 1));
  assert.equal(ARTIKEL.length, 8);
  for (const teil of ['titel', 'text']) assert.equal(new Set(alle.map((a) => a[teil])).size, 8, `${teil}: keiner doppelt`);
  assert.deepEqual([alle[8], alle[15], alle[16]], [alle[0], alle[7], alle[0]]);
  for (const { titel, text, folgen } of alle) {
    assert.ok(titel.length <= 40 && text.length <= 220, `${titel}: kurz genug für die Meldung und das Handy`);
    assert.match(folgen, /5 Minuten lang kommen 50 % mehr Gäste/);
    assert.ok(!/ß|undefined/.test(titel + text + folgen) && !ZIMMER.some((z) => z.art === 'spiel' && (titel + text).includes(z.name)), `${titel}: nennt kein Spiel, das es vielleicht gar nicht gibt`);
  }
  assert.ok(artikel(0).titel, 'auch wenn die Statistik fehlt');
});

test('Speichern: Zeitplan, Bonus und offener Artikel bleiben, wer beim Speichern gerade spielte, kommt wieder nach Plan', () => {
  const s = haus({ vorteil: 0.02 }), rng = zufall(9), geladen = () => lesen(schreiben(s, 0)).stand;
  laufen(s, 100, rng);
  nah(geladen().dia.kommt, 15 * MIN - 100, 0.2, 'Zeitplan');
  sp.diaRufen(s);
  bis(s, 'spielt', rng);
  assert.deepEqual([sp.diaImHaus(geladen()), geladen().dia.kommt], [false, 15 * MIN], 'mitten im Spiel gespeichert');
  bis(s, 'weg', rng);
  const g = geladen();
  assert.deepEqual(g.dia, s.dia);
  bis(g, 'artikel', rng, 70);
  assert.ok(g.dia.bonus > 0);
  const alt = JSON.parse(schreiben(s, 0));
  alt.stand.dia = { zeit: 0, raus: 0, note: 80, vorteil: 0.1 };
  assert.deepEqual(lesen(JSON.stringify(alt)).stand.dia, sp.neuerSpielstand().dia, 'Spielstand von früher, die Bewertung fällt weg');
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
