// Womit der Crash fliegt, vom Papierflieger bis zum UFO, je Generation eines. Gezeichnet auf eine Leinwand, Nase nach rechts, Mitte x, y und Grösse s.
// Ohne Three.js, denn auch das Fenster zum Selbstspielen (selbstspielen.js) zeichnet sie, und das gibt es auch in 2D.
const vieleck = (c, punkte, f) => { c.beginPath(); punkte.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
const verlauf = (c, a, stufen) => { const g = c.createLinearGradient(...a); for (const [p, f] of stufen) g.addColorStop(p, f); return g; };
const kreis = (c, x, y, r, f, rand, b = 3) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (rand) { c.lineWidth = b; c.strokeStyle = rand; c.stroke(); } };

export const FLUGSTILE = ['blech', 'klassik', 'licht', 'neon', 'gold', 'diamant'];
const FLUG = {
  blech(c) { // Papierflieger
    vieleck(c, [[52, 0], [-44, -30], [-22, -2]], '#f6f1e2'); vieleck(c, [[52, 0], [-44, 26], [-22, -2]], '#d9d0ba'); vieleck(c, [[52, 0], [-22, -2], [-30, 14]], '#b4a98f');
    c.strokeStyle = '#6f6552'; c.lineWidth = 2; c.beginPath(); c.moveTo(52, 0); c.lineTo(-22, -2); c.stroke();
  },
  klassik(c) { // Propellerflugzeug
    vieleck(c, [[-40, -4], [-58, -26], [-46, -26], [-26, -5]], '#f3e8cf');
    c.beginPath(); c.moveTo(44, 0); c.quadraticCurveTo(38, -15, 8, -14); c.lineTo(-52, -4); c.lineTo(-52, 4); c.quadraticCurveTo(10, 18, 44, 8); c.closePath(); c.fillStyle = verlauf(c, [0, -14, 0, 14], [[0, '#ff6a52'], [1, '#a81c12']]); c.fill(); c.lineWidth = 3; c.strokeStyle = '#5a0c08'; c.stroke();
    c.beginPath(); c.ellipse(4, -14, 13, 8, 0, Math.PI, 0); c.fillStyle = '#bfe6f5'; c.fill(); c.stroke();
    vieleck(c, [[14, 2], [-22, 2], [-34, 22], [-8, 22]], '#f3e8cf'); c.stroke();
    kreis(c, 46, 3, 5, '#e8b24a', '#5a3200', 2.5); c.globalAlpha = 0.45; c.beginPath(); c.ellipse(51, 3, 4, 30, 0, 0, 7); c.fillStyle = '#e8eef2'; c.fill(); c.globalAlpha = 1;
  },
  licht(c) { // Düsenjet
    vieleck(c, [[-46, 0], [-70, -7], [-58, 0], [-70, 7]], '#ff9a2a');
    vieleck(c, [[50, 0], [20, -9], [-40, -8], [-46, 0], [-40, 8], [20, 9]], verlauf(c, [0, -10, 0, 10], [[0, '#f4f7fa'], [1, '#8a97a6']]));
    vieleck(c, [[14, -6], [-14, -34], [-26, -34], [-14, -6]], '#b9c4d0'); vieleck(c, [[14, 6], [-14, 34], [-26, 34], [-14, 6]], '#7d8a99'); vieleck(c, [[-28, -6], [-42, -22], [-48, -22], [-42, -4]], '#e0302a'); vieleck(c, [[36, -4], [22, -8], [12, -7], [16, -2]], '#1c3a5a');
  },
  neon(c) { rakete(c, '#1a0a3a', '#ff3cc0', '#3df0ff', '#ffe45e'); },
  gold(c) { rakete(c, verlauf(c, [0, -16, 0, 16], [[0, '#fff3b0'], [0.45, '#ffc93a'], [1, '#a8650a']]), '#7a0a1c', '#d81030', '#ffb02e'); },
  diamant(c) { // UFO mit Lichtkegel
    vieleck(c, [[-18, 12], [18, 12], [40, 52], [-40, 52]], 'rgba(160,230,255,.35)');
    c.beginPath(); c.ellipse(0, -8, 24, 22, 0, Math.PI, 0); c.fillStyle = verlauf(c, [0, -30, 0, -6], [[0, '#ffffff'], [1, '#7fd4ff']]); c.fill();
    c.beginPath(); c.ellipse(0, 2, 52, 14, 0, 0, 7); c.fillStyle = verlauf(c, [0, -12, 0, 16], [[0, '#e8fbff'], [0.5, '#6ab8ee'], [1, '#1d5a9a']]); c.fill(); c.lineWidth = 3; c.strokeStyle = '#0b3a6a'; c.stroke();
    for (let i = -2; i <= 2; i++) kreis(c, i * 18, 6 - Math.abs(i), 3.6, ['#ffe45e', '#ff5ac8'][Math.abs(i) % 2]);
  },
};
function rakete(c, rumpf, rand, fenster, flamme) {
  vieleck(c, [[-40, -9], [-76, 0], [-40, 9]], flamme); vieleck(c, [[-40, -5], [-58, 0], [-40, 5]], '#fff');
  vieleck(c, [[-18, -12], [-46, -32], [-42, -10]], rand); vieleck(c, [[-18, 12], [-46, 32], [-42, 10]], rand);
  c.beginPath(); c.moveTo(54, 0); c.quadraticCurveTo(26, -20, -42, -14); c.lineTo(-42, 14); c.quadraticCurveTo(26, 20, 54, 0); c.fillStyle = rumpf; c.fill(); c.lineWidth = 5; c.strokeStyle = rand; c.stroke();
  kreis(c, 12, 0, 8, fenster, rand, 4);
}
export function flugMalen(c, stil, x, y, s, winkel = -0.5) {
  c.save(); c.translate(x, y); c.rotate(winkel); c.scale(s / 100, s / 100); c.lineJoin = 'round';
  FLUG[stil](c);
  c.restore();
}
