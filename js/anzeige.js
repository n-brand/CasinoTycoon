// Zeichnet den Spielstand. Ändert ihn nie selbst, sondern ruft die übergebenen Aktionen auf.
import * as sp from './spiel.js';
import { SYMBOLE, VERBESSERUNGEN, STIMMUNG, HAUSVORTEIL, RIVALE, FREISPIELE } from './balance.js';
import { gewinntabelle, trefferchance } from './automat.js';
import { WALZENBILD, VERBESSERUNGSBILD, gastBild } from './symbole.js';

const $ = (id) => document.getElementById(id);
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const zahl = (n, stellen = 0) => n.toLocaleString('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
// Kasse wird abgerundet, damit nie mehr dasteht, als man ausgeben kann.
export const geld = (n) => `${n < 100 && n % 1 ? zahl(Math.floor(n * 10) / 10, 1) : zahl(Math.floor(n))} $`;
const prozent = (n, stellen = 1) => `${zahl(n * 100, stellen)} %`;
const dauer = (s) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const balken = (el, anteil) => {
  el.firstElementChild.style.transform = `scaleX(${anteil})`;
  if (el.hasAttribute('role')) el.setAttribute('aria-valuenow', Math.floor(anteil * 100));
};

const plaetze = [];
const kaufzeilen = {};
const einsatzKnoepfe = [];
let einsatzStufe = 1;
let zurueckgehalten = 0; // Gewinn, der erst nach dem Anhalten der Walzen angezeigt wird
let drehtSich = false;

export function aufbauen(aktionen) {
  for (const v of VERBESSERUNGEN) {
    const zeile = document.createElement('div');
    zeile.className = 'kauf';
    zeile.innerHTML = `<span class="bild">${VERBESSERUNGSBILD[v.id]}</span><div><b>${v.name}</b><p>${v.text}</p><small></small></div><button type="button" class="haupt"></button>`;
    const knopf = zeile.querySelector('button');
    knopf.addEventListener('click', () => aktionen.kaufen(v.id));
    kaufzeilen[v.id] = { knopf, stufe: zeile.querySelector('small'), name: v.name };
    $('verbesserungen').append(zeile);
  }
  for (const stufe of STIMMUNG.einsatzStufen) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.addEventListener('click', () => { einsatzStufe = stufe; aktionen.neuZeichnen(); });
    einsatzKnoepfe.push({ knopf, stufe });
    $('einsaetze').append(knopf);
  }
  for (const id of ['ausbau', 'spielen', 'statistik']) {
    $(`reiter-${id}`).addEventListener('click', () => {
      for (const r of ['ausbau', 'spielen', 'statistik']) {
        $(`reiter-${r}`).setAttribute('aria-selected', r === id);
        $(`feld-${r}`).hidden = r !== id;
      }
      aktionen.neuZeichnen();
    });
  }
  [...$('walzen').children].forEach((w, i) => { w.firstElementChild.innerHTML = WALZENBILD[['kirsche', 'glocke', 'zitrone'][i]]; });
  $('zielKnopf').addEventListener('click', aktionen.zielKnopf);
  $('hausvorteil').addEventListener('input', (e) => aktionen.hausvorteil(Number(e.target.value) / 100));
  $('drehen').addEventListener('click', () => { if (!drehtSich) aktionen.drehen(einsatzStufe); });
  $('zuruecksetzen').addEventListener('click', aktionen.zuruecksetzen);
  $('ton').addEventListener('click', aktionen.ton);
}

export const tonKnopf = (an) => setzen($('ton'), an ? 'Ton an' : 'Ton aus');

function platzAnlegen() {
  const el = document.createElement('div');
  el.className = 'platz';
  el.innerHTML = '<div class="geraet"><div class="fensterchen"><i></i><i></i><i></i></div></div><div class="gast"></div><span class="bilanz"></span>';
  $('boden').append(el);
  const platz = { el, gast: el.querySelector('.gast'), bilanz: el.querySelector('.bilanz'), bilder: [...el.querySelectorAll('i')], gastId: null };
  platz.bilder.forEach((b) => { b.innerHTML = WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id]; });
  plaetze.push(platz);
}

function raumZeichnen(s) {
  while (plaetze.length < sp.automaten(s)) platzAnlegen();
  while (plaetze.length > sp.automaten(s)) plaetze.pop().el.remove();
  const amPlatz = new Map(s.gaeste.filter((g) => g.platz >= 0).map((g) => [g.platz, g]));
  plaetze.forEach((p, i) => {
    const g = amPlatz.get(i);
    if (p.gastId !== (g?.id ?? null)) {
      p.gastId = g?.id ?? null;
      p.gast.innerHTML = g ? gastBild(g.id) : '';
      p.el.classList.toggle('besetzt', !!g);
    }
    setzen(p.bilanz, g ? `${g.bilanz > 0 ? '+' : ''}${zahl(g.bilanz)}` : 'frei');
    p.bilanz.classList.toggle('plus', !!g && g.bilanz > 0);
  });
  const wartend = s.gaeste.filter((g) => g.platz < 0);
  const schluessel = wartend.map((g) => g.id).join();
  if ($('schlange').dataset.ids !== schluessel) {
    $('schlange').dataset.ids = schluessel;
    $('schlange').innerHTML = wartend.map((g) => gastBild(g.id)).join('');
  }
  setzen($('schlangeText'), wartend.length ? `${wartend.length} ${wartend.length === 1 ? 'Gast wartet' : 'Gäste warten'} auf einen freien Automaten` : 'Niemand muss warten');
  $('schild').style.setProperty('--licht', s.stufen.werbung / 10);
  for (const [id, was] of [['regal', 'getraenke'], ['team', 'personal']]) {
    if ($(id).childElementCount === s.stufen[was]) continue;
    $(id).innerHTML = (was === 'personal' ? `<b>${VERBESSERUNGSBILD.personal}</b>` : '<i></i>').repeat(s.stufen[was]);
  }
}

function zielZeichnen(s) {
  const z = sp.naechstesZiel(s), knopf = $('zielKnopf');
  $('rivale').hidden = z.art !== 'rivale';
  knopf.hidden = z.art === 'fertig';
  balken($('zielBalken'), z.fortschritt);
  if (z.art === 'rate') {
    setzen($('zielNummer'), `Schulden, Rate ${z.nummer} von ${z.von}`);
    setzen($('zielName'), `Zahle ${geld(z.betrag)}`);
    setzen($('zielInfo'), `Danach: ${z.belohnung}.`);
    setzen(knopf, s.kasse >= z.betrag ? 'Rate zahlen' : `Noch ${zahl(Math.ceil(z.betrag - s.kasse))} $`);
    knopf.disabled = s.kasse < z.betrag;
  } else if (z.art === 'rivale') {
    const tempo = sp.kundenbewegung(s), aktion = sp.rivaleMitAktion(s);
    setzen($('zielNummer'), 'Letztes Ziel im Hinterzimmer');
    setzen($('zielName'), `Hol dir alle Kunden der Spielhalle: ${Math.floor(s.rivale.anteil)} %`);
    setzen($('zielInfo'), `Weniger Hausvorteil, Werbung, Getränke, Automaten und Stimmung machen dich stärker. Beim Sieg bekommst du ${RIVALE.beuteAutomaten} Automaten.`);
    setzen(knopf, s.freispiele > 0 ? `Freispiele laufen, ${Math.ceil(s.freispiele)} s` : `Freispiele starten, ${geld(sp.freispielePreis(s))}`);
    knopf.disabled = s.freispiele > 0 || s.kasse < sp.freispielePreis(s);
    knopf.title = `${FREISPIELE.dauer} Sekunden lang ${Math.round((FREISPIELE.faktor - 1) * 100)} % stärker`;
    setzen($('staerkeDu'), zahl(sp.staerke(s)));
    setzen($('staerkeRivale'), zahl(sp.staerkeRivale(s)));
    const lage = tempo > 0.02 ? `Du gewinnst ${zahl(tempo, 1)} % der Kunden pro Sekunde.`
      : tempo < -0.02 ? (s.rivale.anteil > 0 ? 'Kunden wechseln gerade zur Spielhalle. Senke den Hausvorteil oder baue aus.' : 'Die Spielhalle ist noch stärker. Du verlierst nichts, baue in Ruhe aus.')
        : 'Ihr seid gleich stark.';
    setzen($('rivaleLage'), lage + (aktion ? ' Drüben läuft gerade eine Aktion.' : ''));
  } else {
    setzen($('zielNummer'), 'Hinterzimmer geschafft');
    setzen($('zielName'), 'Das Hinterzimmer gehört dir');
    setzen($('zielInfo'), 'Als Nächstes kommt die Bar mit Blackjack, sie ist noch nicht gebaut. Du kannst hier weiterspielen.');
  }
}

function vorteilZeichnen(s) {
  const regler = $('hausvorteil'), max = String(Math.round(sp.maxHausvorteil(s) * 100)), wert = String(Math.round(s.hausvorteil * 100));
  if (regler.max !== max) regler.max = max;
  if (regler.value !== wert) regler.value = wert;
  setzen($('vorteilWert'), `${wert} %`);
  setzen($('vorteilRunde'), `${zahl(sp.einsatz(s) * s.hausvorteil, 2)} $ von ${zahl(sp.einsatz(s))} $`);
  const runden = sp.rundenJeGast(s);
  setzen($('vorteilBleibt'), `${zahl(runden)} Runden (${dauer(runden * sp.rundenDauer(s))})`);
  const wartend = s.gaeste.filter((g) => g.platz < 0).length, frei = sp.automaten(s) - (s.gaeste.length - wartend);
  setzen($('vorteilRat'), sp.rivaleAktiv(s) ? 'Gegen die Spielhalle zählt ein niedriger Hausvorteil: Du wirst stärker, verdienst aber weniger.'
    : wartend >= 2 ? 'Volles Haus: Mehr Hausvorteil oder mehr Automaten bringen jetzt mehr.'
    : frei >= sp.automaten(s) / 2 ? 'Viele Automaten sind frei: Mit weniger Hausvorteil bleiben Gäste länger.'
      : `Mehr Hausvorteil bringt mehr je Runde, aber Gäste gehen früher. Möglich sind ${HAUSVORTEIL.min * 100} bis ${max} %.`);
}

function ausbauZeichnen(s) {
  for (const v of VERBESSERUNGEN) {
    const z = kaufzeilen[v.id], voll = sp.ausgebaut(s, v.id), p = sp.preis(s, v.id);
    setzen(z.stufe, `Stufe ${s.stufen[v.id]} von ${v.max}`);
    setzen(z.knopf, voll ? 'Fertig' : geld(p));
    z.knopf.disabled = voll || s.kasse - zurueckgehalten < p;
    z.knopf.setAttribute('aria-label', voll ? `${v.name}: fertig ausgebaut` : `${v.name} für ${geld(p)}`);
  }
}

let tabelleFuer = null;
function spielenZeichnen(s) {
  for (const { knopf, stufe } of einsatzKnoepfe) {
    setzen(knopf, geld(sp.einsatz(s) * stufe));
    knopf.setAttribute('aria-pressed', stufe === einsatzStufe);
  }
  const fehlt = s.kasse < sp.einsatz(s) * einsatzStufe;
  $('drehen').disabled = drehtSich || fehlt;
  setzen($('drehen'), fehlt && !drehtSich ? 'Zu wenig in der Kasse' : 'Drehen');
  balken($('stimmungBalken'), s.stimmung);
  setzen($('stimmungText'), `+${zahl(s.stimmung * STIMMUNG.mehrGaeste * 100)} % Gäste`);
  if (tabelleFuer === s.hausvorteil) return;
  tabelleFuer = s.hausvorteil;
  $('gewinntabelle').tBodies[0].innerHTML = gewinntabelle(s.hausvorteil).map((z) => `<tr><td>${z.name}</td><td>${z.faktor} × Einsatz</td><td>1 zu ${zahl(1 / z.chance, z.chance > 0.05 ? 1 : 0)}</td></tr>`).join('')
    + `<tr><td>Irgendein Gewinn</td><td></td><td>1 zu ${zahl(1 / trefferchance(s.hausvorteil), 1)}</td></tr>`;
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
    ['Gegangen, genug gespielt', zahl(st.gegangen.genug)], ['Gegangen, kein Automat frei', zahl(st.gegangen.voll)], ['Gespielte Zeit', dauer(s.zeit)],
    ...(st.siegZeit ? [['Hinterzimmer geschafft nach', dauer(st.siegZeit)]] : []),
  ].map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('');
}

export function zeichnen(s) {
  setzen($('kasse'), geld(Math.max(0, s.kasse - zurueckgehalten)));
  setzen($('proSekunde'), `${zahl(sp.einnahmenProSekunde(s), 1)} $`);
  setzen($('gaesteZahl'), `${s.gaeste.filter((g) => g.platz >= 0).length} / ${sp.automaten(s)}`);
  zielZeichnen(s);
  raumZeichnen(s);
  vorteilZeichnen(s);
  if (!$('feld-ausbau').hidden) ausbauZeichnen(s);
  if (!$('feld-spielen').hidden) spielenZeichnen(s);
  if (!$('feld-statistik').hidden) statistikZeichnen(s);
}

export function ereignisZeigen(e) {
  if (e.art !== 'runde') return;
  const p = plaetze[e.gast.platz];
  if (!p) return;
  e.walzen.forEach((id, i) => { p.bilder[i].innerHTML = WALZENBILD[id]; });
  p.el.classList.toggle('gewinn', e.gewinn > 0);
  if (ruhig.matches) return;
  const plus = document.createElement('span');
  plus.className = 'plusGeld';
  plus.textContent = `+${zahl(e.einnahme, e.einnahme < 10 ? 1 : 0)}`;
  plus.addEventListener('animationend', () => plus.remove());
  p.el.append(plus);
}

// Dreht die Walzen auf ein schon feststehendes Ergebnis. Die Dauer hängt nie vom Ergebnis ab.
export async function walzenDrehen(r, beimHalten) {
  drehtSich = true;
  zurueckgehalten = r.gewinn;
  $('ergebnis').className = 'ergebnis';
  setzen($('ergebnis'), 'Die Walzen drehen sich');
  await Promise.all([...$('walzen').children].map(async (walze, i) => {
    const band = walze.firstElementChild;
    const fueller = Array.from({ length: 8 + i * 4 }, () => WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id]);
    band.innerHTML = WALZENBILD[r.walzen[i]] + fueller.join('') + band.firstElementChild.outerHTML;
    if (!ruhig.matches) {
      const felder = band.childElementCount;
      await band.animate(
        [{ transform: `translateY(-${((felder - 1) / felder) * 100}%)` }, { transform: 'translateY(0)' }],
        { duration: 650 + i * 300, easing: 'cubic-bezier(.2,.6,.3,1)' },
      ).finished;
    }
    band.innerHTML = WALZENBILD[r.walzen[i]];
    beimHalten();
  }));
  zurueckgehalten = 0;
  drehtSich = false;
  $('ergebnis').classList.toggle('gewonnen', r.gewinn > 0);
  setzen($('ergebnis'), r.gewinn ? `${r.name}: ${geld(r.gewinn)} gewonnen` : `Kein Gewinn, ${geld(r.einsatz)} eingesetzt`);
}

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
