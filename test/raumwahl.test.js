// Welches Spiel in welchem Spielraum steht, wählt man selbst. Regeln und Zahlen: docs/raumwahl.md. Viele Reihenfolgen rechnet npm run simulation -- reihenfolgen.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sp from '../js/spiel.js';
import { ZIMMER, START_ZIMMER, RATEN, spieleOrdnen } from '../js/balance.js';
import { ERFOLGE } from '../js/erfolge.js';
import { lesen, schreiben } from '../js/speicher.js';
import { zufall, durchspielen } from '../tools/simulation.js';

const UEBLICH = ['automaten', 'blackjack', 'roulette', 'crash', 'poker', 'rennen', 'mines'], STELLEN = [0, 4, 5, 6, 7, 8, 9]; // so steht es ohne Wahl, und dort stehen die Spielräume in ZIMMER
const nah = (ist, soll, tol, was) => assert.ok(Math.abs(ist - soll) <= tol, `${was}: ${ist} statt ${soll}`);
const spiele = () => ZIMMER.filter((z) => z.art === 'spiel').map((z) => z.id);
const anStelle = (spiel, k) => { const r = UEBLICH.filter((x) => x !== spiel); r.splice(k, 0, spiel); return r; }; // die übliche Reihenfolge, nur dieses Spiel steht an Stelle k
const rng = (seed) => zufall(seed);
function allesOffen(wahl) {
  const s = sp.neuerSpielstand(wahl);
  s.kasse = 1e300;
  while (sp.zimmerKaufen(s));
  for (const z of s.zimmer) z.dreck = 0;
  return s;
}

test('Ohne Wahl steht alles in der üblichen Reihenfolge, mit denselben Zahlen wie immer', () => {
  spieleOrdnen(['rennen', 'crash']);
  spieleOrdnen();
  assert.deepEqual(ZIMMER.map((z) => z.id), ['automaten', 'bar', 'eingang', 'toiletten', 'blackjack', 'roulette', 'crash', 'poker', 'rennen', 'mines']);
  const s = allesOffen(), je = (f) => STELLEN.map((i) => f(i));
  Object.assign(s.zimmer[sp.nummer('toiletten')], { einheiten: 0 });
  assert.deepEqual(je((i) => ZIMMER[i].preis), [0, 1000, 12e3, 150e6, 200e12, 20e18, 500e21]);
  assert.deepEqual(je((i) => sp.einsatz(s, i)), [10, 40, 600, 5e6, 150e9, 36e15, 1e21]);
  assert.deepEqual(je((i) => s.zimmer[i].einheiten), [3, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(je((i) => sp.preis(s, i, 'einheit')), [20, 96, 2400, 5e6, 5e11, 2.4e16, 8e20]);
  assert.deepEqual(je((i) => sp.preis(s, i, 'einsatz')), [12, 58, 1440, 3e6, 3e11, 1.44e16, 4.8e20]);
  assert.deepEqual(je((i) => Number(sp.rundenJeGast(s, i).toFixed(2))), [14.72, 14.72, 14.72, 14.72, 14.72, 2.94, 14.72]);
});

test('Umordnen: Bar, Eingang und Toiletten bleiben stehen, jedes Spiel gibt es einmal, Unsinn wird übergangen', () => {
  assert.deepEqual(spieleOrdnen(['rennen', 'crash']), ['rennen', 'crash']);
  assert.deepEqual(ZIMMER.map((z) => z.id), ['rennen', 'bar', 'eingang', 'toiletten', 'crash', 'automaten', 'blackjack', 'roulette', 'poker', 'mines']);
  assert.deepEqual(spieleOrdnen(['poker', 'poker', 'bar', 'parkplatz', 'gibtsnicht', null, 7, 'rennen']), ['poker', 'rennen']);
  assert.deepEqual(spiele(), ['poker', 'rennen', 'automaten', 'blackjack', 'roulette', 'crash', 'mines']);
  for (const spiel of UEBLICH) for (let k = 0; k < UEBLICH.length; k++) { spieleOrdnen(anStelle(spiel, k)); assert.equal(new Set(ZIMMER.map((z) => z.id)).size, ZIMMER.length); assert.equal(spiele()[k], spiel); }
  spieleOrdnen();
});

test('Preis und Lohn hängen nur daran, der wievielte Raum es ist', () => {
  const zahlen = (wahl) => { const s = allesOffen(wahl); return STELLEN.map((i) => [ZIMMER[i].preis, sp.putzlohn(s, i), ...['einsatz', 'werbung', 'getraenke', 'personal'].map((id) => sp.preis(s, i, id))]); }, ueblich = zahlen();
  for (const spiel of UEBLICH) for (let k = 0; k < UEBLICH.length; k++) assert.deepEqual(zahlen(anStelle(spiel, k)), ueblich, `${spiel} an Stelle ${k + 1}`);
});

test('Erster Raum: beginnt mit so vielen Geräten, wie in die kleinste Grösse passen, höchstens drei, und verdient mit jedem Spiel gleich viel', () => {
  const geraete = {}, soll = sp.erwarteteEinnahmen(sp.neuerSpielstand(), 0);
  for (const spiel of UEBLICH) {
    const s = sp.neuerSpielstand([spiel]);
    geraete[spiel] = s.zimmer[0].einheiten;
    assert.ok(s.zimmer[0].einheiten <= sp.plaetze(s, 0), `${spiel}: alle haben Platz`);
    nah(sp.erwarteteEinnahmen(s, 0) / soll, 1, 0.01, `${spiel} am Anfang`);
  }
  assert.deepEqual(geraete, { automaten: 3, blackjack: 2, roulette: 2, crash: 3, poker: 2, rennen: 1, mines: 3 });
});

test('Neuer Raum: jedes Spiel bringt an jeder Stelle ähnlich viel wie das übliche, nie viel weniger, und voll ausgebaut gleich viel', () => {
  const messen = (spiel, k) => {
    const s = allesOffen(anStelle(spiel, k)), i = STELLEN[k], z = s.zimmer[i], anfang = sp.erwarteteEinnahmen(s, i);
    Object.assign(z, { groesse: ZIMMER[i].plaetze.length - 1, einheiten: ZIMMER[i].plaetze.at(-1) });
    Object.assign(z.stufen, { einsatz: 100, werbung: 15, getraenke: 15, personal: 12 });
    s.raten = RATEN.length;
    let voll = 0;
    for (let h = 0.02; h <= sp.maxHausvorteil(s); h += 0.01) { sp.setzeHausvorteil(s, i, h); voll = Math.max(voll, sp.erwarteteEinnahmen(s, i)); }
    return { anfang, voll };
  };
  for (let k = 0; k < UEBLICH.length; k++) {
    const ueblich = messen(UEBLICH[k], k);
    for (const spiel of UEBLICH) {
      const { anfang, voll } = messen(spiel, k), name = `${spiel} an Stelle ${k + 1}`;
      assert.ok(anfang > ueblich.anfang * 0.8 && anfang < ueblich.anfang * 2.5, `${name} bringt am Anfang ${(anfang / ueblich.anfang).toFixed(2)}-mal so viel`);
      nah(voll / ueblich.voll, 1, 0.15, `${name}, voll ausgebaut`);
    }
  }
});

test('Weitere Geräte: Wer gleich viel Geld in Geräte steckt, hat überall etwa gleich viel davon', () => {
  const sitze = (spiel, k, geld) => { // Anteil des vollen Raums, den man für so viel Geld bekommt
    const s = allesOffen(anStelle(spiel, k)), i = STELLEN[k], z = s.zimmer[i];
    s.kasse = geld;
    while (sp.kaufen(s, i, 'einheit') || (sp.sperre(s, i, 'einheit') === 'platz' && sp.kaufen(s, i, 'vergroessern')));
    return z.einheiten / ZIMMER[i].plaetze.at(-1);
  };
  for (let k = 0; k < UEBLICH.length; k++) for (const spiel of UEBLICH) {
    const eines = sp.preis(allesOffen(), STELLEN[k], 'einheit'), summe = (g) => Array.from({ length: 10 }, (_, n) => sitze(g, k, eines * 10 ** (n * 0.5))).reduce((a, b) => a + b, 0); // Preis des ersten weiteren Geräts bis zum Dreissigtausendfachen
    const verhaeltnis = summe(spiel) / summe(UEBLICH[k]);
    assert.ok(verhaeltnis > 0.7 && verhaeltnis < 1.4, `${spiel} an Stelle ${k + 1}: ${verhaeltnis.toFixed(2)}`);
  }
});

test('Was die Gäste wirklich bringen, passt auch an fremden Stellen zur Erwartung', () => {
  for (const [spiel, k] of [['blackjack', 0], ['roulette', 0], ['crash', 0], ['poker', 0], ['rennen', 0], ['rennen', 3], ['automaten', 3], ['crash', 5], ['mines', 0], ['mines', 4], ['automaten', 6]]) {
    const s = allesOffen(anStelle(spiel, k)), i = STELLEN[k], wuerfel = rng(41 + k);
    s.dia.kommt = Infinity;
    s.zimmer.forEach((z) => { z.putzkraft = true; });
    Object.assign(s.zimmer[i], { groesse: 1, einheiten: ZIMMER[i].plaetze[1] });
    s.kasse = 0;
    // Die Erwartung nimmt einfach das Kleinere aus Andrang und Plätzen. Kommen gerade so viele Leute, wie Platz haben, ist das immer etwas zu viel: Mal bleibt ein Platz frei, mal geht jemand wieder.
    const andrang = (sp.gaesteProSekunde(s, i) * sp.rundenJeGast(s, i) * sp.rundenDauer(s, i)) / sp.sitze(s, i);
    let ist = 0;
    for (let n = 0; n < 60_000; n++) for (const e of sp.schritt(s, 0.1, wuerfel)) if (e.art === 'runde' && e.zimmer === i) ist += e.einnahme;
    nah(ist / 6000 / sp.erwarteteEinnahmen(s, i), 1, andrang > 0.8 && andrang < 1.4 ? 0.3 : 0.18, `${spiel} an Stelle ${k + 1}`);
  }
});

test('Wahl: Die ersten zwei Spiele stehen am Anfang fest, danach wählt man bei jedem neuen Raum, der letzte ergibt sich', () => {
  const s = sp.neuerSpielstand(['rennen', 'crash']), offen = () => ZIMMER.slice(0, s.zimmer.length).filter((z) => z.art === 'spiel').map((z) => z.id);
  assert.deepEqual([s.spiele, offen(), sp.naechstesSpiel(s)], [['rennen', 'crash'], ['rennen'], 'crash']);
  assert.equal(sp.zimmerKaufen(s), false, 'noch kein Geld');
  s.kasse = 2e5;
  assert.ok(sp.zimmerKaufen(s));
  assert.deepEqual([offen(), ZIMMER[s.aktuell].id, sp.naechstesSpiel(s)], [['rennen', 'crash'], 'crash', null], 'ab jetzt wird gefragt');
  assert.deepEqual(sp.freieSpiele(s), ['automaten', 'blackjack', 'roulette', 'poker', 'mines']);
  const vorher = JSON.stringify(s);
  for (const falsch of ['rennen', 'crash', 'bar', 'gibtsnicht']) assert.equal(sp.zimmerKaufen(s, falsch), false, falsch);
  assert.equal(JSON.stringify(s), vorher, 'nichts bezahlt und nichts verändert');
  const kasse = s.kasse;
  assert.ok(sp.zimmerKaufen(s, 'roulette'));
  assert.equal(kasse - s.kasse, 12e3, 'der dritte Raum kostet immer gleich viel');
  s.kasse = 1e30;
  assert.deepEqual([s.spiele, offen(), s.zimmer.at(-1).einheiten], [['rennen', 'crash', 'roulette'], ['rennen', 'crash', 'roulette'], 1]);
  assert.ok(sp.zimmerKaufen(s, 'poker') && sp.zimmerKaufen(s, 'mines') && sp.zimmerKaufen(s, 'automaten'));
  assert.equal(sp.naechstesSpiel(s), 'blackjack', 'nur noch eines übrig');
  assert.ok(sp.zimmerKaufen(s));
  assert.deepEqual([s.spiele, sp.freieSpiele(s), sp.naechstesSpiel(s)], [['rennen', 'crash', 'roulette', 'poker', 'mines', 'automaten', 'blackjack'], [], null]);
  assert.equal(sp.zimmerKaufen(s), false);
});

test('Ziele, Kampf gegen die Spielhalle und Erfolge hängen an der Zahl der Räume, nicht an einem bestimmten Spiel', () => {
  for (const wahl of [['automaten', 'blackjack'], ['blackjack', 'automaten'], ['rennen', 'crash']]) {
    const s = sp.neuerSpielstand(wahl), erreicht = () => sp.erfolgePruefen(s).map((e) => e.id);
    assert.deepEqual(erreicht(), [], `${wahl}: am Anfang noch keiner`);
    s.kasse = 1e30;
    s.raten = 3;
    erreicht();
    assert.equal(sp.rivaleAktiv(s), false);
    sp.zimmerKaufen(s);
    assert.equal(sp.rivaleAktiv(s), true, `${wahl}: mit dem zweiten Spielraum geht es los`);
    assert.deepEqual(erreicht(), ['blackjack']);
    Object.assign(s.zimmer[0], { groesse: 1 });
    sp.kaufen(s, 0, 'einheit');
    assert.deepEqual(erreicht().sort(), ['automat', 'platz']);
  }
  assert.ok(ERFOLGE.every((e) => !/Blackjack|Spielautomat/.test(e.name + e.wie)), 'kein Erfolg nennt ein bestimmtes Spiel');
});

test('Erfolge: Die Million und die Milliarde zählen erst, wenn das Geld gleichzeitig auf dem Konto liegt, und bleiben danach', () => {
  const s = sp.neuerSpielstand(), neu = () => sp.erfolgePruefen(s).map((e) => e.id);
  s.statistik.verdient = 5e9;
  assert.deepEqual(neu(), [], 'verdient und wieder ausgegeben zählt nicht');
  s.kasse = 1e6;
  assert.deepEqual(neu(), ['million']);
  s.kasse = 10;
  assert.deepEqual(neu(), []);
  assert.ok(s.erfolge.million, 'bleibt');
  s.kasse = 1e9;
  assert.deepEqual(neu(), ['milliarde']);
  for (const id of ['million', 'milliarde']) assert.match(ERFOLGE.find((e) => e.id === id).name, /auf dem Konto$/);
});

test('Der Diamant-VIP geht dorthin, wo er im Ganzen am meisten setzt, und bringt in jedem Spiel gleich viel', () => {
  const s = sp.neuerSpielstand(['rennen', 'roulette']);
  s.kasse = 1e6;
  sp.zimmerKaufen(s);
  assert.ok(sp.einsatz(s, 0) > sp.einsatz(s, 4), 'eine Runde Pferderennen kostet hier mehr');
  assert.equal(ZIMMER[sp.diaZimmer(s)].id, 'roulette', 'dafür spielt man am Tisch viel mehr Runden');
  const jeBesuch = (wahl) => { const x = allesOffen(wahl); return STELLEN.map((i) => sp.einsatz(x, i) * sp.rundenJeGast(x, i)); }, ueblich = jeBesuch();
  for (const spiel of UEBLICH) for (let k = 0; k < UEBLICH.length; k++) nah(jeBesuch(anStelle(spiel, k))[k] / ueblich[k], 1, 1e-9, `${spiel} an Stelle ${k + 1}`);
});

test('Cheat: „Alle Räume freischalten“ stellt die übrigen Spiele dahinter, was gewählt war, bleibt', () => {
  const s = sp.neuerSpielstand(['rennen', 'crash']);
  s.kasse = 1e5;
  sp.zimmerKaufen(s);
  sp.zimmerKaufen(s, 'poker');
  s.zimmer[4].stufen.einsatz = 9;
  const vorher = s.zimmer.slice();
  sp.allesFreischalten(s);
  assert.deepEqual(s.spiele, ['rennen', 'crash', 'poker', 'automaten', 'blackjack', 'roulette', 'mines']);
  assert.deepEqual([spiele(), sp.freieSpiele(s), sp.naechstesSpiel(s), s.zimmer.slice(0, 6)], [s.spiele, [], null, vorher]);
  assert.deepEqual(s.zimmer.slice(6).map((z) => z.einheiten), ZIMMER.slice(6).map((z) => z.start), 'mit denselben Geräten, wie wenn man sie kauft');
  const text = schreiben(s, 0);
  spieleOrdnen();
  assert.deepEqual([lesen(text).stand.spiele, spiele()], [s.spiele, s.spiele], 'auch nach dem Laden');
  spieleOrdnen();
});

test('Speichern: die gewählten Spiele bleiben, auch das zweite, das noch nicht offen ist', () => {
  const s = sp.neuerSpielstand(['rennen', 'crash']);
  s.zimmer[0].stufen.einsatz = 7;
  const nachNeustart = (x) => { const text = schreiben(x, 0); spieleOrdnen(); return lesen(text).stand; }, stand = nachNeustart(s);
  assert.deepEqual(stand, s);
  assert.deepEqual([spiele().slice(0, 2), sp.naechstesSpiel(stand)], [['rennen', 'crash'], 'crash']);
  stand.kasse = 1e30;
  sp.zimmerKaufen(stand);
  sp.zimmerKaufen(stand, 'poker');
  const weiter = nachNeustart(stand);
  assert.deepEqual(weiter, stand);
  assert.deepEqual([spiele(), ZIMMER[weiter.aktuell].id, sp.naechstesSpiel(weiter)], [['rennen', 'crash', 'poker', 'automaten', 'blackjack', 'roulette', 'mines'], 'poker', null]);
});

test('Alte Spielstände ohne Wahl behalten ihre Räume, erst bei einem neuen Raum wählt man', () => {
  spieleOrdnen(['rennen', 'crash']); // vorher lief ein anderes Spiel
  const alt = (version, ids) => lesen(JSON.stringify({ stand: { version, kasse: 5, zimmer: ids.map((id, n) => ({ ...(version > 3 ? { id } : {}), einheiten: n + 1 })) } })).stand;
  const drei = alt(4, ['automaten', 'bar', 'eingang', 'toiletten', 'blackjack', 'roulette']);
  assert.deepEqual([spiele(), drei.spiele, drei.zimmer.map((z) => z.einheiten)], [UEBLICH, UEBLICH.slice(0, 3), [1, 2, 3, 4, 5, 6]]);
  assert.equal(sp.naechstesSpiel(drei), null);
  assert.deepEqual(sp.freieSpiele(drei), ['crash', 'poker', 'rennen', 'mines']);
  assert.deepEqual(alt(2, ['automaten', 'blackjack']).spiele, ['automaten', 'blackjack']);
  assert.deepEqual(alt(3, ['automaten', 'blackjack', 'bar', 'roulette', 'toiletten', 'crash']).spiele, UEBLICH.slice(0, 4));
  assert.deepEqual(alt(4, ['automaten', 'bar', 'crash']).spiele, UEBLICH.slice(0, 4), 'was dazwischen fehlt, gibt es geschenkt, wie bisher');
  assert.deepEqual(lesen('{"stand":{"version":1,"kasse":7,"stufen":{"automaten":2}}}').stand.spiele, ['automaten']);
});

test('Unsinn im Speicher führt nie zum Absturz, und was offen ist, bleibt offen', () => {
  const zimmer = ['crash', 'bar', 'eingang', 'toiletten', 'poker'].map((id) => ({ id, einheiten: 2 }));
  for (const unsinn of [[], ['crash', 'crash'], ['gibtsnicht', 5, null, {}, ['rennen']], ['poker', 'crash'], 'crash', 7, {}, null, ['crash', 'poker', 'rennen', 'rennen', 'bar']]) {
    const { stand } = lesen(JSON.stringify({ stand: { version: 4, kasse: 5, aktuell: 4, spiele: unsinn, zimmer } })), name = JSON.stringify(unsinn);
    assert.equal(new Set(stand.spiele).size, stand.spiele.length, name);
    assert.ok(stand.spiele.length >= 2 && stand.spiele.every((id) => UEBLICH.includes(id)), `${name}: ${stand.spiele}`);
    assert.deepEqual(stand.spiele, spiele().slice(0, stand.spiele.length), name);
    if (Array.isArray(unsinn)) assert.deepEqual([stand.zimmer.length, ZIMMER[0].id, ZIMMER[4].id, ZIMMER[stand.aktuell].id], [5, 'crash', 'poker', 'poker'], name);
    stand.kasse = 1e30;
    while (sp.zimmerKaufen(stand));
    for (let n = 0; n < 50; n++) sp.schritt(stand, 0.1, rng(n));
    assert.ok(Number.isFinite(stand.kasse) && stand.zimmer.length === ZIMMER.length, name);
  }
  assert.deepEqual(lesen('{"stand":{"version":4,"spiele":["rennen","crash"]}}').stand.spiele, ['rennen', 'crash'], 'ohne Zimmer');
  spieleOrdnen();
});

test('Tempo: Räume öffnen in jeder Reihenfolge ähnlich schnell wie in der üblichen', () => {
  const zeiten = (name, wahl) => { const { marken } = durchspielen(name, name === 'geplant' ? 1.5 : 3, wahl, true); return [1, 2, 3, 4, 5, 6].map((n) => marken[`zimmer${START_ZIMMER + n}`] / 60); };
  const heute = { geplant: zeiten('geplant'), gemuetlich: zeiten('gemuetlich') }, spannen = [[4, 10], [12, 24], [20, 36], [28, 50], [36, 60], [44, 74]];
  // Eine Stichprobe: jedes Spiel einmal zuerst, dazu die Wahl aus dem Wunsch von Nicolas. Viel mehr rechnet npm run simulation -- reihenfolgen.
  for (const wahl of [['rennen', 'crash'], ['blackjack', 'automaten', 'rennen', 'crash', 'roulette', 'poker'], ['roulette', 'rennen', 'poker'], ['crash', 'poker', 'rennen'], ['mines', 'crash', 'poker'], ['poker', 'rennen', 'mines'], ['automaten', 'rennen', 'roulette', 'poker'], ['rennen', 'poker', 'blackjack']]) {
    for (const name of ['geplant', 'gemuetlich']) zeiten(name, wahl).forEach((min, k) => {
      const daneben = min / heute[name][k] - 1;
      assert.ok(Math.abs(daneben) < 0.25, `${wahl}, ${name}, Raum ${k + 2}: ${min.toFixed(1)} min, ${(daneben * 100).toFixed(0)} % neben ${heute[name][k].toFixed(1)}`);
      if (name === 'geplant') assert.ok(min > spannen[k][0] && min < spannen[k][1], `${wahl}, Raum ${k + 2}: ${min.toFixed(1)} min`);
    });
  }
  spieleOrdnen();
});

test('Ein neuer Stand ohne Wahl beginnt immer mit den Automaten, auch wenn vorher etwas anderes gewählt war', () => {
  sp.neuerSpielstand(['rennen', 'crash']);
  assert.deepEqual([sp.neuerSpielstand().spiele, spiele()], [['automaten'], UEBLICH]);
});
