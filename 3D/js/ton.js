// Kurze Töne aus dem Browser, keine Dateien.
const SCHLUESSEL = 'casinotycoon-ton';
let kontext = null;
let an = true;
try { an = localStorage.getItem(SCHLUESSEL) !== 'aus'; } catch { /* ohne Speicher bleibt der Ton an */ }

const TOENE = { walze: [[180, 0.04]], kauf: [[440, 0.07], [660, 0.1]], gewinn: [[523, 0.09], [659, 0.09], [784, 0.16]], ziel: [[392, 0.12], [523, 0.12], [659, 0.12], [784, 0.3]] };

export const tonAn = () => an;
export function tonUmschalten() {
  an = !an;
  try { localStorage.setItem(SCHLUESSEL, an ? 'an' : 'aus'); } catch { /* gilt dann nur bis zum Schließen */ }
  return an;
}
export function ton(name) {
  if (!an || !navigator.userActivation?.hasBeenActive) return;
  kontext ??= new AudioContext();
  if (kontext.state === 'suspended') kontext.resume();
  let start = kontext.currentTime;
  for (const [hoehe, dauer] of TOENE[name]) {
    const quelle = kontext.createOscillator(), laut = kontext.createGain();
    quelle.type = 'triangle';
    quelle.frequency.value = hoehe;
    laut.gain.setValueAtTime(0.09, start);
    laut.gain.exponentialRampToValueAtTime(0.001, start + dauer);
    quelle.connect(laut).connect(kontext.destination);
    quelle.start(start);
    quelle.stop(start + dauer);
    start += dauer * 0.85;
  }
}
