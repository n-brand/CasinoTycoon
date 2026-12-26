// Bühne für Tests der Halle ohne Browser: ein Renderer, der nur zählt, und gerade so viel DOM, wie halle.js braucht. Vor halle.js laden.
import { register } from 'node:module';

const drei = new URL('../lib/three.module.min.js', import.meta.url).href;
const huelle = `
import * as T from ${JSON.stringify(drei)};
export * from ${JSON.stringify(drei)};
const B = globalThis.BUEHNE;
const zaehlen = (menge, ding) => { if (menge.has(ding)) return; menge.add(ding); const weg = () => { menge.delete(ding); ding.removeEventListener('dispose', weg); }; ding.addEventListener('dispose', weg); };
export class WebGLRenderer {
  constructor() { this.domElement = document.createElement('canvas'); this.info = {}; }
  setAnimationLoop(f) { B.schleife = f; }
  setPixelRatio(n) { B.punkte = n; }
  setSize() {} compile() {}
  render(szene, kamera) { // wie im Browser: Was gezeichnet wird, liegt danach auf der Grafikkarte, bis es jemand freigibt
    szene.updateMatrixWorld();
    Object.assign(B, { szene, kamera, aufrufe: 0, dreiecke: 0, gezeichnet: B.gezeichnet + 1 });
    szene.traverseVisible((o) => {
      if (!(o.isMesh || o.isSprite || o.isPoints)) return;
      if (o.geometry) zaehlen(B.formen, o.geometry);
      if (o.isSkinnedMesh && !o.skeleton.boneTexture) o.skeleton.computeBoneTexture();
      for (const m of [o.material].flat()) for (const bild of [m.map, m.emissiveMap, o.skeleton?.boneTexture]) if (bild) zaehlen(B.bilder, bild);
      B.aufrufe++;
      if (o.isMesh) B.dreiecke += Math.min(o.geometry.drawRange.count, o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1);
    });
  }
}`;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(`data:text/javascript,${encodeURIComponent(huelle)}`)} : name, kontext);`)}`);

const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
function element(name) {
  const kinder = [], e = { style: { setProperty() {} }, dataset: {}, width: 0, height: 0, classList: { add() {}, remove() {}, toggle() {} }, children: kinder, append(...k) { for (const x of k) x.eltern = e; kinder.push(...k); }, remove() { const l = e.eltern?.children; if (l?.includes(e)) l.splice(l.indexOf(e), 1); }, setAttribute() {}, addEventListener(art, f) { (e.hoerer ??= {})[art] = f; }, click() { e.hoerer.click({}); }, contains: (x) => x === e || kinder.some((k) => k.contains(x)), getBoundingClientRect: () => ({ left: 0, top: 0 }), texte: [] };
  if (name === 'canvas') { // schreibt mit, was darauf steht
    const c = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t) => { e.texte.push(String(t)); e.texte.splice(0, e.texte.length - 12); } : k === Symbol.toPrimitive ? () => 0 : nichts), set: () => true });
    e.getContext = () => c;
  } else Object.defineProperty(e, 'innerHTML', { set(h) { kinder.length = 0; for (const _ of h.match(/<(b|span|p)>/g) ?? []) kinder.push(element()); } });
  return e;
}
export const B = globalThis.BUEHNE = { formen: new Set(), bilder: new Set(), schleife: null, szene: null, aufrufe: 0, dreiecke: 0, gezeichnet: 0, punkte: 0, anpassen: null }; // punkte: Bildpunkte je CSS-Pixel, gezeichnet: Bilder bisher, anpassen(): dem Raum melden, dass behaelter eine andere Grösse hat
export const bewegung = { matches: false }; // true = der Browser meldet „weniger Bewegung“
let uhr = 1000;
Object.assign(globalThis, { document: { createElement: element }, matchMedia: () => bewegung, ResizeObserver: class { constructor(f) { B.anpassen = f; } observe() {} }, IntersectionObserver: class { constructor(f) { this.melden = f; } observe() { this.melden([{ isIntersecting: true }]); } }, devicePixelRatio: 1 });
performance.now = () => uhr;
export const behaelter = Object.assign(element('div'), { clientWidth: 1600, clientHeight: 900 });
// Bilder zeichnen, sekunden lang in Schritten von dt. je: nach jedem Bild
export function laufen(sekunden, { dt = 1 / 30, je } = {}) { for (let t = dt; t < sekunden + dt / 2; t += dt) { uhr += dt * 1000; B.schleife(uhr); je?.(t); } }
