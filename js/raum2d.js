// Das angezeigte Zimmer in 2D: für Browser ohne 3D und unter /?2d. Gleiche Schnittstelle wie halle.js.
import * as sp from './spiel.js';
import { SYMBOLE, ZIMMER } from './balance.js';
import { zahl } from './zahlen.js';
import { WALZENBILD, VERBESSERUNGSBILD, gastBild } from './symbole.js';

const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const aussehen = (g) => gastBild(g.person?.id ?? g.id, g.vip); // dieselbe Person sieht in jedem Zimmer gleich aus

export function raum2dBauen(behaelter) {
  behaelter.classList.add('flach');
  behaelter.innerHTML = '<div class="wand"><div class="schild"></div><div class="regal"></div><div class="team"></div></div><div class="boden"></div><div class="warteschlange"></div>';
  const [schild, regal, team, boden, schlange] = ['schild', 'regal', 'team', 'boden', 'warteschlange'].map((k) => behaelter.querySelector(`.${k}`));
  const plaetze = [];
  let raum = -1, wartend = [];
  schlange.addEventListener('click', (e) => { const g = wartend[[...schlange.children].indexOf(e.target.closest('svg'))]; if (g?.person && !g.dia) schnittstelle.beiKlick?.(g.person); });

  function platzAnlegen() {
    const el = document.createElement('div');
    el.className = 'platz';
    el.innerHTML = `<div class="geraet">${ZIMMER[raum].spiel === 'automat' ? '<div class="fensterchen"><i></i><i></i><i></i></div>' : '<div class="kurz"></div>'}</div><div class="gast"></div><span class="bilanz"></span>`;
    boden.append(el);
    el.addEventListener('click', () => { if (platz.person) schnittstelle.beiKlick?.(platz.person); });
    const platz = { el, gast: el.querySelector('.gast'), bilanz: el.querySelector('.bilanz'), bilder: [...el.querySelectorAll('i')], kurz: el.querySelector('.kurz'), gastId: null };
    platz.bilder.forEach((b) => { b.innerHTML = WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id]; });
    plaetze.push(platz);
  }

  const schnittstelle = {
    atmosphaere: false,
    eigenerAutomat() {},
    eigeneRunde() {},
    anhalten() {},
    platzMachen() {}, // macht hier das Stylesheet
    personImBild: () => false, // hier läuft niemand hinaus
    zeichnen(s) {
      const z = s.zimmer[s.aktuell], n = sp.sitze(s, s.aktuell);
      if (raum !== s.aktuell) {
        raum = s.aktuell;
        boden.replaceChildren();
        plaetze.length = 0;
        schild.textContent = ZIMMER[raum].name;
      }
      while (plaetze.length < n) platzAnlegen();
      while (plaetze.length > n) plaetze.pop().el.remove();
      const amPlatz = new Map(z.gaeste.filter((g) => g.platz >= 0).map((g) => [g.platz, g]));
      plaetze.forEach((p, i) => {
        const g = amPlatz.get(i);
        p.person = g?.dia ? null : g?.person;
        if (p.gastId !== (g?.id ?? null)) {
          p.gastId = g?.id ?? null;
          p.gast.innerHTML = g ? aussehen(g) : '';
          p.el.classList.toggle('besetzt', !!g);
        }
        setzen(p.bilanz, g && ZIMMER[raum].art === 'service' ? 'besetzt' : g ? `${g.vip ? 'VIP ' : ''}${g.bilanz > 0 ? '+' : ''}${zahl(g.bilanz)}` : 'frei');
        p.bilanz.classList.toggle('plus', !!g && g.bilanz > 0);
      });
      wartend = z.gaeste.filter((g) => g.platz < 0);
      const ids = wartend.map((g) => g.id).join();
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
