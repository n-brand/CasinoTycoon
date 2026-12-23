// Zeichnet den Spielstand. Ändert ihn nie selbst, sondern ruft die übergebenen Aktionen auf.
import * as sp from './spiel.js';
import { ZIMMER, AUSBAU, AKTIONEN, RATEN, STIMMUNG, HAUSVORTEIL, RIVALE, FREISPIELE, VIP, EIGENER_EINSATZ } from './balance.js';
import { SPIELE } from './spiele.js';
import { spielBauen } from './selbstspielen.js';
import { VERBESSERUNGSBILD } from './symbole.js';
import { zahl, geld, kosten, prozent, dauer, faktorText } from './zahlen.js';

export { geld } from './zahlen.js';
const $ = (id) => document.getElementById(id);
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const balken = (el, anteil) => {
  el.firstElementChild.style.transform = `scaleX(${anteil})`;
  if (el.hasAttribute('role')) el.setAttribute('aria-valuenow', Math.floor(anteil * 100));
};

// Geldwerte pro Minute ändern sich ständig ein wenig. Neu gerechnet wird nur alle paar Sekunden oder wenn sich "stand" ändert.
const RUHE = 4000, gemerkt = new Map();
function ruhigerWert(name, stand, rechnen) {
  const alt = gemerkt.get(name), jetzt = Date.now();
  if (alt && alt.stand === stand && jetzt - alt.zeit < RUHE) return alt.wert;
  const wert = rechnen();
  gemerkt.set(name, { stand, zeit: jetzt, wert });
  return wert;
}
const ausbauStand = (s) => JSON.stringify([Object.values(s.aktionen).map((rest) => rest > 0), s.raten, s.rivale.besiegt, s.zimmer.map((z) => [z.einheiten, z.hausvorteil, ...Object.values(z.stufen)])]);
const proMinute = (n) => `${geld(n * 60)} pro Minute`;

const REGLER = ['gesamt', 'musik', 'effekte'];
const REITER = ['ausbau', 'spielen', 'cheats'];
const CHEAT_BETRAEGE = [1e6, 1e9, 1e12, 1e18, 1e24];
const MENGEN = [[1, '1'], [10, '10'], [Infinity, 'Max.']];
const KAEUFE = ['einheit', 'vergroessern', ...sp.STUFEN];
const SPIELNAME = { automat: 'Spielautomat', blackjack: 'Blackjack', roulette: 'Roulette', crash: 'Crash', poker: 'Poker' };
const SPIELHINWEIS = {
  automat: 'Der Hausvorteil ändert die Chancen, die Gewinne bleiben gleich.',
  blackjack: 'Näher an 21 als der Dealer gewinnt. Er zieht bis 17, ein Ass zählt 1 oder 11. Die Chancen gelten, wenn du dem Tipp folgst. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
  roulette: 'Das Rad hat 37 gleich wahrscheinliche Zahlen. Der Hausvorteil ändert nur den Gewinn, nie das Rad.',
  crash: 'Der Faktor steigt, bis er abstürzt. Jeder Ausstieg ist im Schnitt gleich gut. Wechselst du den Tab, steigst du automatisch aus.',
  poker: 'Fünf Karten aus einem frischen Deck, bezahlt wird nach Blatt. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
};

const VORTEIL = {
  bar: 'Gäste kaufen Getränke. ',
  eingang: `Zieht VIPs an, die ${VIP.einsatzMal}-mal so viel setzen. `,
  toiletten: 'Erhöht die Kundenzufriedenheit: höhere Einsätze und Trinkgeld. ',
  parkplatz: 'Gäste zahlen Parkgebühr, und in alle Zimmer kommen mehr Gäste. ',
};

let raum;
const aktionszeilen = {}, kaufzeilen = {}, zimmerKnoepfe = [], einsatzKnoepfe = [], mengenKnoepfe = [];
let bueroOffen = false, reiter = 'ausbau', letztesZimmer = -1; // Das Büro ist nur eine Ansicht, die Spiellogik kennt es nicht
let einsatzProzent = 5, menge = 1, spiel = null, spielZimmer = -1, tabelleFuer = '';

const knopfBauen = (eltern, klick, klasse = '') => {
  const k = document.createElement('button');
  k.type = 'button';
  if (klasse) k.className = klasse;
  k.addEventListener('click', klick);
  eltern.append(k);
  return k;
};

let aktion, bueroKnopf;
function bereicheZeigen() {
  for (const r of REITER) {
    $(`reiter-${r}`).setAttribute('aria-selected', r === reiter);
    $(`feld-${r}`).hidden = bueroOffen || r !== reiter;
  }
  $('reiter').hidden = bueroOffen;
  $('feld-statistik').hidden = $('feld-aktionen').hidden = $('uebersichtKarte').hidden = !bueroOffen;
  if (bueroOffen) $('vorteilKarte').hidden = $('zufriedenKarte').hidden = true;
  raum.eigenerAutomat(!bueroOffen && reiter === 'spielen');
}
export function aufbauen(aktionen, raumBauen) {
  aktion = aktionen;
  raum = raumBauen($('halle'));
  bueroKnopf = knopfBauen($('zimmer'), () => { bueroOffen = true; bereicheZeigen(); aktionen.neuZeichnen(); });
  bueroKnopf.innerHTML = '<b>Büro</b><span>Aktionen und Statistik</span>';
  // Leiste: Büro, dann die Zimmer ohne Einnahmen, dann der Rest in der Reihenfolge der Freischaltung
  const reihe = ZIMMER.map((_, i) => i).sort((a, b) => (ZIMMER[b].art === 'service') - (ZIMMER[a].art === 'service'));
  reihe.forEach((i) => {
    const el = knopfBauen($('zimmer'), () => { bueroOffen = false; bereicheZeigen(); aktionen.zimmer(i); });
    el.innerHTML = '<b></b><span></span>';
    zimmerKnoepfe[i] = el;
  });
  for (const [wert, text] of MENGEN) {
    const el = knopfBauen($('menge'), () => { menge = wert; aktionen.neuZeichnen(); });
    el.textContent = text === 'Max.' ? text : `×${text}`;
    mengenKnoepfe.push({ el, wert });
  }
  for (const a of AKTIONEN) {
    const zeile = document.createElement('div');
    zeile.className = 'kauf';
    zeile.innerHTML = `<span class="bild">${VERBESSERUNGSBILD[a.id]}</span><div><b>${a.name}</b><p>${a.zweck}</p><p class="wirkung"></p><p class="bringt"></p></div>`;
    const wirkung = a.gaeste ? `Neue Gäste: +${zahl(a.gaeste * 100)} %` : a.einsatz ? `Einsätze: +${zahl(a.einsatz * 100)} %` : `Kundenzufriedenheit: +${zahl(a.zufriedenheit * 100)} %`;
    zeile.querySelector('.wirkung').textContent = `${wirkung}, ${zahl(a.dauer / 60)} Minuten lang`;
    aktionszeilen[a.id] = { knopf: knopfBauen(zeile, () => aktionen.aktion(a.id), 'haupt'), geld: zeile.querySelector('.bringt') };
    $('aktionen').append(zeile);
  }
  for (const id of KAEUFE) {
    const zeile = document.createElement('div');
    zeile.className = 'kauf';
    zeile.innerHTML = '<span class="bild"></span><div><b></b><p></p><p class="wirkung"></p><p class="bringt"></p><small></small></div>';
    const knopf = knopfBauen(zeile, () => aktionen.kaufen(id, menge), 'haupt');
    kaufzeilen[id] = { knopf, bild: zeile.querySelector('.bild'), name: zeile.querySelector('b'), text: zeile.querySelector('p'), wirkung: zeile.querySelector('.wirkung'), geld: zeile.querySelector('.bringt'), stufe: zeile.querySelector('small') };
    if (id !== 'einheit') kaufzeilen[id].bild.innerHTML = VERBESSERUNGSBILD[id];
    $('verbesserungen').append(zeile);
  }
  const einsatzSetzen = (p) => { einsatzProzent = Math.min(EIGENER_EINSATZ.max, Math.max(1, p)); aktionen.neuZeichnen(); };
  for (const p of [...EIGENER_EINSATZ.schnell, EIGENER_EINSATZ.max]) {
    const knopf = knopfBauen($('einsaetze'), () => einsatzSetzen(p));
    knopf.textContent = p === EIGENER_EINSATZ.max ? 'Max.' : `${p} %`;
    einsatzKnoepfe.push({ p, knopf });
  }
  $('einsatzMinus').addEventListener('click', () => einsatzSetzen(einsatzProzent - 1));
  $('einsatzPlus').addEventListener('click', () => einsatzSetzen(einsatzProzent + 1));
  for (const betrag of CHEAT_BETRAEGE) knopfBauen($('cheats'), () => aktionen.geldCheaten(betrag), 'haupt').textContent = `+${geld(betrag)}`;
  knopfBauen($('cheats'), () => aktionen.geldCheaten(null), 'haupt').textContent = 'Kasse mal 1000';
  for (const id of REITER) {
    $(`reiter-${id}`).addEventListener('click', () => {
      reiter = id;
      bereicheZeigen();
      aktionen.neuZeichnen();
    });
  }
  $('zielKnopf').addEventListener('click', aktionen.zielKnopf);
  $('hausvorteil').addEventListener('input', (e) => aktionen.hausvorteil(Number(e.target.value) / 100));
  $('zuruecksetzen').addEventListener('click', aktionen.zuruecksetzen);
  $('ton').addEventListener('click', aktionen.ton);
  $('tonSchalter').addEventListener('change', aktionen.ton);
  for (const name of REGLER) $(`laut-${name}`).addEventListener('input', (e) => aktionen.lautstaerke(name, Number(e.target.value) / 100));
  $('laut-effekte').addEventListener('change', aktionen.tonprobe);
  $('einstellungenKnopf').addEventListener('click', () => { aktionen.einstellungenOeffnen(); $('einstellungen').showModal(); });
  $('einstellungenZu').addEventListener('click', () => $('einstellungen').close());
}

export function tonZeigen(an, laut) {
  if ($('ton').dataset.an !== String(an)) {
    $('ton').dataset.an = an;
    $('ton').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h4l5 4v-13l-5 4z" />${an ? '<path d="M16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" />' : '<path d="M17 9.500l5 5M22 9.500l-5 5" />'}</svg>`;
    $('ton').setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten');
    $('ton').title = an ? 'Ton ausschalten' : 'Ton einschalten';
  }
  $('tonSchalter').checked = an;
  for (const name of REGLER) {
    $(`laut-${name}`).value = Math.round(laut[name] * 100);
    $(`laut-${name}`).disabled = !an;
    setzen($(`laut-${name}`).nextElementSibling, `${Math.round(laut[name] * 100)} %`);
  }
}
export const speicherZeigen = (geklappt) => setzen($('speicherInfo'), geklappt
  ? 'Wird automatisch in diesem Browser gespeichert, alle 10 Sekunden und nach jedem Kauf. Die Lautstärken auch.'
  : 'Dieser Browser erlaubt gerade kein Speichern, zum Beispiel im privaten Modus. Dein Fortschritt geht beim Schließen verloren.');
export const hatAtmosphaere = () => raum.atmosphaere;

function zimmerZeichnen(s) {
  bueroKnopf.setAttribute('aria-current', bueroOffen);
  zimmerKnoepfe.forEach((el, i) => {
    const z = ZIMMER[i], da = i < s.zimmer.length, naechstes = i === s.zimmer.length;
    el.hidden = !da && !naechstes; // nur das nächste gesperrte zeigen
    el.setAttribute('aria-current', !bueroOffen && da && i === s.aktuell);
    el.className = da ? '' : naechstes && s.kasse >= z.preis ? 'kaufbar' : 'zu';
    el.disabled = !da && !(naechstes && s.kasse >= z.preis);
    setzen(el.firstElementChild, z.name);
    setzen(el.lastElementChild, da ? z.id === 'toiletten' ? `Zufriedenheit +${prozent(sp.zufriedenheit(s), 0)}` : z.id === 'eingang' ? `VIP-Gäste +${prozent(sp.vipAnteil(s), 0)}` : `${geld(ruhigerWert(`zimmer${i}`, s.zimmer.length, () => sp.einnahmenProMinute(s, i)))} / min` : `Freischalten: ${geld(z.preis)}`);
  });
}

function raumZeichnen(s) {
  if (bueroOffen) {
    raum.zeichnen(s, ruhigerWert('buero', s.zimmer.length, () => s.zimmer.map((_, i) => ({ name: ZIMMER[i].name, geld: sp.einnahmenProMinute(s, i) }))));
    return setzen($('schlangeText'), 'Dein Büro');
  }
  raum.zeichnen(s);
  const { gaeste } = s.zimmer[s.aktuell], wartend = gaeste.filter((g) => g.platz < 0).length;
  const eintreiber = ZIMMER[s.aktuell].id === 'eingang' ? RATEN.length - s.raten : 0;
  if (eintreiber > 0) return setzen($('schlangeText'), `${eintreiber} Geldeintreiber vor der Tür`);
  setzen($('schlangeText'), `${gaeste.length - wartend} von ${sp.sitze(s, s.aktuell)} besetzt${wartend ? `, ${wartend} ${wartend === 1 ? 'wartet' : 'warten'}` : ''}`);
}

function zielZeichnen(s) {
  const z = sp.naechstesZiel(s), knopf = $('zielKnopf');
  $('rivale').hidden = z.art !== 'rivale';
  knopf.hidden = z.art === 'endlos';
  balken($('zielBalken'), z.fortschritt);
  if (z.art === 'rate') {
    setzen($('zielNummer'), `Schulden, Rate ${z.nummer} von ${z.von}`);
    setzen($('zielName'), `Zahle ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Danach: ${z.belohnung}.`);
    setzen(knopf, s.kasse >= z.betrag ? 'Rate zahlen' : `Noch ${kosten(z.betrag - s.kasse)}`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'zimmer') {
    setzen($('zielNummer'), 'Nächstes Zimmer');
    setzen($('zielName'), `Schalte frei: ${z.zimmer.name}, ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Mit ${z.zimmer.artikel === 'eine' ? 'einer' : 'einem'} ${z.zimmer.einheit.replace(/Automat$/, 'Automaten')} gratis. ${VORTEIL[z.zimmer.id] ?? ''}Bringt sofort etwa +${proMinute(ruhigerWert('ziel', ausbauStand(s), () => sp.bringtZimmer(s)))}.`);
    setzen(knopf, s.kasse >= z.betrag ? 'Freischalten' : `Noch ${kosten(z.betrag - s.kasse)}`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'rivale') {
    const tempo = sp.kundenbewegung(s);
    setzen($('zielNummer'), 'Kampf um die Kunden');
    setzen($('zielName'), `Hol dir alle Kunden der Spielhalle: ${Math.floor(s.rivale.anteil)} %`);
    setzen($('zielInfo'), 'Weniger Hausvorteil, Ausbau in allen Zimmern und gute Stimmung machen dich stärker. Nach dem Sieg sind alle Einsätze doppelt so hoch. '
      + `Freispiele: ${FREISPIELE.dauer} Sekunden lang +${Math.round((FREISPIELE.faktor - 1) * 100)} % Stärke.`);
    setzen(knopf, s.freispiele > 0 ? `Freispiele laufen, ${Math.ceil(s.freispiele)} s` : `Freispiele starten, ${geld(sp.freispielePreis(s))}`);
    knopf.disabled = s.freispiele > 0 || s.kasse < sp.freispielePreis(s);
    knopf.title = `${FREISPIELE.dauer} Sekunden lang ${Math.round((FREISPIELE.faktor - 1) * 100)} % stärker`;
    setzen($('staerkeDu'), zahl(sp.staerke(s)));
    setzen($('staerkeRivale'), zahl(sp.staerkeRivale(s)));
    const lage = tempo > 0.02 ? `Du gewinnst ${zahl(tempo * 60)} % der Kunden pro Minute.`
      : tempo < -0.02 ? (s.rivale.anteil > 0 ? 'Kunden wechseln gerade zur Spielhalle. Senke den Hausvorteil oder baue aus.' : 'Die Spielhalle ist noch stärker. Du verlierst nichts, baue in Ruhe aus.')
        : 'Ihr seid gleich stark.';
    setzen($('rivaleLage'), lage + (sp.rivaleMitAktion(s) ? ' Drüben läuft gerade eine Aktion.' : ''));
  } else {
    setzen($('zielNummer'), 'Das ganze Hochhaus gehört dir');
    setzen($('zielName'), `Verdiene insgesamt ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Bisher: ${geld(s.statistik.verdient)}. Du kannst endlos weiter ausbauen.`);
  }
}

// Karte für Zimmer ohne Spiel: was sie zusammen fürs ganze Haus bringen
function infoZeichnen(s) {
  const pz = (n) => `+${zahl(n * 100)} %`, i = { eingang: 'eingang', parkplatz: 'parkplatz' }[ZIMMER[s.aktuell].id] ?? 'toiletten', nr = sp.nummer(i);
  const [titel, wert, zeilen, rat] = {
    eingang: () => ['VIP-Gäste', sp.vipAnteil(s), [['Ein VIP setzt', `${VIP.einsatzMal}-mal so viel`], ['Einnahmen in Spielzimmern', pz(sp.vipAnteil(s) * (VIP.einsatzMal - 1))]], 'Eingangstüren, VIP-Betreuung und Security zählen zusammen.'],
    parkplatz: () => ['Mehr Gäste im ganzen Haus', sp.mehrGaeste(s), [['Parkgebühr je Auto', geld(sp.einsatz(s, nr))], ['Autos gleichzeitig', zahl(sp.sitze(s, nr))]], 'Jede Parkreihe bringt mehr Gäste in alle anderen Zimmer.'],
    toiletten: () => ['Kundenzufriedenheit', sp.zufriedenheit(s), [['Einsätze in Spielzimmern', pz(sp.zufriedenheit(s))], ['Trinkgeld an der Bar', pz(sp.trinkgeld(s))]], 'Kabinen, Ausstattung und Reinigung der Toiletten zählen zusammen.'],
  }[i]();
  const hoechstens = sp.beitrag(nr, 'einheit', ZIMMER[nr].plaetze.at(-1)) + sp.STUFEN.reduce((n, id) => n + (id in ZIMMER[nr].stufen ? sp.beitrag(nr, id, AUSBAU[id].max) : 0), 0);
  setzen($('infoTitel'), titel);
  balken($('zufriedenBalken'), Math.min(1, wert / hoechstens));
  setzen($('zufriedenWert'), pz(wert));
  zeilen.forEach(([name, text], n) => { setzen($(`infoName${n + 1}`), name); setzen($(`infoWert${n + 1}`), text); });
  setzen($('zufriedenRat'), !s.zimmer[nr] ? 'Noch gibt es keine Toiletten. Mit ihnen werden Kunden zufrieden, setzen mehr und geben Trinkgeld.' : KAEUFE.every((kauf) => sp.sperre(s, nr, kauf) === 'max') ? 'Alles voll ausgebaut.' : rat);
}

function vorteilZeichnen(s) {
  const i = s.aktuell, z = s.zimmer[i], regler = $('hausvorteil'), max = String(Math.round(sp.maxHausvorteil(s) * 100)), wert = String(Math.round(z.hausvorteil * 100));
  if (regler.max !== max) regler.max = max;
  if (regler.value !== wert) regler.value = wert;
  $('vorteilKarte').hidden = !sp.istSpiel(i);
  $('zufriedenKarte').hidden = sp.istSpiel(i);
  if (!sp.istSpiel(i)) return infoZeichnen(s);
  setzen($('vorteilZimmer'), ZIMMER[i].name);
  setzen($('vorteilWert'), `${wert} %`);
  const e = sp.einsatz(s, i);
  setzen($('vorteilRunde'), `${geld(e * z.hausvorteil)} von ${geld(e)}`);
  const runden = sp.rundenJeGast(s, i);
  const jetzt = ruhigerWert('vorteil', `${i}/${ausbauStand(s)}`, () => sp.erwarteteEinnahmen(s, i));
  setzen($('vorteilGeld'), `etwa ${proMinute(jetzt)}`);
  setzen($('vorteilBleibt'), `${zahl(runden)} Runden (${dauer(runden * sp.rundenDauer(s, i))})`);
  // Vergleicht mit einem Prozent mehr und weniger
  const h = Number(wert);
  const [besser, plus] = [h + 1, h - 1].filter((n) => n <= Number(max) && n >= HAUSVORTEIL.min * 100).map((n) => [n, sp.bringtVorteil(s, i, n / 100)]).sort((a, b) => b[1] - a[1])[0];
  setzen($('vorteilRat'), sp.rivaleAktiv(s) ? 'Gegen die Spielhalle zählt ein niedriger Hausvorteil: Du wirst stärker, verdienst aber weniger.'
    : plus > jetzt * 0.002 ? `Mit ${besser} % wären es etwa ${proMinute(jetzt + plus)}.` : 'Das ist gerade die beste Einstellung für dieses Zimmer.');
}

// Was jede Verbesserung tut (zweck) und was sie bringt (wirkung): jetziger Wert und, wenn noch etwas zu kaufen ist, der neue.
const ZWECK = {
  spiel: { einheit: 'Mehr Gäste können gleichzeitig spielen', einsatz: 'Gäste setzen pro Runde mehr Geld', werbung: 'Lockt mehr Gäste in dieses Zimmer', getraenke: 'Gäste bleiben länger und spielen mehr Runden', personal: 'Runden laufen schneller, du verdienst öfter' },
  bar: { einheit: 'Mehr Gäste können gleichzeitig trinken', einsatz: 'Getränke kosten mehr', werbung: 'Lockt mehr Gäste an die Bar', getraenke: 'Gäste bleiben länger und trinken mehr', personal: 'Getränke kommen schneller, du verdienst öfter' },
  parkplatz: { einheit: 'Mehr Autos, und mehr Gäste im ganzen Haus', einsatz: 'Parken kostet mehr', werbung: 'Lockt mehr Autos an', personal: 'Autos fahren schneller ein und aus, du verdienst öfter' },
  eingang: { einheit: 'Ein grösserer Eingang zieht mehr VIPs an', getraenke: 'Roter Teppich und Gästeliste ziehen mehr VIPs an', personal: 'Wachleute und Metalldetektoren ziehen mehr VIPs an' },
  toiletten: { einheit: 'Erhöht die Kundenzufriedenheit', getraenke: 'Erhöht die Kundenzufriedenheit', personal: 'Erhöht die Kundenzufriedenheit' },
};
function ausbauText(s, i, id, anzahl) {
  const z = s.zimmer[i], d = ZIMMER[i], alt = { einheit: z.einheiten, vergroessern: z.groesse }[id] ?? z.stufen[id], neu = alt + anzahl;
  const wert = (name, text) => `${name}: ${text(alt)}${anzahl ? ` → ${text(neu)}` : ''}`;
  const pz = (n) => `+${zahl(n * 100, n < 0.1 ? 1 : 0)} %`;
  const zweck = id === 'vergroessern' ? `Macht Platz für mehr ${d.mehrzahl}` : (ZWECK[d.id] ?? ZWECK.spiel)[id];
  const beitrag = { toiletten: 'Kundenzufriedenheit', eingang: 'VIP-Gäste', parkplatz: 'Gäste im ganzen Haus' }[d.id];
  if (id === 'vergroessern') return [zweck, wert(`Platz für ${d.mehrzahl}`, (n) => d.plaetze[n])];
  if (sp.beitrag(i, id, 1)) return [zweck, wert(beitrag, (n) => pz(sp.beitrag(i, id, n)))];
  if (id === 'einheit') return [zweck, wert('Gäste gleichzeitig', (n) => zahl(n * d.sitze))];
  if (id === 'einsatz') {
    const sprung = Math.floor(neu / AUSBAU.einsatz.sprungAlle) > Math.floor(alt / AUSBAU.einsatz.sprungAlle);
    return [zweck, wert({ bar: 'Preis', parkplatz: 'Gebühr' }[d.id] ?? 'Einsatz', (n) => geld(sp.einsatz(s, i, n))) + (sprung ? ', mit Verdopplung' : '')];
  }
  return [zweck, wert({ werbung: d.id === 'parkplatz' ? 'Autos' : 'Neue Gäste', getraenke: d.id === 'bar' ? 'Getränke je Gast' : 'Spielzeit', personal: 'Tempo' }[id], (n) => pz(sp.wirkung(id, n) - 1))];
}

function ausbauZeichnen(s) {
  const i = s.aktuell, z = s.zimmer[i], d = ZIMMER[i], stand = ausbauStand(s);
  setzen($('ausbauTitel'), d.name);
  for (const m of mengenKnoepfe) m.el.setAttribute('aria-pressed', m.wert === menge);
  for (const id of KAEUFE) {
    const zeile = kaufzeilen[id], sperre = sp.sperre(s, i, id), a = sp.angebot(s, i, id, menge), stufen = sp.STUFEN.includes(id);
    zeile.knopf.parentElement.hidden = stufen && !(id in d.stufen);
    if (zeile.knopf.parentElement.hidden) continue;
    if (id === 'einheit') {
      const bild = { automat: 'automaten', crash: 'automaten', bar: 'getraenke', wc: 'kabine', eingang: 'tuer', parkplatz: 'auto' }[d.spiel] ?? 'tisch';
      if (zeile.bild.dataset.bild !== bild) { zeile.bild.dataset.bild = bild; zeile.bild.innerHTML = VERBESSERUNGSBILD[bild]; }
    }
    const name = id === 'einheit' ? `${d.einheit} kaufen` : id === 'vergroessern' ? 'Zimmer vergrössern' : d.stufen[id];
    if (id === 'getraenke' || id === 'personal') {
      const bild = { eingang: { getraenke: 'vip', personal: 'wache' }, toiletten: { getraenke: 'seife', personal: 'besen' }, parkplatz: { personal: 'schranke' }, bar: { getraenke: 'snacks' } }[d.id]?.[id] ?? id;
      if (zeile.bild.dataset.bild !== bild) { zeile.bild.dataset.bild = bild; zeile.bild.innerHTML = VERBESSERUNGSBILD[bild]; }
    }
    setzen(zeile.name, name);
    const [zweck, wirkung] = ausbauText(s, i, id, a?.anzahl ?? 0);
    setzen(zeile.text, zweck);
    setzen(zeile.wirkung, wirkung);
    let stufe = id === 'einheit' ? `${z.einheiten} von ${sp.plaetze(s, i)} Plätzen belegt` : `Stufe ${id === 'vergroessern' ? z.groesse + 1 : z.stufen[id]}`;
    if (a && id !== 'vergroessern') {
      const plus = ruhigerWert(id, `${i}/${a.anzahl}/${stand}`, () => sp.bringtAusbau(s, i, id, a.anzahl));
      zeile.geld.classList.toggle('nichts', !(plus > 0));
      setzen(zeile.geld, plus > 0 ? `Bringt etwa +${proMinute(plus)}` : `Bringt gerade kein Geld: ${id === 'werbung' || id === 'getraenke' ? 'Es kommen schon genug Gäste' : 'Es kommen zu wenig Gäste dafür'}`);
    } else setzen(zeile.geld, '');
    if (sperre === 'max') stufe = ''; // „Max.“ steht schon auf dem Knopf
    else if (sperre === 'platz') stufe += ', vergrössere zuerst das Zimmer';
    else if (id === 'einsatz') stufe += `, Verdopplung bei Stufe ${(Math.floor(z.stufen.einsatz / AUSBAU.einsatz.sprungAlle) + 1) * AUSBAU.einsatz.sprungAlle}`;
    setzen(zeile.stufe, stufe);
    setzen(zeile.knopf, sperre === 'max' ? 'Max.' : sperre ? 'Voll' : `${stufen && a.anzahl > 1 ? `${a.anzahl}× ` : ''}${geld(a.preis)}`);
    zeile.knopf.disabled = !a || s.kasse < a.preis;
    zeile.knopf.setAttribute('aria-label', a ? `${name} für ${geld(a.preis)}` : name);
  }
}

function spielenZeichnen(s) {
  const i = s.offen.betrag ? s.offen.zimmer : s.aktuell; // eine laufende Runde bleibt, auch wenn man das Zimmer wechselt
  $('spielbereich').hidden = !sp.selbstMoeglich(i);
  $('keinSpiel').hidden = sp.selbstMoeglich(i);
  if (!sp.selbstMoeglich(i)) {
    setzen($('keinSpiel'), `Hier spielen nur die Gäste. Selbst spielen kannst du bei: ${ZIMMER.filter((_, n) => sp.selbstMoeglich(n)).map((z) => z.name).join(', ')}.`);
    spielZimmer = -1;
    return setzen($('spielTitel'), ZIMMER[i].name);
  }
  if (spielZimmer !== i || !spiel) {
    spielZimmer = i;
    spiel = spielBauen(ZIMMER[i].spiel, {
      feld: $('spielfeld'), knoepfe: $('spielknoepfe'), ergebnis: $('ergebnis'),
      einsetzen: () => aktion.einsetzen(i, einsatzProzent), abrechnen: aktion.abrechnen, klang: aktion.klang, raum: (r) => raum.eigeneRunde(r),
    });
    setzen($('spielTitel'), SPIELNAME[ZIMMER[i].spiel]);
    setzen($('spielHinweis'), SPIELHINWEIS[ZIMMER[i].spiel]);
  }
  const betrag = sp.eigenerEinsatz(s, einsatzProzent);
  setzen($('einsatzBetrag'), geld(s.offen.betrag || betrag)); // während einer Runde der gesetzte Betrag
  setzen($('einsatzAnteil'), s.offen.betrag ? 'liegt im Spiel' : `${einsatzProzent} % deiner Kasse`);
  $('einsatzMinus').disabled = einsatzProzent <= 1;
  $('einsatzPlus').disabled = einsatzProzent >= EIGENER_EINSATZ.max;
  for (const { knopf, p } of einsatzKnoepfe) knopf.setAttribute('aria-pressed', p === einsatzProzent);
  spiel.aktualisieren(betrag > 0);
  balken($('stimmungBalken'), s.stimmung);
  setzen($('stimmungText'), `+${zahl(s.stimmung * STIMMUNG.mehrEinsatz * 100)} %`);
  const h = s.zimmer[i].hausvorteil, fuer = `${i}/${h}`;
  if (tabelleFuer === fuer) return;
  tabelleFuer = fuer;
  const zeilen = SPIELE[ZIMMER[i].spiel].tabelle(h);
  $('gewinntabelle').tBodies[0].innerHTML = zeilen.map((z) => `<tr><td>${z.name}</td><td>${faktorText(z.faktor)}</td><td>1 zu ${zahl(1 / z.chance, z.chance > 0.05 ? 1 : 0)}</td></tr>`).join('')
    + `<tr><td>Auszahlung im Schnitt</td><td></td><td>${prozent(1 - h, 0)}</td></tr>`;
}

function aktionenZeichnen(s) {
  const stand = ausbauStand(s);
  for (const a of AKTIONEN) {
    const { knopf, geld: text } = aktionszeilen[a.id], rest = s.aktionen[a.id];
    const { preis, plus } = ruhigerWert(`aktion${a.id}`, stand, () => ({ preis: sp.aktionPreis(s, a.id), plus: sp.bringtAktion(s, a.id) }));
    text.classList.toggle('nichts', rest > 0 || plus <= preis);
    setzen(text, rest > 0 ? `Läuft noch ${dauer(rest)}` : plus <= 0 ? 'Bringt gerade kein Geld: Es kommen schon genug Gäste' : `Bringt zusammen etwa +${geld(plus)}${plus <= preis ? ', weniger als sie kostet' : ''}`);
    setzen(knopf, rest > 0 ? 'Läuft' : geld(preis));
    knopf.disabled = rest > 0 || s.kasse < preis;
    knopf.setAttribute('aria-label', rest > 0 ? `${a.name} läuft` : `${a.name} starten für ${geld(preis)}`);
  }
}

function uebersichtZeichnen(s) {
  const zeilen = s.zimmer.map((z, i) => {
    const art = { eingang: () => `VIP-Gäste +${prozent(sp.vipAnteil(s), 0)}`, toiletten: () => `Zufriedenheit +${prozent(sp.zufriedenheit(s), 0)}` }[ZIMMER[i].id];
    return [ZIMMER[i].name, art ? art() : geld(ruhigerWert(`zimmer${i}`, s.zimmer.length, () => sp.einnahmenProMinute(s, i))), `${z.gaeste.filter((g) => g.platz >= 0).length} von ${sp.sitze(s, i)}`];
  });
  zeilen.push(['Ganzes Haus', $('proMinute').textContent, zahl(sp.gaesteImHaus(s))]);
  const html = zeilen.map((z) => `<tr>${z.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
  if ($('uebersicht').innerHTML !== html) $('uebersicht').innerHTML = html;
}

function statistikZeichnen(s) {
  const { gaeste: g, selbst: d } = s.statistik, st = s.statistik;
  const zeile = (name, wert) => `<tr><th>${name}</th><td>${wert(g)}</td><td>${wert(d)}</td></tr>`;
  const quote = (feld) => (q) => (q.gezaehlt ? prozent(q[feld] / q.gezaehlt) : '–');
  $('quoten').innerHTML = zeile('Auszahlung laut Hausvorteil', quote('soll')) + zeile('Auszahlung wirklich', quote('ist'))
    + zeile('Runden', (q) => zahl(q.runden)) + zeile('davon Gewinne', (q) => (q.runden ? prozent(q.treffer / q.runden) : '–'))
    + zeile('Eingesetzt', (q) => geld(q.eingesetzt)) + zeile('Ausgezahlt', (q) => geld(q.ausgezahlt)) + zeile('Höchster Gewinn', (q) => geld(q.hoechster));
  $('zahlen').innerHTML = [
    ['Verdient insgesamt', geld(st.verdient)], ['davon während du weg warst', geld(st.offline)], ['Besucher bisher', zahl(st.besucher)],
    ...(st.vips ? [['Davon VIPs', zahl(st.vips)]] : []), ...(st.autos && sp.nummer('parkplatz') >= 0 ? [['Geparkte Autos', zahl(st.autos)]] : []),
    ...(st.getraenke ? [['Verkaufte Getränke', zahl(st.getraenke)], ['Trinkgeld an der Bar', geld(st.trinkgeld)]] : []),
    ...(st.cheats ? [['Geld aus Cheats', geld(st.cheats)]] : []),
    ['Gäste, die fertig waren und gingen', zahl(st.gegangen.genug)], ['Gäste, die gingen, weil alles voll war', zahl(st.gegangen.voll)], ['Gespielte Zeit', dauer(s.zeit)],
    ...(st.siegZeit ? [['Kampf gegen die Spielhalle gegenüber', `gewonnen nach ${dauer(st.siegZeit)} Spielzeit`], ['Belohnung dafür', `Alle Einsätze mal ${RIVALE.beuteEinsatz}`]] : []),
  ].map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('');
}

export function zeichnen(s) {
  if (s.aktuell !== letztesZimmer) { // etwa nach dem Freischalten über den Ziel-Knopf
    if (letztesZimmer >= 0 && bueroOffen) { bueroOffen = false; bereicheZeigen(); }
    letztesZimmer = s.aktuell;
  }
  setzen($('kasse'), geld(Math.max(0, s.kasse)));
  setzen($('proMinute'), geld(ruhigerWert('haus', s.zimmer.length, () => sp.einnahmenProMinute(s))));
  setzen($('gaesteZahl'), zahl(sp.gaesteImHaus(s)));
  zimmerZeichnen(s);
  zielZeichnen(s);
  raumZeichnen(s);
  if (bueroOffen) {
    aktionenZeichnen(s);
    uebersichtZeichnen(s);
    return statistikZeichnen(s);
  }
  vorteilZeichnen(s);
  if (!$('feld-ausbau').hidden) ausbauZeichnen(s);
  if (!$('feld-spielen').hidden) spielenZeichnen(s);
}

export const ereignisZeigen = (e) => raum.ereignis(e);

export function melden(text) {
  const el = document.createElement('div');
  el.textContent = text;
  $('meldungen').append(el);
  setTimeout(() => el.remove(), 5000);
}

export function fragen({ titel, text, ja, nein }) {
  return new Promise((fertig) => {
    const f = $('fenster');
    if (f.open) f.close();
    setzen($('fensterTitel'), titel);
    setzen($('fensterText'), text);
    setzen($('fensterJa'), ja);
    setzen($('fensterNein'), nein ?? '');
    $('fensterNein').hidden = !nein;
    let antwort = false;
    $('fensterJa').onclick = () => { antwort = true; f.close(); };
    $('fensterNein').onclick = () => f.close();
    f.addEventListener('close', () => fertig(antwort), { once: true });
    f.showModal();
    if (nein) $('fensterNein').focus();
  });
}
