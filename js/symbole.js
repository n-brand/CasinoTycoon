// Eigene kleine SVG-Bilder für Walzen, Gäste und Verbesserungen.
const svg = (inhalt, box = '0 0 40 40') => `<svg viewBox="${box}" aria-hidden="true">${inhalt}</svg>`;

export const WALZENBILD = {
  sieben: svg('<path d="M8 6h25v6L21 35h-9l12-21H8z" fill="#c13a2e" stroke="#7d1d15" stroke-width="1.5"/>'),
  diamant: svg('<path d="M11 8h18l7 9-16 17L4 17z" fill="#3f9fc4"/><path d="M11 8l4 9h10l4-9zM15 17l5 17 5-17z" fill="#8fd3ea"/>'),
  glocke: svg('<path d="M20 5c-8 0-10 7-10 14 0 5-2 7-4 9h28c-2-2-4-4-4-9 0-7-2-14-10-14z" fill="#e8a62e"/><circle cx="20" cy="31" r="4" fill="#9a6410"/>'),
  stern: svg('<path d="M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#8a4fb0"/>'),
  zitrone: svg('<path d="M5 21c3-10 13-14 22-10 2 1 5 0 7 1 1 2-1 4-1 6-1 10-11 15-20 12-3-1-5 1-7 0-1-2 0-6-1-9z" fill="#f1cf35"/><path d="M13 17c3-3 7-4 10-3" stroke="#fff3ad" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
  kirsche: svg('<path d="M13 25C14 15 20 9 29 6M27 27c0-8 0-14 2-21" stroke="#3d7a3a" stroke-width="2.5" fill="none"/><circle cx="12" cy="28" r="7.5" fill="#cf2f3a"/><circle cx="27" cy="29" r="7.5" fill="#b8202c"/><circle cx="9.500" cy="25.500" r="2" fill="#ff9d9d"/>'),
};

const FARBEN = ['#d9694f', '#4f8fb8', '#d6a33f', '#7a67b5', '#5b9e6b', '#b75b86', '#c9c2ae'];
const HAUT = ['#f0c9a4', '#d9a77c', '#a87048', '#7a4c30'];
export const gastBild = (id) => svg(
  `<path d="M5 40c0-11 5-16 13-16s13 5 13 16z" fill="${FARBEN[id % FARBEN.length]}"/><circle cx="18" cy="14" r="9" fill="${HAUT[(id * 3) % HAUT.length]}"/>`
  + `<path d="M8.500 13c0-7 4-10 9.500-10s9.500 3 9.500 10c-4-1-6-4-7-5-2 3-7 5-12 5z" fill="${['#3a2a20', '#7b5230', '#1f1c1c', '#b8863c', '#8b8b8b'][id % 5]}"/>`, '0 0 36 40');

export const VERBESSERUNGSBILD = {
  kampagne: svg('<rect x="4" y="5" width="32" height="20" rx="1.500" fill="#f3e8cf" stroke="#8f3524" stroke-width="2"/><path d="M12 25v13M28 25v13" stroke="#8f3524" stroke-width="3"/><path d="M20 8l2 4.500 5 .5-3.700 3.200 1.100 4.800L20 18.500 15.600 21l1.100-4.800L13 13l5-.5z" fill="#c13a2e"/>'),
  gutscheine: svg('<path d="M4 11h32v6a3.500 3.500 0 0 0 0 7v6H4v-6a3.500 3.500 0 0 0 0-7z" fill="#e8b24a"/><path d="M27 12v17" stroke="#9a6410" stroke-width="1.500" stroke-dasharray="2.500 2.500"/><path d="M10 26l10-11" stroke="#6b430a" stroke-width="2.500"/><circle cx="11" cy="17" r="2.500" fill="#6b430a"/><circle cx="19" cy="24.500" r="2.500" fill="#6b430a"/>'),
  freilose: svg('<rect x="6" y="6" width="28" height="29" rx="3" fill="#7a67b5"/><rect x="10" y="17" width="20" height="13" rx="1.500" fill="#c9ced4"/><path d="M11 27l7-9M16 29l8-11M22 29l7-10" stroke="#8b939c" stroke-width="2"/><circle cx="13" cy="11.500" r="2.200" fill="#e8b24a"/><circle cx="20" cy="11.500" r="2.200" fill="#8fdc9a"/><circle cx="27" cy="11.500" r="2.200" fill="#e8b24a"/>'),
  buero: svg('<rect x="3" y="24" width="34" height="4" rx="1" fill="#b07a45"/><rect x="5" y="28" width="9" height="10" fill="#5a2c18"/><rect x="26" y="28" width="9" height="10" fill="#5a2c18"/><rect x="11" y="8" width="18" height="12" rx="1.500" fill="#22303a"/><path d="M14 17v-3M18 17v-6M22 17v-4M26 17v-7" stroke="#8fdc9a" stroke-width="2"/><rect x="18" y="20" width="4" height="4" fill="#22303a"/>'),
  besen: svg('<path d="M31 5L19 22" stroke="#b07a45" stroke-width="3.500" stroke-linecap="round"/><path d="M12 20l12 8c-2 6-7 9-15 8-3-1-4-3-3-5 3-2 5-6 6-11z" fill="#e8b24a"/><path d="M12 20l12 8-2 3-12-8z" fill="#c13a2e"/><path d="M11 34l3-6M16 35l3-5" stroke="#9a6410" stroke-width="1.500"/>'),
  seife: svg('<rect x="11" y="14" width="18" height="22" rx="4" fill="#8fd3ea"/><rect x="14" y="20" width="12" height="9" rx="1.500" fill="#f3e8cf"/><path d="M20 14V8h-7" stroke="#c9c2ae" stroke-width="3.500" fill="none" stroke-linecap="round"/><circle cx="32" cy="9" r="3" fill="#cfeaf2"/><circle cx="35" cy="16" r="2" fill="#cfeaf2"/>'),
  wache: svg('<path d="M7 38c0-10 5-14 13-14s13 4 13 14z" fill="#1b2c4f"/><path d="M18 25h4l1 11h-6z" fill="#101a30"/><circle cx="20" cy="16" r="8" fill="#d9a77c"/><path d="M10 12c1-6 5-8 10-8s9 2 10 8z" fill="#1b2c4f"/><path d="M10 12h20v2.500H10z" fill="#101a30"/><circle cx="20" cy="8" r="2" fill="#e8b24a"/><circle cx="28" cy="30" r="2" fill="#e8b24a"/>'),
  tuer: svg('<rect x="6" y="4" width="28" height="33" rx="1.500" fill="#e8b24a"/><rect x="9" y="7" width="10.500" height="30" fill="#8fd3ea"/><rect x="20.500" y="7" width="10.500" height="30" fill="#8fd3ea"/><path d="M17.500 20v6M22.500 20v6" stroke="#9a6410" stroke-width="2"/>'),
  schranke: svg('<rect x="5" y="14" width="7" height="23" rx="1.500" fill="#e8b24a"/><path d="M9 18L37 9v5L9 23z" fill="#f3e8cf"/><path d="M16 15.800l5-1.600v5l-5 1.600zM26 12.500l5-1.600v5l-5 1.600z" fill="#c13a2e"/>'),
  snacks: svg('<path d="M9 14h22l-3 23H12z" fill="#c13a2e"/><path d="M14 14l1.500 23M20 14v23M26 14l-1.500 23" stroke="#f3e8cf" stroke-width="3"/><circle cx="13" cy="11" r="4.500" fill="#f6dc8a"/><circle cx="20" cy="8" r="5" fill="#fff0b8"/><circle cx="27" cy="11" r="4.500" fill="#f6dc8a"/>'),
  vip: svg('<path d="M20 4l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#e8b24a"/><circle cx="20" cy="20" r="5" fill="#7d1d15"/>'),
  auto: svg('<path d="M4 25c0-4 2-6 6-6l4-8h13l5 8c4 0 5 2 5 6v5H4z" fill="#d9694f"/><path d="M15 13h5v6h-8zM22 13h4l4 6h-8z" fill="#8fd3ea"/><circle cx="12" cy="30" r="4.500" fill="#1c1c1c"/><circle cx="29" cy="30" r="4.500" fill="#1c1c1c"/><circle cx="12" cy="30" r="1.800" fill="#c9c2ae"/><circle cx="29" cy="30" r="1.800" fill="#c9c2ae"/>'),
  kabine: svg('<rect x="8" y="4" width="24" height="32" rx="2" fill="#7fb4c0"/><rect x="12" y="8" width="16" height="26" rx="1" fill="#f3e8cf"/><circle cx="25" cy="21" r="2" fill="#8fdc9a" stroke="#3d7a3a"/><circle cx="18" cy="13" r="2.500" fill="#22303a"/><path d="M15 25l3-8 3 8z" fill="#22303a"/>'),
  tisch: svg('<ellipse cx="20" cy="17" rx="17" ry="9" fill="#5a2c18"/><ellipse cx="20" cy="15.500" rx="15" ry="7" fill="#14733f"/><path d="M17 25h6v9h5v3H12v-3h5z" fill="#5a2c18"/><rect x="13" y="11" width="5" height="7" rx="1" fill="#f3e8cf"/><circle cx="25" cy="15" r="3" fill="#c13a2e"/>'),
  vergroessern: svg('<path d="M5 5h12M5 5v12M35 35H23M35 35V23M5 5l11 11M35 35L24 24" stroke="#e8b24a" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="24" y="5" width="11" height="11" rx="2" fill="#2f5b52"/><rect x="5" y="24" width="11" height="11" rx="2" fill="#2f5b52"/>'),
  automaten: svg('<rect x="8" y="4" width="22" height="32" rx="4" fill="#c13a2e"/><rect x="11" y="10" width="16" height="9" rx="1" fill="#f3e8cf"/><path d="M33 12v12" stroke="#e8b24a" stroke-width="3"/><circle cx="33" cy="11" r="3" fill="#e8b24a"/><rect x="13" y="27" width="12" height="4" rx="1" fill="#6d1a12"/>'),
  einsatz: svg('<circle cx="20" cy="20" r="15" fill="#e8b24a"/><circle cx="20" cy="20" r="10" fill="none" stroke="#9a6410" stroke-width="2" stroke-dasharray="4 3"/><path d="M20 13v14M15 18l5-5 5 5" stroke="#6b430a" stroke-width="3" fill="none"/>'),
  werbung: svg('<path d="M6 16h7l16-9v26l-16-9H6z" fill="#d9694f"/><path d="M11 25l3 9h5l-3-9z" fill="#8f3524"/><path d="M33 14c3 3 3 9 0 12" stroke="#e8b24a" stroke-width="2.500" fill="none"/>'),
  getraenke: svg('<path d="M9 8h22L21 22v10h6v3H13v-3h6V22z" fill="#8fd3ea"/><path d="M13 12h14l-7 9z" fill="#d9694f"/>'),
  personal: svg('<path d="M7 38c0-10 5-14 13-14s13 4 13 14z" fill="#22303a"/><path d="M16 24l4 6 4-6z" fill="#f3e8cf"/><path d="M16 29l4 2 4-2v4l-4-2-4 2z" fill="#c13a2e"/><circle cx="20" cy="14" r="8" fill="#d9a77c"/><path d="M12 12c0-6 4-8 8-8s8 2 8 8z" fill="#3a2a20"/>'),
};
