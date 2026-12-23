// Kleiner lokaler Server ohne Abhängigkeiten: node tools/server.js [Port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 4195; // nicht 4190: Browser sperren diesen Port
const typen = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

createServer(async (anfrage, antwort) => {
  try {
    const pfad = decodeURIComponent(new URL(anfrage.url, 'http://localhost').pathname);
    const datei = normalize(join(wurzel, pfad.endsWith('/') ? `${pfad}index.html` : pfad));
    if (!datei.startsWith(wurzel) || datei.slice(wurzel.length).split(sep).some((t) => t.startsWith('.'))) throw new Error();
    if ((await stat(datei)).isDirectory()) {
      antwort.writeHead(302, { Location: `${pfad}/` }).end();
      return;
    }
    const inhalt = await readFile(datei);
    antwort.writeHead(200, { 'Content-Type': typen[extname(datei)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404).end('Nicht gefunden');
  }
}).listen(port, '127.0.0.1', () => console.log(`CasinoTycoon: http://localhost:${port}`));
