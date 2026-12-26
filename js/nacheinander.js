// Erfolge werden nacheinander gemeldet und nie übereinander. Reine Rechnung, geprüft in test/nacheinander.test.js.
const KURZ = 2.5; // So viele Sekunden steht eine Meldung da, wenn schon die nächste wartet

export function nacheinanderBauen() {
  const wartend = [];
  let jetzt = null; // { text, sekunden, seit }
  return {
    dazu(text, sekunden = 5) { wartend.push({ text, sekunden }); },
    leeren() { wartend.length = 0; jetzt = null; },
    // frei: Es steht keine andere Meldung da. Andere gehen vor, danach steht diese noch einmal ganz da. Zurück kommt, was jetzt zu sehen ist, oder null.
    zeigen(zeit, frei) {
      if (jetzt && !frei) { wartend.unshift(jetzt); jetzt = null; }
      if (jetzt && zeit - jetzt.seit >= (wartend.length ? Math.min(KURZ, jetzt.sekunden) : jetzt.sekunden)) jetzt = null;
      if (!jetzt && frei && wartend.length) jetzt = { ...wartend.shift(), seit: zeit };
      return jetzt;
    },
  };
}
