// Kopie aus Batverse (js/ui/jetons.js), als Modul. Modelle unverändert.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';

const JET_DEN = [["jeton-10000", 10000, "#6a2bb0", "#f2d36b", "10K"], ["jeton-1000", 1000, "#17181c", "#d4a640", "1K"], ["jeton-100", 100, "#c21d2b", "#ffffff", "100"], ["jeton-10", 10, "#2266cc", "#ffffff", "10"]];
const JTN = { tex: {} };
function jetTex(den) { const T = JTN.tex[den]; if (T) return T; const d = JET_DEN.find(q => q[1] === den), [, , col, edge, txt] = d;
  const face = canvasTex(128, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.save(); c.translate(64, 64); c.fillStyle = edge;
    for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.fillRect(-8, -63, 16, 17); } c.restore();
    c.beginPath(); c.arc(64, 64, 40, 0, 7); c.fillStyle = col; c.fill(); c.setLineDash([12, 7]); c.lineWidth = 5; c.strokeStyle = edge; c.stroke(); c.setLineDash([]);
    c.fillStyle = den === 1000 ? "#f2d36b" : "#fff"; c.font = "bold " + (txt.length > 2 ? 30 : 36) + "px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 64, 66); });
  const side = canvasTex(128, 8, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = edge; for (let k = 0; k < 8; k++) c.fillRect(k * 16 + 4, 0, 8, h); });
  side.wrapS = side.wrapT = THREE.RepeatWrapping;
  return JTN.tex[den] = { face, side, col }; }
// Stapel aus n Jetons (Radius 2 cm, 3,6 mm dick), Boden bei y 0; eine Zylinder-Masche, Rand wiederholt sich je Jeton
function jetStack(den, n = 1, s = 1) { const t = jetTex(den), r = 0.02 * s, h = 0.0036 * s * n, side = t.side.clone(); side.repeat.set(1, n); side.needsUpdate = true;
  const fm = new THREE.MeshStandardMaterial({ map: t.face, roughness: 0.45 }), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), [new THREE.MeshStandardMaterial({ map: side, roughness: 0.5 }), fm, fm]);
  m.geometry.translate(0, h / 2, 0); m.castShadow = true; return m; }
// mehrere Stapel als Gruppe: [[den, n, x, z], ...]
export function jetStacks(list, s = 1) { const g = new THREE.Group(); for (const [den, n, x, z] of list) { const m = jetStack(den, n, s); m.position.set(x, 0, z); m.rotation.y = (x * 37 + z * 11) % 6; g.add(m); } return g; }
