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
  security: svg('<path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z" fill="#3f6f9a" stroke="#e8b24a" stroke-width="2.500"/><path d="M14 19l5 5 8-10" stroke="#f3e8cf" stroke-width="3.500" fill="none"/>'),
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
