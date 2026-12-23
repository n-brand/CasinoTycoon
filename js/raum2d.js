// Das Hinterzimmer in 2D: für Browser ohne 3D und unter /?2d. Gleiche Schnittstelle wie halle.js.
import * as sp from './spiel.js';
import { SYMBOLE } from './balance.js';
import { WALZENBILD, VERBESSERUNGSBILD, gastBild } from './symbole.js';

const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const zahl = (n, stellen = 0) => n.toLocaleString('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const setzen = (el, text) => { if (el.textContent !== text) el.textContent = text; };

export function raum2dBauen(behaelter) {
  behaelter.classList.add('flach');
  behaelter.innerHTML = '<div class="wand"><div class="schild">Hinterzimmer</div><div class="regal"></div><div class="team"></div></div><div class="boden"></div><div class="warteschlange"></div>';
  const [schild, regal, team, boden, schlange] = ['schild', 'regal', 'team', 'boden', 'warteschlange'].map((k) => behaelter.querySelector(`.${k}`));
  const plaetze = [];

  function platzAnlegen() {
    const el = document.createElement('div');
    el.className = 'platz';
    el.innerHTML = '<div class="geraet"><div class="fensterchen"><i></i><i></i><i></i></div></div><div class="gast"></div><span class="bilanz"></span>';
    boden.append(el);
    const platz = { el, gast: el.querySelector('.gast'), bilanz: el.querySelector('.bilanz'), bilder: [...el.querySelectorAll('i')], gastId: null };
    platz.bilder.forEach((b) => { b.innerHTML = WALZENBILD[SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id]; });
    plaetze.push(platz);
  }

  return {
    atmosphaere: false,
    eigenerAutomat() {},
    eigeneRunde() {},
    zeichnen(s) {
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
      const wartend = s.gaeste.filter((g) => g.platz < 0), ids = wartend.map((g) => g.id).join();
      if (schlange.dataset.ids !== ids) {
        schlange.dataset.ids = ids;
        schlange.innerHTML = wartend.map((g) => gastBild(g.id)).join('');
      }
      schild.style.setProperty('--licht', s.stufen.werbung / 10);
      if (regal.childElementCount !== s.stufen.getraenke) regal.innerHTML = '<i></i>'.repeat(s.stufen.getraenke);
      if (team.childElementCount !== s.stufen.personal) team.innerHTML = `<b>${VERBESSERUNGSBILD.personal}</b>`.repeat(s.stufen.personal);
    },
    ereignis(e) {
      const p = e.art === 'runde' && plaetze[e.gast.platz];
      if (!p) return;
      e.walzen.forEach((id, i) => { p.bilder[i].innerHTML = WALZENBILD[id]; });
      p.el.classList.toggle('gewinn', e.gewinn > 0);
      if (ruhig.matches) return;
      const plus = document.createElement('span');
      plus.className = 'plusGeld';
      plus.textContent = `+${zahl(e.einnahme, e.einnahme < 10 ? 1 : 0)}`;
      plus.addEventListener('animationend', () => plus.remove());
      p.el.append(plus);
    },
  };
}
