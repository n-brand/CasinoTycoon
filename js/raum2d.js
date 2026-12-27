// Das angezeigte Zimmer in 2D: für Browser ohne 3D und unter /?2d. Gleiche Schnittstelle wie halle.js.
import * as sp from './spiel.js';
import { SYMBOLE, ZIMMER, RENNEN } from './balance.js';
import { rennplan, bahnmass } from './rennen.js';
import { rennQuote } from './spiele.js';
import { zahl, faktorText } from './zahlen.js';
import { WALZENBILD, VERBESSERUNGSBILD, gastBild } from './symbole.js';

const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const aussehen = (g) => gastBild(g.person?.id ?? g.id, g.vip); // dieselbe Person sieht in jedem Zimmer gleich aus

export function raum2dBauen(behaelter) {
  behaelter.classList.add('flach');
  behaelter.innerHTML = '<div class="wand"><div class="schild"></div><div class="regal"></div><div class="team"></div></div><div class="bahnen" hidden></div><div class="boden"></div><div class="warteschlange"></div>';
  const [schild, regal, team, bahnen, boden, schlange] = ['schild', 'regal', 'team', 'bahnen', 'boden', 'warteschlange'].map((k) => behaelter.querySelector(`.${k}`));
  const plaetze = [];
  let raum = -1, id = ''; // gezeigtes Zimmer und was darin steht, nach einem Neuanfang kann das ein anderes Spiel sein
  function platzAnlegen() {
    const el = document.createElement('div');
    el.className = 'platz';
    el.innerHTML = `<div class="geraet">${ZIMMER[raum].spiel === 'automat' ? '<div class="fensterchen"><i></i><i></i><i></i></div>' : '<div class="kurz"></div>'}</div><div class="gast"></div><span class="bilanz"></span>`;
    boden.append(el);
    const platz = { el, gast: el.querySelector('.gast'), bilanz: el.querySelector('.bilanz'), bilder: [...el.querySelectorAll('i')], kurz: el.querySelector('.kurz'), gastId: null };
    platz.bilder.forEach((b) => { b.innerHTML = WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id]; });
    plaetze.push(platz);
  }

  // Pferderennen: sechs Bahnen, auf denen die Tiere nach rechts laufen. Es ist dasselbe Rennen, das auch die 3D-Ansicht zeigt (rennen.js).
  bahnen.innerHTML = RENNEN.namen.map((name, i) => `<div><b style="background:#${RENNEN.farben[i].toString(16).padStart(6, '0')}">${i + 1}</b><span></span><i title="${name}"><em>${VERBESSERUNGSBILD.pferd}</em></i></div>`).join('');
  const spuren = [...bahnen.children].map((el) => ({ el, quote: el.children[1], tier: el.querySelector('em') }));
  let lauf = null, rang = null; // lauf: { rennen: aus dem Spielstand, plan }
  function rennenZeichnen({ rennen: r, groesse, hausvorteil }, dauer) {
    const da = r?.folge ? r : r?.letztes, stand = r ? (r.stand - RENNEN.pause) / (1 - RENNEN.pause) : 0, sekunden = dauer * (1 - RENNEN.pause);
    if (da && lauf?.saat !== da.saat) lauf = { saat: da.saat, plan: rennplan({ ...bahnmass(groesse), folge: da.folge, saat: da.saat, sekunden, pause: dauer * RENNEN.pause, bahnen: [0, 1, 2, 3, 4, 5] }) };
    const weit = !r?.folge ? spuren.map(() => (da && r.stand < RENNEN.pause / 2 ? 1 : 0)) : lauf.plan.lage(stand * sekunden).map(({ p }) => Math.min(1, p / lauf.plan.ziel)); // in der Pause stehen sie erst noch im Ziel, dann wieder am Start
    const ziel = lauf && spuren.map((_, i) => lauf.plan.zielzeit(i));
    rang = r?.folge ? spuren.map((_, i) => 1 + spuren.filter((__, k) => (weit[i] < 1 || weit[k] < 1 ? weit[k] > weit[i] : ziel[k] < ziel[i])).length) : null;
    spuren.forEach(({ el, quote, tier }, i) => {
      setzen(quote, r ? faktorText(rennQuote(r.folge ? r.vorteil : hausvorteil, RENNEN.chancen[r.form[i]])) : '');
      tier.style.left = `${(weit[i] * 100).toFixed(1)}%`;
      el.classList.toggle('sieger', !!da && (rang ? rang[i] === 1 && weit[i] === 1 : weit[i] === 1 && da.folge[0] === i));
    });
  }

  const schnittstelle = {
    atmosphaere: false,
    rennlage: () => rang,
    nahansicht() {},
    rennwahl() {},
    anhalten() {},
    platzMachen() {}, // macht hier das Stylesheet
    ansichtWaehlen() {}, // hier bewegt sich nichts
    diaImBild: () => false, // hier läuft niemand hinaus
    diaNah: () => false,
    zeichnen(s) {
      const z = s.zimmer[s.aktuell], n = sp.sitze(s, s.aktuell);
      if (raum !== s.aktuell || id !== ZIMMER[raum].id) {
        raum = s.aktuell;
        id = ZIMMER[raum].id;
        boden.replaceChildren();
        plaetze.length = 0;
        schild.textContent = ZIMMER[raum].name;
      }
      bahnen.hidden = ZIMMER[raum].spiel !== 'rennen';
      if (!bahnen.hidden) rennenZeichnen(z, sp.rundenDauer(s, raum)); else rang = null;
      while (plaetze.length < n) platzAnlegen();
      while (plaetze.length > n) plaetze.pop().el.remove();
      const amPlatz = new Map(z.gaeste.filter((g) => g.platz >= 0).map((g) => [g.platz, g]));
      plaetze.forEach((p, i) => {
        const g = amPlatz.get(i);
        if (p.gastId !== (g?.id ?? null)) {
          p.gastId = g?.id ?? null;
          p.gast.innerHTML = g ? aussehen(g) : '';
          p.el.classList.toggle('besetzt', !!g);
        }
        setzen(p.bilanz, g && ZIMMER[raum].art === 'service' ? 'besetzt' : g ? `${g.vip ? 'VIP ' : ''}${g.bilanz > 0 ? '+' : ''}${zahl(g.bilanz)}` : 'frei');
        p.bilanz.classList.toggle('plus', !!g && g.bilanz > 0);
      });
      const wartend = z.gaeste.filter((g) => g.platz < 0), ids = wartend.map((g) => g.id).join();
      if (schlange.dataset.ids !== ids) {
        schlange.dataset.ids = ids;
        schlange.innerHTML = wartend.map(aussehen).join('');
      }
      schild.style.setProperty('--licht', z.stufen.werbung / 15);
      if (regal.childElementCount !== z.stufen.getraenke) regal.innerHTML = '<i></i>'.repeat(z.stufen.getraenke);
      if (team.childElementCount !== z.stufen.personal) team.innerHTML = `<b>${VERBESSERUNGSBILD.personal}</b>`.repeat(z.stufen.personal);
    },
    ereignis(e) {
      const p = e.art === 'runde' && e.zimmer === raum && plaetze[e.gast.platz];
      if (!p) return;
      e.ergebnis.walzen?.forEach((id, i) => { p.bilder[i].innerHTML = WALZENBILD[id]; });
      if (p.kurz) p.kurz.textContent = e.ergebnis.kurz;
      p.el.classList.toggle('gewinn', e.gewinn > e.einsatz);
      if (ruhig.matches || !e.einnahme) return;
      const plus = document.createElement('span');
      plus.className = 'plusGeld';
      plus.textContent = `+${zahl(e.einnahme, e.einnahme < 10 ? 1 : 0)}`;
      plus.addEventListener('animationend', () => plus.remove());
      p.el.append(plus);
    },
  };
  return schnittstelle;
}
