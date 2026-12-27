// Dem Diamant-VIP folgen: wo er gerade ist, wann die Ansicht mitgeht, und was man dabei von ihm sieht.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, bewegung, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { DIA, ZIMMER } from '../js/balance.js';
import { lesen, schreiben } from '../js/speicher.js';
import { folgenBauen } from '../js/folgen.js';
import { zufall } from '../tools/simulation.js';
const { halleBauen } = await import('../js/halle.js');

const EINGANG = sp.nummer('eingang');
function haus() { // ein mittleres Haus, in dem der Diamant-VIP gleich gerufen wird
  const s = sp.neuerSpielstand();
  s.kasse = 1e30; s.raten = 3; s.rivale.besiegt = true;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  s.zimmer.forEach((z, i) => { z.dreck = 0; z.einheiten = Math.max(z.einheiten, Math.min(2, ZIMMER[i].plaetze[z.groesse])); }); // vor die kleine Rennbahn passt nur eine Tribüne
  return s;
}

test('Wo ist er? Erst am Eingang, dann in seinem Zimmer, dann wieder am Eingang, sonst nirgends', () => {
  const s = haus(), rng = zufall(5), orte = [];
  assert.equal(sp.diaOrt(s), null);
  assert.equal(sp.diaFolgen(s, true), false, 'niemand da, dem man folgen könnte');
  sp.diaRufen(s);
  assert.equal(sp.diaFolgen(s, true), true);
  for (let i = 0; i < 20000 && sp.diaOrt(s); i++) { sp.schritt(s, 0.1, rng); const { was, zimmer } = sp.diaOrt(s) ?? { was: 'weg' }, neu = `${was} ${zimmer}`; if (orte.at(-1) !== neu) orte.push(neu); }
  assert.equal(orte.length, 4, orte.join());
  assert.equal(orte[0], `kommt ${EINGANG}`);
  assert.match(orte[1], /^spielt \d/);
  assert.notEqual(orte[1], `spielt ${EINGANG}`);
  assert.deepEqual(orte.slice(2), [`geht ${EINGANG}`, 'weg undefined']);
  assert.equal(s.dia.folgt, false, 'mit seinem Besuch endet auch das Folgen');
  s.dia.folgt = true;
  assert.equal(lesen(schreiben(s, 1)).stand.dia.folgt, false, 'nach dem Laden folgt man niemandem');
});

test('Die Ansicht geht erst mit, wenn er aus dem Bild ist, spätestens nach einigen Sekunden, und nie bei offenem Fenster', () => {
  const wohin = folgenBauen(), z = { zimmer: 2, aktuell: 2, imBild: true, gesperrt: false, zeit: 0 };
  assert.equal(wohin(z), null, 'schon da');
  assert.equal(wohin({ ...z, zimmer: 5, zeit: 10 }), null, 'geht gerade zur Tür');
  assert.equal(wohin({ ...z, zimmer: 5, zeit: 11, imBild: false }), 5, 'aus dem Bild');
  assert.equal(wohin({ ...z, zimmer: 5, zeit: 11.1, imBild: false }), null, 'nur einmal');
  assert.equal(wohin({ ...z, zimmer: 2, aktuell: 5, zeit: 40 }), null);
  assert.equal(wohin({ ...z, zimmer: 2, aktuell: 5, zeit: 45, gesperrt: true, imBild: false }), null, 'ein Fenster ist offen');
  assert.equal(wohin({ ...z, zimmer: 2, aktuell: 5, zeit: 47 }), 2, 'er steht noch in der Tür, aber jetzt reicht es');
  assert.equal(wohin({ ...z, zimmer: 2, aktuell: 0, zeit: 50, imBild: false }), null, 'wer selbst woanders hingeht, wird nicht zurückgeholt');
  assert.equal(wohin({ ...z, zimmer: null, aktuell: 0, zeit: 60, imBild: false }), null);
});

test('Wer ihm folgt, sieht ihn durch die Tür kommen, später sitzt er gleich an seinem Platz', () => {
  const halle = halleBauen(behaelter), dia = () => { let g = null; B.szene.traverse((o) => { if (o.userData.merkmale?.umhang && o.visible) g = o; }); return g; };
  for (const [spaet, gleichDa] of [[1, false], [40, true]]) {
    const s = haus(), rng = zufall(9);
    s.aktuell = 0; halle.zeichnen(s); laufen(0.1);
    sp.diaRufen(s);
    while (sp.diaOrt(s).was !== 'spielt') sp.schritt(s, 0.1, rng);
    const { zimmer, gast } = sp.diaOrt(s);
    for (let i = 0; i < spaet * 10; i++) { gast.uhr = 0; sp.schritt(s, 0.1, rng); } // er bleibt da, weil seine Runde nie zu Ende geht
    s.aktuell = zimmer; halle.zeichnen(s); laufen(0.3); halle.zeichnen(s);
    const anfang = dia()?.position.clone();
    assert.ok(halle.diaImBild(), 'ist im Bild');
    for (let t = 0; t < 14; t += 0.1) { laufen(0.1); halle.zeichnen(s); }
    const weg = anfang ? Math.hypot(dia().position.x - anfang.x, dia().position.z - anfang.z) : 9;
    assert.ok(gleichDa ? weg < 0.3 : weg > 3, `nach ${spaet} s: geht noch ${weg.toFixed(1)} m`);
  }
  const s = haus(); s.aktuell = 0; halle.zeichnen(s); laufen(0.1);
  assert.equal(halle.diaImBild(), false);
});

test('Handy: Die Kamera steht weiter weg als sonst, kommt der Diamant-VIP, geht sie wieder näher, und nur beim Vorfahren und Aussteigen schaut sie genau auf ihn', () => {
  const { clientWidth, clientHeight } = behaelter, halle = halleBauen(behaelter), weit = () => Math.hypot(B.kamera.position.y, B.kamera.position.z);
  const ansehen = (breite, hoehe, s) => { Object.assign(behaelter, { clientWidth: breite, clientHeight: hoehe }); B.anpassen(); s.aktuell = 0; halle.zeichnen(s); laufen(0.1); s.aktuell = EINGANG; halle.zeichnen(s); laufen(0.1); return weit(); };
  try {
    const s = haus(), pc = ansehen(1600, 900, s), handy = ansehen(390, 844, s);
    assert.ok(handy > pc * 1.15, `Handy ${handy.toFixed(1)}, PC ${pc.toFixed(1)}`);
    assert.equal(halle.diaNah(), false);
    const rng = zufall(6), nah = [];
    sp.diaRufen(s);
    for (let t = 0; t < DIA.anfahrt + DIA.hinein; t += 0.1) { sp.schritt(s, 0.1, rng); halle.zeichnen(s); laufen(0.1); if (halle.diaNah()) nah.push(s.dia.zeit); if (Math.abs(t - 3) < 0.05) assert.ok(weit() < handy * 0.9, 'schon vor dem Vorfahren näher'); }
    assert.ok(nah[0] > DIA.anfahrt - 0.7 && nah.at(-1) < DIA.anfahrt + 6.2 && nah.length > 50, `von ${nah[0]} bis ${nah.at(-1)}`);
  } finally { Object.assign(behaelter, { clientWidth, clientHeight }); B.anpassen(); }
});

test('Weniger Bewegung: Verlässt der Diamant-VIP den Raum, gehen seine Leibwächter mit, und das Bild läuft weiter', () => {
  const halle = halleBauen(behaelter), s = haus(), rng = zufall(9), begleitet = () => { let n = 0; B.szene.traverseVisible((o) => { if (o.userData.merkmale?.umhang) n++; }); return n; };
  bewegung.matches = true;
  try {
    sp.diaRufen(s);
    while (sp.diaOrt(s).was !== 'spielt') sp.schritt(s, 0.1, rng);
    s.aktuell = sp.diaOrt(s).zimmer; halle.zeichnen(s); laufen(0.3);
    assert.equal(begleitet(), 1, 'er ist im Raum');
    while (sp.diaOrt(s)?.was === 'spielt') { sp.schritt(s, 0.1, rng); halle.zeichnen(s); laufen(1 / 30); }
    laufen(1);
    assert.equal(begleitet(), 0, 'er ist gegangen');
  } finally { bewegung.matches = false; }
});

test('Limousine: Sie fährt beim Kommen und Wegfahren an keinem Auto an, auch nicht am Taxi', () => {
  const halle = halleBauen(behaelter), KASTEN = { Limousine: [0.86, 3.32], Taxi: [0.84, 1.72] }; // halbe Breite und halbe Länge
  const ecken = (o) => { const [b, l] = KASTEN[o.name], c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y); return [[-b, -l], [b, -l], [b, l], [-b, l]].map(([x, z]) => [o.position.x + x * c + z * s, o.position.z - x * s + z * c]); };
  const abstand = (a, b) => Math.max(...[a, b].flatMap((e) => [0, 1].map((k) => [e[k + 1][0] - e[k][0], e[k + 1][1] - e[k][1]])).map(([x, z]) => { // grösste Lücke auf einer der vier Achsen, unter 0 = Zusammenstoss
    const lang = Math.hypot(x, z), auf = (e) => e.map(([p, q]) => (p * x + q * z) / lang), [m, n] = [auf(a), auf(b)];
    return Math.max(Math.min(...m) - Math.max(...n), Math.min(...n) - Math.max(...m));
  }));
  for (const groesse of [1, 3, 6]) for (const vip of [0, 15]) for (const ab of [false, true]) {
    const s = haus();
    s.zimmer[EINGANG].einheiten = groesse; s.zimmer[EINGANG].stufen.getraenke = vip;
    s.aktuell = 0; halle.zeichnen(s); laufen(0.1);
    s.aktuell = EINGANG;
    let naechste = 9, gesehen = 0;
    for (let t = 0.1; t < (ab ? DIA.hinaus : DIA.anfahrt + DIA.hinein) - 0.1; t += 0.1) {
      Object.assign(s.dia, ab ? { zeit: 0, raus: t } : { zeit: t, raus: 0 });
      halle.zeichnen(s); laufen(0.1);
      const autos = {}; B.szene.traverse((o) => { if (KASTEN[o.name]) autos[o.name] = o; });
      if (!autos.Limousine?.visible) continue;
      gesehen++;
      naechste = Math.min(naechste, abstand(ecken(autos.Limousine), ecken(autos.Taxi)));
    }
    assert.ok(gesehen > 40 && naechste > 0.2, `Grösse ${groesse}, VIP-Eingang ${vip}, ${ab ? 'Abholen' : 'Kommen'}: ${naechste.toFixed(2)} m am Taxi vorbei`);
  }
});

test('Abholen: Auch wer ihm aus dem Zimmer folgt, sieht ihn mit seinen vier Leibwächtern herauskommen', () => {
  const halle = halleBauen(behaelter), s = haus(), rng = zufall(4);
  s.aktuell = 0; halle.zeichnen(s); laufen(0.1);
  sp.diaRufen(s);
  while (sp.diaOrt(s).was !== 'geht') sp.schritt(s, 0.1, rng);
  for (let i = 0; i < 65; i++) sp.schritt(s, 0.1, rng); // so lange schaut man ihm im Zimmer noch nach
  s.aktuell = EINGANG;
  let meiste = 0;
  while (sp.diaOrt(s)) { halle.zeichnen(s); laufen(0.1); let n = 0; B.szene.children.forEach((g) => { if (g.visible && (g.userData.merkmale?.umhang || g.userData.merkmale?.bewaffnet)) n++; }); meiste = Math.max(meiste, n); sp.schritt(s, 0.1, rng); }
  assert.equal(meiste, 5, 'er und vier Leibwächter');
});
