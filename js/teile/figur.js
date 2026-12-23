// Kopie aus Batverse (js/spieler/figur.js), als Modul. Modelle unverändert.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';

const FIGUR_STD = { haut: 0xe0b48c, haar: 0x2a1a10, oberteil: 0x22324a, hose: 0x2a2c30, schuhe: 0x15161a, frisur: 0, bart: false, schulter: 1, bauch: 1, groesse: 1 };
// Koerperbau (Nicolas 2026-11-19: "alle Figuren sehen gleich aus – Batman und Bruce etwas breitere Schultern"): schulter (Breite, ab 1,05 mit Schulterpartie, Arme weiter aussen),
// bauch (Tiefe und Bauchwoelbung), groesse (ganze Figur skaliert, nur fuer Nebenfiguren; Augenhoehe 1,62 m gilt bei 1)
function figurGesicht(o) { return canvasTex(128, 128, (c, w, h) => { const hx = "#" + o.haut.toString(16).padStart(6, "0"); c.fillStyle = hx; c.fillRect(0, 0, w, h);
  c.fillStyle = "#ffffff"; for (const x of [44, 84]) { c.beginPath(); c.ellipse(x, 58, 10, 12, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = "#2a1e16"; for (const x of [46, 82]) { c.beginPath(); c.arc(x, 60, 6, 0, Math.PI * 2); c.fill(); } c.fillStyle = "#fff"; for (const x of [48, 84]) { c.beginPath(); c.arc(x, 57, 2, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = "#" + o.haar.toString(16).padStart(6, "0"); c.lineWidth = 5; c.lineCap = "round"; for (const [x0, x1] of [[34, 54], [74, 94]]) { c.beginPath(); c.moveTo(x0, 42); c.lineTo(x1, 40); c.stroke(); }   // Brauen
  c.strokeStyle = "#7a3a2a"; c.lineWidth = 4; c.beginPath(); c.moveTo(52, 90); c.quadraticCurveTo(64, 98, 76, 90); c.stroke();   // Mund
  c.fillStyle = "rgba(200,90,70,.18)"; for (const x of [36, 92]) { c.beginPath(); c.arc(x, 78, 8, 0, Math.PI * 2); c.fill(); }   // Wangen
  if (o.bart) { c.fillStyle = "rgba(40,26,16,.55)"; c.beginPath(); c.ellipse(64, 100, 34, 22, 0, 0, Math.PI); c.fill(); } }); }
export function buildFigur(o = {}) { o = { ...FIGUR_STD, ...o }; const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }), haut = M(o.haut), haar = M(o.haar), ober = M(o.oberteil), hose = M(o.hose), schuh = M(o.schuhe);
  const cap = (m, r, l, par, y = -l / 2 - r) => { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); k.position.y = y; k.castShadow = true; par.add(k); return k; };
  const gelenk = (par, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); par.add(j); return j; };
  const S = o.schulter, Bb = o.bauch; const rumpf = gelenk(g, 0, 0.95, 0); { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 4, 12), ober); b.scale.set(0.92 + 0.08 * S, 1, 0.72 * (0.9 + 0.1 * Bb)); b.position.y = 0.3; b.castShadow = true; rumpf.add(b);
    if (S > 1.04) { const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5 * S - 0.4, 4, 10), ober); sp.rotation.z = Math.PI / 2; sp.scale.set(1, 1, 0.78); sp.position.y = 0.47; sp.castShadow = true; rumpf.add(sp);   // Schulterpartie (V-Form)
      const br = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), ober); br.scale.set(S * 1.05, 0.75, 0.62); br.position.set(0, 0.38, -0.03); rumpf.add(br); }   // Brust
    if (Bb > 1.05) { const bu = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), ober); bu.scale.set(1.05, 0.95, 0.75 * Bb); bu.position.set(0, 0.17, -0.05); bu.castShadow = true; rumpf.add(bu); }   // Bauch
    const bk = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.08, 4, 12), hose); bk.scale.set(1.05, 1, 0.75); bk.position.y = 0.0; rumpf.add(bk); }   // Oberkoerper, Becken
  const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), haut); hals.position.y = 0.64; rumpf.add(hals);
  const kopf = gelenk(rumpf, 0, 0.7, 0); kopf.scale.setScalar(1.18); { const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), haut);   // Schaedel (war als Material-Liste ohne Gruppen unsichtbar: Hinterkopf fehlte, Nicolas 2026-11-19 Bild "Kopf")
    k.scale.set(1, 1.12, 1); k.position.y = 0.14; k.castShadow = true; kopf.add(k);
    const ges = new THREE.Mesh(new THREE.SphereGeometry(0.151, 20, 16, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.2, Math.PI * 0.55), new THREE.MeshStandardMaterial({ map: figurGesicht(o), roughness: 0.8 })); ges.scale.set(1, 1.12, 1); ges.position.y = 0.14; ges.rotation.y = 0; kopf.add(ges);   // Gesicht vorne (-z)
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), haut); e.scale.set(0.6, 1, 1); e.position.set(sx * 0.148, 0.14, 0.01); kopf.add(e); }   // Ohren
    const fr = o.frisur, hm = haar; if (fr === 0) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.158, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), hm); h.scale.set(1, 1.12, 1); h.position.y = 0.15; h.rotation.x = 0.3; kopf.add(h); }   // kurz (nach hinten gekippt, Stirn frei)
    else if (fr === 1) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.162, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hm); h.scale.set(1.02, 1.14, 1.05); h.position.y = 0.15; h.rotation.x = 0.55; kopf.add(h); const z = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), hm); z.position.set(0, 0.0, 0.14); kopf.add(z); }   // lang mit Zopf
    else if (fr === 2) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), hm); h.scale.set(1.1, 0.9, 1.1); h.position.y = 0.26; kopf.add(h); }   // Locken
    // fr 3: Glatze
  }
  const arm = (sx) => { const s = gelenk(rumpf, sx * 0.25 * (0.6 + 0.4 * S), 0.5, 0); cap(ober, 0.065, 0.2, s); const e = gelenk(s, 0, -0.33, 0); cap(haut, 0.055, 0.2, e); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), haut); hd.position.y = -0.36; e.add(hd); return [s, e]; };
  const bein = (sx) => { const h = gelenk(rumpf, sx * 0.1, -0.06, 0); cap(hose, 0.08, 0.3, h); const k = gelenk(h, 0, -0.44, 0); cap(hose, 0.07, 0.3, k); const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), schuh); f.position.set(0, -0.45, -0.04); f.castShadow = true; k.add(f); return [h, k]; };
  const [armL, uaL] = arm(-1), [armR, uaR] = arm(1), [beinL, knieL] = bein(-1), [beinR, knieR] = bein(1);
  if (o.groesse !== 1) g.scale.setScalar(o.groesse); g.userData = { kopf, rumpf, armL, armR, unterarmL: uaL, unterarmR: uaR, beinL, beinR, knieL, knieR, phase: 0 }; g.name = "Spielfigur"; return g; }
// Personal aus js/gotham/gotham-casino.js
export const FIG_PERSONAL = {
  croupier: [{ oberteil: 0x111214, hose: 0x111214, schuhe: 0x0b0b0c, haar: 0x2a1a10, frisur: 0, schulter: 1.05 }, { haut: 0xd8a880, oberteil: 0x111214, hose: 0x111214, haar: 0xb03a20, frisur: 1, schulter: 0.9, groesse: 0.97 }, { haut: 0x8a5a3a, oberteil: 0x111214, hose: 0x111214, haar: 0x1a1a1a, frisur: 2 }],
  kasse: [{ oberteil: 0x6a1420, hose: 0x111214, haar: 0x3a2414, frisur: 1, schulter: 0.9, groesse: 0.96 }, { haut: 0xc68a60, oberteil: 0x6a1420, hose: 0x111214, haar: 0x0e0a08, frisur: 0 }],
  security: [{ oberteil: 0x1b2c4f, hose: 0x1b2c4f, schuhe: 0x0b0b0c, haar: 0x2a1a10, frisur: 0, schulter: 1.12 }, { haut: 0xb07850, oberteil: 0x1b2c4f, hose: 0x1b2c4f, schuhe: 0x0b0b0c, haar: 0x0e0a08, frisur: 3, bart: true, schulter: 1.15 }],
};
