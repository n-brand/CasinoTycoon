import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { ZIMMER, START_ZIMMER, TAG, DRECK, PUTZLOHN, OFFLINE } from '../js/balance.js';
import { lesen, schreiben } from '../js/speicher.js';
import { zufall } from '../tools/simulation.js';

const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);
const niemand = () => 0.9999999; // so kommt nie ein Gast. Darum darf auch der Diamant-VIP nicht kommen: Mit immer derselben Zahl fände der Automat nie eine Niete für ihn
const warten = (s, sekunden, rng = niemand) => { for (let i = 0; i < sekunden * 10; i++) sp.schritt(s, 0.1, rng); };
const neu = () => { const s = sp.neuerSpielstand(); s.dia.kommt = Infinity; return s; };
const mitZimmern = (n) => { const s = neu(); s.kasse = 1e18; while (s.zimmer.length < n) sp.zimmerKaufen(s); return s; };
const alleZimmer = () => mitZimmern(ZIMMER.length);

test('Dreck: am Anfang ist alles sehr dreckig, ein gekauftes Zimmer sauber, nach einem Tag dreckig, nach zweien noch dreckiger', () => {
  const s = neu();
  assert.equal(s.zimmer.length, START_ZIMMER);
  s.zimmer.forEach((_, i) => assert.equal(sp.dreckstufe(s, i), 2, ZIMMER[i].id));
  s.kasse = 1e9;
  sp.zimmerKaufen(s);
  const letztes = s.zimmer.length - 1;
  assert.equal(sp.dreckstufe(s, letztes), 0);
  warten(s, TAG.sekunden - 2);
  assert.equal(sp.dreckstufe(s, letztes), 0, 'kurz vor Ablauf des ersten Tages');
  warten(s, 4);
  assert.equal(sp.dreckstufe(s, letztes), 1, 'nach einem Tag');
  warten(s, TAG.sekunden);
  assert.equal(sp.dreckstufe(s, letztes), 2, 'nach zwei Tagen');
  warten(s, 3 * TAG.sekunden);
  assert.equal(sp.dreckstufe(s, letztes), 2);
  assert.ok(s.zimmer.every((z) => z.dreck <= DRECK.hoechstens));
});

test('Putzkraft: macht nach und nach sauber und hält es sauber, nach dem Entlassen ist es in einem Tag wieder dreckig', () => {
  const s = neu();
  sp.putzkraftSetzen(s, 0, true);
  warten(s, 30);
  assert.equal(sp.dreckstufe(s, 0), 2, 'es dauert etwas');
  warten(s, 30);
  assert.equal(sp.dreckstufe(s, 0), 1);
  warten(s, 30);
  assert.equal(sp.dreckstufe(s, 0), 0);
  warten(s, 60);
  assert.equal(s.zimmer[0].dreck, 0, 'blitzblank');
  assert.equal(sp.dreckstufe(s, 1), 2, 'andere Zimmer haben nichts davon');
  warten(s, 2 * TAG.sekunden);
  assert.equal(s.zimmer[0].dreck, 0, 'bleibt sauber');
  sp.putzkraftSetzen(s, 0, false);
  warten(s, TAG.sekunden - 2);
  assert.equal(sp.dreckstufe(s, 0), 0);
  warten(s, 4);
  assert.equal(sp.dreckstufe(s, 0), 1);
  warten(s, TAG.sekunden);
  assert.equal(sp.dreckstufe(s, 0), 2);
});

test('Dreck senkt, wie viele Gäste kommen und wie lange sie bleiben, bei Eingang und Toiletten die Wirkung aufs Haus', () => {
  const s = alleZimmer(), werte = (stufe) => { for (const z of s.zimmer) z.dreck = stufe; return { gaeste: s.zimmer.map((_, i) => sp.gaesteProSekunde(s, i)), runden: s.zimmer.map((_, i) => sp.rundenJeGast(s, i)), vip: sp.vipAnteil(s), zufrieden: sp.zufriedenheit(s) }; };
  for (const z of s.zimmer) z.stufen.getraenke = 'getraenke' in ZIMMER[s.zimmer.indexOf(z)].stufen ? 6 : 0;
  const sauber = werte(0);
  for (const stufe of [1, 2]) {
    const dreckig = werte(stufe);
    ZIMMER.forEach(({ id, art }, i) => {
      nah(dreckig.gaeste[i] / sauber.gaeste[i], 1 - DRECK.gaeste * stufe, 1e-9, `${id}, Stufe ${stufe}: Gäste`);
      if (art !== 'service') nah(dreckig.runden[i] / sauber.runden[i], 1 - DRECK.bleiben * stufe, 1e-9, `${id}, Stufe ${stufe}: Runden`);
    });
    nah(dreckig.vip / sauber.vip, 1 - DRECK.gaeste * stufe, 1e-9, 'Eingang');
    nah(dreckig.zufrieden / sauber.zufrieden, 1 - DRECK.gaeste * stufe, 1e-9, 'Toiletten');
  }
});

test('Dreck im Spiel gemessen: im sauberen Zimmer kommen mehr Leute und sie spielen länger', () => {
  const messen = (sauber) => {
    const s = neu();
    s.zimmer.forEach((z, i) => { z.einheiten = i ? 0 : 14; });
    s.zimmer[0].groesse = 5;
    s.kasse = 1e9;
    if (sauber) { s.zimmer[0].dreck = 0; sp.putzkraftSetzen(s, 0, true); }
    warten(s, 6000, zufall(5));
    return { besucher: s.zimmer[0].naechsterGast - 1, runden: s.statistik.gaeste.runden / s.statistik.gegangen.genug };
  };
  const sauber = messen(true), dreckig = messen(false);
  nah(dreckig.besucher / sauber.besucher, 0.7, 0.07, 'Besucher');
  nah(dreckig.runden / sauber.runden, 0.8, 0.1, 'Runden je Gast');
});

test('Selbst putzen: zehn Klicks machen ein ganz verdrecktes Zimmer sauber, nach vieren ist es nur noch dreckig, nach sieben sauber', () => {
  const s = sp.neuerSpielstand(), stufen = [];
  for (let k = 0; k < 10; k++) { sp.selbstPutzen(s, 0); stufen.push(sp.dreckstufe(s, 0)); }
  assert.deepEqual(stufen, [2, 2, 2, 1, 1, 1, 0, 0, 0, 0]);
  assert.equal(s.zimmer[0].dreck, 0);
  assert.ok(s.zimmer[1].dreck === DRECK.hoechstens && s.kasse === sp.neuerSpielstand().kasse, 'nur dieses Zimmer, und es kostet nichts');
  sp.selbstPutzen(s, 0);
  assert.equal(s.zimmer[0].dreck, 0, 'sauberer als sauber geht nicht');
  s.zimmer[0].dreck = DRECK.jeKlick * 1.3; sp.selbstPutzen(s, 0);
  assert.equal(s.zimmer[0].dreck, 0, 'der letzte Klick nimmt mit, was inzwischen dazukam');
});

test('Lohn: fester Betrag pro Minute, bei jeder Vergrösserung mehr, und die Kasse geht nie ins Minus', () => {
  const s = alleZimmer();
  s.zimmer.forEach((z, i) => {
    const klein = sp.putzlohn(s, i);
    assert.ok(klein > 0, ZIMMER[i].id);
    z.stufen.einsatz = 'einsatz' in ZIMMER[i].stufen ? 50 : 0;
    assert.equal(sp.putzlohn(s, i), klein, `${ZIMMER[i].id}: hängt nicht vom Einkommen ab`);
    const groesser = ZIMMER[i].plaetze.length > 1 ? 'groesse' : 'einheiten'; // der Eingang wächst mit seinen Einheiten
    z[groesser] += 1;
    nah(sp.putzlohn(s, i) / klein, PUTZLOHN.jeGroesse, 1e-9, ZIMMER[i].id);
  });
  const t = neu(), jeMinute = sp.putzlohn(t, 0);
  t.kasse = 100;
  sp.putzkraftSetzen(t, 0, true);
  warten(t, 60);
  nah(t.kasse, 100 - jeMinute, 0.01, 'nach einer Minute');
  nah(t.tag.ausgegeben, jeMinute, 0.01, 'zählt zu den Ausgaben des Tages');
  nah(sp.loehne(t) * 60, jeMinute, 1e-9, 'Löhne im ganzen Haus');
  t.kasse = 0.01;
  warten(t, 120);
  assert.equal(t.kasse, 0);
  assert.equal(sp.dreckstufe(t, 0), 0, 'geputzt wird trotzdem');
});

test('Angezeigt wird, was die Putzkraft im ganzen Haus bringt, nach Abzug des Lohns', () => {
  const s = alleZimmer();
  s.zimmer.forEach((_, i) => {
    for (const z of s.zimmer) z.dreck = 0;
    const sauber = sp.erwarteteEinnahmen(s);
    s.zimmer[i].dreck = DRECK.hoechstens;
    const dreckig = sp.erwarteteEinnahmen(s), soll = sauber - dreckig - sp.putzlohn(s, i) / 60;
    for (const dreck of [0, 1, DRECK.hoechstens]) { s.zimmer[i].dreck = dreck; nah(sp.bringtPutzkraft(s, i), soll, Math.abs(sauber) * 1e-9, `${ZIMMER[i].id} bei ${dreck}`); }
  });
  const t = neu(), wc = sp.nummer('toiletten');
  t.zimmer.forEach((_, i) => { if (i !== wc) assert.ok(sp.bringtPutzkraft(t, i) > 0, `${ZIMMER[i].id}: lohnt sich von Anfang an`); });
  Object.assign(t.zimmer[wc], { einheiten: 3 });
  assert.ok(sp.bringtPutzkraft(t, wc) > 0, 'Toiletten: lohnt sich, sobald sie etwas ausgebaut sind');
});

test('Dreck wird gemeldet, sobald er schlimmer wird, aber nicht am Anfang und nicht beim Putzen', () => {
  const s = mitZimmern(START_ZIMMER + 1), letztes = START_ZIMMER, gemeldet = [];
  sp.putzkraftSetzen(s, 0, true);
  for (let i = 0; i < 2.5 * TAG.sekunden * 10; i++) gemeldet.push(...sp.schritt(s, 0.1, niemand).filter((e) => e.art === 'dreck'));
  assert.deepEqual(gemeldet, [{ art: 'dreck', zimmer: letztes, stufe: 1 }, { art: 'dreck', zimmer: letztes, stufe: 2 }]);
});

test('Speichern: Dreck und Putzkraft bleiben, ältere Spielstände sind sauber, Unsinn wird begrenzt', () => {
  const s = sp.neuerSpielstand();
  sp.putzkraftSetzen(s, 2, true);
  s.zimmer[1].dreck = 1.5;
  assert.deepEqual(lesen(schreiben(s, 1)).stand, s);
  const alt = JSON.parse(schreiben(s, 1));
  for (const z of alt.stand.zimmer) { delete z.dreck; delete z.putzkraft; }
  assert.ok(lesen(JSON.stringify(alt)).stand.zimmer.every((z) => z.dreck === 0 && z.putzkraft === false));
  alt.stand.zimmer[0].dreck = 99;
  alt.stand.zimmer[1].dreck = 'viel';
  alt.stand.zimmer[1].putzkraft = 'ja';
  const { zimmer } = lesen(JSON.stringify(alt)).stand;
  assert.deepEqual([zimmer[0].dreck, zimmer[1].dreck, zimmer[1].putzkraft], [DRECK.hoechstens, 0, false]);
});

test('Offline: Löhne sind schon abgezogen, und es wird nichts dreckiger', () => {
  const s = sp.neuerSpielstand();
  for (const z of s.zimmer) z.dreck = 0;
  const ohne = sp.offlineGutschreiben(structuredClone(s), OFFLINE.maxSekunden);
  s.zimmer.forEach((_, i) => sp.putzkraftSetzen(s, i, true));
  const mit = sp.offlineGutschreiben(s, OFFLINE.maxSekunden);
  assert.ok(mit > 0 && mit < ohne);
  assert.ok(s.zimmer.every((z) => z.dreck === 0));
  const teuer = sp.neuerSpielstand();
  teuer.zimmer[0].groesse = 5;
  sp.putzkraftSetzen(teuer, 0, true);
  assert.equal(sp.offlineGutschreiben(teuer, OFFLINE.maxSekunden), 0, 'nie ein Minus');
});
