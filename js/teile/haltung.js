// Wie sich Figuren halten und bewegen: gehen, stehen, spielen. Setzt nur Gelenke und Hüfte, nie den Ort der Figur. Reine Rechnung ohne Three.js, geprüft in test/haltung.test.js.
// Drehung um x nach vorne ist positiv (Knie beugen sich negativ), links ist -x. Arme: [nach vorne, Unterarm nach innen, zur Seite, Ellbogen], für links gespiegelt.

export const GELENKE = ['rumpf', 'kopf', 'armL', 'armR', 'unterarmL', 'unterarmR', 'beinL', 'beinR', 'knieL', 'knieR'];
// Masse der Beine in Metern: Ansatz unter der Hüfte, Oberschenkel, Unterschenkel samt Schuh, Ferse hinter und Spitze vor dem Knöchel
export const MASSE = { ansatz: -0.03, schenkel: 0.43, wade: 0.49, ferse: 0.072, spitze: 0.178 };
const BEIN = MASSE.schenkel + MASSE.wade;
const AM_BODEN = 0.58; // so lange ist jeder Fuss am Boden, als Anteil eines Doppelschritts
const RAUM = 0.075; // so viel Platz braucht ein Bein unter dem Rock

const glatt = (t) => t * t * (3 - 2 * t);
const buckel = (u, mitte, breite) => (Math.abs(u - mitte) < breite ? 0.5 + 0.5 * Math.cos(Math.PI * (u - mitte) / breite) : 0);
const wuerfeln = (a, b) => a + Math.random() * (b - a);

const LOCKER = [0.03, 0.2, 0.09, 0.2], VORNE = [0.24, 0.8, 0.06, 0.78], VERSCHRAENKT = [0.62, 1.05, 0.14, 1.8];
// Grundhaltung je Rolle: linker Arm, rechter Arm
const ROLLEN = {
  stehen: [LOCKER, LOCKER],
  spielen: [[0.75, 0, 0, 0.35], [0.7, 0, 0, 0.35]],
  personal: [VORNE, VORNE],
  security: [VORNE, VORNE],
  eintreiber: [VERSCHRAENKT, VERSCHRAENKT],
  croupier: [[0.42, 0.3, 0.12, 0.85], [0.42, 0.3, 0.12, 0.85]],
};
// Wer etwas trägt, hält es immer gleich, auch beim Gehen und Spielen: Waffe quer vor der Brust (beide Hände), Stock oder Tasche links
const HALTEN = [[0.03, 0.74, 0.58, 2.245], [0.5, 1.3, 0.53, 1.65]], STOCK = [0.1, 0.15, 0.16, 0.52], TASCHE = [0.25, 0.55, 0.12, 1.25];
// Kleine Gesten zwischendurch: linker Arm, rechter Arm, Kopf (Neigung, Drehung). null = bleibt wie in der Grundhaltung.
const HUEFTE = [-0.12, 1.45, 0.7, 1.6];
const GESTEN = {
  stehen: [[null, HUEFTE], [HUEFTE, null], [HUEFTE, HUEFTE], [VERSCHRAENKT, VERSCHRAENKT], [VORNE, VORNE],
    [[0.75, 1.05, 0.1, 1.7], null, [-0.36, 0.28]], // auf die Uhr schauen
    [[0.4, 1.0, 0.04, 1.5], [0.92, 0.6, 0.02, 2.25], [-0.06, -0.1]], // Hand am Kinn
    [[0.3, 0.1, 0.16, 1.15], [0.45, 0.1, 0.16, 1.3]]], // redet mit den Händen
  security: [[null, [0.95, 0.45, 0.5, 2.3], [-0.08, -0.2]], [VERSCHRAENKT, VERSCHRAENKT]], // hört am Funkgerät
  personal: [[null, HUEFTE]],
  eintreiber: [[VORNE, VORNE], [[0.75, 1.05, 0.1, 1.7], null, [-0.36, 0.28]]],
};

// Ein Bein im Doppelschritt, u von 0 (Ferse setzt auf) bis 1: Winkel von Hüfte und Knie. Am Boden wandert der Fuss gleichmässig nach hinten, darum rutscht er nicht.
function schritt(u, weite) {
  u -= Math.floor(u);
  const vor = u < AM_BODEN ? 1 - 2 * u / AM_BODEN : 2 * glatt(Math.min(1, (u - AM_BODEN) / 0.36)) - 1;
  return [Math.asin(vor * Math.sin(weite)) + 0.03, -0.06 - 0.06 * weite * buckel(u, 0.13, 0.13) - (0.55 + 0.6 * weite) * buckel(u, 0.77, 0.215), u < AM_BODEN];
}
// So hoch muss die Hüfte liegen, damit dieses Bein mit Ferse oder Spitze gerade den Boden berührt
function hoehe([h, k]) {
  const s = h + k, { schenkel, wade, ferse, spitze } = MASSE;
  return schenkel * Math.cos(h) + wade * Math.cos(s) + Math.max(ferse * Math.sin(s), -spitze * Math.sin(s));
}

// Was die Figur trägt, steht in figur.js: merkmale { groesse, rock, stock, tasche, umhang, bewaffnet }. rock: { saum: Höhe, platz: so weit reicht er vorne und hinten }.
const leer = (f) => ({ wer: f.g?.userData.merkmale ?? f, takt: Math.random(), gang: 0, spiel: 0, uhr: Math.random() * 9, wechsel: wuerfeln(0, 4), seite: Math.random() < 0.5 ? -1 : 1, blick: [0, 0], geste: null, ist: null, weite: 0.4, hoch: BEIN - MASSE.ansatz });

// f.gelenke: die Gelenke, f.bewaffnet: beide Arme halten die Waffe. laeuft: Meter pro Sekunde, art: eine der ROLLEN, zug: 1 bis 0 nach jeder Runde (Hebel, Karten).
export function haltung(f, dt, { laeuft = 0, art = 'stehen', zug = 0, ruhig = false } = {}) {
  const G = f.gelenke, p = f.haltung ??= leer(f), { wer } = p, bewaffnet = f.bewaffnet ?? wer.bewaffnet, geht = laeuft > 0.05, spielt = art === 'spielen' && !geht;
  p.gang = Math.min(1, Math.max(0, p.gang + (geht ? dt : -dt) * 3)); // 0 = steht, 1 = geht
  p.spiel += ((spielt ? 1 : 0) - p.spiel) * (1 - Math.exp(-dt * 7));
  if (!ruhig) p.uhr += dt;

  // ---- Stehen: ab und zu das Gewicht verlagern, sich umsehen, eine Geste ----
  p.wechsel -= dt;
  if (p.wechsel <= 0 && !ruhig) {
    p.wechsel = wuerfeln(2.5, 6.5);
    p.seite = wuerfeln(0, 1) < 0.6 ? -p.seite : p.seite;
    p.blick = spielt || Math.random() < 0.3 ? [0, 0] : [wuerfeln(-0.14, 0.06), wuerfeln(-0.75, 0.75)];
    const wahl = GESTEN[art] ?? [];
    p.geste = !p.geste && wahl.length && Math.random() < 0.4 ? wahl[Math.floor(Math.random() * wahl.length)] : null;
  }
  const haelt = bewaffnet ? HALTEN : [wer.stock ? STOCK : wer.tasche ? TASCHE : null, null];
  const geste = geht || spielt || ruhig || bewaffnet ? null : p.geste, [links, rechts] = ROLLEN[art] ?? ROLLEN.stehen, last = ruhig || geht ? 0 : p.seite * (spielt ? 0.012 : 0.028);
  const [neigen, drehen] = ruhig || (geht && !bewaffnet) ? [0, 0] : geste?.[2] ?? p.blick; // wer bewacht, schaut sich auch im Gehen um
  const soll = [...(haelt[0] ?? geste?.[0] ?? links), ...(haelt[1] ?? geste?.[1] ?? rechts), neigen - (spielt ? 0.1 : 0), spielt ? drehen * 0.2 : drehen, last];
  if (!p.ist) { p.ist = soll; p.gang = geht ? 1 : 0; p.spiel = spielt ? 1 : 0; } // beim ersten Bild gleich in der richtigen Haltung
  const rate = 1 - Math.exp(-dt * (spielt ? 7 : 4.5));
  p.ist = p.ist.map((w, i) => w + Math.min(dt * 4.5, Math.max(-dt * 4.5, (soll[i] - w) * rate)));

  // ---- Gehen: Schrittlänge nach Tempo, die Beine geben auch die Höhe der Hüfte vor ----
  const gross = wer.groesse ?? 1;
  if (geht) {
    const ziel = Math.min(!wer.rock ? 0.66 : wer.rock.saum < -0.6 ? 0.3 : 0.5, // im Rock kürzere, dafür schnellere Schritte
      Math.asin(Math.min(0.75, (AM_BODEN * (0.6 + 0.48 * laeuft / gross)) / (2 * BEIN))));
    p.weite += (ziel - p.weite) * (1 - Math.exp(-dt * 8));
    p.takt += dt * laeuft / gross * AM_BODEN / (2 * BEIN * Math.sin(p.weite));
  }
  const { weite } = p, g = glatt(p.gang), s = 1 - g, w = p.takt * 2 * Math.PI, schwung = Math.cos(w) * g * (0.2 + weite * 0.6) * (wer.umhang ? 0.4 : 1), atmen = ruhig ? 0 : Math.sin(p.uhr * 1.6);
  const verlagert = p.ist[10], locker = Math.abs(verlagert) / 0.028 * (wer.rock ? 0.1 : 0.26); // das entlastete Bein ist leicht gebeugt
  const beine = [['L', p.takt, verlagert > 0 ? locker : 0, -1], ['R', p.takt + 0.5, verlagert < 0 ? locker : 0, 1]].map(([name, u, beugen, seite]) => {
    const [h, k, traegt] = schritt(u, weite), winkel = [h * g + beugen * 0.45 * s, k * g - beugen * s, traegt || g < 0.5], b = G[`bein${name}`].rotation;
    b.x = winkel[0];
    b.y = -seite * (0.06 + 0.1 * s); // Fussspitzen leicht nach aussen
    b.z = seite * 0.035 * s - verlagert * s / BEIN;
    G[`knie${name}`].rotation.x = winkel[1];
    return winkel;
  });
  // Nur das tragende Bein hebt die Hüfte. Beim Wechsel sind beide etwa gleich lang, der Rest wird weich ausgeglichen.
  const hoch = Math.max(...beine.filter((b) => b[2]).map(hoehe)) - MASSE.ansatz;
  p.hoch += (hoch - p.hoch) * (1 - Math.exp(-dt * 60));
  G.huefte.position.y = p.hoch;
  G.huefte.position.x = verlagert * s - 0.02 * Math.sin(w) * g;
  if (G.rock) { // Der Stoff gibt nach: so weit nach vorne und hinten, dass beide Beine darunter Platz haben
    const { saum, platz } = wer.rock, l = MASSE.ansatz - saum, vor = beine.map(([h, k]) => Math.min(l, MASSE.schenkel) * Math.sin(h) + Math.max(0, l - MASSE.schenkel) * Math.sin(h + k));
    const vorne = Math.max(...vor) + RAUM, hinten = RAUM - Math.min(...vor), halb = Math.max(platz, (vorne + hinten) / 2);
    G.rock.scale.z = halb / platz;
    G.rock.position.z = -Math.min(Math.max(0, vorne - halb), halb - hinten);
  }

  // ---- Oberkörper dreht gegen die Beine, der Kopf bleibt ruhig ----
  const r = G.rumpf.rotation, k = G.kopf.rotation;
  r.x = -(0.02 + 0.028 * laeuft) * g + 0.006 * atmen * s - 0.05 * p.spiel;
  r.y = 0.11 * Math.cos(w) * g + p.ist[9] * 0.18 * s;
  r.z = 0.025 * Math.sin(w) * g - verlagert * 0.9 * s;
  const umsehen = bewaffnet ? 1 : s;
  k.x = p.ist[8] * umsehen - r.x * 0.6;
  k.y = p.ist[9] * 0.82 * umsehen - r.y * g * 0.8;
  k.z = -r.z * 0.7;
  for (const [name, ab, seite] of [['L', 0, -1], ['R', 4, 1]]) {
    const a = G[`arm${name}`].rotation, [ax, ay, az, e] = p.ist.slice(ab, ab + 4), fest = haelt[ab / 4] !== null, i = fest ? 1 : s, j = fest ? 0 : g;
    const vor = seite * schwung * (!fest ? 1 : bewaffnet ? 0 : 0.08), reicht = art === 'croupier' && seite > 0 ? zug * s : 0;
    a.x = ax * i + vor + (seite > 0 && !fest ? zug * 0.8 * p.spiel : 0) + reicht * 0.35;
    a.y = seite * (ay * i + 0.12 * j);
    a.z = seite * (az * i + 0.1 * j + (fest ? 0 : 0.006 * atmen * s));
    G[`unterarm${name}`].rotation.x = e * i + (0.24 + 0.35 * Math.max(0, vor) + 0.15 * weite) * j - reicht * 0.5;
  }
}
