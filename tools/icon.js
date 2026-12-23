// Zeichnet das App-Icon (Jeton mit Sieben) als PNG: node tools/icon.js
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const SIEBEN = [[-0.2, -0.24], [0.21, -0.24], [0.21, -0.15], [0.02, 0.25], [-0.11, 0.25], [0.07, -0.13], [-0.2, -0.13]];
const innen = (x, y) => SIEBEN.reduce((drin, [x1, y1], i) => {
  const [x2, y2] = SIEBEN[(i + 1) % SIEBEN.length];
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !drin : drin;
}, false);

function farbe(x, y) { // Mitte = 0, Rand = 0.5
  const r = Math.hypot(x, y), sektor = (Math.atan2(y, x) / Math.PI) * 4 + 8.5;
  if (r > 0.4) return [18, 48, 43];
  if (r > 0.31) return Math.floor(sektor) % 2 ? [243, 232, 207] : [193, 58, 46];
  if (r > 0.285) return [243, 232, 207];
  return innen(x * 1.35, y * 1.35) ? [232, 178, 74] : [193, 58, 46];
}

function png(n) {
  const roh = Buffer.alloc(n * (n * 3 + 1)), F = 4;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const summe = [0, 0, 0];
    for (let a = 0; a < F * F; a++) {
      const c = farbe((x + ((a % F) + 0.5) / F) / n - 0.5, (y + (Math.floor(a / F) + 0.5) / F) / n - 0.5);
      for (let k = 0; k < 3; k++) summe[k] += c[k];
    }
    for (let k = 0; k < 3; k++) roh[y * (n * 3 + 1) + 1 + x * 3 + k] = Math.round(summe[k] / (F * F));
  }
  const block = (typ, daten) => {
    const kern = Buffer.concat([Buffer.from(typ), daten]), laenge = Buffer.alloc(4), pruef = Buffer.alloc(4);
    laenge.writeUInt32BE(daten.length); pruef.writeUInt32BE(crc32(kern));
    return Buffer.concat([laenge, kern, pruef]);
  };
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(n, 0); kopf.writeUInt32BE(n, 4); kopf[8] = 8; kopf[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block('IHDR', kopf), block('IDAT', deflateSync(roh)), block('IEND', Buffer.alloc(0))]);
}
for (const n of [192, 512]) writeFileSync(new URL(`../icon-${n}.png`, import.meta.url), png(n));
