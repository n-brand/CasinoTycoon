// Verbindet Spiellogik, Anzeige und Speicher.
import * as sp from './spiel.js';
import * as anzeige from './anzeige.js';
import { laden, speichern } from './speicher.js';
import { ton, tonAn, tonUmschalten, lautstaerken, setzeLautstaerke, gewinnKlang, gastGewinn, atmosphaere } from './ton.js';
import { RATEN, RIVALE, OFFLINE } from './balance.js';
import { raum2dBauen } from './raum2d.js';

const SCHRITT = 0.1;
const geladen = laden();
let stand = geladen?.stand ?? sp.neuerSpielstand();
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
const sichern = () => speichern(stand);

anzeige.aufbauen({
  neuZeichnen: zeichnen,
  kaufen(id) {
    if (!sp.kaufen(stand, id)) return;
    ton('kauf');
    sichern();
    zeichnen();
  },
  hausvorteil(wert) {
    sp.setzeHausvorteil(stand, wert);
    zeichnen();
  },
  zielKnopf() {
    const ziel = sp.naechstesZiel(stand);
    if (ziel.art === 'rivale') {
      if (sp.freispieleStarten(stand)) ton('kauf');
    } else if (ziel.art === 'rate' && sp.rateZahlen(stand)) {
      ton('schulden');
      if (stand.raten < RATEN.length) anzeige.melden(`Rate ${stand.raten} bezahlt. ${ziel.belohnung}.`);
      else anzeige.fragen({
        titel: 'Schuldenfrei',
        text: `Das Hinterzimmer gehört wieder dir. Die ${RIVALE.name} hat aber noch ${100 - RIVALE.startAnteil} % der Kunden im Viertel. Werde stärker als sie, dann wechseln alle zu dir.`,
        ja: 'Los geht’s',
      });
    }
    sichern();
    zeichnen();
  },
  async drehen(stufe) {
    const ergebnis = sp.selbstSpielen(stand, stufe);
    if (!ergebnis) return;
    sichern();
    ton('hebel');
    ton('walzenAn');
    const fertig = anzeige.walzenDrehen(ergebnis, () => ton('walze'));
    zeichnen();
    await fertig;
    ton('walzenAus');
    ton(gewinnKlang(ergebnis.gewinn, ergebnis.einsatz));
    zeichnen();
  },
  async zuruecksetzen() {
    const ja = await anzeige.fragen({
      titel: 'Alles zurücksetzen?',
      text: 'Kasse, Ausbau, Ziele und Statistik gehen verloren. Das lässt sich nicht rückgängig machen.',
      ja: 'Zurücksetzen',
      nein: 'Weiterspielen',
    });
    if (!ja) return;
    stand = sp.neuerSpielstand();
    sichern();
    zeichnen();
  },
  geldCheaten(betrag) {
    sp.geldCheaten(stand, betrag);
    ton('kauf');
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
}, raumBauen);

function offline(sekunden) {
  const betrag = sp.offlineGutschreiben(stand, sekunden);
  if (betrag > 0) anzeige.melden(`Willkommen zurück. Während du weg warst, kamen ${anzeige.geld(betrag)} in die Kasse (höchstens ${OFFLINE.maxSekunden / 60} Minuten zählen).`);
}

function takt() {
  const jetzt = Date.now();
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
        if (e.art === 'runde' && anzeige.hatAtmosphaere()) gastGewinn(e.gewinn / sp.einsatz(stand));
        if (e.art === 'sieg') {
          ton('sieg');
          sichern();
          anzeige.fragen({
            titel: 'Hinterzimmer geschafft',
            text: `Alle Kunden kommen jetzt zu dir und die ${RIVALE.name} schließt. Ihre ${RIVALE.beuteAutomaten} Automaten stehen ab sofort bei dir. Die Bar im nächsten Stockwerk ist noch nicht gebaut.`,
            ja: 'Weiterspielen',
          });
        }
      }
    }
  }
  if (anzeige.hatAtmosphaere()) atmosphaere(stand.gaeste.length);
  if (!document.hidden) zeichnen();
}

anzeige.tonZeigen(tonAn(), lautstaerken());
if (geladen) offline((Date.now() - geladen.gespeichert) / 1000);
else anzeige.fragen({
  titel: 'Dein Hinterzimmer',
  text: 'Du hast ein pleitegegangenes Hinterzimmer geerbt: drei Automaten und ein Berg Schulden. Gäste kommen von allein. Baue aus, stelle den Hausvorteil ein und zahle die Schulden ab. Dein nächstes Ziel steht immer oben. Alles ist Spielgeld.',
  ja: 'Aufschließen',
});
zeichnen();
setInterval(takt, 100);
setInterval(sichern, 10_000);
addEventListener('pagehide', sichern);
document.addEventListener('visibilitychange', () => { if (document.hidden) sichern(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* Spiel läuft auch ohne Offline-Modus */ });
