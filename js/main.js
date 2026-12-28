// Verbindet Spiellogik, Anzeige und Speicher.
import * as sp from './spiel.js';
import * as anzeige from './anzeige.js';
import { laden, speichern } from './speicher.js';
import { ton, tonAn, tonPause, tonUmschalten, lautstaerken, setzeLautstaerke, gewinnKlang, gastGewinn, atmosphaere, rennklang } from './ton.js';
import { RATEN, RIVALE, OFFLINE, ZIMMER, DIA, GENERATIONEN, STILE, FASSADEN, DRECK, MEDAILLEN } from './balance.js';
import { ERFOLGE } from './erfolge.js';
import { generation, stil } from './aussehen.js';
import { raum2dBauen } from './raum2d.js';
import { artikel } from './zeitung.js';
import { spieleWaehlen } from './spielwahl.js';

const SCHRITT = 0.1;
const geladen = laden();
let stand = geladen?.stand ?? sp.neuerSpielstand();
let einfuehrung = false; // Solange man die ersten Spiele wählt, steht das Spiel still, und gespeichert wird nichts
sp.erfolgePruefen(stand); // was ein älterer Spielstand schon erreicht hat, ohne Meldung
let letzteZeit = Date.now();

// 3D ist die normale Ansicht. 2D gibt es unter /?2d und überall, wo 3D nicht läuft.
async function raumWaehlen() {
  if (new URLSearchParams(location.search).has('2d')) return raum2dBauen;
  try {
    const { halleBauen } = await import('./halle.js');
    return (behaelter) => {
      try { return halleBauen(behaelter); } catch { return raum2dBauen(behaelter); }
    };
  } catch {
    return raum2dBauen;
  }
}
const raumBauen = await raumWaehlen();

const zeichnen = () => anzeige.zeichnen(stand);
const sichern = () => !einfuehrung && speichern(stand);

// Steht das Spiel für den neuen Raum noch nicht fest, wählt man es zuerst. Bezahlt wird erst danach.
async function zimmerFreischalten() {
  const raum = ZIMMER[stand.zimmer.length];
  if (!raum || stand.kasse < raum.preis) return;
  const [spiel] = sp.naechstesSpiel(stand) ? [sp.naechstesSpiel(stand)] : await spieleWaehlen({
    titel: 'Neuer Raum', text: `Welches Spiel kommt hinein? Der Raum kostet ${anzeige.geld(raum.preis)}, egal was du wählst.`, spiele: sp.freieSpiele(stand), ja: 'Raum eröffnen', nein: 'Später',
  }) ?? [];
  if (!spiel || !sp.zimmerKaufen(stand, spiel)) return;
  const z = ZIMMER[stand.aktuell], { einheiten } = stand.zimmer[stand.aktuell];
  ton('schulden');
  anzeige.melden(`${z.name}: offen. ${einheiten > 1 ? `${einheiten} ${z.mehrzahl} stehen` : `${z.artikel === 'eine' ? 'Die erste' : 'Der erste'} ${z.einheit} steht`} schon da${z.art === 'service' ? '' : ` und ${einheiten > 1 ? 'verdienen' : 'verdient'} sofort Geld`}.`);
  sichern();
  zeichnen();
}

// Erst worum es geht, dann die ersten zwei Spiele. Ein alter Spielstand bleibt gespeichert, bis das neue Spiel wirklich beginnt.
async function neuesSpiel() {
  einfuehrung = true;
  await anzeige.fragen({
    titel: 'Dein Casino',
    text: `Du hast ein pleitegegangenes Casino geerbt, samt einem Berg Schulden. Gäste kommen von allein. Baue aus und zahle die Schulden ab, dein nächstes Ziel steht ${anzeige.zielOrt()}. Alles ist Spielgeld.`,
    ja: 'Weiter',
  });
  const spiele = await spieleWaehlen({ titel: 'Womit fängst du an?', text: 'Wähle zwei Spiele. Der erste Raum ist sofort offen, der zweite kommt als Nächstes dazu. Die anderen Spiele kannst du dir später holen.', anzahl: 2, ja: 'Aufschliessen' });
  stand = sp.neuerSpielstand(spiele);
  einfuehrung = false;
  sichern();
  zeichnen();
}

// Was sich über das Ziel oben links und das Fenster „Aufgaben“ erledigen lässt
const aufgaben = {
  raum: zimmerFreischalten,
  schulden() {
    const { belohnung } = RATEN[stand.raten] ?? {};
    if (!sp.rateZahlen(stand)) return;
    ton('schulden');
    if (stand.raten < RATEN.length) anzeige.melden(`Rate ${stand.raten} bezahlt. ${belohnung}.`);
    else {
      anzeige.notieren(`Schuldenfrei. ${belohnung}.`);
      anzeige.fragen({
        titel: 'Schuldenfrei',
        text: `Das Haus gehört wieder dir. Die ${RIVALE.name} hat aber noch ${100 - RIVALE.startAnteil} % der Kunden im Viertel. ${sp.rivaleAktiv(stand) ? 'Ab jetzt kämpft ihr um sie.' : 'Sobald dein zweiter Spielraum offen ist, beginnt der Kampf um sie.'}`,
        ja: 'Los geht’s',
      });
    }
    sichern();
    zeichnen();
  },
  rivale() {
    if (sp.freispieleStarten(stand)) ton('kauf');
    sichern();
    zeichnen();
  },
};

anzeige.aufbauen({
  neuZeichnen: zeichnen,
  kaufen(i, id, menge) {
    const { id: zimmer, name, mehrzahl } = ZIMMER[i], z = stand.zimmer[i], vorher = generation(zimmer, z.stufen);
    if (!sp.kaufen(stand, i, id, menge)) return;
    const jetzt = generation(zimmer, z.stufen), neu = jetzt > vorher ? `Neue ${mehrzahl}: ${GENERATIONEN[zimmer].namen[jetzt]}` : id === 'vergroessern' && stil(zimmer, z.groesse) !== null ? `${name}, neuer Stil: ${STILE[stil(zimmer, z.groesse)]}` : id === 'einheit' && zimmer === 'eingang' ? `${name}, neue Fassade: ${FASSADEN[z.einheiten - 1]}` : '';
    if (neu && anzeige.hatAtmosphaere()) { // im Büro sieht man es nicht, darum mit Knopf. In 2D sieht immer alles gleich aus.
      ton('schulden');
      anzeige.melden(neu, anzeige.raumZuSehen(i) ? undefined : hingehen(i, 'Anschauen'));
    } else ton('kauf');
    sichern();
    zeichnen();
  },
  putzkraft(i, ja) {
    sp.putzkraftSetzen(stand, i, ja);
    ton('kauf');
    sichern();
    zeichnen();
  },
  selbstPutzen(i) {
    sp.selbstPutzen(stand, i);
    const fertig = !stand.zimmer[i].dreck;
    ton(fertig ? 'sauber' : 'wischen');
    if (fertig) anzeige.melden(`${ZIMMER[i].name}: Alles blitzblank.`);
    sichern();
    zeichnen();
  },
  async zimmer(i) {
    if (i < stand.zimmer.length) stand.aktuell = i; else if (i === stand.zimmer.length) await zimmerFreischalten();
    zeichnen();
  },
  hausvorteil(i, wert) {
    sp.setzeHausvorteil(stand, i, wert);
    zeichnen();
  },
  zielKnopf() {
    const { art } = sp.naechstesZiel(stand);
    aufgaben[{ rate: 'schulden', zimmer: 'raum' }[art] ?? art]?.();
  },
  aufgabe: (art) => aufgaben[art](),
  einsetzen(i, prozent) {
    const e = sp.einsetzen(stand, i, prozent);
    if (e) sichern();
    return e;
  },
  mitwetten: (i, tier) => sp.mitwetten(stand, i, tier),
  abrechnen(faktor) {
    const { betrag } = stand.offen, gewinn = sp.abrechnen(stand, faktor);
    ton(gewinnKlang(gewinn, betrag));
    sichern();
    zeichnen();
    return gewinn;
  },
  folgen: diaFolgen,
  // Zum Testen: Er kommt so an wie sonst auch, man sieht ihm am Eingang zu.
  diaLosschicken() {
    if (!sp.diaRufen(stand)) return anzeige.melden('Es ist schon ein Diamant-VIP im Haus oder unterwegs.');
    stand.aktuell = sp.nummer('eingang');
    diaMelden();
    zeichnen();
  },
  klang: ton,
  async zuruecksetzen() {
    const ja = await anzeige.fragen({
      titel: 'Alles zurücksetzen?',
      text: 'Kasse, Ausbau, Ziele und Statistik gehen verloren. Das lässt sich nicht rückgängig machen.',
      ja: 'Zurücksetzen',
      nein: 'Weiterspielen',
    });
    if (!ja) return;
    anzeige.neuAnfangen();
    neuesSpiel();
  },
  aktion(id) {
    if (!sp.aktionStarten(stand, id)) return;
    ton('kauf');
    sichern();
    zeichnen();
  },
  // Belohnung der nächsten Stufe eines Erfolgs, ohne id alle, die gerade warten
  abholen(id) {
    const holen = (x) => { let n = 0; while (sp.belohnungHolen(stand, x)) { n++; if (id) break; } return n; }, viele = id ? holen(id) : ERFOLGE.reduce((n, e) => n + holen(e.id), 0);
    if (!viele) return;
    ton('belohnung');
    sichern();
    zeichnen();
  },
  bonus(id) {
    if (!sp.bonusEinsetzen(stand, id)) return;
    ton('kauf');
    sichern();
    zeichnen();
  },
  erfolgeCheaten() {
    sp.erfolgeCheaten(stand);
    sichern();
    zeichnen();
  },
  geldCheaten(betrag) {
    sp.geldCheaten(stand, betrag);
    ton('kauf');
    sichern();
    zeichnen();
  },
  allesFreischalten() {
    const vorher = stand.zimmer.length;
    sp.allesFreischalten(stand);
    ton('schulden');
    anzeige.melden(stand.zimmer.length > vorher ? `Alle Räume sind offen, ${stand.zimmer.length - vorher} kamen dazu.` : 'Es sind schon alle Räume offen.');
    sichern();
    zeichnen();
  },
  ton() {
    tonUmschalten();
    anzeige.tonZeigen(tonAn(), lautstaerken());
  },
  lautstaerke(name, wert) {
    setzeLautstaerke(name, wert);
    anzeige.tonZeigen(tonAn(), lautstaerken());
  },
  tonprobe: () => ton('kauf'),
  einstellungenOeffnen: () => anzeige.speicherZeigen(sichern()),
  pause: pausieren,
}, raumBauen);

function offline(sekunden) {
  const betrag = sp.offlineGutschreiben(stand, sekunden);
  if (betrag > 0) anzeige.melden(`Willkommen zurück. Während du weg warst, kamen ${anzeige.geld(betrag)} in die Kasse (höchstens ${OFFLINE.maxSekunden / 60} Minuten zählen).`);
}

const hingehen = (i, knopf) => ({ knopf, klick() { if (i < stand.zimmer.length) stand.aktuell = i; zeichnen(); } });
const zeigen = (i, knopf) => (stand.aktuell === i ? undefined : hingehen(i, knopf));
// Dem Diamant-VIP folgen: Die Ansicht geht gleich zu ihm und dann mit ihm mit, bis er wieder abfährt.
function diaFolgen(ja) {
  if (sp.diaFolgen(stand, ja)) stand.aktuell = sp.diaOrt(stand).zimmer;
  zeichnen();
}
const folgenKnopf = () => (stand.dia.folgt ? undefined : { knopf: 'Folgen', klick: () => diaFolgen(true) });
function diaMelden() {
  ton('schulden');
  anzeige.melden(`Ein Diamant-VIP ist unterwegs. In ${DIA.anfahrt} Sekunden fährt er am Eingang vor.`, folgenKnopf());
}
function diaEreignis(e) {
  if (e.was === 'unterwegs') diaMelden();
  if (e.was === 'artikel') { ton('schulden'); anzeige.zeitungZeigen(artikel(stand.statistik.dias)); sichern(); }
  if (e.was === 'spielt') anzeige.melden(`Der Diamant-VIP spielt jetzt: ${ZIMMER[e.zimmer].name}.`, folgenKnopf());
  if (e.was === 'geht') { ton('kauf'); anzeige.melden(`Der Diamant-VIP geht. Er hat dir ${anzeige.geld(e.betrag)} gebracht.`, stand.dia.folgt ? undefined : zeigen(sp.nummer('eingang'), 'Zum Eingang')); sichern(); }
}

// In der Pause läuft kein Takt, kein 3D-Bild und kein Ton. Die Zeit der Pause zählt nicht, auch nicht als Abwesenheit.
function pausieren(ja) {
  clearInterval(uhrwerk);
  clearInterval(sicherung);
  tonPause(ja);
  anzeige.anhalten(ja);
  if (ja) return sichern();
  letzteZeit = Date.now();
  uhrwerk = setInterval(takt, 100);
  sicherung = setInterval(sichern, 10_000);
}

// Erfolge höchstens einmal pro Sekunde prüfen
let geprueft = -1;
function erfolgeMelden() {
  if (Math.floor(stand.zeit) === geprueft) return;
  geprueft = Math.floor(stand.zeit);
  for (const e of sp.erfolgePruefen(stand)) anzeige.erfolgMelden(`${e.name}, ${MEDAILLEN[e.stufe - 1]}`);
}

function takt() {
  const jetzt = Date.now();
  if (einfuehrung) { letzteZeit = jetzt; return; }
  const vergangen = Math.max(0, (jetzt - letzteZeit) / 1000);
  if (vergangen >= OFFLINE.abSekunden) {
    offline(vergangen);
    letzteZeit = jetzt;
  } else {
    const schritte = Math.floor(vergangen / SCHRITT + 1e-6);
    letzteZeit += schritte * SCHRITT * 1000;
    if (jetzt < letzteZeit - 1000) letzteZeit = jetzt; // Uhr wurde zurückgestellt
    for (let i = 0; i < schritte; i++) {
      for (const e of sp.schritt(stand, SCHRITT)) {
        if (schritte < 20) anzeige.ereignisZeigen(e);
        if (e.art === 'runde' && e.einsatz && e.zimmer === stand.aktuell && anzeige.hatAtmosphaere()) gastGewinn(e.gewinn / e.einsatz);
        if (e.art === 'rennen' && e.was === 'start' && e.zimmer === stand.aktuell && anzeige.hatAtmosphaere()) ton('rennglocke');
        if (e.art === 'dia') diaEreignis(e);
        if (e.art === 'dreck') anzeige.melden(`${ZIMMER[e.zimmer].name}: ${DRECK.namen[e.stufe]}. ${anzeige.dreckText(stand, e.zimmer)}.`, zeigen(e.zimmer, 'Anschauen'));
        if (e.art === 'sieg') {
          ton('sieg');
          sichern();
          anzeige.notieren(`${RIVALE.name} besiegt. Gäste setzen in allen Zimmern doppelt so viel.`);
          anzeige.fragen({
            titel: 'Spielhalle besiegt',
            text: `Alle Kunden kommen jetzt zu dir und die ${RIVALE.name} schließt. Ab sofort setzen Gäste in allen Zimmern doppelt so viel.`,
            ja: 'Weiterspielen',
          });
        }
      }
    }
  }
  erfolgeMelden();
  if (anzeige.hatAtmosphaere()) { atmosphaere(stand.zimmer[stand.aktuell].gaeste.length); rennklang(...anzeige.rennklang()); }
  if (!document.hidden) zeichnen();
}

anzeige.tonZeigen(tonAn(), lautstaerken());
if (geladen) offline((Date.now() - geladen.gespeichert) / 1000); else neuesSpiel();
zeichnen();
let uhrwerk = setInterval(takt, 100), sicherung = setInterval(sichern, 10_000);
addEventListener('pagehide', sichern);
document.addEventListener('visibilitychange', () => { if (document.hidden) sichern(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* Spiel läuft auch ohne Offline-Modus */ });
