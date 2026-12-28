// Die Spiele zum Selbstspielen, je Zimmer eines. Zeichnet das Spielfeld und meldet den Faktor, das Geld bucht die Spiellogik.
//   api.einsetzen() -> { betrag, vorteil } oder null    api.abrechnen(faktor) -> Gewinn    api.klang(name)    api.design() -> Ausführung des Geräts, 0 bis 5    api.zimmer() -> { hausvorteil, rennen }
//   Nur beim Rennen: api.mitwetten(tier)    api.ausgang() -> { faktor, name } oder null, solange es läuft    api.lage() -> Rang je Tier oder null    api.raum({ tier, laeuft })    api.verpasst()
import { SYMBOLE, RENNEN, CRASH, MINES } from './balance.js';
import { runde } from './automat.js';
import {
  karteZiehen, karteText, karteRot, handWert, blackjackTipp, blackjackErgebnis, dealerSpielen,
  WETTEN, ROT, RAD, kugelWerfen, rouletteErgebnis, crashRunde, blattZiehen, rennQuote,
} from './spiele.js';
import { tauschErgebnis, tauschTipp } from './poker.js';
import { minesChance, minesFaktor, minesRunde } from './mines.js';
import { WALZENBILD, VERBESSERUNGSBILD } from './symbole.js';
import { flugMalen, FLUGSTILE } from './teile/flieger.js';
import { geld, faktorText, prozent, dauer } from './zahlen.js';

const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const warten = (ms) => new Promise((r) => setTimeout(r, ruhig.matches ? 0 : ms));
const zufallssymbol = () => WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id];
// Bewegt ein Element. Im Hintergrund-Tab halten Browser Animationen an, darum endet das Warten spätestens nach der Dauer.
const bewegen = (el, bilder, ms, easing) => {
  if (ruhig.matches) return Promise.resolve();
  const a = el.animate(bilder, { duration: ms, easing });
  return Promise.race([a.finished.catch(() => {}), warten(ms + 60)]);
};
// Wert und Farbe stehen in der Ecke, so erkennt man eine Karte auch, wenn die nächste darüberliegt. \uFE0E: als Schriftzeichen in der Farbe der Karte, nicht als Emoji
const karteHtml = (k) => { const text = karteText(k), farbe = `${text.at(-1)}\uFE0E`; return `<span class="spielkarte${karteRot(k) ? ' rot' : ''}"><b>${text.slice(0, -1)}</b><i>${farbe}</i><em aria-hidden="true">${farbe}</em></span>`; }, ZU = '<span class="spielkarte zu"></span>';
const kartenHtml = (karten, verdeckt = 0) => karten.map((k) => `<span>${karteHtml(k)}</span>`).join('') + `<span>${ZU}</span>`.repeat(verdeckt);

// Farbe der Kurve beim Crash je Ausführung: im Flug, gewonnen, abgestürzt
const KURVE = [['#8ff09a', '#c8ffb0', '#ff8a6a'], ['#a81c12', '#1c7a34', '#5a0c08'], ['#ffd84a', '#8dffb0', '#ff5a5a'], ['#ff3cc0', '#5dffa0', '#ff5a5a'], ['#ffd24a', '#a8f0a0', '#ff7a5a'], ['#a8ecff', '#a4ffc4', '#ff8a9a']];

const BAUEN = {
  automat(feld, api) {
    feld.innerHTML = '<div class="walzen"><div><i></i></div><div><i></i></div><div><i></i></div></div>';
    const walzen = [...feld.querySelectorAll('.walzen > div')];
    walzen.forEach((w) => { w.firstElementChild.innerHTML = zufallssymbol(); });
    return [{ text: 'Drehen', start: true, async tun() {
      const e = api.einsetzen();
      if (!e) return;
      const r = runde(e.vorteil);
      api.klang('hebel');
      api.klang('walzenAn');
      api.sagen('Die Walzen drehen sich');
      await Promise.all(walzen.map(async (walze, i) => { // Die Dauer hängt nie vom Ergebnis ab.
        const band = walze.firstElementChild;
        band.innerHTML = WALZENBILD[r.walzen[i]] + Array.from({ length: 8 + i * 4 }, zufallssymbol).join('') + band.firstElementChild.outerHTML;
        const n = band.childElementCount;
        await bewegen(band, [{ transform: `translateY(-${((n - 1) / n) * 100}%)` }, { transform: 'translateY(0)' }], 650 + i * 300, 'cubic-bezier(.2,.6,.3,1)');
        band.innerHTML = WALZENBILD[r.walzen[i]];
        api.klang('walze');
      }));
      api.klang('walzenAus');
      api.fertig(r.faktor, r.name);
    } }];
  },

  blackjack(feld, api) {
    feld.innerHTML = '<div class="filz"><div class="hand"><span>Dealer <b></b></span><div></div></div><div class="hand"><span>Du <b></b></span><div></div></div></div>';
    const [dealerFeld, meinFeld] = [...feld.querySelectorAll('.hand')].map((h) => ({ wert: h.querySelector('b'), karten: h.querySelector('div') }));
    dealerFeld.karten.innerHTML = kartenHtml([], 2);
    meinFeld.karten.innerHTML = kartenHtml([], 2);
    let spieler = [], dealer = [], einsatz = null;
    const zeigen = (verdeckt) => {
      dealerFeld.karten.innerHTML = kartenHtml(dealer, verdeckt);
      meinFeld.karten.innerHTML = kartenHtml(spieler);
      dealerFeld.wert.textContent = handWert(dealer).summe;
      meinFeld.wert.textContent = handWert(spieler).summe;
    };
    const tipp = () => api.sagen(`Tipp: ${blackjackTipp(spieler, dealer[0]) ? 'Karte nehmen' : 'Halten'}`);
    async function abschluss() {
      api.sperren(true);
      if (handWert(spieler).summe <= 21) {
        const ganze = dealerSpielen([...dealer], Math.random);
        while (dealer.length < ganze.length) {
          await warten(480);
          dealer.push(ganze[dealer.length]);
          api.klang('karte');
          zeigen(0);
        }
        await warten(300);
      } else zeigen(0);
      const e = blackjackErgebnis(spieler, dealer, einsatz.vorteil);
      einsatz = null;
      api.fertig(e.faktor, e.name);
    }
    return [
      { text: 'Geben', start: true, tun() {
        einsatz = api.einsetzen();
        if (!einsatz) return;
        spieler = [karteZiehen(), karteZiehen()];
        dealer = [karteZiehen()];
        api.klang('karte');
        zeigen(1);
        if (handWert(spieler).summe === 21) return abschluss();
        tipp();
        api.sperren(false);
      } },
      { text: 'Karte', tun() {
        spieler.push(karteZiehen());
        api.klang('karte');
        zeigen(1);
        if (handWert(spieler).summe >= 21) return abschluss();
        tipp();
      } },
      { text: 'Halten', tun: abschluss },
    ];
  },

  roulette(feld, api) {
    const farbe = (z) => (z === 0 ? 'gruen' : ROT.has(z) ? 'rot' : 'schwarz');
    const zelle = (z) => `<i class="${farbe(z)}">${z}</i>`;
    feld.innerHTML = `<div class="kessel"><div class="band">${RAD.slice(0, 15).map(zelle).join('')}</div></div>
      <div class="wetten" role="group" aria-label="Wette">${Object.entries(WETTEN).map(([id, w]) => `<button type="button" data-wette="${id}">${w.name}</button>`).join('')}
      <label>Zahl <input type="number" min="0" max="36" value="17" inputmode="numeric"></label></div>`;
    const band = feld.querySelector('.band'), eingabe = feld.querySelector('input'), knoepfe = [...feld.querySelectorAll('[data-wette]')];
    let wette = 'rot';
    const markieren = () => {
      knoepfe.forEach((k) => k.setAttribute('aria-pressed', k.dataset.wette === wette));
      eingabe.parentElement.classList.toggle('an', !(wette in WETTEN));
    };
    knoepfe.forEach((k) => k.addEventListener('click', () => { wette = k.dataset.wette; markieren(); }));
    const zahlWaehlen = () => {
      const n = Math.min(36, Math.max(0, Math.floor(Number(eingabe.value) || 0)));
      wette = String(n);
      markieren();
    };
    eingabe.addEventListener('focus', zahlWaehlen);
    eingabe.addEventListener('input', zahlWaehlen);
    markieren();
    return [{ text: 'Kugel werfen', start: true, async tun() {
      const e = api.einsetzen();
      if (!e) return;
      const gewaehlt = wette, z = kugelWerfen(), start = RAD.indexOf(z);
      api.klang('walzenAn');
      api.sagen('Die Kugel rollt');
      // Das Band zeigt die echte Reihenfolge im Kessel, die Zahl landet in der Mitte. Gemessen am Kessel (--z in style.css), so stimmt es auch, wenn das Fenster danach eine andere Grösse bekommt.
      const felder = Array.from({ length: 74 }, (_, k) => RAD[(start - 66 + k + 37 * 3) % 37]);
      band.innerHTML = felder.map(zelle).join('');
      const mitten = (k) => `translateX(calc(50cqw - ${k + 0.5} * var(--z)))`, ziel = mitten(66);
      band.style.transform = ziel;
      await bewegen(band, [{ transform: mitten(4) }, { transform: ziel }], 2600, 'cubic-bezier(.15,.6,.2,1)');
      api.klang('walzenAus');
      api.klang('walze');
      const r = rouletteErgebnis(gewaehlt, z, e.vorteil);
      api.fertig(r.faktor, `${z} ${{ gruen: 'Grün', rot: 'Rot', schwarz: 'Schwarz' }[farbe(z)]}, gesetzt auf ${r.name}`);
    } }];
  },

  crash(feld, api) {
    feld.innerHTML = `<div class="kurve"><canvas></canvas><b>1.00×</b></div>
      <label class="auto">Automatisch aussteigen ab <select><option value="">nie</option>${CRASH.ab.map(([x]) => `<option value="${x}">${x}×</option>`).join('')}</select></label>`;
    const flaeche = feld.querySelector('canvas'), c = flaeche.getContext('2d'), anzeige = feld.querySelector('b'), auto = feld.querySelector('select');
    let breit = 0, hoch = 0; // Leinwand in CSS-Pixeln
    let bild = { flug: null, t: 0, zustand: 0 }; // was zu sehen ist. zustand: 0 im Flug, 1 ausgestiegen, 2 abgestürzt
    let lauf = null; // laufende Runde: { runde, seit, steht, wecker, naechstes, weg, schub }. seit und steht: wann sie losging und wann sie angehalten wurde, 0 = sie läuft. schub: Beginn des Schubs, der gerade zu sehen ist

    // Nach oben zählt der Logarithmus des Faktors, so ist die Bahn überall so steil, wie der Flug dort schnell war. Rechts oben kommt das Gerät allmählich zum Stehen, dafür rückt die Bahn zusammen. Nach rechts geht es schnell, denn oben links steht die Zahl. Was es gerade hochschiesst, leuchtet dick.
    function malen() {
      if (!breit) return;
      const { flug, t, zustand } = bild, design = api.design?.() ?? 1, farbe = KURVE[design][zustand], punkte = Math.min(2, devicePixelRatio || 1);
      const [b, h] = [breit, hoch].map((x) => Math.round(x * punkte)), s = Math.min(breit * 0.2, hoch * 0.33); // s: so gross ist das Gerät
      if (flaeche.width !== b || flaeche.height !== h) Object.assign(flaeche, { width: b, height: h });
      c.setTransform(punkte, 0, 0, punkte, 0, 0);
      c.clearRect(0, 0, breit, hoch);
      const jeSekunde = (breit - s * 1.4) / Math.hypot(t, 1.2), jeHoehe = (hoch - s) / Math.hypot(flug?.hoehe(t) ?? 0, 0.6);
      const ort = (u) => [s * 0.8 + u * jeSekunde, hoch - s * 0.5 - (flug?.hoehe(u) ?? 0) * jeHoehe];
      const bahn = (von, dick, n) => { c.lineWidth = s * dick; c.beginPath(); for (let k = 0; k <= n; k++) c[k ? 'lineTo' : 'moveTo'](...ort(von + (k / n) * (t - von))); c.stroke(); }, schub = zustand ? null : flug?.schub(t);
      Object.assign(c, { lineCap: 'round', lineJoin: 'round', strokeStyle: farbe });
      if (design > 1) Object.assign(c, { shadowColor: farbe, shadowBlur: s * 0.14 * punkte });
      bahn(0, 0.06, 160);
      if (schub) bahn(schub.ab, 0.15, 12);
      c.shadowBlur = 0;
      const steil = flug ? Math.atan2(flug.tempo(t) * jeHoehe, jeSekunde) : 0, hebtAb = Math.min(1, t / 0.4);
      flugMalen(c, FLUGSTILE[design], ...ort(t), s, zustand === 2 ? 1.1 : -0.12 * (1 - hebtAb) - steil * hebtAb); // Nase in Flugrichtung, beim Absturz kopfüber
    }

    const uhr = () => ((lauf.steht || performance.now()) - lauf.seit) / 1000;
    // Ist die Runde vorbei? Das fragen jedes Bild und der Wecker, so endet sie auch im Hintergrund richtig, wo nichts gezeichnet wird. Gibt die Flugzeit zurück, solange sie läuft.
    function pruefen() {
      if (!lauf) return;
      if (!flaeche.isConnected) return aufhoeren(); // hier steht inzwischen ein anderes Spiel, die Runde gibt es nicht mehr
      const dialog = document.querySelector('dialog[open]');
      if (dialog) { // Pause, Einstellungen oder eine Frage: Dahinter kann man nicht aussteigen, darum steht der Flug still, genau bei dem Faktor, der zu sehen ist
        lauf.steht ||= lauf.seit + bild.t * 1000;
        clearTimeout(lauf.wecker);
        dialog.addEventListener('close', los, { once: true });
        return;
      }
      const t = uhr(), { runde } = lauf;
      if (t < runde.ende.t) return t;
      const { faktor, t: ende } = runde.ende, text = faktorText(faktor || runde.absturz);
      aufhoeren();
      bild = { flug: runde.flug, t: Math.max(bild.t, ende), zustand: faktor ? 1 : 2 };
      malen();
      anzeige.textContent = text;
      anzeige.classList.toggle('schub', false);
      if (!faktor) api.klang('walze');
      api.fertig(faktor, faktor || ende > CRASH.anlauf ? `${faktor ? 'Ausgestiegen' : 'Abgestürzt'} nach ${dauer(ende)} bei ${text}` : 'Gar nicht erst abgehoben');
    }
    function aufhoeren() {
      clearTimeout(lauf.wecker);
      document.removeEventListener('visibilitychange', lauf.weg);
      lauf = null;
    }
    function wecken() {
      clearTimeout(lauf.wecker);
      lauf.wecker = setTimeout(() => { if (pruefen() !== undefined) wecken(); }, (lauf.runde.ende.t - uhr()) * 1000 + 1);
    }
    function los() { // beim Start und nach einem Dialog
      if (!lauf) return;
      if (lauf.steht) lauf.seit += performance.now() - lauf.steht;
      lauf.steht = 0;
      wecken();
      cancelAnimationFrame(lauf.naechstes);
      lauf.naechstes = requestAnimationFrame(zeigen);
    }
    function zeigen() {
      const t = pruefen();
      if (t === undefined) return;
      const { runde } = lauf, schub = runde.flug.schub(t)?.ab;
      if (schub !== undefined && schub !== lauf.schub) api.klang('schub');
      lauf.schub = schub;
      anzeige.textContent = faktorText(runde.faktor(t));
      anzeige.classList.toggle('schub', schub !== undefined);
      bild = { flug: runde.flug, t, zustand: 0 };
      malen();
      lauf.naechstes = requestAnimationFrame(zeigen);
    }
    function aussteigen() { // geht jederzeit, auch wer den Tab wechselt oder das Fenster schliesst, steigt aus
      if (!lauf) return;
      lauf.runde.aussteigen(uhr());
      pruefen();
    }
    new ResizeObserver(([{ contentRect: r }]) => { // ohne Breite ist das Fenster zu. Abgerechnet wird erst nach der Meldung, denn dabei ändern andere Fenster ihre Grösse
      breit = r.width;
      hoch = r.height;
      if (breit) malen(); else setTimeout(aussteigen);
    }).observe(flaeche.parentElement);
    return [
      { text: 'Starten', start: true, tun() {
        const e = api.einsetzen();
        if (!e) return;
        const runde = crashRunde(e.vorteil, Number(auto.value) || Infinity);
        lauf = { runde, seit: performance.now(), steht: 0, wecker: 0, naechstes: 0, weg: () => { if (document.hidden) aussteigen(); } };
        document.addEventListener('visibilitychange', lauf.weg);
        bild = { flug: runde.flug, t: 0, zustand: 0 };
        api.klang('hebel');
        api.sagen('Steig aus, bevor er abstürzt');
        los();
        api.sperren(false);
      } },
      { text: 'Aussteigen', tun: aussteigen },
    ];
  },

  // Fünf Karten, einmal tauschen: Antippen heisst behalten. Der Tipp sagt, was im Schnitt am meisten bringt (poker.js).
  poker(feld, api) {
    feld.innerHTML = '<div class="filz"><div class="fuenf"></div></div>';
    let karten = [], neu = [], vorteil = 0, dran = false; // neu: was beim Tauschen kommt, es steht schon beim Geben fest
    const offen = new Set(), behalten = new Set(); // Plätze von links
    const plaetze = Array.from({ length: 5 }, (_, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.addEventListener('click', () => {
        if (!behalten.delete(i)) behalten.add(i);
        api.klang('karte');
        zeigen();
        api.sperren(false); // auf dem Knopf steht, wie viele man tauscht
      });
      return el;
    });
    feld.querySelector('.fuenf').replaceChildren(...plaetze);
    function zeigen() {
      plaetze.forEach((el, i) => {
        el.innerHTML = `${offen.has(i) ? karteHtml(karten[i]) : ZU}<small>Bleibt</small>`;
        el.disabled = !dran;
        el.setAttribute('aria-pressed', behalten.has(i));
      });
    }
    async function aufdecken(welche, ms) {
      for (const i of welche) {
        await warten(ms);
        offen.add(i);
        api.klang('karte');
        zeigen();
      }
    }
    zeigen();
    return [
      { text: 'Geben', start: true, async tun() {
        const e = api.einsetzen();
        if (!e) return;
        const zehn = blattZiehen(Math.random, 10);
        [karten, neu, vorteil] = [zehn.slice(0, 5), zehn.slice(5), e.vorteil];
        offen.clear();
        behalten.clear();
        zeigen();
        api.sagen('Karten werden ausgeteilt');
        await aufdecken([0, 1, 2, 3, 4], 170);
        const tipp = tauschTipp(karten), gut = karten.filter((_, i) => tipp[i]).map((k) => `${karteText(k)}\uFE0E`);
        dran = true;
        zeigen();
        api.sagen(`Tipp: ${gut.length === 5 ? 'alle behalten' : gut.length ? `${gut.join(' ')} behalten` : 'alle tauschen'}`);
        api.sperren(false);
      } },
      { text: () => (!dran ? 'Tauschen' : behalten.size === 5 ? 'Alle behalten' : `${5 - behalten.size} tauschen`), async tun() {
        const weg = [0, 1, 2, 3, 4].filter((i) => !behalten.has(i));
        dran = false;
        api.sperren(true);
        for (const i of weg) { offen.delete(i); karten[i] = neu[i]; }
        zeigen();
        await aufdecken(weg, 240);
        await warten(200);
        const { faktor, name } = tauschErgebnis(karten, vorteil);
        api.fertig(faktor, name ?? 'Kein Paar ab Buben');
      } },
    ];
  },

  // 30 verdeckte Felder mit Diamanten und Bomben, wie viele Bomben es sind, wählt man. Wo sie liegen, steht beim Start fest (mines.js). Nach jedem Diamanten kann man auszahlen oder das nächste Feld aufdecken.
  mines(feld, api) {
    const { von, bis, anfangs } = MINES.bomben, viele = (n) => `${n} ${n === 1 ? 'Diamant' : 'Diamanten'}`;
    feld.innerHTML = `<div class="minenfeld"><div class="minen" role="group" aria-label="Felder"></div>
      <div class="minenwahl"><label><b></b><input type="range" min="${von}" max="${bis}" value="${anfangs}" aria-label="Zahl der Bomben"></label><p><span></span> <b></b> <i></i></p></div></div>`;
    const regler = feld.querySelector('input'), [wahl, was, faktor, chance] = ['label b', 'p span', 'p b', 'p i'].map((w) => feld.querySelector(w));
    let bomben = anfangs, runde = null, laeuft = false; // runde bleibt nach dem Ende liegen, dann sieht man alle Felder
    const felder = Array.from({ length: MINES.felder }, (_, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.disabled = true;
      el.setAttribute('aria-label', `Feld ${i + 1}`);
      el.addEventListener('click', () => aufdecken(i));
      return el;
    });
    feld.querySelector('.minen').replaceChildren(...felder);
    function zeigen() {
      felder.forEach((el, i) => {
        const offen = runde?.offen.has(i), art = runde && (offen || !laeuft) ? (runde.bombe[i] ? 'bombe' : 'diamant') : '', klasse = `${art}${!offen ? '' : art === 'bombe' ? ' offen knall' : ' offen'}`;
        el.disabled = !laeuft;
        if (el.className === klasse) return;
        el.className = klasse;
        el.innerHTML = art ? VERBESSERUNGSBILD[art] : '';
        el.setAttribute('aria-label', `Feld ${i + 1}${art ? `: ${art === 'bombe' ? 'Bombe' : 'Diamant'}` : ''}`);
      });
    }
    function zeichnen() { // kommt mit jedem Takt, darum nur schreiben, was sich ändert
      const { hausvorteil = 0 } = api.zimmer();
      for (const [el, text] of [
        [wahl, `${bomben} Bomben`], [was, laeuft && runde.diamanten() ? 'Nächster Diamant' : 'Erster Diamant'],
        [faktor, faktorText(laeuft ? runde.naechster() : minesFaktor(hausvorteil, bomben, 1))], [chance, `Chance ${prozent(laeuft ? runde.chance() : minesChance(bomben, 1), 0)}`],
      ]) if (el.textContent !== text) el.textContent = text;
      regler.disabled = laeuft;
    }
    function aufdecken(i) {
      const art = laeuft && runde.aufdecken(i);
      if (!art) return;
      if (art === 'diamant') api.klang('diamant', runde.diamanten());
      if (runde.vorbei()) return schluss();
      zeigen();
      api.sagen(`${viele(runde.diamanten())}: ${faktorText(runde.faktor())}`);
      api.sperren(false); // auf dem Knopf steht, was man jetzt bekommt
    }
    function schluss() { // ausgezahlt, alle gefunden oder eine Bombe
      const mal = runde.faktor(), n = runde.diamanten();
      laeuft = false;
      zeigen();
      if (!mal) api.klang('bombe');
      api.fertig(mal, mal ? `${viele(n)} bei ${bomben} Bomben` : `Bombe beim ${n + 1}. Feld`);
    }
    regler.addEventListener('input', () => {
      bomben = Math.min(bis, Math.max(von, Math.round(Number(regler.value)) || von));
      runde = null;
      zeigen();
      zeichnen();
    });
    return Object.assign([
      { text: 'Starten', start: true, tun() {
        const e = api.einsetzen();
        if (!e) return;
        runde = minesRunde(e.vorteil, bomben);
        laeuft = true;
        zeigen();
        api.klang('hebel');
        api.sagen('Deck ein Feld auf');
        api.sperren(false);
      } },
      { text: () => (laeuft ? `${geld(api.einsatz * runde.faktor())} auszahlen` : 'Auszahlen'), warten: () => (laeuft && !runde.diamanten() ? 'Auszahlen' : ''), tun: schluss },
    ], { zeichnen });
  },

  // Das eigene Rennen ist dasselbe, auf das alle im Raum wetten. Der Klick beendet nur die Pause, wer gewinnt, meldet die Spiellogik.
  rennen(feld, api) {
    feld.innerHTML = `<div class="renner" role="group" aria-label="Auf wen setzt du?">${RENNEN.namen.map((name, i) => `<button type="button"><b style="background:#${RENNEN.farben[i].toString(16).padStart(6, '0')}">${i + 1}</b><span>${name}</span><small></small></button>`).join('')}</div>`;
    const zeilen = [...feld.querySelectorAll('button')];
    let tier = 0, uhr = null;
    function zeichnen() {
      const { rennen: r, hausvorteil } = api.zimmer(), lage = r?.folge ? api.lage() : null;
      api.raum({ tier, laeuft: !!uhr }); // im Raum schwebt ein Pfeil über ihm
      zeilen.forEach((el, i) => {
        const text = r ? `${faktorText(rennQuote(r.folge ? r.vorteil : hausvorteil, RENNEN.chancen[r.form[i]]))}${lage ? ` · ${lage[i]}.` : ''}` : '';
        if (el.lastElementChild.textContent !== text) el.lastElementChild.textContent = text;
        el.setAttribute('aria-pressed', i === tier);
        el.disabled = !!uhr;
        el.classList.toggle('vorne', lage?.[i] === 1);
      });
    }
    zeilen.forEach((el, i) => el.addEventListener('click', () => { tier = i; zeichnen(); }));
    return Object.assign([{ text: 'Start!', start: true, warten: () => (api.zimmer().rennen?.folge ? 'Rennen läuft …' : ''), tun() {
      const { rennen: r } = api.zimmer();
      if (!r || r.folge || !api.einsetzen()) return; // gerade eben von selbst gestartet: Darauf wettet niemand mehr, sonst hinge der Einsatz fest
      api.mitwetten(tier);
      api.sagen(`${RENNEN.namen[tier]} läuft für dich`);
      uhr = setInterval(() => { // läuft auch weiter, wenn man das Fenster schliesst
        const r = api.ausgang();
        if (!r) return api.raum({ tier, laeuft: true });
        clearInterval(uhr);
        uhr = null;
        api.raum({ tier });
        api.fertig(r.faktor, r.name);
        api.verpasst(); // das Fenster ist zu: Dann kommt das Ergebnis als Meldung
      }, 120);
    } }], { zeichnen });
  },
};

// Baut Spielfeld und Knöpfe. Knöpfe mit "start" gehen nur zwischen den Runden, die anderen nur während einer Runde. text darf eine Funktion sein, wenn er sich während der Runde ändert.
const beschriftung = ({ text }) => (typeof text === 'function' ? text() : text);
export function spielBauen(art, { feld, knoepfe, ergebnis, einsetzen, abrechnen, klang, design, ...mehr }) {
  let zustand = 'bereit'; // bereit, laeuft (keine Eingabe), dran (Spieler entscheidet)
  const api = {
    ...mehr, klang, design,
    sagen(text) { ergebnis.className = 'ergebnis'; ergebnis.textContent = text; },
    einsetzen() { const e = einsetzen(); if (e) zustand = 'laeuft'; api.einsatz = e?.betrag; return e; },
    sperren(ja) { zustand = ja ? 'laeuft' : 'dran'; aktualisieren(); },
    fertig(faktor, name) {
      zustand = 'bereit';
      const betrag = api.einsatz, gewinn = abrechnen(faktor);
      ergebnis.className = `ergebnis${faktor > 1 ? ' gewonnen' : ''}`;
      ergebnis.textContent = faktor > 1 ? `${name === 'Gewonnen' ? '' : `${name}: `}${geld(gewinn)} gewonnen` : faktor === 1 ? `${name}, ${geld(betrag)} zurück` : faktor > 0 ? `${name}: ${geld(gewinn)} von ${geld(betrag)} zurück` : `${name ? `${name}. ` : ''}Kein Gewinn, ${geld(betrag)} eingesetzt`;
      aktualisieren();
    },
  };
  let genug = true;
  const teile = BAUEN[art](feld, api), liste = teile.map((k) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'haupt gross';
    el.textContent = beschriftung(k);
    el.addEventListener('click', () => { if (zustand === (k.start ? 'bereit' : 'dran')) { k.tun(); aktualisieren(); } });
    return { ...k, el };
  });
  knoepfe.replaceChildren(...liste.map((k) => k.el));
  api.sagen('Wähle deinen Einsatz.');
  function aktualisieren(hatGeld = genug) {
    genug = hatGeld;
    teile.zeichnen?.();
    for (const k of liste) {
      const wartet = k.warten?.();
      k.el.disabled = !!wartet || (k.start ? zustand !== 'bereit' || !genug : zustand !== 'dran');
      const text = wartet || (k.start && zustand === 'bereit' && !genug ? 'Zu wenig in der Kasse' : beschriftung(k));
      if (k.el.textContent !== text) k.el.textContent = text;
    }
  }
  return { art, aktualisieren };
}
