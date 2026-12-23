// Klang eines einzelnen Klaviertons. Kopie aus C:\Source\SoundtracksCreatedwithAI (js/klavier.js), ohne Web Audio.
// Ein Klavierton: leicht verstimmte Obertoene, hohe verklingen schneller, dazu ein kurzer Anschlag
export function klavierton(m, sr) {
  const f = 440 * 2 ** ((m - 69) / 12), n = Math.floor(sr * 4.5), out = new Float32Array(n);
  const abkling = 0.45 * 2 ** ((m - 60) / 18);
  for (let k = 1; k <= 12; k++) {
    const fk = f * k * Math.sqrt(1 + 0.0004 * k * k);
    if (fk > sr * 0.42) break;
    const w = 2 * Math.PI * fk / sr, c = 2 * Math.cos(w), amp = Math.exp(-0.38 * (k - 1)) * (k === 7 ? 0.3 : 1);
    const d1 = Math.exp(-abkling * (1 + 0.45 * k) * 2.2 / sr), d2 = Math.exp(-abkling * (0.6 + 0.3 * k) / sr);
    let a = 0, b = Math.sin(w), e1 = amp * 0.6, e2 = amp * 0.4;
    for (let i = 0; i < n; i++) { out[i] += a * (e1 + e2); const x = c * b - a; a = b; b = x; e1 *= d1; e2 *= d2; }
  }
  let r = 1, tief = 0; // fester Startwert: klingt bei jedem Rendern gleich
  for (let i = 0; i < sr * 0.03; i++) { r = (r * 16807) % 2147483647; tief += 0.25 * ((r / 1073741823 - 1) - tief); out[i] += tief * 0.25 * Math.exp(-i / (sr * 0.006)); }
  const an = sr * 0.003;
  for (let i = 0; i < an; i++) out[i] *= i / an;
  return out;
}
