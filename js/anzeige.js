// Zeichnet den Spielstand. Ändert ihn nie selbst, sondern ruft die übergebenen Aktionen auf.
// Die Halle füllt den Bildschirm. Darüber liegen Anzeigen in den Ecken und höchstens ein offenes Fenster (Räume, Büro oder Ausbauen, Selbst spielen ...).
import * as sp from './spiel.js';
import { ZIMMER, AUSBAU, AKTIONEN, STIMMUNG, HAUSVORTEIL, RIVALE, FREISPIELE, VIP, DIA, TAG, EIGENER_EINSATZ, DRECK } from './balance.js';
import { ERFOLGE } from './erfolge.js';
import { SPIELE } from './spiele.js';
import { spielBauen } from './selbstspielen.js';
import { VERBESSERUNGSBILD, gastBild } from './symbole.js';
import { naechstesNeues, spieldesign } from './aussehen.js';
import { zahl, geld, kosten, prozent, dauer, faktorText, datum } from './zahlen.js';

export { geld } from './zahlen.js';
const $ = (id) => document.getElementById(id);
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const htmlSetzen = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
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
const ausbauStand = (s) => JSON.stringify([Object.values(s.aktionen).map((rest) => rest > 0), s.raten, s.rivale.besiegt, s.dia.bonus > 0, s.zimmer.map((z, i) => [z.einheiten, z.groesse, z.hausvorteil, sp.dreckstufe(s, i), ...Object.values(z.stufen)])]);
const proMinute = (n) => `${geld(n * 60)}/min`;
const einnahmen = (s, i) => geld(ruhigerWert(`zimmer${i}`, s.zimmer.length, () => sp.einnahmenProMinute(s, i)));
const pz = (n) => `+${zahl(n * 100)} %`;

const REGLER = ['gesamt', 'musik', 'effekte'];
const REITER = ['ausbau', 'aktionen', 'statistik'];
const CHEAT_BETRAEGE = [1e6, 1e9, 1e12, 1e18, 1e24];
const MENGEN = [[1, '1'], [10, '10'], [Infinity, 'Max.']];
const KAEUFE = ['einheit', 'vergroessern', ...sp.STUFEN];
const SPIELNAME = { automat: 'Spielautomat', blackjack: 'Blackjack', roulette: 'Roulette', crash: 'Crash', poker: 'Poker' };
// Was oben auf dem Gerät steht, je Ausführung wie im Raum. Tische tragen immer den Namen des Spiels.
const GERAETESCHILD = { automat: ['Automat', 'Casino', 'Goldene Sieben', 'Neon 777', 'Royal', 'Diamant'], crash: ['Crash', 'Crash', 'Höhenflug', 'Startrampe', 'Goldrakete', 'Mutterschiff'] };
const SPIELHINWEIS = {
  automat: 'Der Hausvorteil ändert die Chancen, die Gewinne bleiben gleich.',
  blackjack: 'Näher an 21 als der Dealer gewinnt. Er zieht bis 17, ein Ass zählt 1 oder 11. Die Chancen gelten, wenn du dem Tipp folgst. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
  roulette: 'Das Rad hat 37 gleich wahrscheinliche Zahlen. Der Hausvorteil ändert nur den Gewinn, nie das Rad.',
  crash: 'Der Faktor steigt, bis er abstürzt. Jeder Ausstieg ist im Schnitt gleich gut. Wechselst du den Tab, steigst du automatisch aus.',
  poker: 'Fünf Karten aus einem frischen Deck, bezahlt wird nach Blatt. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
};

const VORTEIL = {
  bar: 'Gäste kaufen Getränke. ',
  eingang: 'Zieht VIPs an, die viel mehr setzen. ',
  toiletten: 'Erhöht die Kundenzufriedenheit: höhere Einsätze und Trinkgeld. ',
  parkplatz: 'Gäste zahlen Parkgebühr, und in alle Zimmer kommen mehr Gäste. ',
};

// Bild eines Zimmers: dasselbe wie beim Kauf eines Automaten, Tisches oder einer Theke
const zimmerbild = (i) => ({ automat: 'automaten', crash: 'automaten', bar: 'getraenke', wc: 'kabine', eingang: 'tuer', parkplatz: 'auto' })[ZIMMER[i].spiel] ?? 'tisch';
const bildSetzen = (el, bild) => { if (el.dataset.bild !== bild) { el.dataset.bild = bild; el.innerHTML = VERBESSERUNGSBILD[bild]; } };
// Einfache Striche für Knöpfe, zu denen es kein Bild in symbole.js gibt
const LINIE = {
  glocke: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15z" /><path d="M10 20.500a2 2 0 0 0 4 0" />',
  pokal: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4" />',
  uhr: '<circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" />',
  pfeil: '<path d="M9 6l6 6-6 6" />',
  kreuz: '<path d="M6 6l12 12M18 6L6 18" />',
};
const linie = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${LINIE[name]}</svg>`;

let raum, aktion, stand = null; // stand: zuletzt gezeichnet, wird hier nur gelesen
const aktionszeilen = {}, kaufzeilen = {}, kacheln = [], listenknoepfe = [], einsatzKnoepfe = [], mengenKnoepfe = [];
let offen = null, oeffner = null; // offenes Fenster und der Knopf dazu
let verwaltet = 0, nurZimmer = false, reiter = 'ausbau'; // Büro: welches Zimmer. nurZimmer: über "Ausbauen" geöffnet, dann nur das Zimmer, in dem man steht
let einsatzProzent = 5, menge = 1, spiel = null, spielZimmer = -1, tabelleFuer = '';
let karteInfo, karteAusbau;
const meldungen = [];
let ungelesen = 0;

const knopfBauen = (eltern, klick, klasse = '') => {
  const k = document.createElement('button');
  k.type = 'button';
  if (klasse) k.className = klasse;
  k.addEventListener('click', klick);
  eltern.append(k);
  return k;
};

// ---- Fenster ----
const UEBER_ALLEM = ['raeume', 'verwalten', 'erfolge']; // verdunkeln die Halle, die anderen stehen daneben
const daneben = (id) => id === 'verwalten' && nurZimmer; // „Ausbauen“ steht neben dem Raum, damit man sieht, was sich verändert
const verdunkelt = () => UEBER_ALLEM.includes(offen) && !daneben(offen);
export const raumZuSehen = (i) => stand?.aktuell === i && !verdunkelt();
function fensterSchliessen(zurueck = true) {
  if (!offen) return;
  $(`fenster-${offen}`).hidden = $('abdunkeln').hidden = true;
  delete document.body.dataset.fenster;
  oeffner?.setAttribute('aria-expanded', 'false');
  if (offen === 'spielen') raum.eigenerAutomat(false);
  raum.platzMachen(0, 0);
  if (zurueck) oeffner?.focus({ preventScroll: true });
  offen = oeffner = null;
}
function fensterOeffnen(id, knopf) {
  if (offen === id && oeffner === knopf) return fensterSchliessen();
  fensterSchliessen(false);
  offen = id;
  oeffner = knopf;
  const el = $(`fenster-${id}`);
  el.hidden = false;
  $('abdunkeln').hidden = !verdunkelt();
  document.body.dataset.fenster = daneben(id) ? 'ausbauen' : id;
  knopf.setAttribute('aria-expanded', 'true');
  aktion.neuZeichnen();
  if (daneben(id)) raum.platzMachen(innerWidth > 820 ? el.offsetWidth + 14 : 0, innerWidth > 820 ? 0 : el.offsetHeight);
  if (id === 'spielen') raum.eigenerAutomat(true, innerWidth > 820 ? Math.max(0, el.offsetWidth - 340) / 2 : 0); // Mitte zwischen Ziel links und Fenster rechts
  if (id === 'meldungen') { ungelesen = 0; meldungenZeichnen(); }
  el.focus({ preventScroll: true });
}
function pauseOeffnen() {
  fensterSchliessen(false);
  aktion.pause(true);
  setzen($('pauseInfo'), `Tag ${sp.spieltag(stand)}, ${uhrText(stand)} Uhr. Kasse: ${geld(Math.max(0, stand.kasse))}. Dein Spielstand ist gespeichert.`);
  $('pause').showModal();
}
function verwaltenOeffnen(nur, knopf) {
  nurZimmer = nur;
  verwaltet = stand.aktuell; // das Büro beginnt mit dem Zimmer, in dem man steht
  if (nur) reiter = 'ausbau';
  fensterOeffnen('verwalten', knopf);
}

// ---- Karte mit Hausvorteil (Spielzimmer) oder Wirkung fürs Haus (alle anderen). Es gibt sie zweimal: neben "Ausbauen" und im Büro. ----
let kartenNummer = 0;
function karteBauen(eltern) {
  const id = `hausvorteil${kartenNummer++}`, vorteil = document.createElement('div'), info = document.createElement('div');
  vorteil.className = 'karte vorteil';
  vorteil.innerHTML = `<label for="${id}"><b>Hausvorteil</b> <small></small><output for="${id}"></output></label><input id="${id}" type="range" min="${HAUSVORTEIL.min * 100}" step="1">`
    + '<dl><div><dt>Du verdienst je Runde</dt><dd></dd></div><div><dt>Ein Gast bleibt etwa</dt><dd></dd></div><div><dt>Zusammen</dt><dd></dd></div></dl><p></p>';
  info.className = 'karte';
  info.innerHTML = '<b></b><div class="zufrieden"><div class="balken"><i></i></div><strong></strong></div><dl><div><dt></dt><dd></dd></div><div><dt></dt><dd></dd></div><div><dt></dt><dd></dd></div></dl><p></p>';
  eltern.append(vorteil, info);
  let zimmer = 0;
  const regler = vorteil.querySelector('input'), [jeRunde, bleibt, zusammen] = vorteil.querySelectorAll('dd');
  regler.addEventListener('input', () => aktion.hausvorteil(zimmer, Number(regler.value) / 100));

  function vorteilZeichnen(s, i) {
    const z = s.zimmer[i], max = String(Math.round(sp.maxHausvorteil(s) * 100)), wert = String(Math.round(z.hausvorteil * 100));
    if (regler.max !== max) regler.max = max;
    if (regler.value !== wert) regler.value = wert;
    setzen(vorteil.querySelector('small'), ZIMMER[i].name);
    setzen(vorteil.querySelector('output'), `${wert} %`);
    const e = sp.einsatz(s, i), runden = sp.rundenJeGast(s, i), jetzt = ruhigerWert('vorteil', `${i}/${ausbauStand(s)}`, () => sp.erwarteteEinnahmen(s, i));
    setzen(jeRunde, `${geld(e * z.hausvorteil)} von ${geld(e)}`);
    setzen(bleibt, `${zahl(runden)} Runden (${dauer(runden * sp.rundenDauer(s, i))})`);
    setzen(zusammen, `etwa ${proMinute(jetzt)}`);
    // Vergleicht mit einem Prozent mehr und weniger
    const h = Number(wert);
    const [besser, plus] = [h + 1, h - 1].filter((n) => n <= Number(max) && n >= HAUSVORTEIL.min * 100).map((n) => [n, sp.bringtVorteil(s, i, n / 100)]).sort((a, b) => b[1] - a[1])[0];
    setzen(vorteil.querySelector('p'), sp.rivaleAktiv(s) ? 'Gegen die Spielhalle zählt ein niedriger Hausvorteil: Du wirst stärker, verdienst aber weniger.'
      : plus > jetzt * 0.002 ? `Mit ${besser} % wären es etwa ${proMinute(jetzt + plus)}.` : 'Das ist gerade die beste Einstellung für dieses Zimmer.');
  }

  // Zimmer ohne Spiel: was sie zusammen fürs ganze Haus bringen
  function infoZeichnen(s, i) {
    const art = { eingang: 'eingang', parkplatz: 'parkplatz' }[ZIMMER[i].id] ?? 'toiletten', nr = sp.nummer(art);
    const [titel, wert, zeilen, rat] = {
      eingang: () => ['VIP-Gäste', sp.vipAnteil(s), [['Ein VIP setzt', `${sp.vipFaktor(s)}-mal so viel`], ['Ein Diamant-VIP setzt', `${sp.vipFaktor(s) * DIA.mal}-mal so viel`], ['Einnahmen in Spielzimmern', pz(sp.vipAnteil(s) * (sp.vipFaktor(s) - 1))]], s.dia.note === null ? 'Grösse, VIP-Betreuung und Security zählen zusammen, Dreck mindert sie.' : `Der letzte Diamant-VIP gab ${s.dia.note} %. Weniger Hausvorteil, Sauberkeit und zufriedene Kunden gefallen ihm.`],
      parkplatz: () => ['Mehr Gäste im ganzen Haus', sp.mehrGaeste(s), [['Parkgebühr je Auto', geld(sp.einsatz(s, nr))], ['Autos gleichzeitig', zahl(sp.sitze(s, nr))]], 'Jede Parkreihe bringt mehr Gäste in alle anderen Zimmer.'],
      toiletten: () => ['Kundenzufriedenheit', sp.zufriedenheit(s), [['Einsätze in Spielzimmern', pz(sp.zufriedenheit(s))], ['Trinkgeld an der Bar', pz(sp.trinkgeld(s))]], 'Kabinen, Ausstattung und Service zählen zusammen, Dreck mindert sie.'],
    }[art]();
    const hoechstens = sp.beitrag(nr, 'einheit', ZIMMER[nr].plaetze.at(-1)) + sp.STUFEN.reduce((n, stufe) => n + (stufe in ZIMMER[nr].stufen ? sp.beitrag(nr, stufe, AUSBAU[stufe].max) : 0), 0);
    setzen(info.querySelector('b'), titel);
    balken(info.querySelector('.balken'), Math.min(1, wert / hoechstens));
    setzen(info.querySelector('strong'), pz(wert));
    info.querySelectorAll('dl > div').forEach((el, n) => { el.hidden = !zeilen[n]; if (zeilen[n]) { setzen(el.firstElementChild, zeilen[n][0]); setzen(el.lastElementChild, zeilen[n][1]); } });
    setzen(info.querySelector('p'), !s.zimmer[nr] ? 'Noch gibt es keine Toiletten. Mit ihnen werden Kunden zufrieden, setzen mehr und geben Trinkgeld.' : KAEUFE.every((kauf) => sp.sperre(s, nr, kauf) === 'max') ? 'Alles voll ausgebaut.' : rat);
  }

  return (s, i) => {
    zimmer = i;
    vorteil.hidden = !sp.istSpiel(i);
    info.hidden = sp.istSpiel(i);
    (sp.istSpiel(i) ? vorteilZeichnen : infoZeichnen)(s, i);
  };
}

export function aufbauen(aktionen, raumBauen) {
  aktion = aktionen;
  raum = raumBauen($('halle'));

  $('meldungenKnopf').insertAdjacentHTML('afterbegin', linie('glocke'));
  $('erfolgeKnopf').innerHTML = linie('pokal');
  $('uhrBild').innerHTML = linie('uhr');
  $('gesternKnopf').insertAdjacentHTML('beforeend', linie('pfeil'));
  bildSetzen($('bueroBild'), 'buero');
  bildSetzen($('geldBild'), 'geld');
  bildSetzen($('gaesteBild'), 'gaeste');
  bildSetzen($('diaBild'), 'diamant');
  bildSetzen($('schmutzBild'), 'besen');
  bildSetzen($('putzen').children[0], 'besen');
  $('schmutzKnopf').addEventListener('click', () => aktionen.putzkraft(stand.aktuell, true));
  $('putzen').lastElementChild.addEventListener('click', () => aktionen.putzkraft(verwaltet, !stand.zimmer[verwaltet].putzkraft));
  $('folgenZu').innerHTML = linie('kreuz');
  $('folgenZu').addEventListener('click', () => aktionen.folgen(0));
  $('folgenHin').addEventListener('click', () => { if (hin >= 0) aktionen.zimmer(hin); });
  raum.beiKlick = (person) => { gefolgt = person; aktionen.folgen(person.id); };
  raum.beiPutzen = () => aktionen.selbstPutzen(stand.aktuell);
  for (const [id, name] of [['raeumeKnopf', 'raeume'], ['erfolgeKnopf', 'erfolge'], ['meldungenKnopf', 'meldungen'], ['infoKnopf', 'info'], ['spielenKnopf', 'spielen']]) {
    $(id).addEventListener('click', () => fensterOeffnen(name, $(id)));
  }
  $('bueroKnopf').addEventListener('click', () => verwaltenOeffnen(false, $('bueroKnopf')));
  $('ausbauenKnopf').addEventListener('click', () => verwaltenOeffnen(true, $('ausbauenKnopf')));
  document.querySelectorAll('.schliesser').forEach((k) => { k.innerHTML = linie('kreuz'); k.addEventListener('click', () => fensterSchliessen()); });
  $('abdunkeln').addEventListener('click', () => fensterSchliessen());
  addEventListener('keydown', (e) => { // Escape schliesst erst das Fenster, dann kommt die Pause
    if (e.key !== 'Escape' || e.repeat || document.querySelector('dialog[open]')) return;
    e.preventDefault(); // sonst schlösse derselbe Tastendruck die Pause gleich wieder
    if (offen) fensterSchliessen(); else pauseOeffnen();
  });
  $('pause').addEventListener('close', () => aktionen.pause(false));
  $('pauseWeiter').addEventListener('click', () => $('pause').close());
  $('pauseEinstellungen').addEventListener('click', () => $('einstellungenKnopf').click());
  $('pauseKnopf').addEventListener('click', () => { $('einstellungen').close(); if (!$('pause').open) pauseOeffnen(); });
  addEventListener('pointerdown', (e) => { // kleine Fenster gehen zu, wenn man daneben klickt
    if ((offen === 'info' || offen === 'meldungen') && !e.target.closest(`#fenster-${offen}`) && !oeffner.contains(e.target)) fensterSchliessen(false);
  });

  $('zielKlappe').insertAdjacentHTML('beforeend', linie('pfeil'));
  klappeBauen('ziel', $('zielKlappe'), $('zielMehr'), false);
  klappeBauen('gestern', $('gesternKnopf'), $('gesternInhalt'), innerWidth > 820);

  ZIMMER.forEach((_, i) => {
    const waehlen = () => { aktionen.zimmer(i); return i < stand.zimmer.length; };
    const kachel = knopfBauen($('raumkacheln'), () => { if (waehlen()) fensterSchliessen(); }, 'raumkachel');
    kachel.innerHTML = '<span class="bild"></span><b></b><span class="wert"></span><span class="gaeste"></span><em>Du bist hier</em>';
    kacheln.push(kachel);
    const knopf = knopfBauen($('zimmerliste'), () => { if (i < stand.zimmer.length || waehlen()) verwaltet = i; aktionen.neuZeichnen(); });
    knopf.innerHTML = '<b></b><span></span>';
    listenknoepfe.push(knopf);
  });
  karteInfo = karteBauen($('fenster-info'));
  karteAusbau = karteBauen($('ausbauKarte'));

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
    zeile.innerHTML = '<span class="bild"></span><div><b></b> <small></small><p></p><p class="wirkung"></p><p class="bringt"></p></div>';
    const knopf = knopfBauen(zeile, () => aktionen.kaufen(verwaltet, id, menge), 'haupt');
    kaufzeilen[id] = { knopf, bild: zeile.querySelector('.bild'), name: zeile.querySelector('b'), text: zeile.querySelector('p'), wirkung: zeile.querySelector('.wirkung'), geld: zeile.querySelector('.bringt'), stufe: zeile.querySelector('small') };
    if (id !== 'einheit') bildSetzen(kaufzeilen[id].bild, id);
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
  knopfBauen($('cheats'), () => { $('einstellungen').close(); if ($('pause').open) $('pause').close(); aktionen.diaLosschicken(); }, 'haupt breit').textContent = 'Diamant-VIP losschicken';
  for (const id of REITER) $(`reiter-${id}`).addEventListener('click', () => { reiter = id; aktionen.neuZeichnen(); });
  $('zielKnopf').addEventListener('click', aktionen.zielKnopf);
  $('zuruecksetzen').addEventListener('click', aktionen.zuruecksetzen);
  $('ton').addEventListener('click', aktionen.ton);
  $('tonSchalter').addEventListener('change', aktionen.ton);
  for (const name of REGLER) $(`laut-${name}`).addEventListener('input', (e) => aktionen.lautstaerke(name, Number(e.target.value) / 100));
  $('laut-effekte').addEventListener('change', aktionen.tonprobe);
  $('einstellungenKnopf').addEventListener('click', () => { aktionen.einstellungenOeffnen(); $('einstellungen').showModal(); });
  $('einstellungenZu').addEventListener('click', () => $('einstellungen').close());
}

// Klappt etwas auf und zu und merkt es sich im Browser. anfangs: so steht es, solange man nie geklickt hat.
function klappeBauen(name, knopf, inhalt, anfangs) {
  const klappen = (auf) => { inhalt.hidden = !auf; knopf.setAttribute('aria-expanded', auf); };
  let gemerktes = null;
  try { gemerktes = localStorage.getItem(`casinotycoon-${name}`); } catch { /* ohne Speicher wie am Anfang */ }
  klappen(gemerktes ? gemerktes === 'auf' : anfangs);
  knopf.addEventListener('click', () => {
    klappen(inhalt.hidden);
    try { localStorage.setItem(`casinotycoon-${name}`, inhalt.hidden ? 'zu' : 'auf'); } catch { /* dann gilt es nur bis zum Neuladen */ }
  });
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
export const anhalten = (ja) => raum.anhalten(ja);

// ---- Anzeigen über der Halle ----
const uhrText = (s) => { const { stunde, minute } = sp.uhrzeit(s); return `${String(stunde).padStart(2, '0')}:${String(minute - (minute % 10)).padStart(2, '0')}`; };
function kopfZeichnen(s) {
  setzen($('kasse'), geld(Math.max(0, s.kasse)));
  setzen($('proMinute'), geld(ruhigerWert('haus', `${s.zimmer.length}/${sp.loehne(s)}`, () => sp.einnahmenProMinute(s) - sp.loehne(s) * 60)));
  setzen($('gaesteZahl'), zahl(sp.gaesteImHaus(s)));
  $('gaesteBonus').hidden = !s.dia.bonus;
  if (s.dia.bonus) { setzen($('gaesteBonus'), `+${DIA.bonus.gaeste * 100} %`); $('gaesteBonus').title = `Gute Bewertung in der Zeitung: noch ${dauer(Math.ceil(s.dia.bonus))} lang mehr Gäste`; }
  const { da, unbekannt, wann } = sp.diaNaechster(s);
  setzen($('diaWann'), da ? 'Ist da' : unbekannt ? 'Unbekannt' : wann < 60 ? 'Gleich' : `${Math.ceil(wann / 60)} min`);
  $('diaUhr').title = da ? 'Der Diamant-VIP ist gerade hier' : unbekannt ? 'Wann der nächste Diamant-VIP kommt, weiss man erst, wenn die Zeitung über den letzten geschrieben hat' : `Der nächste Diamant-VIP kommt in ${dauer(wann)}`;
  const tag = String(sp.spieltag(s));
  setzen($('uhrzeit'), uhrText(s)); // in Zehnerschritten, damit die Uhr ruhig bleibt
  if ($('datum').dataset.tag !== tag) { $('datum').dataset.tag = tag; $('datum').innerHTML = `<span class="lang">${datum(Number(tag))} · </span>Tag ${tag}`; }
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
    setzen($('zielName'), `${z.zimmer.name} freischalten, ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Mit ${z.zimmer.artikel === 'eine' ? 'einer' : 'einem'} ${z.zimmer.einheit.replace(/Automat$/, 'Automaten')} gratis. ${VORTEIL[z.zimmer.id] ?? ''}Bringt sofort etwa +${proMinute(ruhigerWert('ziel', ausbauStand(s), () => sp.bringtZimmer(s)))}.`);
    setzen(knopf, s.kasse >= z.betrag ? 'Freischalten' : `Noch ${kosten(z.betrag - s.kasse)}`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'rivale') {
    const tempo = sp.kundenbewegung(s);
    setzen($('zielNummer'), 'Kampf um die Kunden');
    setzen($('zielName'), `Kunden der Spielhalle: ${Math.floor(s.rivale.anteil)} %`);
    setzen($('zielInfo'), 'Hol sie dir alle. Weniger Hausvorteil, Ausbau in allen Zimmern und gute Stimmung machen dich stärker. Nach dem Sieg sind alle Einsätze doppelt so hoch. '
      + `Freispiele: ${FREISPIELE.dauer} Sekunden lang +${Math.round((FREISPIELE.faktor - 1) * 100)} % Stärke.`);
    setzen(knopf, s.freispiele > 0 ? `Freispiele, ${Math.ceil(s.freispiele)} s` : `Freispiele, ${geld(sp.freispielePreis(s))}`);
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

// Der letzte ganze Spieltag, verglichen mit dem Tag davor
let gesternGezeigt = '';
function gesternZeichnen(s) {
  const g = s.tag.gestern, tag = sp.spieltag(s), fuer = `${g.nummer}/${tag}`;
  if (gesternGezeigt === fuer) return;
  gesternGezeigt = fuer;
  setzen($('gesternTitel'), g.nummer ? `Gestern, Tag ${g.nummer}` : 'Gestern');
  $('gesternLeer').hidden = g.nummer > 0;
  $('gesternZahlen').hidden = $('gesternAnteile').hidden = !g.nummer;
  $('gesternVergleich').hidden = !(g.vorher > 0);
  if (!g.nummer) {
    const ganz = s.tag.ab <= (tag - 1) * TAG.sekunden + 1;
    return setzen($('gesternLeer'), `Um Mitternacht steht hier, wie Tag ${ganz ? tag : tag + 1} gelaufen ist.`);
  }
  const zimmer = s.zimmer.map((z, i) => ({ name: ZIMMER[i].name, geld: z.gestern })).filter((z) => z.geld > 0).sort((a, b) => b.geld - a.geld);
  $('gesternZahlen').innerHTML = [['Einnahmen', geld(g.einnahmen)], ['Gäste', zahl(g.gaeste)], ['Ausgegeben', geld(g.ausgegeben)], ...(zimmer.length ? [['Bestes Zimmer', zimmer[0].name]] : [])]
    .map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('');
  if (g.vorher > 0) {
    const mehr = g.einnahmen / g.vorher - 1;
    $('gesternVergleich').className = mehr >= 0 ? 'plus' : 'minus';
    setzen($('gesternVergleich'), `${mehr >= 0 ? '+' : ''}${zahl(mehr * 100)} % Einnahmen gegenüber Tag ${g.nummer - 1}`);
  }
  $('gesternAnteile').innerHTML = zimmer.slice(0, 5).map((z) => `<span>${z.name}</span><i style="width:${Math.max(2, (z.geld / g.einnahmen) * 100).toFixed(1)}%"></i><span>${zahl((z.geld / g.einnahmen) * 100)} %</span>`).join('');
}

function leisteZeichnen(s) {
  const i = s.aktuell, art = ZIMMER[i].id;
  bildSetzen($('raeumeBild'), zimmerbild(i));
  setzen($('raeumeName'), `Hier: ${ZIMMER[i].name}`);
  setzen($('infoKnopf'), sp.istSpiel(i) ? `Hausvorteil ${Math.round(s.zimmer[i].hausvorteil * 100)} %`
    : art === 'eingang' ? `VIP-Gäste ${pz(sp.vipAnteil(s))}` : art === 'bar' ? `Trinkgeld ${pz(sp.trinkgeld(s))}` : `Zufriedenheit ${pz(sp.zufriedenheit(s))}`);
  $('spielenKnopf').hidden = !sp.selbstMoeglich(i);
  raumwerteZeichnen(s, i);
}

// Leiste unten in der Mitte: [Bild, Wert, Name, Erklärung] je Wert des gezeigten Zimmers
const wertfelder = [];
function raumwerte(s, i) {
  const z = s.zimmer[i], d = ZIMMER[i], sitzend = z.gaeste.filter((g) => g.platz >= 0).length, wartend = z.gaeste.length - sitzend, runde = dauer(sp.rundenDauer(s, i));
  const gaeste = (name) => ['gaeste', `${sitzend} von ${sp.sitze(s, i)}`, wartend ? `${wartend} ${wartend === 1 ? 'wartet' : 'warten'}` : name, 'Besetzte Plätze'];
  const anzahl = [zimmerbild(i), `${z.einheiten} von ${d.plaetze[z.groesse]}`, z.einheiten === 1 && d.id !== 'eingang' ? d.einheit : d.mehrzahl, 'So viele stehen hier, und so viele haben Platz'];
  if (d.id === 'eingang') return [['vip', pz(sp.vipAnteil(s)), 'VIP-Gäste', 'So viele Gäste in den Spielzimmern sind VIPs'], ['einsatz', `${sp.vipFaktor(s)}-mal`, 'setzt ein VIP', 'So viel mehr als andere setzt ein VIP'], ['tuer', `Stufe ${z.einheiten}`, 'Eingang', 'Grösse des Eingangs'], ['werbung', `${zahl(sp.gaesteProSekunde(s, i) * 60)}/min`, 'kommen an', 'Neue Gäste im Haus'], ['gaeste', zahl(z.gaeste.length), 'vor der Tür', 'Gäste, die gerade ankommen']];
  if (d.id === 'toiletten') return [['seife', pz(sp.zufriedenheit(s)), 'Zufriedenheit', 'So viel mehr setzen Gäste in den Spielzimmern'], ['einsatz', pz(sp.trinkgeld(s)), 'Trinkgeld', 'Trinkgeld an der Bar'], anzahl, ['runde', runde, 'Dauer je Besuch', 'So lange ist eine Kabine besetzt'], gaeste('besetzt')];
  return [
    ['geld', `${einnahmen(s, i)}/min`, 'Einnahmen', 'So viel bringt dieses Zimmer gerade in der Minute'],
    ['einsatz', geld(sp.einsatz(s, i)), d.art === 'spiel' ? 'Preis je Runde' : 'Preis je Getränk', d.art === 'spiel' ? 'So viel setzt ein Gast pro Runde' : 'So viel kostet ein Getränk'],
    ['runde', runde, d.art === 'spiel' ? 'Dauer je Runde' : 'Dauer je Getränk', d.art === 'spiel' ? 'So lange dauert eine Runde' : 'So lange sitzt jemand an einem Getränk'],
    anzahl,
    ['werbung', `${zahl(sp.gaesteProSekunde(s, i) * 60)}/min`, 'neue Gäste', 'So viele Gäste wollen hier in der Minute herein'],
    gaeste(d.art === 'spiel' ? 'spielen' : 'trinken'),
  ];
}
function raumwerteZeichnen(s, i) {
  const werte = raumwerte(s, i);
  while (wertfelder.length < werte.length) {
    const el = document.createElement('div');
    el.innerHTML = '<span class="bild"></span><b></b><small></small>';
    $('raumleiste').append(el);
    wertfelder.push(el);
  }
  wertfelder.forEach((el, k) => {
    el.hidden = !werte[k];
    if (el.hidden) return;
    const [bild, wert, name, erklaerung] = werte[k];
    if (el.className !== bild) el.className = bild;
    bildSetzen(el.children[0], bild);
    setzen(el.children[1], wert);
    setzen(el.children[2], name);
    if (el.title !== erklaerung) el.title = erklaerung;
  });
}

// ---- Einer Person folgen: Sie behält Namen und Aussehen durch das ganze Haus. ----
const NAMEN = ['Alex', 'Robin', 'Kim', 'Sascha', 'Noa', 'Mika', 'Charlie', 'Toni', 'Jona', 'Luca', 'Sam', 'Eli', 'Dominique', 'Andrea', 'Jamie', 'Kaya', 'Lou', 'Billie', 'Quinn'];
const nameVon = ({ id }) => `${NAMEN[id % NAMEN.length]} ${String.fromCharCode(65 + (id * 7) % 26)}.`;
const taetigkeit = (i, wartet) => ({
    eingang: 'kommt gerade an', toiletten: wartet ? 'wartet vor der Toilette' : 'ist auf der Toilette', bar: wartet ? 'wartet an der Bar' : 'trinkt etwas an der Bar',
  })[ZIMMER[i].id] ?? (wartet ? `wartet auf einen Platz: ${ZIMMER[i].name}` : `spielt: ${ZIMMER[i].name}`);
let gefolgt = null, hin = -1; // Person und das Zimmer, in dem sie laut Spielstand ist
let letzterOrt = null, wechsel = false, wegSeit = null; // wechsel: Sie ist weitergegangen, die Ansicht noch nicht
// Das Spiel ist oft schneller als die Figuren. Gewechselt wird darum erst, wenn sie aus dem Bild gegangen ist, und nie, solange ein Fenster offen ist.
function folgenZeichnen(s) {
  const { folgt } = s.leute;
  $('folgen').hidden = !folgt || gefolgt?.id !== folgt;
  if ($('folgen').hidden) { letzterOrt = wegSeit = null; return; }
  const wo = sp.personFinden(s, folgt), i = wo ? wo.zimmer : -2, eingang = sp.nummer('eingang'), imBild = raum.personImBild(folgt); // -1 = zwischen zwei Zimmern, -2 = auf dem Heimweg
  if (wo) gefolgt = wo.person;
  hin = i === -2 ? eingang : i; // hinaus geht es durch den Eingang
  htmlSetzen($('folgenBild'), gastBild(gefolgt.id, gefolgt.vip));
  setzen($('folgenName'), nameVon(gefolgt) + (gefolgt.vip ? ' (VIP)' : ''));
  setzen($('folgenWo'), i === -2 ? (imBild || s.aktuell !== eingang ? 'geht nach Hause' : 'ist nach Hause gegangen')
    : imBild && i !== s.aktuell ? (s.aktuell === eingang ? 'geht hinein' : 'geht hinaus') : i === -1 ? 'geht durchs Haus' : taetigkeit(i, wo.gast.platz < 0));
  const bilanz = gefolgt.bilanz + (wo?.gast?.bilanz ?? 0), besucht = gefolgt.besuche + (i >= 0 && i !== eingang ? 1 : 0);
  setzen($('folgenInfo'), `${dauer(Math.floor((wo ? s.zeit : gefolgt.ab) - gefolgt.seit))} da · ${besucht} Zimmer · ${geld(Math.abs(bilanz))} ${bilanz < 0 ? 'im Minus' : bilanz > 0 ? 'im Plus' : 'ausgegeben'}`);
  $('folgenHin').hidden = hin < 0 || hin === s.aktuell || imBild;
  if (letzterOrt !== i) { letzterOrt = i; wechsel = true; }
  if (hin === s.aktuell) wechsel = false;
  if (wechsel && hin >= 0 && !imBild && !offen && $('folgenMit').checked) { wechsel = false; setTimeout(() => aktion.zimmer(hin), 0); }
  if (i !== -2 || imBild) wegSeit = null; else if (Date.now() - (wegSeit ??= Date.now()) > 12_000) setTimeout(() => aktion.folgen(0), 0); // Besuch zu Ende
}

// ---- Fenster: Räume, Büro und Ausbauen ----
const wertText = (s, i) => (ZIMMER[i].id === 'toiletten' ? `Zufriedenheit ${pz(sp.zufriedenheit(s))}` : ZIMMER[i].id === 'eingang' ? `VIP-Gäste ${pz(sp.vipAnteil(s))}` : null);
function raeumeZeichnen(s) {
  kacheln.forEach((el, i) => {
    const z = ZIMMER[i], da = i < s.zimmer.length, kaufbar = i === s.zimmer.length && s.kasse >= z.preis, [bild, name, wert, gaeste] = el.children;
    el.hidden = i > s.zimmer.length; // nur das nächste gesperrte zeigen
    if (el.hidden) return;
    el.className = `raumkachel${da ? '' : kaufbar ? ' kaufbar' : ' zu'}`;
    el.disabled = !da && !kaufbar;
    el.setAttribute('aria-current', da && i === s.aktuell);
    bildSetzen(bild, zimmerbild(i));
    setzen(name, z.name);
    setzen(wert, da ? wertText(s, i) ?? `${einnahmen(s, i)}/min` : `Kostet ${geld(z.preis)}`);
    setzen(gaeste, da ? `${s.zimmer[i].gaeste.filter((g) => g.platz >= 0).length} von ${sp.sitze(s, i)} besetzt${sp.dreckstufe(s, i) ? `, ${DRECK.namen[sp.dreckstufe(s, i)].toLowerCase()}` : ''}` : kaufbar ? 'Freischalten' : `Noch ${kosten(z.preis - s.kasse)}`);
  });
}

function listeZeichnen(s) {
  listenknoepfe.forEach((el, i) => {
    const z = ZIMMER[i], da = i < s.zimmer.length, kaufbar = i === s.zimmer.length && s.kasse >= z.preis;
    el.hidden = i > s.zimmer.length;
    if (el.hidden) return;
    el.className = da ? '' : kaufbar ? 'kaufbar' : 'zu';
    el.disabled = !da && !kaufbar;
    el.setAttribute('aria-current', i === verwaltet);
    setzen(el.firstElementChild, z.name);
    setzen(el.lastElementChild, da ? wertText(s, i) ?? `${einnahmen(s, i)}/min` : `Freischalten: ${geld(z.preis)}`);
  });
}

function verwaltenZeichnen(s) {
  $('fenster-verwalten').classList.toggle('nurZimmer', nurZimmer);
  setzen($('verwaltenTitel'), nurZimmer ? ZIMMER[s.aktuell].name : 'Büro');
  for (const r of REITER) {
    $(`reiter-${r}`).setAttribute('aria-selected', r === reiter);
    $(`feld-${r}`).hidden = r !== reiter;
  }
  if (reiter === 'aktionen') return aktionenZeichnen(s);
  if (reiter === 'statistik') { uebersichtZeichnen(s); return statistikZeichnen(s); }
  if (!nurZimmer) listeZeichnen(s);
  if (!nurZimmer) karteAusbau(s, verwaltet); // neben dem Raum steht der Hausvorteil schon auf seinem eigenen Knopf
  ausbauZeichnen(s, verwaltet);
}

// Was jede Verbesserung tut (zweck) und was sie bringt (wirkung): jetziger Wert und, wenn noch etwas zu kaufen ist, der neue.
const ZWECK = {
  spiel: { einheit: 'Mehr Gäste können gleichzeitig spielen', einsatz: 'Gäste setzen pro Runde mehr Geld', werbung: 'Lockt mehr Gäste in dieses Zimmer', getraenke: 'Gäste bleiben länger und spielen mehr', personal: 'Runden laufen schneller' },
  bar: { einheit: 'Mehr Gäste können gleichzeitig trinken', einsatz: 'Getränke kosten mehr', werbung: 'Lockt mehr Gäste an die Bar', getraenke: 'Gäste bleiben länger und trinken mehr', personal: 'Getränke kommen schneller' },
  parkplatz: { einheit: 'Mehr Autos, und mehr Gäste im ganzen Haus', einsatz: 'Parken kostet mehr', werbung: 'Lockt mehr Autos an', personal: 'Autos fahren schneller ein und aus, du verdienst öfter' },
  eingang: { einheit: 'Ein grösserer Eingang zieht mehr VIPs an', getraenke: 'Roter Teppich, ab Stufe 3 ein eigener VIP-Eingang', personal: 'Wachleute und Metalldetektoren ziehen mehr VIPs an' },
  toiletten: { einheit: 'Erhöht die Kundenzufriedenheit', getraenke: 'Erhöht die Kundenzufriedenheit', personal: 'Erhöht die Kundenzufriedenheit' },
};
function ausbauText(s, i, id, anzahl) {
  const z = s.zimmer[i], d = ZIMMER[i], alt = { einheit: z.einheiten, vergroessern: z.groesse }[id] ?? z.stufen[id], neu = alt + anzahl;
  const wert = (name, text) => `${name}: ${text(alt)}${anzahl ? ` → ${text(neu)}` : ''}`;
  const genau = (n) => `+${zahl(n * 100, n < 0.1 ? 1 : 0)} %`;
  const stil = id === 'vergroessern' && raum.atmosphaere ? naechstesNeues(d.id, id, z.groesse)?.name : '';
  const zweck = stil ? `Mehr Platz, neuer Stil: ${stil}` : id === 'vergroessern' ? `Macht Platz für mehr ${d.mehrzahl}` : (ZWECK[d.id] ?? ZWECK.spiel)[id];
  const beitrag = { toiletten: 'Kundenzufriedenheit', eingang: 'VIP-Gäste', parkplatz: 'Gäste im ganzen Haus' }[d.id];
  if (id === 'vergroessern') return [zweck, wert(`Platz für ${d.mehrzahl}`, (n) => d.plaetze[n])];
  const vip = d.id === 'eingang' && id === 'getraenke' && sp.vipFaktor(s, neu) > sp.vipFaktor(s, alt) ? `, sie setzen ${sp.vipFaktor(s, neu)}-mal so viel` : '';
  if (sp.beitrag(i, id, 1)) return [zweck, wert(beitrag, (n) => genau(sp.beitrag(i, id, n))) + vip];
  if (id === 'einheit') return [zweck, wert('Gäste gleichzeitig', (n) => zahl(n * d.sitze))];
  if (id === 'einsatz') {
    const sprung = Math.floor(neu / AUSBAU.einsatz.sprungAlle) > Math.floor(alt / AUSBAU.einsatz.sprungAlle);
    return [zweck, wert({ bar: 'Preis', parkplatz: 'Gebühr' }[d.id] ?? 'Einsatz', (n) => geld(sp.einsatz(s, i, n))) + (sprung ? ', mit Verdopplung' : '')];
  }
  return [zweck, wert({ werbung: d.id === 'parkplatz' ? 'Autos' : 'Neue Gäste', getraenke: d.id === 'bar' ? 'Getränke je Gast' : 'Spielzeit', personal: 'Tempo' }[id], (n) => genau(sp.wirkung(id, n) - 1))];
}

// Wann eine Verbesserung das nächste Mal etwas Neues bringt: kurz neben der Stufe, genau beim Darüberfahren
function naechsterSprung(d, id, stufe) {
  const alle = AUSBAU.einsatz.sprungAlle, doppelt = id === 'einsatz' ? (Math.floor(stufe / alle) + 1) * alle : 0, neu = raum.atmosphaere && naechstesNeues(d.id, id, stufe);
  if (!neu) return doppelt ? [`, ×2 ab ${doppelt}`, `Ab Stufe ${doppelt} verdoppelt sich der Einsatz`] : ['', ''];
  return [`, neu ab ${neu.ab}`, `Ab Stufe ${neu.ab}: ${neu.name}${!doppelt ? '' : doppelt === neu.ab ? ', und der Einsatz verdoppelt sich' : `. Ab Stufe ${doppelt} verdoppelt sich der Einsatz`}`];
}

// ---- Dreck und Putzkraft: eine Zeile im Fenster und, solange das gezeigte Zimmer dreckig ist und niemand putzt, ein Hinweis links ----
export function dreckText(s, i) { // ganzer Satz für die Meldungen
  const n = sp.dreckstufe(s, i), weniger = `${zahl(DRECK.gaeste * n * 100)} % weniger`;
  return { eingang: `${weniger} VIP-Gäste`, toiletten: `${weniger} Zufriedenheit` }[ZIMMER[i].id] ?? `${weniger} Gäste, sie bleiben ${zahl(DRECK.bleiben * n * 100)} % kürzer`;
}
function dreckKurz(s, i) {
  const n = sp.dreckstufe(s, i), minus = (anteil) => `−${zahl(anteil * n * 100)}\u00a0%`;
  if (!n) return 'Gäste fühlen sich wohl';
  return { eingang: `VIP-Gäste: ${minus(DRECK.gaeste)}`, toiletten: `Kundenzufriedenheit: ${minus(DRECK.gaeste)}` }[ZIMMER[i].id] ?? `Neue Gäste: ${minus(DRECK.gaeste)}, ${ZIMMER[i].art === 'spiel' ? 'Spielzeit' : 'Aufenthalt'}: ${minus(DRECK.bleiben)}`;
}
const lohnText = (s, i) => `${geld(sp.putzlohn(s, i))}/min`;
function schmutzZeichnen(s) {
  const i = s.aktuell, n = sp.dreckstufe(s, i);
  $('schmutz').hidden = !n || s.zimmer[i].putzkraft;
  if ($('schmutz').hidden) return;
  setzen($('schmutzStufe'), DRECK.namen[n]);
  setzen($('schmutzFolge'), dreckKurz(s, i).replace(', ', '\n').replace('Kundenz', 'Z')); // neben dem Knopf ist wenig Platz
  setzen($('schmutzKnopf'), `Putzkraft, ${lohnText(s, i)}`);
  $('schmutzKnopf').title = 'Eine Putzkraft für dieses Zimmer einstellen';
}
function putzenZeichnen(s, i) {
  const { putzkraft } = s.zimmer[i], el = $('putzen'), [zustand, wirkung, bringt, knopf] = ['small', '.wirkung', '.bringt', 'button'].map((q) => el.querySelector(q));
  const plus = ruhigerWert('putzen', `${i}/${ausbauStand(s)}`, () => sp.bringtPutzkraft(s, i));
  setzen(zustand, `${DRECK.namen[sp.dreckstufe(s, i)]}${putzkraft && s.zimmer[i].dreck > 0 ? ', wird geputzt' : ''}`);
  setzen(wirkung, dreckKurz(s, i));
  bringt.classList.toggle('nichts', plus <= 0);
  setzen(bringt, plus > 0 ? `Bringt etwa +${proMinute(plus)}` : 'Kostet gerade mehr, als sie bringt');
  setzen(knopf, putzkraft ? 'Entlassen' : lohnText(s, i));
  knopf.className = putzkraft ? 'klein' : 'haupt';
  knopf.setAttribute('aria-label', putzkraft ? 'Putzkraft entlassen' : `Putzkraft einstellen für ${lohnText(s, i)}`);
  knopf.title = putzkraft ? `Lohn ${lohnText(s, i)}. Ohne Putzkraft ist hier nach einem Spieltag wieder alles dreckig.` : 'Macht das Zimmer sauber und hält es sauber. Der Lohn steigt nur, wenn das Zimmer grösser wird.';
}

function ausbauZeichnen(s, i) {
  const z = s.zimmer[i], d = ZIMMER[i], ausbau = ausbauStand(s);
  setzen($('ausbauTitel'), d.name);
  putzenZeichnen(s, i);
  for (const m of mengenKnoepfe) m.el.setAttribute('aria-pressed', m.wert === menge);
  for (const id of KAEUFE) {
    const zeile = kaufzeilen[id], sperre = sp.sperre(s, i, id), a = sp.angebot(s, i, id, menge), stufen = sp.STUFEN.includes(id);
    zeile.knopf.parentElement.hidden = (stufen && !(id in d.stufen)) || (id === 'vergroessern' && d.plaetze.length === 1);
    if (zeile.knopf.parentElement.hidden) continue;
    if (id === 'einheit') bildSetzen(zeile.bild, zimmerbild(i));
    if (id === 'getraenke' || id === 'personal') bildSetzen(zeile.bild, { eingang: { getraenke: 'vip', personal: 'wache' }, toiletten: { getraenke: 'seife' }, parkplatz: { personal: 'schranke' }, bar: { getraenke: 'snacks' } }[d.id]?.[id] ?? id);
    const name = id === 'einheit' ? d.kauf ?? `${d.einheit} kaufen` : id === 'vergroessern' ? 'Zimmer vergrössern' : d.stufen[id];
    setzen(zeile.name, name);
    const [zweck, wirkung] = ausbauText(s, i, id, a?.anzahl ?? 0);
    setzen(zeile.text, zweck);
    setzen(zeile.wirkung, wirkung);
    let genau = '', stufe = id === 'einheit' && !d.kauf ? `${z.einheiten} von ${sp.plaetze(s, i)} Plätzen` : `Stufe ${{ einheit: z.einheiten, vergroessern: z.groesse + 1 }[id] ?? z.stufen[id]}`;
    if (a && id !== 'vergroessern') {
      const plus = ruhigerWert(id, `${i}/${a.anzahl}/${ausbau}`, () => sp.bringtAusbau(s, i, id, a.anzahl));
      zeile.geld.classList.toggle('nichts', !(plus > 0));
      setzen(zeile.geld, plus > 0 ? `Bringt etwa +${proMinute(plus)}` : `Bringt gerade nichts: ${id === 'werbung' || id === 'getraenke' ? 'schon genug Gäste' : 'zu wenig Gäste'}`);
    } else setzen(zeile.geld, '');
    if (sperre === 'max') stufe = ''; // „Max.“ steht schon auf dem Knopf
    else if (sperre === 'platz') stufe += ', erst vergrössern';
    else if (d.id === 'eingang' && id === 'getraenke' && sp.vipRang(s) < VIP.raenge) stufe += `, VIP-Eingang ${sp.vipRang(s) ? 'wächst' : 'kommt'} ab ${(sp.vipRang(s) + 1) * VIP.rangAlle}`;
    else if (stufen) { const [kurz, lang] = naechsterSprung(d, id, z.stufen[id]); stufe += kurz; genau = lang; }
    setzen(zeile.stufe, stufe);
    if (zeile.stufe.title !== genau) zeile.stufe.title = genau;
    setzen(zeile.knopf, sperre === 'max' ? 'Max.' : sperre ? 'Voll' : `${stufen && a.anzahl > 1 ? `${a.anzahl}× ` : ''}${geld(a.preis)}`);
    zeile.knopf.disabled = !a || s.kasse < a.preis;
    zeile.knopf.setAttribute('aria-label', a ? `${name} für ${geld(a.preis)}` : name);
  }
}

function aktionenZeichnen(s) {
  const ausbau = ausbauStand(s);
  for (const a of AKTIONEN) {
    const { knopf, geld: text } = aktionszeilen[a.id], rest = s.aktionen[a.id];
    const { preis, plus } = ruhigerWert(`aktion${a.id}`, ausbau, () => ({ preis: sp.aktionPreis(s, a.id), plus: sp.bringtAktion(s, a.id) }));
    text.classList.toggle('nichts', rest > 0 || plus <= preis);
    setzen(text, rest > 0 ? `Läuft noch ${dauer(rest)}` : plus <= 0 ? 'Bringt gerade kein Geld: Es kommen schon genug Gäste' : `Bringt zusammen etwa +${geld(plus)}${plus <= preis ? ', weniger als sie kostet' : ''}`);
    setzen(knopf, rest > 0 ? 'Läuft' : geld(preis));
    knopf.disabled = rest > 0 || s.kasse < preis;
    knopf.setAttribute('aria-label', rest > 0 ? `${a.name} läuft` : `${a.name} starten für ${geld(preis)}`);
  }
}

function uebersichtZeichnen(s) {
  const zeilen = s.zimmer.map((z, i) => [ZIMMER[i].name, wertText(s, i) ?? einnahmen(s, i), `${z.gaeste.filter((g) => g.platz >= 0).length} von ${sp.sitze(s, i)}`]);
  zeilen.push(['Ganzes Haus', $('proMinute').textContent, zahl(sp.gaesteImHaus(s))]);
  htmlSetzen($('uebersicht'), zeilen.map((z) => `<tr>${z.map((x) => `<td>${x}</td>`).join('')}</tr>`).join(''));
}

function statistikZeichnen(s) {
  const { gaeste: g, selbst: d } = s.statistik, st = s.statistik;
  const zeile = (name, wert) => `<tr><th>${name}</th><td>${wert(g)}</td><td>${wert(d)}</td></tr>`;
  const quote = (feld) => (q) => (q.gezaehlt ? prozent(q[feld] / q.gezaehlt) : '–');
  htmlSetzen($('quoten'), zeile('Auszahlung laut Hausvorteil', quote('soll')) + zeile('Auszahlung wirklich', quote('ist'))
    + zeile('Runden', (q) => zahl(q.runden)) + zeile('davon Gewinne', (q) => (q.runden ? prozent(q.treffer / q.runden) : '–'))
    + zeile('Eingesetzt', (q) => geld(q.eingesetzt)) + zeile('Ausgezahlt', (q) => geld(q.ausgezahlt)) + zeile('Höchster Gewinn', (q) => geld(q.hoechster)));
  htmlSetzen($('zahlen'), [
    ['Verdient insgesamt', geld(st.verdient)], ['davon während du weg warst', geld(st.offline)], ['Besucher bisher', zahl(st.besucher)],
    ...(st.vips ? [['Davon VIPs', zahl(st.vips)]] : []), ...(st.dias ? [['Diamant-VIPs', zahl(st.dias)]] : []), ...(st.autos && sp.nummer('parkplatz') >= 0 ? [['Geparkte Autos', zahl(st.autos)]] : []),
    ...(st.getraenke ? [['Verkaufte Getränke', zahl(st.getraenke)], ['Trinkgeld an der Bar', geld(st.trinkgeld)]] : []),
    ...(st.cheats ? [['Geld aus Cheats', geld(st.cheats)]] : []),
    ['Gäste, die fertig waren und gingen', zahl(st.gegangen.genug)], ['Gäste, die gingen, weil alles voll war', zahl(st.gegangen.voll)], ['Gespielte Zeit', dauer(Math.floor(s.zeit))],
    ...(st.siegZeit ? [['Kampf gegen die Spielhalle gegenüber', `gewonnen nach ${dauer(st.siegZeit)} Spielzeit`], ['Belohnung dafür', `Alle Einsätze mal ${RIVALE.beuteEinsatz}`]] : []),
  ].map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join(''));
}

// ---- Fenster: Selbst spielen ----
function spielenZeichnen(s) {
  const i = s.offen.betrag ? s.offen.zimmer : s.aktuell; // eine laufende Runde bleibt, auch wenn man das Zimmer wechselt
  if (!sp.selbstMoeglich(i)) return fensterSchliessen(false);
  const design = spieldesign(ZIMMER[i].id, s.zimmer[i].stufen), art = ZIMMER[i].spiel;
  Object.assign($('fenster-spielen').dataset, { design, spiel: art }); // geraete.css
  setzen($('kastenschild'), GERAETESCHILD[art]?.[design] ?? SPIELNAME[art]);
  if (spielZimmer !== i || !spiel) {
    spielZimmer = i;
    spiel = spielBauen(ZIMMER[i].spiel, {
      feld: $('spielfeld'), knoepfe: $('spielknoepfe'), ergebnis: $('ergebnis'),
      einsetzen: () => aktion.einsetzen(i, einsatzProzent), abrechnen: aktion.abrechnen, klang: aktion.klang, raum: (r) => raum.eigeneRunde(r), design: () => Number($('fenster-spielen').dataset.design),
    });
    setzen($('spielTitel'), `Selbst spielen: ${SPIELNAME[ZIMMER[i].spiel]}`);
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

// ---- Fenster: Erfolge und Meldungen ----
function erfolgeZeichnen(s) {
  const da = ERFOLGE.filter((e) => s.erfolge[e.id]);
  setzen($('erfolgeZahl'), `${da.length} von ${ERFOLGE.length}`);
  balken($('erfolgeBalken'), da.length / ERFOLGE.length);
  htmlSetzen($('erfolgeListe'), ERFOLGE.map((e) => `<li class="${s.erfolge[e.id] ? 'da' : ''}"><span class="bild">${VERBESSERUNGSBILD.vip}</span><div><b>${e.name}</b><p>${e.wie}</p></div><small>${s.erfolge[e.id] ? `Tag ${s.erfolge[e.id]}` : 'offen'}</small></li>`).join(''));
}

function meldungenZeichnen() {
  $('meldungenZahl').hidden = !ungelesen;
  setzen($('meldungenZahl'), ungelesen > 9 ? '9+' : String(ungelesen));
  $('meldungenKnopf').setAttribute('aria-label', ungelesen ? `Meldungen, ${ungelesen} neu` : 'Meldungen');
  const liste = $('meldungsliste');
  liste.replaceChildren(...meldungen.map(({ text, zeit, artikel }) => {
    const li = document.createElement('li'), wann = document.createElement('small');
    wann.textContent = zeit;
    li.append(wann, artikel ? artikelBauen(artikel) : text);
    return li;
  }));
  if (!meldungen.length) liste.innerHTML = '<li>Noch keine Meldungen.</li>';
}

// Ausschnitt aus der Zeitung: Titel, Bewertung in Prozent, Gründe und was es fürs Haus heisst
function artikelBauen({ titel, note, text, folgen }) {
  const el = document.createElement('article');
  el.className = 'zeitung';
  el.innerHTML = '<header>Casino-Kurier</header><h3></h3><div class="note"><b></b><div class="balken"><i></i></div><span>Bewertung des Diamant-VIPs</span></div><p></p><p class="danach"></p>';
  setzen(el.querySelector('h3'), titel);
  setzen(el.querySelector('b'), `${note} %`);
  balken(el.querySelector('.balken'), note / 100);
  setzen(el.querySelector('p'), text.join(' '));
  setzen(el.querySelector('.danach'), folgen.join(' '));
  return el;
}
export function zeitungZeigen(artikel) {
  melden(`Zeitung: Der Diamant-VIP gibt ${artikel.note} %`, { knopf: 'Lesen', klick: () => fensterOeffnen('meldungen', $('meldungenKnopf')) }, artikel);
}

// Nach dem Zurücksetzen fängt auch die Liste neu an
export function meldungenLeeren() {
  meldungen.length = ungelesen = 0;
  $('meldungen').replaceChildren(); // auch die sichtbaren, ihre Knöpfe führten sonst in Zimmer, die es nicht mehr gibt
  meldungenZeichnen();
}

// Nur in die Liste unter der Glocke, etwa wenn schon ein Fenster davon erzählt hat
export function notieren(text, artikel) {
  meldungen.unshift({ text, artikel, zeit: stand ? `${uhrText(stand)} · Tag ${sp.spieltag(stand)}` : '' });
  meldungen.length = Math.min(meldungen.length, 30);
  if (offen !== 'meldungen') ungelesen += 1;
  meldungenZeichnen();
}

// extra: { knopf, klick } hängt einen Knopf an, solche Meldungen bleiben länger stehen
export function melden(text, extra, artikel) {
  notieren(text, artikel);
  const el = document.createElement('div');
  el.textContent = text;
  if (extra) knopfBauen(el, () => { el.remove(); fensterSchliessen(false); extra.klick(); }, 'haupt').textContent = extra.knopf;
  $('meldungen').append(el);
  setTimeout(() => el.remove(), extra ? 9000 : 5000);
}

export function zeichnen(s) {
  stand = s;
  if (nurZimmer || verwaltet >= s.zimmer.length) verwaltet = s.aktuell;
  kopfZeichnen(s);
  zielZeichnen(s);
  schmutzZeichnen(s);
  gesternZeichnen(s);
  leisteZeichnen(s);
  raum.zeichnen(s, verdunkelt());
  folgenZeichnen(s); // nach dem Raum, denn es kommt darauf an, wer zu sehen ist
  if (offen === 'raeume') raeumeZeichnen(s);
  else if (offen === 'verwalten') verwaltenZeichnen(s);
  else if (offen === 'spielen') spielenZeichnen(s);
  else if (offen === 'info') karteInfo(s, s.aktuell);
  else if (offen === 'erfolge') erfolgeZeichnen(s);
}

export const ereignisZeigen = (e) => raum.ereignis(e);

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
