// Zuerst Netz, sonst Zwischenspeicher: online immer aktuell, offline spielbar.
const SPEICHER = 'casinotycoon-42';
const DATEIEN = [
  './', 'index.html', 'style.css', 'geraete.css', 'spielwahl.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'js/main.js', 'js/mines.js', 'js/medaillen.js', 'js/anzeige.js', 'js/symbole.js', 'js/raumbilder.js', 'js/spielwahl.js', 'js/ton.js', 'js/musik.js', 'js/klavier.js', 'js/spiel.js', 'js/automat.js', 'js/balance.js', 'js/aussehen.js', 'js/erfolge.js', 'js/speicher.js', 'js/zahlen.js', 'js/zeitung.js', 'js/spiele.js', 'js/poker.js', 'js/rennen.js', 'js/selbstspielen.js',
  'js/raum2d.js', 'js/halle.js', 'js/schaerfe.js', 'js/folgen.js', 'js/nacheinander.js', 'js/teile/helfer.js', 'js/teile/bausatz.js', 'js/teile/raum.js', 'js/teile/raumbild.js', 'js/teile/schmuck.js', 'js/teile/automatenbild.js', 'js/teile/flieger.js', 'js/teile/gehaeuse.js', 'js/teile/automaten.js', 'js/teile/tischbild.js', 'js/teile/tische.js', 'js/teile/tiere.js', 'js/teile/rennbahnbild.js', 'js/teile/rennbahn.js', 'js/teile/funken.js', 'js/teile/dreck.js', 'js/teile/figur.js', 'js/teile/kopf.js', 'js/teile/form.js', 'js/teile/leute.js', 'js/teile/haltung.js', 'js/teile/gehen.js', 'js/teile/einrichtung.js', 'js/teile/fassade.js', 'js/teile/fassadenbild.js',
  'lib/three.module.min.js', 'lib/OrbitControls.js', 'lib/BufferGeometryUtils.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith('casinotycoon') && n !== SPEICHER).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then((antwort) => {
    if (antwort.ok) {
      const kopie = antwort.clone();
      e.waitUntil(caches.open(SPEICHER).then((c) => c.put(e.request, kopie)));
    }
    return antwort;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
