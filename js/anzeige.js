// Zeichnet den Spielstand. Ändert ihn nie selbst, sondern ruft die übergebenen Aktionen auf.
import * as sp from './spiel.js';
import { ZIMMER, AUSBAU, STIMMUNG, HAUSVORTEIL, RIVALE, FREISPIELE, ZUFRIEDENHEIT, SICHERHEIT, PARKPLATZ, EIGENER_EINSATZ } from './balance.js';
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

const REGLER = ['gesamt', 'musik', 'effekte'];
const REITER = ['ausbau', 'spielen', 'statistik', 'cheats'];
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
  bar: 'Zufriedene Gäste geben Trinkgeld.',
  eingang: 'Bringt keine Einnahmen, aber ein sicheres Haus zieht VIPs an, die viel mehr setzen.',
  toiletten: 'Bringt keine Einnahmen, aber zufriedene Gäste setzen mehr und geben Trinkgeld.',
  parkplatz: 'Dazu kommen überall mehr Gäste.',
};

let raum;
const kaufzeilen = {}, zimmerKnoepfe = [], einsatzKnoepfe = [], mengenKnoepfe = [];
let einsatzProzent = 5, menge = 1, spiel = null, spielZimmer = -1, tabelleFuer = '';

const knopfBauen = (eltern, klick, klasse = '') => {
  const k = document.createElement('button');
  k.type = 'button';
  if (klasse) k.className = klasse;
  k.addEventListener('click', klick);
  eltern.append(k);
  return k;
};

let aktion;
export function aufbauen(aktionen, raumBauen) {
  aktion = aktionen;
  raum = raumBauen($('halle'));
  ZIMMER.forEach((_, i) => {
    const el = knopfBauen($('zimmer'), () => aktionen.zimmer(i));
    el.innerHTML = '<b></b><span></span>';
    zimmerKnoepfe.push(el);
  });
  for (const [wert, text] of MENGEN) {
    const el = knopfBauen($('menge'), () => { menge = wert; aktionen.neuZeichnen(); });
    el.textContent = text === 'Max.' ? text : `×${text}`;
    mengenKnoepfe.push({ el, wert });
  }
  for (const id of KAEUFE) {
    const zeile = document.createElement('div');
    zeile.className = 'kauf';
    zeile.innerHTML = '<span class="bild"></span><div><b></b><p></p><small></small></div>';
    const knopf = knopfBauen(zeile, () => aktionen.kaufen(id, menge), 'haupt');
    kaufzeilen[id] = { knopf, bild: zeile.querySelector('.bild'), name: zeile.querySelector('b'), text: zeile.querySelector('p'), stufe: zeile.querySelector('small') };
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
      for (const r of REITER) {
        $(`reiter-${r}`).setAttribute('aria-selected', r === id);
        $(`feld-${r}`).hidden = r !== id;
      }
      raum.eigenerAutomat(id === 'spielen');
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
  zimmerKnoepfe.forEach((el, i) => {
    const z = ZIMMER[i], da = i < s.zimmer.length, naechstes = i === s.zimmer.length;
    el.setAttribute('aria-current', da && i === s.aktuell);
    el.className = da ? '' : naechstes && s.kasse >= z.preis ? 'kaufbar' : 'zu';
    el.disabled = !da && !(naechstes && s.kasse >= z.preis);
    setzen(el.firstElementChild, da || naechstes ? z.name : 'Gesperrt');
    setzen(el.lastElementChild, da ? z.id === 'toiletten' ? `Zufriedenheit ${prozent(sp.zufriedenheit(s), 0)}` : z.id === 'eingang' ? `Sicherheit ${prozent(sp.sicherheit(s), 0)}` : `${zahl(sp.einnahmenProSekunde(s, i), 1)} $ / s` : naechstes ? `Freischalten: ${geld(z.preis)}` : 'Erst das Zimmer davor');
  });
}

function raumZeichnen(s) {
  raum.zeichnen(s);
  const wartend = s.zimmer[s.aktuell].gaeste.filter((g) => g.platz < 0).length;
  setzen($('schlangeText'), wartend ? `${wartend} ${wartend === 1 ? 'Gast wartet' : 'Gäste warten'} auf einen freien Platz` : 'Niemand muss warten');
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
    setzen($('zielNummer'), `Zimmer ${z.nummer} von ${ZIMMER.length}`);
    setzen($('zielName'), `Schalte frei: ${z.zimmer.name}, ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Dazu gibt es ${z.zimmer.artikel} ${z.zimmer.einheit.replace(/Automat$/, 'Automaten')} gratis. ${{ spiel: 'Bringt sofort Geld.', verkauf: 'Bringt sofort Geld. ' }[z.zimmer.art] ?? ''}${VORTEIL[z.zimmer.id] ?? ''}`);
    setzen(knopf, s.kasse >= z.betrag ? 'Freischalten' : `Noch ${kosten(z.betrag - s.kasse)}`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'rivale') {
    const tempo = sp.kundenbewegung(s);
    setzen($('zielNummer'), 'Kampf um die Kunden');
    setzen($('zielName'), `Hol dir alle Kunden der Spielhalle: ${Math.floor(s.rivale.anteil)} %`);
    setzen($('zielInfo'), 'Weniger Hausvorteil, Ausbau in allen Zimmern und gute Stimmung machen dich stärker. Nach dem Sieg setzen Gäste überall doppelt so viel.');
    setzen(knopf, s.freispiele > 0 ? `Freispiele laufen, ${Math.ceil(s.freispiele)} s` : `Freispiele starten, ${geld(sp.freispielePreis(s))}`);
    knopf.disabled = s.freispiele > 0 || s.kasse < sp.freispielePreis(s);
    knopf.title = `${FREISPIELE.dauer} Sekunden lang ${Math.round((FREISPIELE.faktor - 1) * 100)} % stärker`;
    setzen($('staerkeDu'), zahl(sp.staerke(s)));
    setzen($('staerkeRivale'), zahl(sp.staerkeRivale(s)));
    const lage = tempo > 0.02 ? `Du gewinnst ${zahl(tempo, 1)} % der Kunden pro Sekunde.`
      : tempo < -0.02 ? (s.rivale.anteil > 0 ? 'Kunden wechseln gerade zur Spielhalle. Senke den Hausvorteil oder baue aus.' : 'Die Spielhalle ist noch stärker. Du verlierst nichts, baue in Ruhe aus.')
        : 'Ihr seid gleich stark.';
    setzen($('rivaleLage'), lage + (sp.rivaleMitAktion(s) ? ' Drüben läuft gerade eine Aktion.' : ''));
  } else {
    setzen($('zielNummer'), 'Das ganze Hochhaus gehört dir');
    setzen($('zielName'), `Verdiene insgesamt ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Bisher: ${geld(s.statistik.verdient)}. Du kannst endlos weiter ausbauen.`);
  }
}

// Karte für Zimmer ohne Spiel: was sie fürs ganze Haus bringen
function infoZeichnen(s) {
  const { id } = ZIMMER[s.aktuell], pz = (n) => `${zahl(n * 100)} %`;
  const karte = {
    eingang: () => ({ titel: 'Sicherheit im ganzen Haus', wert: sp.sicherheit(s), zeilen: [['Von allen Gästen sind VIPs', `${zahl(sp.vipAnteil(s) * 100, 1)} %`], ['Ein VIP setzt', `${SICHERHEIT.vipEinsatz}-mal so viel`]],
      wenig: 'Zu wenig Kontrollen für alle Gäste im Haus. Mehr Kontrollen oder mehr Security heben die Sicherheit.', genug: 'Genug Kontrollen für alle. Mehr VIPs bringt jetzt nur bessere Betreuung.' }),
    parkplatz: () => ({ titel: 'Parkplätze für das ganze Haus', wert: sp.parkWirkung(s) / PARKPLATZ.mehrGaeste, zeilen: [['Mehr Gäste in allen Zimmern', `+${pz(sp.parkWirkung(s))}`], ['Parkgebühr je Auto', geld(sp.einsatz(s, s.aktuell))]],
      wenig: 'Zu wenig Stellplätze für alle Gäste im Haus. Mehr Parkreihen oder eine schnellere Schranke helfen.', genug: 'Genug Stellplätze für alle Gäste.' }),
  }[id] ?? (() => ({ titel: 'Zufriedenheit im ganzen Haus', wert: sp.zufriedenheit(s), zeilen: [['Gäste setzen in den Spielzimmern', `+${pz(sp.mehrEinsatz(s))}`], ['Trinkgeld an der Bar', `${pz(sp.trinkgeld(s))} vom Preis`]],
    wenig: s.zimmer[sp.nummer('toiletten')] ? 'Zu wenig Kabinen für alle Gäste im Haus. Mehr Kabinen oder schnellere Reinigung heben die Zufriedenheit.' : 'Noch gibt es keine Toiletten. Mit ihnen werden Gäste zufrieden, setzen mehr und geben Trinkgeld.',
    genug: 'Genug Kabinen für alle. Mehr bringt jetzt nur eine bessere Ausstattung.' }));
  const k = karte();
  setzen($('infoTitel'), k.titel);
  balken($('zufriedenBalken'), k.wert);
  setzen($('zufriedenWert'), prozent(k.wert, 0));
  k.zeilen.forEach(([name, wert], n) => { setzen($(`infoName${n + 1}`), name); setzen($(`infoWert${n + 1}`), wert); });
  const fertig = KAEUFE.every((kauf) => sp.sperre(s, s.aktuell, kauf) === 'max');
  setzen($('zufriedenRat'), k.wert < 1 ? k.wenig : fertig ? 'Alles voll ausgebaut, mehr geht nicht.' : k.genug);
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
  setzen($('vorteilBleibt'), `${zahl(runden)} Runden (${dauer(runden * sp.rundenDauer(s, i))})`);
  const wartend = z.gaeste.filter((g) => g.platz < 0).length, sitze = sp.sitze(s, i), frei = sitze - (z.gaeste.length - wartend);
  setzen($('vorteilRat'), sp.rivaleAktiv(s) ? 'Gegen die Spielhalle zählt ein niedriger Hausvorteil: Du wirst stärker, verdienst aber weniger.'
    : wartend >= 2 ? 'Volles Haus: Mehr Hausvorteil oder mehr Plätze bringen jetzt mehr.'
      : frei >= sitze / 2 ? 'Viele Plätze sind frei: Mit weniger Hausvorteil bleiben Gäste länger.'
        : `Mehr Hausvorteil bringt mehr je Runde, aber Gäste gehen früher. Möglich sind ${HAUSVORTEIL.min * 100} bis ${max} %.`);
}

// Was jede Verbesserung bringt: der jetzige Wert und, wenn noch etwas zu kaufen ist (anzahl > 0), der neue.
const jeEinheit = (id) => (id === 'eingang' ? SICHERHEIT.gaesteJeKontrolle : ZUFRIEDENHEIT.gaesteJeKabine);
function wirkungText(s, i, id, anzahl) {
  const z = s.zimmer[i], d = ZIMMER[i], alt = z.stufen[id], neu = alt + anzahl;
  const werte = (text, a = alt, b = neu) => (anzahl ? `${text(a)} → ${text(b)}` : text(a));
  if (id === 'einheit') {
    const n = z.einheiten, wort = (x) => (x === 1 ? d.einheit : d.mehrzahl);
    if (d.art !== 'service') return `Plätze für ${werte((x) => zahl(x * d.sitze), n, n + anzahl)} Gäste gleichzeitig`.replace('Gäste', d.id === 'parkplatz' ? 'Autos' : 'Gäste');
    const je = jeEinheit(d.id) * sp.wirkung('personal', z.stufen.personal);
    return `${n} ${wort(n)} ${n === 1 ? 'reicht' : 'reichen'} für ${werte((x) => zahl(x * je), n, n + anzahl)} Gäste, im Haus sind ${zahl(sp.plaetzeImHaus(s))} Plätze`;
  }
  if (id === 'vergroessern') return `Platz für ${werte((g) => d.plaetze[g], z.groesse, z.groesse + anzahl)} ${d.mehrzahl}`;
  const mal = (n) => sp.wirkung(id, n), plus = (n) => `+${zahl((mal(n) - 1) * 100)} %`;
  if (id === 'einsatz') {
    const sprung = Math.floor(neu / AUSBAU.einsatz.sprungAlle) > Math.floor(alt / AUSBAU.einsatz.sprungAlle);
    return `${{ bar: 'Ein Getränk kostet', parkplatz: 'Parken kostet' }[d.id] ?? 'Gäste setzen'} ${werte((n) => geld(sp.einsatz(s, i, n)))}${sprung ? ', mit Verdopplung' : ''}`;
  }
  if (d.art === 'service') {
    if (id === 'personal') return `Eine ${d.einheit} reicht für ${werte((n) => zahl(jeEinheit(d.id) * mal(n)))} Gäste`;
    if (d.id === 'eingang') return `VIPs unter den Gästen: ${werte((n) => `${zahl(sp.vipAnteil(s, n) * 100, 1)} %`)}, sie setzen ${SICHERHEIT.vipEinsatz}-mal so viel`;
    return `Einsätze in allen Spielzimmern: ${werte((n) => `+${zahl(sp.mehrEinsatz(s, n) * 100)} %`)}, Trinkgeld an der Bar: ${werte((n) => `${zahl(sp.mehrEinsatz(s, n) * ZUFRIEDENHEIT.trinkgeld * 100)} %`)}`;
  }
  if (id === 'personal') return `${{ bar: 'Ein Getränk', parkplatz: 'Parken' }[d.id] ?? 'Eine Runde'} dauert ${werte((n) => dauer(d.dauer / mal(n)))} statt ${dauer(d.dauer)}`;
  if (id === 'werbung') return `Mehr ${d.id === 'parkplatz' ? 'Autos' : 'Gäste'}: ${werte(plus)}`;
  return `Gäste bleiben länger: ${werte(plus)}`;
}

function ausbauZeichnen(s) {
  const i = s.aktuell, z = s.zimmer[i], d = ZIMMER[i];
  setzen($('ausbauTitel'), d.name);
  for (const m of mengenKnoepfe) m.el.setAttribute('aria-pressed', m.wert === menge);
  for (const id of KAEUFE) {
    const zeile = kaufzeilen[id], sperre = sp.sperre(s, i, id), a = sp.angebot(s, i, id, menge), stufen = sp.STUFEN.includes(id);
    zeile.knopf.parentElement.hidden = stufen && !(id in d.stufen);
    if (zeile.knopf.parentElement.hidden) continue;
    if (id === 'einheit') {
      const bild = { automat: 'automaten', crash: 'automaten', bar: 'getraenke', wc: 'kabine', eingang: 'security', parkplatz: 'auto' }[d.spiel] ?? 'tisch';
      if (zeile.bild.dataset.bild !== bild) { zeile.bild.dataset.bild = bild; zeile.bild.innerHTML = VERBESSERUNGSBILD[bild]; }
    }
    const name = id === 'einheit' ? `${d.einheit} kaufen` : id === 'vergroessern' ? 'Zimmer vergrössern' : d.stufen[id];
    if (id === 'getraenke') {
      const bild = { eingang: 'vip', toiletten: 'kabine' }[d.id] ?? 'getraenke';
      if (zeile.bild.dataset.bild !== bild) { zeile.bild.dataset.bild = bild; zeile.bild.innerHTML = VERBESSERUNGSBILD[bild]; }
    }
    setzen(zeile.name, name);
    setzen(zeile.text, wirkungText(s, i, id, a?.anzahl ?? 0));
    let stufe = id === 'einheit' ? `${z.einheiten} von ${sp.plaetze(s, i)} Plätzen belegt` : `Stufe ${id === 'vergroessern' ? z.groesse + 1 : z.stufen[id]}`;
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
  $('spielbereich').hidden = !sp.istSpiel(i);
  $('keinSpiel').hidden = sp.istSpiel(i);
  if (!sp.istSpiel(i)) {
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
  setzen($('stimmungText'), `+${zahl(s.stimmung * STIMMUNG.mehrEinsatz * 100)} % Einsatz`);
  const h = s.zimmer[i].hausvorteil, fuer = `${i}/${h}`;
  if (tabelleFuer === fuer) return;
  tabelleFuer = fuer;
  const zeilen = SPIELE[ZIMMER[i].spiel].tabelle(h);
  $('gewinntabelle').tBodies[0].innerHTML = zeilen.map((z) => `<tr><td>${z.name}</td><td>${faktorText(z.faktor)}</td><td>1 zu ${zahl(1 / z.chance, z.chance > 0.05 ? 1 : 0)}</td></tr>`).join('')
    + `<tr><td>Auszahlung im Schnitt</td><td></td><td>${prozent(1 - h, 0)}</td></tr>`;
}

function statistikZeichnen(s) {
  const { gaeste: g, selbst: d } = s.statistik, st = s.statistik;
  const zeile = (name, wert) => `<tr><th>${name}</th><td>${wert(g)}</td><td>${wert(d)}</td></tr>`;
  const quote = (feld) => (q) => (q.eingesetzt ? prozent(q[feld] / q.eingesetzt) : 'noch nichts');
  $('quoten').innerHTML = zeile('Auszahlung eingestellt', quote('erwartet')) + zeile('Auszahlung gemessen', quote('ausgezahlt'))
    + zeile('Runden', (q) => zahl(q.runden)) + zeile('davon Gewinne', (q) => (q.runden ? prozent(q.treffer / q.runden) : 'noch nichts'))
    + zeile('Eingesetzt', (q) => geld(q.eingesetzt)) + zeile('Ausgezahlt', (q) => geld(q.ausgezahlt)) + zeile('Höchster Gewinn', (q) => geld(q.hoechster));
  $('zahlen').innerHTML = [
    ['Verdient insgesamt', geld(st.verdient)], ['davon während du weg warst', geld(st.offline)], ['Besucher', zahl(st.besucher)],
    ...(st.vips ? [['Davon VIPs', zahl(st.vips)]] : []), ...(st.autos ? [['Geparkte Autos', zahl(st.autos)]] : []),
    ...(st.getraenke ? [['Verkaufte Getränke', zahl(st.getraenke)], ['Trinkgeld an der Bar', geld(st.trinkgeld)]] : []),
    ...(st.cheats ? [['Geld aus Cheats', geld(st.cheats)]] : []),
    ['Gegangen, genug gespielt', zahl(st.gegangen.genug)], ['Gegangen, kein Platz frei', zahl(st.gegangen.voll)], ['Gespielte Zeit', dauer(s.zeit)],
    ...(st.siegZeit ? [['Spielhalle besiegt nach', dauer(st.siegZeit)]] : []),
  ].map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('');
}

export function zeichnen(s) {
  setzen($('kasse'), geld(Math.max(0, s.kasse)));
  setzen($('proSekunde'), `${zahl(sp.einnahmenProSekunde(s), 1)} $`);
  setzen($('gaesteZahl'), `${s.zimmer[s.aktuell].gaeste.filter((g) => g.platz >= 0).length} / ${sp.sitze(s, s.aktuell)}`);
  zimmerZeichnen(s);
  zielZeichnen(s);
  raumZeichnen(s);
  vorteilZeichnen(s);
  if (!$('feld-ausbau').hidden) ausbauZeichnen(s);
  if (!$('feld-spielen').hidden) spielenZeichnen(s);
  if (!$('feld-statistik').hidden) statistikZeichnen(s);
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
