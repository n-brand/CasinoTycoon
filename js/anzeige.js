// Zeichnet den Spielstand. Ändert ihn nie selbst, sondern ruft die übergebenen Aktionen auf.
// Die Halle füllt den Bildschirm. Darüber liegen Anzeigen in den Ecken und höchstens ein offenes Fenster (Aufgaben, Büro, Ausbauen, Selbst spielen ...).
import * as sp from './spiel.js';
import { ZIMMER, AUSBAU, AKTIONEN, STIMMUNG, HAUSVORTEIL, RIVALE, FREISPIELE, VIP, DIA, EIGENER_EINSATZ, DRECK, CRASH, MINES, BONUS, BONI, MEDAILLEN } from './balance.js';
import { ERFOLGE } from './erfolge.js';
import { SPIELE } from './spiele.js';
import { spielBauen } from './selbstspielen.js';
import { folgenBauen } from './folgen.js';
import { nacheinanderBauen } from './nacheinander.js';
import { VERBESSERUNGSBILD } from './symbole.js';
import { RAUMBILD } from './raumbilder.js';
import { medaille } from './medaillen.js';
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
const einnahmenWert = (s, i) => ruhigerWert(`zimmer${i}`, s.zimmer.length, () => sp.einnahmenProMinute(s, i)), einnahmen = (s, i) => geld(einnahmenWert(s, i));
const pz = (n) => `+${zahl(n * 100)}\u00a0%`;

const REGLER = ['gesamt', 'musik', 'effekte'];
const REITER = ['raeume', 'aktionen', 'statistik'];
const CHEAT_BETRAEGE = [1e6, 1e9, 1e12, 1e18, 1e24];
const MENGEN = [[1, '1'], [10, '10'], [Infinity, 'Max.']];
const KAEUFE = ['einheit', 'vergroessern', ...sp.STUFEN];
const SPIELNAME = { automat: 'Slots', blackjack: 'Blackjack', roulette: 'Roulette', crash: 'Crash', poker: 'Poker', rennen: 'Pferderennen', mines: 'Mines' };
// Was oben auf dem Gerät steht, je Ausführung wie im Raum. Tische tragen immer den Namen des Spiels.
const GERAETESCHILD = { automat: ['Slots', 'Casino', 'Goldene Sieben', 'Neon 777', 'Royal', 'Diamant'], crash: ['Crash', 'Crash', 'Höhenflug', 'Startrampe', 'Goldrakete', 'Mutterschiff'], rennen: ['Eselrennen', 'Ponyrennen', 'Renntag', 'Neon-Derby', 'Goldpokal', 'Einhorn-Derby'], mines: ['Mines', 'Mines', 'Grubenglück', 'Neonmine', 'Goldmine', 'Diamantmine'] };
const SPIELHINWEIS = {
  automat: 'Der Hausvorteil ändert die Chancen, die Gewinne bleiben gleich.',
  blackjack: 'Näher an 21 als der Dealer gewinnt. Er zieht bis 17, ein Ass zählt 1 oder 11. Die Chancen gelten, wenn du dem Tipp folgst. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
  roulette: 'Das Rad hat 37 gleich wahrscheinliche Zahlen. Der Hausvorteil ändert nur den Gewinn, nie das Rad.',
  crash: `Wann der Flieger abstürzt, wird in Sekunden ausgelost, egal wie hoch er ist. Mal steigt er langsam, mal schiesst er plötzlich hoch, höchstens ${CRASH.schub.gross.at(-1)[2]}-fach in einer Sekunde, und nur dabei kann er nicht abstürzen. Aussteigen kannst du jederzeit, kein Moment ist im Schnitt besser als ein anderer. Der Hausvorteil ist die Chance, dass er gar nicht erst abhebt. Wechselst du den Tab oder schliesst das Fenster, steigst du aus.`,
  poker: 'Tipp an, welche Karten du behältst, die anderen werden einmal getauscht. Die Chancen gelten, wenn du dem Tipp folgst. Der Hausvorteil ändert nur den Gewinn, nie die Karten.',
  rennen: 'Alle im Raum wetten auf dasselbe Rennen, dein Klick gibt den Start frei. Ausgelost wird nach den Chancen, egal worauf jemand setzt.',
  mines: `Unter den ${MINES.felder} Feldern liegen so viele Bomben, wie du wählst, unter allen anderen Diamanten. Wo sie liegen, steht vor dem ersten Feld fest. Jeder Diamant erhöht den Gewinn, auszahlen kannst du nach jedem. Bei einer Bombe ist der Einsatz weg. Keine Wahl ist im Schnitt besser als eine andere. Der Hausvorteil ändert nur den Gewinn, nie die Bomben.`,
};

const VORTEIL = {
  bar: 'Gäste kaufen Getränke. ',
  eingang: 'Zieht VIPs an, die viel mehr setzen. ',
  toiletten: 'Erhöht die Kundenzufriedenheit: höhere Einsätze und Trinkgeld. ',
  parkplatz: 'Gäste zahlen Parkgebühr, und in alle Zimmer kommen mehr Gäste. ',
};

// Bild eines Zimmers: dasselbe wie beim Kauf eines Automaten, Tisches oder einer Theke
const zimmerbild = (i) => ({ automat: 'automaten', crash: 'automaten', mines: 'automaten', bar: 'getraenke', wc: 'kabine', eingang: 'tuer', parkplatz: 'auto', rennen: 'pferd' })[ZIMMER[i].spiel] ?? 'tisch';
const bildSetzen = (el, bild, liste = VERBESSERUNGSBILD) => { if (el.dataset.bild !== bild) { el.dataset.bild = bild; el.innerHTML = liste[bild]; } };
// Einfache Striche für Knöpfe, zu denen es kein Bild in symbole.js gibt
const LINIE = {
  glocke: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15z" /><path d="M10 20.500a2 2 0 0 0 4 0" />',
  pokal: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4" />',
  uhr: '<circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" />',
  pfeil: '<path d="M9 6l6 6-6 6" />',
  pfeilLinks: '<path d="M15 6l-6 6 6 6" />',
  kreuz: '<path d="M6 6l12 12M18 6L6 18" />',
  vollbild: '<path d="M13.500 10.500L20 4M14 4h6v6M10.500 13.500L4 20M10 20H4v-6" />',
  vollbildZu: '<path d="M20 4l-6 6M20 10h-6V4M4 20l6-6M4 14h6v6" />',
  wuerfel: '<rect x="4" y="4" width="16" height="16" rx="3.500" /><path stroke-width="3" d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" />',
};
const linie = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${LINIE[name]}</svg>`;

let raum, aktion, stand = null; // stand: zuletzt gezeichnet, wird hier nur gelesen
const aktionszeilen = {}, kaufzeilen = {}, kacheln = [], einsatzKnoepfe = [], mengenKnoepfe = [];
let offen = null, oeffner = null; // offenes Fenster und der Knopf dazu
let ausbauenZu = false; // „Ausbauen“ ist am PC von Anfang an offen und kommt nach jedem anderen Fenster wieder, ausser man hat es selbst geschlossen
let reiter = 'raeume'; // das Büro merkt sich seinen Reiter
let einsatzProzent = 5, menge = 1, spiel = null, spielZimmer = -1, tabelleFuer = '';
let karteInfo;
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
const UEBER_ALLEM = ['aufgaben', 'buero', 'meldungen', 'erfolge']; // verdunkeln die Halle, die anderen stehen daneben
const daneben = (id) => id === 'ausbauen' || (amHandy() && (id === 'info' || id === 'details')); // „Ausbauen“ steht neben dem Raum, damit man sieht, was sich verändert. Auf dem Handy liegen alle drei darunter, und der Raum rückt nach oben (.menue in style.css)
const verdunkelt = () => UEBER_ALLEM.includes(offen) && !daneben(offen);
export const raumZuSehen = (i) => stand?.aktuell === i && !verdunkelt();
function wegnehmen(zurueck) { // schliesst, was offen ist, ohne dass „Ausbauen“ wiederkommt
  if (!offen) return;
  $(`fenster-${offen}`).hidden = $('abdunkeln').hidden = true;
  delete document.body.dataset.fenster;
  document.body.classList.remove('menue');
  oeffner?.setAttribute('aria-expanded', 'false');
  if (offen === 'spielen') raum.nahansicht(null);
  raum.platzMachen(0, 0);
  gehalten = -99;
  if (zurueck) oeffner?.focus({ preventScroll: true });
  offen = oeffner = null;
}
function fensterSchliessen(zurueck = true) {
  if (!offen) return;
  if (offen === 'ausbauen') ausbauenZu = true;
  wegnehmen(zurueck);
  ausbauenZeigen();
}
const handy = matchMedia('(max-width: 820px), (max-height: 500px)'), amHandy = () => handy.matches; // aufrecht und quer, wie in style.css
const quer = () => innerHeight <= 500 && innerWidth > innerHeight; // Handy quer: Dort steht „Ausbauen“ rechts neben dem Raum, wie am PC
const knapp = () => amHandy() || innerHeight < 520; // Hier geht „Ausbauen“ nur auf, wenn man es will: auf dem Handy auf Wunsch von Nicolas, in einem niedrigen Fenster am PC verdeckte es fast den ganzen Raum
function ausbauenZeigen() {
  if (ausbauenZu || offen || knapp() || szene || faehrt) return;
  fensterOeffnen('ausbauen', $('ausbauenKnopf'), false);
}
// Neben einem Menü oder darüber soll der ganze Raum zu sehen sein. Auf dem Handy ist das Menü je nach Text etwas verschieden hoch, davon soll die Kamera nicht wackeln.
let gehalten = -99;
function platzHalten() {
  if (offen === 'spielen') return raum.nahansicht(freierPlatz());
  if (!daneben(offen)) return;
  const el = $(`fenster-${offen}`), unten = innerHeight - el.offsetTop;
  if (!amHandy() || quer()) { gehalten = -99; raum.platzMachen(el.offsetWidth + 14, 0); }
  else if (Math.abs(unten - gehalten) > 24) raum.platzMachen(0, (gehalten = unten) - 96); // der Raum steht in der Mitte zwischen Kasse und Menü
  document.body.style.setProperty('--ueber', `${unten}px`); // so weit oben beginnt das Menü, für alles, was darüber steht
}
// Dieser Teil des Bildes bleibt neben „Selbst spielen“ frei, darin zeigt der Raum das Gerät: unter dem Ziel und über den Knöpfen links. Auf dem Handy liegt das Fenster über fast allem, dort steht es einfach dahinter.
function freierPlatz() {
  const ort = (q) => document.querySelector(q).getBoundingClientRect();
  return !amHandy() ? [0, ort('.links').bottom, ort('#fenster-spielen').left, ort('.untenLinks').top].map(Math.round) : [0, 0, innerWidth, innerHeight];
}
function fensterOeffnen(id, knopf, hinein = true) { // hinein: Tastatur ins Fenster, nicht wenn es von selbst aufgeht
  if (offen === id && oeffner === knopf) return fensterSchliessen();
  wegnehmen(false);
  offen = id;
  oeffner = knopf;
  if (id === 'ausbauen') ausbauenZu = false;
  const el = $(`fenster-${id}`);
  el.hidden = false;
  el.scrollTop = 0; // sonst beginnt es dort, wo man letztes Mal hingescrollt hat
  $('abdunkeln').hidden = !verdunkelt();
  document.body.dataset.fenster = id;
  document.body.classList.toggle('menue', daneben(id));
  knopf.setAttribute('aria-expanded', 'true');
  if (id === 'erfolge') erfolgeOrdnen(stand);
  aktion.neuZeichnen();
  platzHalten();
  if (id === 'meldungen' || id === 'erfolge') { $('meldungen').replaceChildren(); erfolge.leeren(); } // was gerade eingeblendet ist, steht in diesen Fenstern
  if (id === 'meldungen') { ungelesen = 0; meldungenZeichnen(); }
  if (hinein) el.focus({ preventScroll: true });
}
function pauseOeffnen() {
  if (!daneben(offen)) wegnehmen(false);
  aktion.pause(true);
  setzen($('pauseInfo'), `Tag ${sp.spieltag(stand)}, ${uhrText(stand)} Uhr. Kasse: ${geld(Math.max(0, stand.kasse))}. Dein Spielstand ist gespeichert.`);
  $('pause').showModal();
}
// Auf dem Handy liegt „Selbst spielen“ über dem ganzen Bild. Damit man sieht, wie die Kamera an das Gerät heranfährt, geht das Fenster erst danach auf.
let faehrt = 0;
function spielenOeffnen() {
  const knopf = $('spielenKnopf'), zimmer = stand.aktuell;
  if (!amHandy() || !raum.atmosphaere || matchMedia('(prefers-reduced-motion: reduce)').matches) return fensterOeffnen('spielen', knopf);
  if (faehrt) return;
  wegnehmen(false);
  raum.nahansicht(freierPlatz());
  document.body.classList.add('faehrt');
  faehrt = setTimeout(() => {
    faehrt = 0;
    document.body.classList.remove('faehrt');
    if (stand.aktuell === zimmer && !offen) fensterOeffnen('spielen', knopf); else if (offen !== 'spielen') raum.nahansicht(null);
  }, 1000);
}

// ---- Karte mit Hausvorteil (Spielzimmer) oder Wirkung fürs Haus (alle anderen), neben „Ausbauen“ ----
function karteBauen(eltern) {
  const id = 'hausvorteil', vorteil = document.createElement('div'), info = document.createElement('div');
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
    setzen(bleibt, `${zahl(runden)} ${zahl(runden) === '1' ? 'Runde' : 'Runden'} (${dauer(runden * sp.rundenDauer(s, i))})`);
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
      eingang: () => ['VIP-Gäste', sp.vipAnteil(s), [['Ein VIP setzt', `${sp.vipFaktor(s)}-mal so viel`], ['Ein Diamant-VIP setzt', `${sp.vipFaktor(s) * DIA.mal}-mal so viel`], ['Einnahmen in Spielzimmern', pz(sp.vipAnteil(s) * (sp.vipFaktor(s) - 1))]], 'Grösse, VIP-Betreuung und Security zählen zusammen, Dreck mindert sie.'],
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
  $('erfolgeKnopf').insertAdjacentHTML('afterbegin', linie('pokal'));
  $('uhrBild').innerHTML = linie('uhr');
  $('spielenKnopf').insertAdjacentHTML('afterbegin', `<span class="linie">${linie('wuerfel')}</span>`);
  bildSetzen($('aufgabenBild'), 'aufgaben');
  bildSetzen($('bueroBild'), 'buero');
  bildSetzen($('geldBild'), 'geld');
  bildSetzen($('gaesteBild'), 'gaeste');
  bildSetzen($('diaBild'), 'diamant');
  bildSetzen($('schmutzBild'), 'besen');
  bildSetzen($('putzen').children[0], 'besen');
  $('putzen').lastElementChild.innerHTML = '<span></span><small></small>';
  $('schmutzKnopf').addEventListener('click', () => aktionen.putzkraft(stand.aktuell, true));
  $('putzen').lastElementChild.addEventListener('click', () => aktionen.putzkraft(stand.aktuell, !stand.zimmer[stand.aktuell].putzkraft));
  $('folgenZu').innerHTML = linie('kreuz');
  bildSetzen($('folgenBild'), 'diamant');
  $('folgenZu').addEventListener('click', () => { szeneAus = true; aktionen.folgen(false); });
  for (const id of ['folgenHin', 'diaUhr']) $(id).addEventListener('click', () => aktionen.folgen(true));
  raum.beiKlick = () => aktionen.folgen(true);
  raum.beiPutzen = () => aktionen.selbstPutzen(stand.aktuell);
  for (const name of ['aufgaben', 'buero', 'erfolge', 'meldungen', 'info', 'ausbauen', 'details']) $(`${name}Knopf`).addEventListener('click', () => fensterOeffnen(name, $(`${name}Knopf`)));
  $('spielenKnopf').addEventListener('click', spielenOeffnen);
  document.querySelectorAll('.schliesser').forEach((k) => { k.innerHTML = linie('kreuz'); k.addEventListener('click', () => { const dialog = k.closest('dialog'); if (dialog) dialog.close(); else fensterSchliessen(); }); });
  $('abdunkeln').addEventListener('click', () => fensterSchliessen());
  addEventListener('keydown', (e) => { // Escape schliesst das Fenster, sonst kommt die Pause. „Ausbauen“ zählt nicht, es ist immer da.
    if (e.key === 'Escape' && document.fullscreenElement) return document.exitFullscreen(); // meist macht das der Browser selbst
    if (e.key !== 'Escape' || e.repeat || performance.now() - vollbildEnde < 400 || document.querySelector('dialog[open]')) return;
    e.preventDefault(); // sonst schlösse derselbe Tastendruck die Pause gleich wieder
    if (offen && offen !== 'ausbauen') fensterSchliessen(); else pauseOeffnen();
  });
  $('pause').addEventListener('close', () => { aktionen.pause(false); ausbauenZeigen(); });
  // Vollbild, nur am PC (style.css). Escape beendet es, erst das nächste Escape öffnet wieder die Pause.
  let vollbildEnde = -1e9;
  const vollbildZeigen = () => { const an = !!document.fullscreenElement, el = $('vollbild'); el.innerHTML = linie(an ? 'vollbildZu' : 'vollbild'); el.title = an ? 'Vollbild beenden (Esc)' : 'Vollbild'; el.setAttribute('aria-label', an ? 'Vollbild beenden' : 'Vollbild'); };
  $('vollbild').hidden = !document.fullscreenEnabled;
  $('vollbild').addEventListener('click', () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p?.catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) vollbildEnde = performance.now(); vollbildZeigen(); });
  vollbildZeigen();
  for (const [id, um, bild] of [['raumZurueck', -1, 'pfeilLinks'], ['raumWeiter', 1, 'pfeil']]) { // reihum durch alle offenen Räume
    $(id).innerHTML = linie(bild);
    $(id).addEventListener('click', () => { const n = stand.zimmer.length; aktionen.zimmer((stand.aktuell + um + n) % n); });
  }
  addEventListener('touchstart', () => {}, { passive: true }); // erst damit zeigt das iPhone, dass ein Knopf gedrückt ist (:active)
  let vorherKnapp = knapp();
  addEventListener('resize', () => {
    if ((knapp() && !vorherKnapp && daneben(offen)) || (offen === 'details' && !amHandy())) wegnehmen(false); // Fenster verkleinert oder Tablet gedreht, „Ausbauen“ kommt umgekehrt wieder. Die Details gibt es nur auf dem Handy
    vorherKnapp = knapp();
    document.body.classList.toggle('menue', daneben(offen));
    platzHalten();
  });
  const waechter = new ResizeObserver(platzHalten);
  for (const el of [...['ausbauen', 'info', 'details', 'spielen'].map((id) => $(`fenster-${id}`)), document.querySelector('.links')]) waechter.observe(el);
  $('pauseWeiter').addEventListener('click', () => $('pause').close());
  $('pauseEinstellungen').addEventListener('click', () => $('einstellungenKnopf').click());
  $('pauseKnopf').addEventListener('click', () => { $('einstellungen').close(); if (!$('pause').open) pauseOeffnen(); });
  addEventListener('click', (e) => { // kleine Fenster gehen zu, wenn man daneben klickt. Erst beim Klick und nicht schon beim Drücken, sonst läge „Ausbauen“ mit seinen Knöpfen bereits unter dem Finger.
    if (offen === 'info' && !daneben('info') && !e.target.closest('#fenster-info, #ausbauenKnopf') && !oeffner.contains(e.target)) fensterSchliessen(false); // der Knopf „Ausbauen“ wechselt selbst
  }, true);

  $('zielKlappe').insertAdjacentHTML('beforeend', linie('pfeil'));
  klappeBauen('ziel', $('zielKlappe'), $('zielMehr'), false);
  raumansichtBauen();

  $('feld-raeume').innerHTML = '<h3>Spielräume</h3><div class="spielraeume"></div><h3>Weitere Räume</h3><div class="weitereRaeume"></div>';
  ZIMMER.forEach((d, i) => {
    const waehlen = async () => { await aktionen.zimmer(i); return i < stand.zimmer.length; }; // bei einem neuen Raum wählt man vielleicht erst das Spiel
    const kachel = knopfBauen($('feld-raeume').querySelector(d.art === 'spiel' ? '.spielraeume' : '.weitereRaeume'), async () => { if (await waehlen()) fensterSchliessen(); }, 'raumkachel');
    kachel.innerHTML = '<span class="buehne"></span><b></b><span class="wert"></span><span class="gaeste"></span><strong hidden></strong><em>Du bist hier</em>';
    kacheln.push(kachel);
  });
  karteInfo = karteBauen($('fenster-info'));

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
  boniBauen(aktionen);
  for (const id of KAEUFE) {
    const zeile = document.createElement('div');
    zeile.className = 'kauf';
    zeile.innerHTML = '<span class="bild"></span><div><b></b> <small></small><p></p><p class="wirkung"></p><p class="bringt"></p></div>';
    const knopf = knopfBauen(zeile, () => aktionen.kaufen(stand.aktuell, id, menge), 'haupt');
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
  knopfBauen($('cheats'), aktionen.allesFreischalten, 'haupt breit').textContent = 'Alle Räume freischalten';
  const cheat = (text, tun) => { knopfBauen($('cheats'), () => { $('einstellungen').close(); if ($('pause').open) $('pause').close(); tun(); }, 'haupt breit').textContent = text; }; // schliesst die Einstellungen, damit man etwas davon sieht
  cheat('Diamant-VIP losschicken', aktionen.diaLosschicken);
  cheat('Alle Erfolge eine Stufe weiter', () => { aktionen.erfolgeCheaten(); fensterOeffnen('erfolge', $('erfolgeKnopf')); });
  cheat('Erfolg-Meldung testen', () => erfolge.dazu('Erfolg erreicht: Nur ein Test', 20)); // steht lange genug da, um sie anzuschauen
  for (const id of REITER) $(`reiter-${id}`).addEventListener('click', () => { reiter = id; aktionen.neuZeichnen(); });
  $('zielKnopf').addEventListener('click', aktionen.zielKnopf);
  $('zuruecksetzen').addEventListener('click', aktionen.zuruecksetzen);
  $('ton').addEventListener('click', aktionen.ton);
  $('tonSchalter').addEventListener('change', aktionen.ton);
  for (const name of REGLER) $(`laut-${name}`).addEventListener('input', (e) => aktionen.lautstaerke(name, Number(e.target.value) / 100));
  $('laut-effekte').addEventListener('change', aktionen.tonprobe);
  $('einstellungenKnopf').addEventListener('click', () => { aktionen.einstellungenOeffnen(); $('einstellungen').showModal(); $('einstellungen').scrollTop = 0; });
  $('einstellungenZu').addEventListener('click', () => $('einstellungen').close());
}

// Was sich die Anzeige im Browser merkt. Es gilt für dieses Gerät und gehört nicht zum Spielstand.
const ausSpeicher = (name) => { try { return localStorage.getItem(`casinotycoon-${name}`); } catch { return null; } }; // ohne Speicher wie am Anfang
const inSpeicher = (name, wert) => { try { localStorage.setItem(`casinotycoon-${name}`, wert); } catch { /* dann gilt es nur bis zum Neuladen */ } };
// Klappt etwas auf und zu. anfangs: so steht es, solange man nie geklickt hat.
function klappeBauen(name, knopf, inhalt, anfangs) {
  const klappen = (auf) => { inhalt.hidden = !auf; knopf.setAttribute('aria-expanded', auf); }, gemerktes = ausSpeicher(name);
  klappen(gemerktes ? gemerktes === 'auf' : anfangs);
  knopf.addEventListener('click', () => {
    klappen(inhalt.hidden);
    inSpeicher(name, inhalt.hidden ? 'zu' : 'auf');
  });
}

// Einstellung „Raum“: Er bewegt sich von allein, steht fest oder lässt sich drehen (ansichtWaehlen in halle.js). Nur in 3D.
function raumansichtBauen() {
  const feld = $('raumansicht'), knoepfe = [...feld.querySelectorAll('button')];
  const text = {
    pendelt: () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Dein Gerät möchte weniger Bewegung, darum steht er still.' : 'Er schwenkt langsam hin und her.'),
    fest: () => 'Er steht still.',
    drehbar: () => (amHandy() ? 'Wisch über den Raum, um ihn zu drehen. Mit zwei Fingern zoomst du.' : 'Zieh mit der Maus am Raum, um ihn zu drehen. Mit dem Mausrad zoomst du.'),
  };
  const waehlen = (art) => {
    raum.ansichtWaehlen(art);
    for (const k of knoepfe) k.setAttribute('aria-pressed', k.dataset.ansicht === art);
    setzen(feld.querySelector('p'), text[art]());
  };
  feld.hidden = !raum.atmosphaere;
  for (const k of knoepfe) k.addEventListener('click', () => { waehlen(k.dataset.ansicht); inSpeicher('raum', k.dataset.ansicht); });
  waehlen(ausSpeicher('raum') in text ? ausSpeicher('raum') : 'pendelt');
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
export const rennklang = () => raum.rennklang?.() ?? [0, 0]; // [Hufe, Publikum], in anderen Zimmern still
export const anhalten = (ja) => raum.anhalten(ja);

// ---- Anzeigen über der Halle ----
const uhrText = (s) => { const { stunde, minute } = sp.uhrzeit(s); return `${String(stunde).padStart(2, '0')}:${String(minute - (minute % 10)).padStart(2, '0')}`; };
function kopfZeichnen(s) {
  setzen($('kasse'), geld(Math.max(0, s.kasse)));
  setzen($('proMinute'), geld(ruhigerWert('haus', `${s.zimmer.length}/${sp.loehne(s)}`, () => sp.einnahmenProMinute(s) - sp.loehne(s) * 60)));
  setzen($('gaesteZahl'), zahl(sp.gaesteImHaus(s)));
  wirktZeichnen(s);
  const warten = sp.belohnungen(s);
  $('erfolgeWarten').hidden = !warten;
  setzen($('erfolgeWarten'), warten > 99 ? '99+' : String(warten));
  $('erfolgeKnopf').setAttribute('aria-label', warten ? `Erfolge, ${warten} ${warten === 1 ? 'Belohnung wartet' : 'Belohnungen warten'}` : 'Erfolge');
  $('diaUhr').hidden = !sp.diaImHaus(s); // wann der nächste kommt, steht auf Wunsch von Nicolas nirgends
  $('diaUhr').disabled = $('diaFolgen').hidden = s.dia.folgt; // solange er da ist, folgt man ihm mit einem Klick
  $('diaUhr').title = s.dia.folgt ? 'Der Diamant-VIP ist gerade da' : 'Dem Diamant-VIP folgen';
  const tag = String(sp.spieltag(s));
  setzen($('uhrzeit'), uhrText(s)); // in Zehnerschritten, damit die Uhr ruhig bleibt
  if ($('datum').dataset.tag !== tag) { $('datum').dataset.tag = tag; $('datum').innerHTML = `<span class="lang">${datum(Number(tag))} · </span>Tag ${tag}`; }
}

export const zielOrt = () => (amHandy() ? 'unter „Aufgaben“' : 'oben links');
const raumNutzen = (s) => `${VORTEIL[ZIMMER[s.zimmer.length].id] ?? ''}Bringt sofort etwa +${proMinute(ruhigerWert('ziel', ausbauStand(s), () => sp.bringtZimmer(s)))}.`;
function raumMit({ artikel, einheit, mehrzahl, start }) { // womit ein neuer Raum beginnt
  return `Mit ${start > 1 ? `${start} ${mehrzahl.replace(/e$/, 'en')}` : `${artikel === 'eine' ? 'einer' : 'einem'} ${einheit.replace(/Automat$/, 'Automaten')}`} gratis.`;
}
function rivalenLage(s) {
  const tempo = sp.kundenbewegung(s), lage = tempo > 0.02 ? `Du gewinnst ${zahl(tempo * 60)} % der Kunden pro Minute.`
    : tempo < -0.02 ? (s.rivale.anteil > 0 ? 'Kunden wechseln gerade zur Spielhalle. Senke den Hausvorteil oder baue aus.' : 'Die Spielhalle ist noch stärker. Du verlierst nichts, baue in Ruhe aus.')
      : 'Ihr seid gleich stark.';
  return lage + (sp.rivaleMitAktion(s) ? ' Drüben läuft gerade eine Aktion.' : '');
}
// Das nächste Ziel oben links, nur am PC. Auf dem Handy nähme es zu viel Platz weg (Wunsch von Nicolas), dort steht alles in „Aufgaben“.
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
    const fest = sp.naechstesSpiel(s);
    setzen($('zielName'), `${fest ? `${z.zimmer.name} freischalten` : NEU.name}, ${geld(z.betrag)}`);
    setzen($('zielInfo'), fest ? `${raumMit(z.zimmer)} ${raumNutzen(s)}` : `${NEU.wahl}. Der Raum verdient sofort Geld.`);
    setzen(knopf, s.kasse >= z.betrag ? 'Freischalten' : `Noch ${kosten(z.betrag - s.kasse)}`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'rivale') {
    setzen($('zielNummer'), 'Kampf um die Kunden');
    setzen($('zielName'), `Kunden der Spielhalle: ${Math.floor(s.rivale.anteil)} %`);
    setzen($('zielInfo'), 'Hol sie dir alle. Weniger Hausvorteil, Ausbau in allen Zimmern und gute Stimmung machen dich stärker. Nach dem Sieg sind alle Einsätze doppelt so hoch. '
      + `Freispiele: ${FREISPIELE.dauer} Sekunden lang +${Math.round((FREISPIELE.faktor - 1) * 100)} % Stärke.`);
    setzen(knopf, s.freispiele > 0 ? `Freispiele, ${Math.ceil(s.freispiele)} s` : `Freispiele, ${geld(sp.freispielePreis(s))}`);
    knopf.disabled = s.freispiele > 0 || s.kasse < sp.freispielePreis(s);
    knopf.title = `${FREISPIELE.dauer} Sekunden lang ${Math.round((FREISPIELE.faktor - 1) * 100)} % stärker`;
    setzen($('staerkeDu'), zahl(sp.staerke(s)));
    setzen($('staerkeRivale'), zahl(sp.staerkeRivale(s)));
    setzen($('rivaleLage'), rivalenLage(s));
  } else {
    setzen($('zielNummer'), 'Das ganze Hochhaus gehört dir');
    setzen($('zielName'), `Verdiene insgesamt ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Bisher: ${geld(s.statistik.verdient)}. Du kannst endlos weiter ausbauen.`);
  }
}

function leisteZeichnen(s) {
  const i = s.aktuell, art = ZIMMER[i].id;
  const liste = sp.aufgaben(s), anzahl = String(liste.length); // so viele Karten stehen im Fenster, auch die gesperrten
  setzen($('aufgabenOffen'), `${anzahl} offen`);
  setzen($('aufgabenZahl'), anzahl);
  $('aufgabenZahl').classList.toggle('bereit', liste.some((a) => a.bereit));
  for (const [id, um, wie] of [['raumZurueck', -1, 'Voriger'], ['raumWeiter', 1, 'Nächster']]) { const n = s.zimmer.length, text = `${wie} Raum: ${ZIMMER[(i + um + n) % n].name}`; if ($(id).title !== text) { $(id).title = text; $(id).setAttribute('aria-label', text); } }
  setzen($('infoKnopf'), sp.istSpiel(i) ? `Hausvorteil ${Math.round(s.zimmer[i].hausvorteil * 100)} %`
    : art === 'eingang' ? `VIP-Gäste ${pz(sp.vipAnteil(s))}` : art === 'bar' ? `Trinkgeld ${pz(sp.trinkgeld(s))}` : `Zufriedenheit ${pz(sp.zufriedenheit(s))}`);
  $('spielenKnopf').hidden = !sp.selbstMoeglich(i);
  raumwerteZeichnen(s, i);
}

// Leiste unten in der Mitte: [Bild, Wert, Name, Erklärung, Name im Menü mit den Details] je Wert des gezeigten Zimmers
const wertfelder = [];
function raumwerte(s, i) {
  const z = s.zimmer[i], d = ZIMMER[i], sitzend = z.gaeste.filter((g) => g.platz >= 0).length, wartend = z.gaeste.length - sitzend, runde = dauer(sp.rundenDauer(s, i)), je = d.spiel === 'rennen' ? 'Rennen' : 'Runde';
  const von = (a, b) => (amHandy() ? `${a}/${b}` : `${a} von ${b}`), warten = `${wartend} ${wartend === 1 ? 'wartet' : 'warten'}`;
  const gaeste = (name) => ['gaeste', von(sitzend, sp.sitze(s, i)), wartend ? warten : name, `Besetzte Plätze${wartend ? `, ${warten}` : ''}`, 'Gäste'];
  const anzahl = [zimmerbild(i), von(z.einheiten, d.plaetze[z.groesse]), z.einheiten === 1 && d.id !== 'eingang' ? d.einheit : d.mehrzahl, 'So viele stehen hier, und so viele haben Platz'];
  if (d.id === 'eingang') return [['vip', pz(sp.vipAnteil(s)), 'VIP-Gäste', 'So viele Gäste in den Spielzimmern sind VIPs'], ['einsatz', `${sp.vipFaktor(s)}-mal`, 'setzt ein VIP', 'So viel mehr als andere setzt ein VIP', 'Einsatz eines VIPs'], ['tuer', `Stufe ${z.einheiten}`, 'Eingang', 'Grösse des Eingangs'], ['werbung', `${zahl(sp.gaesteProSekunde(s, i) * 60)}/min`, 'kommen an', 'Neue Gäste im Haus', 'Neue Gäste'], ['gaeste', zahl(z.gaeste.length), 'vor der Tür', 'Gäste, die gerade ankommen']];
  if (d.id === 'toiletten') return [['seife', pz(sp.zufriedenheit(s)), 'Zufriedenheit', 'So viel mehr setzen Gäste in den Spielzimmern'], ['einsatz', pz(sp.trinkgeld(s)), 'Trinkgeld', 'Trinkgeld an der Bar'], anzahl, ['runde', runde, 'Dauer je Besuch', 'So lange ist eine Kabine besetzt'], gaeste('besetzt')];
  return [
    ['geld', `${einnahmen(s, i)}/min`, 'Einnahmen', 'So viel bringt der Raum pro Minute'],
    ['einsatz', geld(sp.einsatz(s, i)), d.art === 'spiel' ? `Preis je ${je}` : 'Preis je Getränk', d.art === 'spiel' ? `So viel setzt ein Gast pro ${je}` : 'So viel kostet ein Getränk'],
    ['runde', runde, d.art === 'spiel' ? `Dauer je ${je}` : 'Dauer je Getränk', d.spiel === 'rennen' ? 'So lange dauert es von einem Rennen zum nächsten' : d.art === 'spiel' ? 'So lange dauert eine Runde' : 'So lange sitzt jemand an einem Getränk'],
    anzahl,
    ['werbung', `${zahl(sp.gaesteProSekunde(s, i) * 60)}/min`, 'neue Gäste', 'So viele Gäste wollen hier in der Minute herein'],
    gaeste(d.art === 'spiel' ? 'spielen' : 'trinken'),
  ];
}
// Auf dem Handy öffnet die Leiste ein Menü mit denselben Werten, dort mit Namen und Erklärung. Dazu kommen Hausvorteil und Sauberkeit.
const detailfelder = [];
function detailsZeichnen(s, i) {
  const { hausvorteil, putzkraft } = s.zimmer[i], dreck = sp.dreckstufe(s, i);
  const werte = [...raumwerte(s, i), ...(sp.istSpiel(i) ? [['prozent', `${Math.round(hausvorteil * 100)}\u00a0%`, 'Hausvorteil', 'So viel bleibt dir im Schnitt von jedem Einsatz']] : []),
    ['besen', DRECK.namen[dreck], 'Sauberkeit', putzkraft ? `Die Putzkraft ${dreck ? 'räumt gerade auf' : 'hält alles sauber'}, ${lohnText(s, i)}` : dreck ? dreckText(s, i) : 'Ohne Putzkraft wird es mit der Zeit dreckig']];
  setzen($('detailsTitel'), `${ZIMMER[i].name}: Details`);
  while (detailfelder.length < werte.length) {
    const el = document.createElement('div');
    el.className = 'detail';
    el.innerHTML = '<span class="bild"></span><div><b></b><p></p></div><strong></strong>';
    $('details').append(el);
    detailfelder.push(el);
  }
  detailfelder.forEach((el, k) => {
    el.hidden = !werte[k];
    if (el.hidden) return;
    const [bild, wert, name, erklaerung, titel = name[0].toUpperCase() + name.slice(1)] = werte[k];
    bildSetzen(el.children[0], bild);
    setzen(el.querySelector('b'), titel);
    setzen(el.querySelector('p'), erklaerung);
    setzen(el.children[2], wert);
  });
}
function raumwerteZeichnen(s, i) {
  const werte = raumwerte(s, i);
  $('raumleiste').classList.toggle('lang', werte[0][1].length + werte[1][1].length > 26); // „385 Quadrio. $/min“ und „1.48 Quadrio. $“ brauchen kleinere Schrift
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

// ---- Dem Diamant-VIP folgen: Die Ansicht geht mit ihm mit, vom Vorfahren bis zur Abfahrt (folgen.js). ----
const ansichtFolgt = folgenBauen();
// Auf dem Handy sähe man vor lauter Anzeigen nicht, wie er vorfährt und abgeholt wird. So lange bleiben nur Kasse, Uhr und der kleine Hinweis stehen (.szene in style.css), „Ausbauen“ macht Platz und kommt danach wieder.
// Wer ihm folgt, sieht alles so, bis er drinnen oder abgefahren ist. Steht man nur zufällig am Eingang, gilt es, solange die Kamera auf ihn schaut. Das Kreuz beim Folgen holt alles gleich zurück.
let szene = false, szeneAus = false;
function szeneZeichnen(s) {
  const wo = sp.diaOrt(s), { folgt } = s.dia;
  if (!wo || folgt) szeneAus = false;
  szene = amHandy() && raum.atmosphaere && !szeneAus && !!wo && ZIMMER[s.aktuell].id === 'eingang' && (folgt ? wo.was !== 'spielt' || raum.diaImBild() : raum.diaNah());
  document.body.classList.toggle('szene', szene);
  if (szene && daneben(offen)) wegnehmen(false);
}
const diaTaetigkeit = (s, { was, zimmer, gast }) => { // was er tut und in welchem Zimmer
  if (was === 'kommt') return [s.dia.zeit < DIA.anfahrt ? 'fährt gleich vor' : 'geht ins Casino'];
  if (was === 'geht') return ['wird abgeholt'];
  return [gast.platz < 0 ? 'wartet auf Platz' : s.zeit - gast.seit < 10 ? 'geht spielen' : 'spielt', ZIMMER[zimmer].name];
};
function folgenZeichnen(s) {
  const wo = s.dia.folgt ? sp.diaOrt(s) : null, imBild = raum.diaImBild(), ziel = ansichtFolgt({ zimmer: wo?.zimmer ?? null, aktuell: s.aktuell, imBild, gesperrt: !!offen && !daneben(offen), zeit: s.zeit });
  $('folgen').hidden = !wo;
  if (!wo) return;
  const [tut, zimmer] = diaTaetigkeit(s, wo);
  setzen($('folgenWo').firstElementChild, tut);
  setzen($('folgenWo').lastElementChild, zimmer ? `: ${zimmer}` : '');
  setzen($('folgenInfo'), wo.gast?.gebracht ? `Hat dir bisher ${geld(wo.gast.gebracht)} gebracht` : `Setzt ${sp.vipFaktor(s) * DIA.mal}-mal so viel wie andere Gäste`);
  $('folgenHin').hidden = wo.zimmer === s.aktuell || imBild;
  if (ziel !== null) setTimeout(() => aktion.zimmer(ziel), 0);
}

// ---- Fenster „Aufgaben“: was gerade zu tun ist (aufgaben in spiel.js), je Aufgabe eine Karte mit Bild, Fortschritt und Knopf ----
const aufgabenkarten = new Map(); // Art und Zimmer -> Karte
const WIEVIELTEN = ['', 'Ersten', 'Zweiten', 'Dritten'];
function aufgabeBauen({ art, zimmer }) {
  const el = document.createElement('article');
  el.className = `aufgabe ${art}`;
  const hin = knopfBauen(el, () => { aktion.zimmer(zimmer); fensterSchliessen(false); }, 'buehne'), text = document.createElement('div');
  text.innerHTML = '<b></b><p></p><div class="balken"><i></i></div>';
  el.append(text);
  const knopf = knopfBauen(el, async () => {
    if (art === 'dreck') return aktion.putzkraft(zimmer, true);
    const vorher = stand.zimmer.length;
    await aktion.aufgabe(art);
    if (stand.zimmer.length > vorher) fensterSchliessen(false); // gleich hin in den neuen Raum
  }, 'haupt');
  knopf.innerHTML = '<span></span><small></small>';
  knopf.hidden = art === 'endlos';
  return { el, hin, titel: text.children[0], text: text.children[1], fortschritt: text.children[2], knopf };
}
// [Bild, Titel, Text, Knopf, kleine Zeile im Knopf]
function aufgabeText(s, a) {
  const i = a.zimmer, z = ZIMMER[i], fest = sp.naechstesSpiel(s);
  if (a.art === 'schulden') return ['geldeintreiber', `${WIEVIELTEN[a.nummer] ?? `${a.nummer}.`} Geldeintreiber bezahlen`, `${a.gesperrt ? 'Zuerst den oberen. Dann geht auch er' : 'Er steht vor dem Eingang. Zahlst du, geht er'}, und ${a.belohnung.split(', und ')[1]}.`, a.gesperrt ? geld(a.betrag) : 'Zahlen', a.gesperrt ? '' : geld(a.betrag)];
  if (a.art === 'raum') return [fest ? z.id : NEU.id, fest ? `${z.name} freischalten` : NEU.name, fest ? `${raumMit(z)} ${raumNutzen(s)}` : `${NEU.wahl}. Der Raum verdient sofort Geld.`, 'Freischalten', geld(a.betrag)];
  if (a.art === 'dreck') return [z.id, `${z.name}: ${DRECK.namen[a.stufe]}`, `${dreckText(s, i)}.`, 'Putzkraft', lohnText(s, i)];
  if (a.art === 'rivale') return ['eingang', `Die Spielhalle gegenüber hat noch ${Math.floor(s.rivale.anteil)} % der Kunden`, `${rivalenLage(s)} Deine Stärke ${zahl(sp.staerke(s))}, ihre ${zahl(sp.staerkeRivale(s))}.`, 'Freispiele', s.freispiele > 0 ? `noch ${Math.ceil(s.freispiele)} s` : geld(sp.freispielePreis(s))];
  return ['automaten', `Verdiene insgesamt ${geld(a.betrag)}`, `Bisher ${geld(s.statistik.verdient)}. Das ganze Hochhaus gehört dir, du kannst endlos weiter ausbauen.`, '', ''];
}
function aufgabenZeichnen(s) {
  $('aufgabenHinweis').hidden = !s.zimmer.some((z, i) => sp.dreckstufe(s, i) && !z.putzkraft);
  const liste = sp.aufgaben(s), schluessel = liste.map((a) => `${a.art}${a.nummer ?? a.zimmer ?? ''}`), feld = $('aufgaben');
  for (const [k, { el }] of aufgabenkarten) if (!schluessel.includes(k)) { el.remove(); aufgabenkarten.delete(k); }
  liste.forEach((a, n) => {
    const k = schluessel[n];
    if (!aufgabenkarten.has(k)) aufgabenkarten.set(k, aufgabeBauen(a));
    const karte = aufgabenkarten.get(k), [bild, titel, text, knopf, klein] = aufgabeText(s, a), fehlt = a.betrag && !a.bereit && !a.gesperrt;
    if (feld.children[n] !== karte.el) feld.insertBefore(karte.el, feld.children[n] ?? null);
    karte.el.classList.toggle('gesperrt', !!a.gesperrt);
    bildSetzen(karte.hin, bild, RAUMBILD);
    karte.hin.dataset.raum = bild; // Farbe in style.css
    karte.hin.disabled = !!a.gesperrt || a.art === 'raum' || a.art === 'endlos';
    if (!karte.hin.disabled) { karte.hin.title = `Hingehen: ${ZIMMER[a.zimmer].name}`; karte.hin.setAttribute('aria-label', karte.hin.title); }
    setzen(karte.titel, titel);
    setzen(karte.text, text);
    karte.fortschritt.hidden = a.fortschritt === undefined;
    if (a.fortschritt !== undefined) balken(karte.fortschritt, a.fortschritt);
    setzen(karte.knopf.firstElementChild, fehlt ? `Noch ${kosten(a.betrag - s.kasse)}` : knopf);
    setzen(karte.knopf.lastElementChild, fehlt ? '' : klein);
    karte.knopf.disabled = a.art === 'rivale' ? s.freispiele > 0 || s.kasse < sp.freispielePreis(s) : !!(fehlt || a.gesperrt);
  });
}

// ---- Büro (Übersicht der Räume, Aktionen, Statistik) und Ausbauen ----
const NEU = { id: 'neu', name: 'Neuer Raum', wahl: 'Du wählst das Spiel' }; // der nächste Raum, solange das Spiel dafür nicht feststeht (spielwahl.js)
const wertText = (s, i) => (ZIMMER[i].id === 'toiletten' ? `Zufriedenheit ${pz(sp.zufriedenheit(s))}` : ZIMMER[i].id === 'eingang' ? `VIP-Gäste ${pz(sp.vipAnteil(s))}` : null);
const RANG = { bester: ['Bester Raum', 'Verdient gerade am meisten von allen Spielräumen'], schlechtester: ['Schlechtester Raum', 'Verdient gerade am wenigsten von allen Spielräumen'] };
function raeumeZeichnen(s) {
  const { bester, schlechtester } = sp.raumrang(s, (i) => einnahmenWert(s, i)); // mit den Zahlen, die auf den Kacheln stehen
  $('feld-raeume').style.setProperty('--n', ZIMMER.filter((z, i) => z.art === 'spiel' && i <= s.zimmer.length).length); // so viele Spielräume stehen nebeneinander
  kacheln.forEach((el, i) => {
    const z = ZIMMER[i], da = i < s.zimmer.length, kaufbar = i === s.zimmer.length && s.kasse >= z.preis, [buehne, name, wert, gaeste, rang] = el.children, art = i === bester ? 'bester' : i === schlechtester ? 'schlechtester' : null;
    el.hidden = i > s.zimmer.length; // nur das nächste gesperrte zeigen
    if (el.hidden) return;
    const { id, name: heisst, wahl } = da || sp.naechstesSpiel(s) ? z : NEU;
    bildSetzen(buehne, id, RAUMBILD);
    el.dataset.raum = id; // Farbe in style.css
    rang.hidden = !art;
    if (art && rang.className !== art) { rang.className = art; [rang.textContent, rang.title] = RANG[art]; }
    el.className = `raumkachel${da ? '' : kaufbar ? ' kaufbar' : ' zu'}`;
    el.disabled = !da && !kaufbar;
    el.setAttribute('aria-current', da && i === s.aktuell);
    setzen(name, heisst);
    setzen(wert, da ? wertText(s, i) ?? `${einnahmen(s, i)}/min` : `Kostet ${geld(z.preis)}`);
    setzen(gaeste, da ? `${s.zimmer[i].gaeste.filter((g) => g.platz >= 0).length} von ${sp.sitze(s, i)} besetzt${sp.dreckstufe(s, i) ? `, ${DRECK.namen[sp.dreckstufe(s, i)].toLowerCase()}` : ''}` : wahl ?? (kaufbar ? 'Freischalten' : `Noch ${kosten(z.preis - s.kasse)}`));
  });
}

function bueroZeichnen(s) {
  setzen($('reiter-aktionen'), sp.boniVorrat(s) ? `Aktionen (${sp.boniVorrat(s)})` : 'Aktionen');
  for (const r of REITER) {
    $(`reiter-${r}`).setAttribute('aria-selected', r === reiter);
    $(`feld-${r}`).hidden = r !== reiter;
  }
  if (reiter === 'raeume') return raeumeZeichnen(s);
  if (reiter === 'aktionen') return aktionenZeichnen(s);
  uebersichtZeichnen(s);
  statistikZeichnen(s);
}

// Was jede Verbesserung tut (zweck) und was sie bringt (wirkung): jetziger Wert und, wenn noch etwas zu kaufen ist, der neue.
const ZWECK = {
  spiel: { einheit: 'Mehr Gäste können gleichzeitig spielen', einsatz: 'Gäste setzen pro Runde mehr Geld', werbung: 'Lockt mehr Gäste in dieses Zimmer', getraenke: 'Gäste bleiben länger und spielen mehr', personal: 'Runden laufen schneller' },
  rennen: { einheit: 'Mehr Gäste können zuschauen und setzen', einsatz: 'Gäste setzen pro Rennen mehr Geld', werbung: 'Lockt mehr Gäste zu den Rennen', getraenke: 'Gäste bleiben für mehr Rennen', personal: 'Die Rennen folgen schneller' },
  bar: { einheit: 'Mehr Gäste können gleichzeitig trinken', einsatz: 'Getränke kosten mehr', werbung: 'Lockt mehr Gäste an die Bar', getraenke: 'Gäste bleiben länger und trinken mehr', personal: 'Getränke kommen schneller' },
  parkplatz: { einheit: 'Mehr Autos, und mehr Gäste im ganzen Haus', einsatz: 'Parken kostet mehr', werbung: 'Lockt mehr Autos an', personal: 'Autos fahren schneller ein und aus, du verdienst öfter' },
  eingang: { einheit: 'Ein grösserer Eingang zieht mehr VIPs an', getraenke: 'Roter Teppich, ab Stufe 3 ein eigener VIP-Eingang', personal: 'Wachleute und Metalldetektoren ziehen mehr VIPs an' },
  toiletten: { einheit: 'Erhöht die Kundenzufriedenheit', getraenke: 'Erhöht die Kundenzufriedenheit', personal: 'Erhöht die Kundenzufriedenheit' },
};
function ausbauText(s, i, id, anzahl) {
  const z = s.zimmer[i], d = ZIMMER[i], alt = { einheit: z.einheiten, vergroessern: z.groesse }[id] ?? z.stufen[id], neu = alt + anzahl;
  const wert = (name, text) => `${name}: ${text(alt)}${anzahl ? ` → ${text(neu)}` : ''}`;
  const genau = (n) => `+${zahl(n * 100, n < 0.1 ? 1 : 0)} %`;
  const neues = raum.atmosphaere && (id === 'vergroessern' || id === 'einheit') ? naechstesNeues(d.id, id, alt)?.name : '';
  const zweck = neues ? `${id === 'einheit' ? 'Zieht mehr VIPs an, neue Fassade' : 'Mehr Platz, neuer Stil'}: ${neues}` : id === 'vergroessern' ? `Macht Platz für mehr ${d.mehrzahl}` : (ZWECK[d.id] ?? ZWECK.spiel)[id];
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
  setzen(knopf.firstElementChild, putzkraft ? 'Entlassen' : lohnText(s, i));
  setzen(knopf.lastElementChild, putzkraft ? `spart ${lohnText(s, i)}` : '');
  knopf.className = putzkraft ? 'haupt entlassen' : 'haupt';
  knopf.setAttribute('aria-label', putzkraft ? `Putzkraft entlassen, spart ${lohnText(s, i)}` : `Putzkraft einstellen für ${lohnText(s, i)}`);
  knopf.title = putzkraft ? `Du sparst den Lohn von ${lohnText(s, i)}. Ohne Putzkraft ist hier nach einem Spieltag wieder alles dreckig.` : 'Macht das Zimmer sauber und hält es sauber. Der Lohn steigt nur, wenn das Zimmer grösser wird.';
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
    let genau = '', stufe = id === 'einheit' && !d.kauf ? `${z.einheiten} von ${sp.plaetze(s, i)}${amHandy() ? '' : ' Plätzen'}` : `Stufe ${{ einheit: z.einheiten, vergroessern: z.groesse + 1 }[id] ?? z.stufen[id]}`;
    if (a && id !== 'vergroessern') {
      const plus = ruhigerWert(id, `${i}/${a.anzahl}/${ausbau}`, () => sp.bringtAusbau(s, i, id, a.anzahl));
      zeile.geld.classList.toggle('nichts', !(plus > 0));
      setzen(zeile.geld, plus > 0 ? `Bringt etwa +${proMinute(plus)}` : `Bringt gerade nichts: ${id === 'werbung' || id === 'getraenke' ? 'schon genug Gäste' : 'zu wenig Gäste'}`);
    } else setzen(zeile.geld, '');
    if (sperre === 'max') stufe = ''; // „Max.“ steht schon auf dem Knopf
    else if (sperre === 'platz') stufe = 'erst vergrössern'; // wie viele Platz haben, steht eine Zeile darunter
    else if (d.id === 'eingang' && id === 'getraenke' && sp.vipRang(s) < VIP.raenge) stufe += `, VIP-Eingang ${sp.vipRang(s) ? 'wächst' : 'kommt'} ab ${(sp.vipRang(s) + 1) * VIP.rangAlle}`;
    else if (stufen) { const [kurz, lang] = naechsterSprung(d, id, z.stufen[id]); stufe += kurz; genau = lang; }
    setzen(zeile.stufe, stufe);
    if (zeile.stufe.title !== genau) zeile.stufe.title = genau;
    setzen(zeile.knopf, sperre === 'max' ? 'Max.' : sperre ? 'Voll' : `${stufen && a.anzahl > 1 ? `${a.anzahl}× ` : ''}${geld(a.preis)}`);
    zeile.knopf.disabled = !a || s.kasse < a.preis;
    zeile.knopf.setAttribute('aria-label', a ? `${name} für ${geld(a.preis)}` : name);
  }
}

// ---- Boni aus den Erfolgen: der Vorrat im Büro, darüber je Art, was gerade wirkt, und dasselbe klein oben neben dem Raum ----
const BONUSBILD = { gaeste: 'gaeste', einsatz: 'einsatz', vip: 'vip', zufriedenheit: 'zufrieden' };
const bonusarten = {}, bonuszeilen = {}, wirktKnoepfe = {};
const restText = (sekunden) => { const t = Math.ceil(sekunden); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const bonusText = ({ art, mehr, dauer: lang }) => (lang ? `${pz(mehr)} ${BONUS.arten[art].name} für ${lang / 60} Minuten` : `${pz(mehr)} ${BONUS.arten[art].name} für immer`);
function boniBauen(aktionen) {
  for (const art in BONUS.arten) {
    const k = (wirktKnoepfe[art] = knopfBauen($('wirkt'), () => { reiter = 'aktionen'; fensterOeffnen('buero', $('bueroKnopf')); }));
    k.innerHTML = `<span class="bild">${VERBESSERUNGSBILD[BONUSBILD[art]]}</span><b></b><small></small>`;
    const el = document.createElement('section');
    el.className = 'bonusart';
    el.innerHTML = `<header><span class="bild">${VERBESSERUNGSBILD[BONUSBILD[art]]}</span><div><b>${BONUS.arten[art].name}</b><small></small></div><strong></strong></header>`;
    for (const b of BONI) if (b.art === art) {
      const zeile = document.createElement('div');
      zeile.className = 'bonus';
      zeile.innerHTML = `<span class="bild">${medaille(b.stufe)}<strong></strong></span><div><b>${pz(b.mehr)}</b> <span>für ${b.dauer / 60} Min.</span><p></p></div>`;
      bonuszeilen[b.id] = { zeile, text: zeile.querySelector('p'), wieViele: zeile.querySelector('strong'), knopf: knopfBauen(zeile, () => aktionen.bonus(b.id), 'haupt') };
      el.append(zeile);
    }
    bonusarten[art] = { el, was: el.querySelector('small'), mehr: el.querySelector('strong') };
    $('boni').append(el);
  }
  $('zuDenErfolgen').addEventListener('click', () => fensterOeffnen('erfolge', $('erfolgeKnopf')));
  $('zuDenBoni').addEventListener('click', () => { reiter = 'aktionen'; fensterOeffnen('buero', $('bueroKnopf')); });
  $('alleAbholen').addEventListener('click', () => aktionen.abholen());
}
function wirktZeichnen(s) {
  const wirkt = sp.wirkt(s);
  $('wirkt').dataset.viele = wirkt.filter((w) => w.mehr).length; // auf dem Handy passen nur wenige neben die Uhr
  for (const { art, mehr, dauerhaft, rest, teile } of wirkt) {
    const k = wirktKnoepfe[art], [, b, small] = k.children;
    k.hidden = !mehr;
    if (!mehr) continue;
    k.classList.toggle('immer', !rest);
    setzen(b, pz(mehr));
    setzen(small, rest ? restText(rest) : 'für immer');
    const genau = `${BONUS.arten[art].name} ${pz(mehr)}: ${[...teile.map((t) => `${t.name} ${pz(t.mehr)}, noch ${restText(t.rest)}`), ...(dauerhaft ? [`für immer ${pz(dauerhaft)}`] : [])].join(' · ')}`;
    if (k.title !== genau) { k.title = genau; k.setAttribute('aria-label', genau); }
  }
}
function boniZeichnen(s) {
  const ausbau = ausbauStand(s);
  let leer = true;
  for (const { art, mehr, dauerhaft, rest } of sp.wirkt(s)) {
    const { el, was, mehr: zahlen } = bonusarten[art];
    let da = !!mehr;
    for (const b of BONI) if (b.art === art) {
      const { zeile, text, wieViele, knopf } = bonuszeilen[b.id], { da: viele, rest: noch } = s.boni[b.id];
      zeile.hidden = !viele && !noch;
      if (zeile.hidden) continue;
      da = true;
      const plus = ruhigerWert(`bonus${b.id}`, ausbau, () => sp.bringtBonus(s, b.id));
      zeile.classList.toggle('laeuft', noch > 0);
      setzen(wieViele, viele > 1 ? String(viele) : '');
      wieViele.title = viele > 1 ? `${viele} im Vorrat` : '';
      setzen(text, noch > 0 ? `Läuft noch ${restText(noch)}` : plus > 0 ? `Bringt etwa +${geld(plus)}` : 'Bringt gerade kein Geld');
      knopf.hidden = !viele;
      setzen(knopf, noch > 0 ? 'Verlängern' : 'Einsetzen');
    }
    el.hidden = !da;
    if (!da) continue;
    leer = false;
    setzen(zahlen, mehr ? pz(mehr) : '');
    setzen(was, [rest ? `noch ${restText(rest)}` : '', dauerhaft ? `für immer ${pz(dauerhaft)}` : ''].filter(Boolean).join(', ') || 'wirkt gerade nicht');
  }
  $('boniHinweis').hidden = !leer;
}

function aktionenZeichnen(s) {
  boniZeichnen(s);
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

// Statistik: Jede Zeile hat vorne ein Bild, bei den Zimmern ihr eigenes
const mitBild = (bild, text) => `<span class="mitBild"><span class="bild">${RAUMBILD[bild] ?? VERBESSERUNGSBILD[bild]}</span><span>${text}</span></span>`;
function uebersichtZeichnen(s) {
  const zeilen = s.zimmer.map((z, i) => { const da = z.gaeste.filter((g) => g.platz >= 0).length; return [mitBild(ZIMMER[i].id, ZIMMER[i].name), wertText(s, i) ?? einnahmen(s, i), amHandy() ? `${da}/${sp.sitze(s, i)}` : `${da} von ${sp.sitze(s, i)}`]; });
  zeilen.push([mitBild('buero', 'Ganzes Haus'), $('proMinute').textContent, zahl(sp.gaesteImHaus(s))]);
  htmlSetzen($('uebersicht'), zeilen.map((z) => `<tr>${z.map((x) => `<td>${x}</td>`).join('')}</tr>`).join(''));
}

function statistikZeichnen(s) {
  const { gaeste: g, selbst: d } = s.statistik, st = s.statistik;
  const zeile = (bild, name, wert) => `<tr><th>${mitBild(bild, name)}</th><td>${wert(g)}</td><td>${wert(d)}</td></tr>`;
  const quote = (feld) => (q) => (q.gezaehlt ? prozent(q[feld] / q.gezaehlt) : '–');
  htmlSetzen($('quoten'), zeile('prozent', 'Auszahlung laut Hausvorteil', quote('soll')) + zeile('geld', 'Auszahlung wirklich', quote('ist'))
    + zeile('runde', 'Runden', (q) => zahl(q.runden)) + zeile('freilose', 'davon Gewinne', (q) => (q.runden ? prozent(q.treffer / q.runden) : '–'))
    + zeile('einsatz', 'Eingesetzt', (q) => geld(q.eingesetzt)) + zeile('gutscheine', 'Ausgezahlt', (q) => geld(q.ausgezahlt)) + zeile('vip', 'Höchster Gewinn', (q) => geld(q.hoechster)));
  htmlSetzen($('zahlen'), [
    ['geld', 'Verdient insgesamt', geld(st.verdient)], ['runde', 'davon während du weg warst', geld(st.offline)], ['gaeste', 'Besucher bisher', zahl(st.besucher)],
    ...(st.vips ? [['vip', 'Davon VIPs', zahl(st.vips)]] : []), ...(st.dias ? [['diamant', 'Diamant-VIPs', zahl(st.dias)]] : []), ...(st.autos && sp.nummer('parkplatz') >= 0 ? [['auto', 'Geparkte Autos', zahl(st.autos)]] : []),
    ...(st.getraenke ? [['getraenke', 'Verkaufte Getränke', zahl(st.getraenke)], ['snacks', 'Trinkgeld an der Bar', geld(st.trinkgeld)]] : []),
    ...(st.cheats ? [['freilose', 'Geld aus Cheats', geld(st.cheats)]] : []),
    ['tuer', 'Gäste, die fertig waren und gingen', zahl(st.gegangen.genug)], ['wache', 'Gäste, die gingen, weil alles voll war', zahl(st.gegangen.voll)], ['runde', 'Gespielte Zeit', dauer(Math.floor(s.zeit))],
    ...(st.siegZeit ? [['kampagne', 'Kampf gegen die Spielhalle gegenüber', `gewonnen nach ${dauer(st.siegZeit)} Spielzeit`], ['einsatz', 'Belohnung dafür', `Alle Einsätze mal ${RIVALE.beuteEinsatz}`]] : []),
  ].map(([bild, k, w]) => `<div><dt>${mitBild(bild, k)}</dt><dd>${w}</dd></div>`).join(''));
}

// ---- Fenster: Selbst spielen ----
function spielenZeichnen(s) {
  const i = s.offen.betrag ? s.offen.zimmer : s.aktuell; // eine laufende Runde bleibt, auch wenn man das Zimmer wechselt
  if (!sp.selbstMoeglich(i)) return fensterSchliessen(false);
  const design = spieldesign(ZIMMER[i].id, s.zimmer[i].stufen), art = ZIMMER[i].spiel;
  Object.assign($('fenster-spielen').dataset, { design, spiel: art }); // geraete.css
  setzen($('kastenschild'), GERAETESCHILD[art]?.[design] ?? SPIELNAME[art]);
  if (spielZimmer !== ZIMMER[i].id || !spiel) { // nach einem Neuanfang kann hier ein anderes Spiel stehen
    spielZimmer = ZIMMER[i].id;
    spiel = spielBauen(ZIMMER[i].spiel, {
      feld: $('spielfeld'), knoepfe: $('spielknoepfe'), ergebnis: $('ergebnis'),
      einsetzen: () => aktion.einsetzen(i, einsatzProzent), abrechnen: aktion.abrechnen, klang: aktion.klang, raum: (r) => raum.rennwahl(r), design: () => Number($('fenster-spielen').dataset.design),
      zimmer: () => stand.zimmer[i] ?? {}, mitwetten: (tier) => aktion.mitwetten(i, tier), ausgang: () => (stand.offen.betrag ? stand.offen.ergebnis ?? null : { faktor: 0, name: '' }), lage: () => raum.rennlage?.() ?? null, verpasst: () => { if (offen !== 'spielen' && stand.zimmer[i]) melden(`Deine Wette ist entschieden. ${$('ergebnis').textContent}.`); }, // nur beim Rennen
    });
    setzen($('spielTitel'), `Selbst spielen: ${SPIELNAME[ZIMMER[i].spiel]}`);
    setzen($('spielHinweis'), SPIELHINWEIS[ZIMMER[i].spiel]);
  }
  const betrag = sp.eigenerEinsatz(s, einsatzProzent);
  setzen($('einsatzBetrag'), geld(s.offen.betrag || betrag)); // während einer Runde der gesetzte Betrag
  $('einsatzBetrag').classList.toggle('lang', $('einsatzBetrag').textContent.length > 12); // „7.40 Quadrio. $“
  setzen($('einsatzAnteil'), s.offen.betrag ? 'liegt im Spiel' : `${einsatzProzent} % deiner Kasse`);
  $('einsatzMinus').disabled = einsatzProzent <= 1;
  $('einsatzPlus').disabled = einsatzProzent >= EIGENER_EINSATZ.max;
  for (const { knopf, p } of einsatzKnoepfe) knopf.setAttribute('aria-pressed', p === einsatzProzent);
  spiel.aktualisieren(betrag > 0);
  balken($('stimmungBalken'), s.stimmung);
  setzen($('stimmungText'), `+${zahl(s.stimmung * STIMMUNG.mehrEinsatz * 100)} %`);
  const h = s.zimmer[i].hausvorteil, fuer = `${ZIMMER[i].id}/${h}`;
  if (tabelleFuer === fuer) return;
  tabelleFuer = fuer;
  const { tabelle, selbst = tabelle } = SPIELE[ZIMMER[i].spiel], zeilen = selbst(h);
  $('gewinntabelle').tBodies[0].innerHTML = zeilen.map((z) => `<tr><td>${z.name}</td><td>${z.schnitt ? 'Ø ' : ''}${faktorText(z.faktor)}</td><td>1 zu ${zahl(1 / z.chance, z.chance > 0.05 ? 1 : 0)}</td></tr>`).join('')
    + `<tr><td>Auszahlung im Schnitt</td><td></td><td>${prozent(1 - h, 0)}</td></tr>`;
}

// ---- Fenster: Erfolge und Meldungen ----
// Je Erfolg eine Karte: links worum es geht und der Balken bis zur nächsten Stufe, rechts die Medaille. Ist die Stufe geschafft, wird der Balken zum goldenen Knopf.
const erfolgkarten = new Map();
function erfolgBauen(e) {
  const el = document.createElement('article');
  el.className = 'erfolg';
  el.innerHTML = `<div class="worum"><h3>${e.name}</h3><p>${e.wie}</p><div class="weit" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${e.name}"><i></i><b></b></div><small></small></div><div class="orden"><span></span><small></small></div>`;
  const [weit, dafuer] = [el.querySelector('.weit'), el.querySelector('.worum > small')], knopf = knopfBauen(el.firstElementChild, () => {
    aktion.abholen(e.id);
    const orden = el.querySelector('.orden');
    orden.classList.remove('neu');
    void orden.offsetWidth; // damit sie auch beim zweiten Mal hüpft
    orden.classList.add('neu');
  }, 'abholen');
  knopf.innerHTML = '<b>Belohnung abholen</b><small></small>';
  return { el, weit, dafuer, knopf, orden: el.querySelector('.orden') };
}
// Was wartet, steht vorne, dann, was am nächsten dran ist. Geordnet wird nur beim Öffnen, sonst sprängen die Karten unter dem Finger weg.
function erfolgeOrdnen(s) {
  const lage = new Map(ERFOLGE.map((e) => [e.id, sp.erfolgLage(s, e)])), rang = ({ bereit, fertig, fortschritt }) => (bereit ? 2 : fertig ? -1 : fortschritt);
  for (const e of ERFOLGE) if (!erfolgkarten.has(e.id)) erfolgkarten.set(e.id, erfolgBauen(e));
  $('erfolgeListe').append(...ERFOLGE.toSorted((a, b) => rang(lage.get(b.id)) - rang(lage.get(a.id))).map((e) => erfolgkarten.get(e.id).el));
}
function erfolgeZeichnen(s) {
  const warten = sp.belohnungen(s), vorrat = sp.boniVorrat(s);
  setzen($('erfolgeZahl'), `${ERFOLGE.reduce((n, e) => n + s.erfolge[e.id].erreicht, 0)} von ${ERFOLGE.length * MEDAILLEN.length} Stufen`);
  $('alleAbholen').hidden = warten < 2;
  setzen($('alleAbholen'), `Alle ${warten} abholen`);
  $('zuDenBoni').hidden = !vorrat;
  setzen($('zuDenBoni'), `Boni einsetzen (${vorrat})`);
  for (const e of ERFOLGE) {
    const { el, weit, dafuer, knopf, orden } = erfolgkarten.get(e.id), { geholt, wert, ziel, bereit, fertig, fortschritt, bonus } = sp.erfolgLage(s, e), text = e.text ?? zahl;
    if (el.dataset.stufe !== String(geholt)) { el.dataset.stufe = geholt; orden.firstElementChild.innerHTML = medaille(geholt); setzen(orden.lastElementChild, MEDAILLEN[geholt - 1] ?? 'Noch keine'); }
    weit.hidden = dafuer.hidden = bereit;
    knopf.hidden = !bereit;
    if (bereit) { setzen(knopf.lastElementChild, bonusText(bonus)); continue; }
    weit.firstElementChild.hidden = !fortschritt;
    weit.firstElementChild.style.width = `${fortschritt * 100}%`;
    weit.setAttribute('aria-valuenow', Math.floor(fortschritt * 100));
    setzen(weit.lastElementChild, fertig ? 'Geschafft' : `${text(wert)} / ${text(ziel)}`);
    setzen(dafuer, fertig ? bonusText(bonus) : `Dafür: ${bonusText(bonus)}`);
  }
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

// Ausschnitt aus der Zeitung: Titel, Text und was es fürs Haus heisst
function artikelBauen({ titel, text, folgen }) {
  const el = document.createElement('article');
  el.className = 'zeitung';
  el.innerHTML = '<header>Gotham Newspaper</header><h3></h3><p></p><p class="danach"></p>';
  setzen(el.querySelector('h3'), titel);
  setzen(el.querySelector('p'), text);
  setzen(el.querySelector('.danach'), folgen);
  return el;
}
export function zeitungZeigen(artikel) {
  melden(`Zeitung: ${artikel.titel}`, { knopf: 'Lesen', klick: () => fensterOeffnen('meldungen', $('meldungenKnopf')) }, artikel);
}

// Nach dem Zurücksetzen fängt auch die Liste neu an, und die Fenster darüber gehen zu
export function neuAnfangen() {
  gemerkt.clear();
  for (const id of ['einstellungen', 'pause']) if ($(id).open) $(id).close();
  meldungen.length = ungelesen = 0;
  erfolge.leeren();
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

function einblenden(text) {
  const el = document.createElement('div');
  el.textContent = text;
  $('meldungen').append(el);
  return el;
}
// extra: { knopf, klick } hängt einen Knopf an, solche Meldungen bleiben länger stehen
export function melden(text, extra, artikel) {
  notieren(text, artikel);
  const el = einblenden(text);
  if (extra) knopfBauen(el, () => { el.remove(); if (!daneben(offen)) fensterSchliessen(false); extra.klick(); }, 'haupt').textContent = extra.knopf;
  setTimeout(() => el.remove(), extra ? 9000 : 5000);
}
// Erfolge stapeln sich nicht, sie kommen nacheinander, und erst, wenn keine andere Meldung mehr dasteht (nacheinander.js).
const erfolge = nacheinanderBauen();
let erfolg = null, erfolgEl = null; // was gerade dasteht
export function erfolgMelden(name) {
  notieren(`Erfolg erreicht: ${name}`);
  erfolge.dazu(`Erfolg erreicht: ${name}`);
}
function erfolgeNacheinander() {
  const neu = erfolge.zeigen(performance.now() / 1000, !szene && !faehrt && !verdunkelt() && [...$('meldungen').children].every((el) => el === erfolgEl));
  if (neu === erfolg) return;
  erfolgEl?.remove();
  erfolg = neu;
  erfolgEl = neu && einblenden(neu.text);
  if (!neu) return;
  knopfBauen(erfolgEl, () => fensterOeffnen('erfolge', $('erfolgeKnopf')), 'haupt').textContent = 'Abholen';
  aktion.klang('schulden');
}

export function zeichnen(s) {
  stand = s;
  kopfZeichnen(s);
  zielZeichnen(s);
  schmutzZeichnen(s);
  leisteZeichnen(s);
  raum.zeichnen(s, verdunkelt());
  folgenZeichnen(s); // nach dem Raum, denn es kommt darauf an, wer zu sehen ist
  szeneZeichnen(s);
  erfolgeNacheinander();
  if (offen === 'aufgaben') aufgabenZeichnen(s);
  else if (offen === 'buero') bueroZeichnen(s);
  else if (offen === 'ausbauen') ausbauZeichnen(s, s.aktuell);
  else if (offen === 'spielen') spielenZeichnen(s);
  else if (offen === 'details') detailsZeichnen(s, s.aktuell);
  else if (offen === 'info') { setzen($('infoTitel'), ZIMMER[s.aktuell].name); karteInfo(s, s.aktuell); }
  else if (offen === 'erfolge') erfolgeZeichnen(s);
  else ausbauenZeigen(); // beim ersten Mal, und wenn das Fenster wieder gross genug ist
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
