// Die Medaillen der Erfolge: gezacktes Abzeichen mit fünf Steinen, drei oben und zwei unten. Mit jeder Stufe wird ein Stein mehr voll, und sie wird prächtiger: Bronze, Silber mit Bändern, Gold, Platin mit Lorbeer, Diamant mit Krone.
// Zeichenfläche 120 x 120, Mitte des Abzeichens bei (60, 54). Flache Farben ohne Verläufe, so braucht es keine Namen im SVG.
const punkt = (r, w, x = 60, y = 54) => `${(x + Math.cos(w) * r).toFixed(1)} ${(y + Math.sin(w) * r).toFixed(1)}`;
const zacken = (n, aussen, innen, dreh = 0) => `M${Array.from({ length: n * 2 }, (_, i) => punkt(i % 2 ? innen : aussen, dreh - Math.PI / 2 + (i * Math.PI) / n)).join('L')}z`;
const vieleck = (n, r, dreh = 0) => `M${Array.from({ length: n }, (_, i) => punkt(r, dreh - Math.PI / 2 + (i * 2 * Math.PI) / n)).join('L')}z`;

// rand: Umriss, saum: heller Ring, hell und dunkel: Fläche, leer: leere Steine, voll: gefüllte. band, blatt: Bänder und Lorbeer, null = keine
const FARBEN = [
  { rand: '#1a2f2a', saum: '#4b6b62', hell: '#35524b', dunkel: '#2c4640', leer: '#1f3530', voll: '#fff', band: null, blatt: null },
  { rand: '#5e2f14', saum: '#c98250', hell: '#e6a878', dunkel: '#d08c58', leer: '#8c4d26', voll: '#ffeadb', band: null, blatt: null },
  { rand: '#3e5a6b', saum: '#a9c6d6', hell: '#eef8fc', dunkel: '#cbe0ea', leer: '#86a5b5', voll: '#ffffff', band: ['#6d8c9e', '#54707f'], blatt: null },
  { rand: '#7a4a06', saum: '#f0b02a', hell: '#ffeaa0', dunkel: '#fbd057', leer: '#dd8f10', voll: '#fffdf0', band: ['#d0342a', '#9c201a'], blatt: null },
  { rand: '#4b2a80', saum: '#b286ea', hell: '#f7ebff', dunkel: '#dfc2fa', leer: '#a478d8', voll: '#ffffff', band: ['#8a55cc', '#663a9e'], blatt: '#cfaef4' },
  { rand: '#0b3f78', saum: '#63c4f7', hell: '#e6faff', dunkel: '#b0e8ff', leer: '#4fa8de', voll: '#ffffff', band: ['#2b86d8', '#1a5ea6'], blatt: '#ffd35a' },
];
const STEINE = [[-15, -8], [0, -8], [15, -8], [-7.5, 8.5], [7.5, 8.5]]; // so liegen sie um die Mitte

function band(x, breit, schraeg, [hell, dunkel], lang) { // ein Band mit eingeschnittenem Ende
  return `<path d="M${x - breit} 72h${breit * 2}l${schraeg} ${lang}l${-breit}-8l${-breit} 8z" fill="${hell}"/><path d="M${x - breit} 72h${breit * 0.7}l${schraeg} ${lang - 5}l${-breit * 0.7} 5z" fill="${dunkel}"/>`;
}
function lorbeer(farbe, seite) { // sechs Blätter je Seite
  return Array.from({ length: 6 }, (_, k) => { const grad = 112 + k * 24, w = (grad * Math.PI) / 180, x = 60 + seite * Math.cos(w) * 47, y = 54 + Math.sin(w) * 47, dreh = seite * (grad - 200); return `<path d="M0-9C5-4 5 4 0 9-5 4-5-4 0-9z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${dreh.toFixed(0)})" fill="${farbe}"/>`; }).join('');
}

const fertig = [];
export function medaille(stufe) {
  return (fertig[stufe] ??= (() => {
    const f = FARBEN[stufe], teile = [];
    if (f.blatt) teile.push(lorbeer(f.blatt, 1), lorbeer(f.blatt, -1));
    if (f.band) teile.push(band(44, 8, -9, f.band, 34), band(76, 8, 9, f.band, 34), stufe > 2 ? band(60, 8, 0, f.band, 42) : '');
    if (stufe > 2) teile.push(`<path d="${zacken(12, 42, 33, Math.PI / 12)}" fill="${f.saum}" stroke="${f.rand}" stroke-width="2" stroke-linejoin="round"/>`); // ein zweiter Stern dahinter
    teile.push(`<path d="${zacken(12, 38, 34)}" fill="${f.saum}" stroke="${f.rand}" stroke-width="2.600" stroke-linejoin="round"/>`, `<path d="${vieleck(12, 30.500)}" fill="${f.dunkel}" stroke="${f.rand}" stroke-width="1.600" stroke-linejoin="round"/>`);
    teile.push(`<path d="M${punkt(29.700, Math.PI * 0.86)}L${punkt(29.700, Math.PI)}L${punkt(29.700, -Math.PI * 0.83)}L${punkt(29.700, -Math.PI * 0.67)}L${punkt(29.700, -Math.PI / 2)}L${punkt(29.700, -Math.PI / 3)}z" fill="${f.hell}"/>`); // Glanz links oben
    if (stufe === 5) teile.push(Array.from({ length: 12 }, (_, i) => (i % 2 ? '' : `<path d="M60 54L${punkt(30, (i * Math.PI) / 6)}L${punkt(30, ((i + 1) * Math.PI) / 6)}z" fill="#fff" opacity=".42"/>`)).join('')); // geschliffen
    teile.push(STEINE.map(([x, y], n) => {
      const voll = n < stufe, ort = `translate(${60 + x} ${54 + y})`;
      return `<g class="stein${voll ? ' voll' : ''}" transform="${ort}"><path d="M0-8.500L6.600 0 0 8.500-6.600 0z" fill="${voll ? f.voll : f.leer}"${voll ? ` stroke="${f.leer}" stroke-width="1.300" stroke-linejoin="round"` : ''}/>${voll ? `<path d="M0-8.500L6.600 0H0zM0 8.500V0h-6.600z" fill="${f.saum}" opacity=".55"/>` : ''}</g>`;
    }).join(''));
    if (stufe === 5) teile.push('<path d="M46 20l-3.500-13 8.500 6L60 2l9 11 8.500-6L74 20z" fill="#ffd35a" stroke="#8a5408" stroke-width="1.800" stroke-linejoin="round"/><circle cx="60" cy="14.500" r="2.600" fill="#e01830"/><circle cx="51" cy="16" r="1.700" fill="#fff6cf"/><circle cx="69" cy="16" r="1.700" fill="#fff6cf"/>');
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${teile.join('')}</svg>`;
  })());
}
