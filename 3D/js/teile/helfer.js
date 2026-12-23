// Gemeinsame Helfer für die 3D-Teile.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';

// Kopie aus Batverse (js/kern/basis.js)
export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.repeat.set(rx, ry);
  return t;
}

const MATT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const LACK = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 });
const LICHT = new THREE.MeshBasicMaterial({ vertexColors: true });

// Fasst alle einfarbigen Teile unter "wurzel" zu höchstens zwei Netzen zusammen (beleuchtet, leuchtend).
// Die Farben wandern in die Eckpunkte. Das spart sehr viele Zeichenaufrufe. Teile mit Textur bleiben einzeln.
export function zusammenfassen(wurzel, { ausser = [], glanz = false } = {}) {
  wurzel.updateWorldMatrix(true, true);
  const zurueck = wurzel.matrixWorld.clone().invert();
  const gruppe = new THREE.Group(), matt = [], licht = [];
  const sammeln = (o) => {
    if (ausser.includes(o)) return;
    if (o.isMesh) {
      const matrix = zurueck.clone().multiply(o.matrixWorld);
      if (o.material.map) {
        const einzeln = new THREE.Mesh(o.geometry, o.material);
        matrix.decompose(einzeln.position, einzeln.quaternion, einzeln.scale);
        einzeln.userData = o.userData;
        gruppe.add(einzeln);
      } else {
        const roh = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), geo = new THREE.BufferGeometry();
        geo.setAttribute('position', roh.attributes.position);
        geo.setAttribute('normal', roh.attributes.normal);
        geo.applyMatrix4(matrix);
        const n = geo.attributes.position.count, farben = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) o.material.color.toArray(farben, i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
        (o.material.isMeshBasicMaterial ? licht : matt).push(geo);
      }
    }
    o.children.forEach(sammeln);
  };
  sammeln(wurzel);
  if (matt.length) gruppe.add(new THREE.Mesh(mergeGeometries(matt), glanz ? LACK : MATT));
  if (licht.length) gruppe.add(new THREE.Mesh(mergeGeometries(licht), LICHT));
  return gruppe;
}
