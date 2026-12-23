# CasinoTycoon

HTML, CSS und JS-Module ohne Framework und ohne Abhängigkeiten. Start und Tests: siehe README.md, nächste Schritte: PLAN.md.

## Aufbau

- `js/balance.js`: alle Zahlen. Nach Änderungen `npm test` und `npm run simulation`.
- `js/automat.js`: Gewinntabelle und Ziehung einer Runde.
- `js/spiel.js`: Spiellogik, kein DOM, Zufall wird übergeben.
- `js/speicher.js`: localStorage. Ändert sich die Form des Spielstands unverträglich, `VERSION` in `spiel.js` erhöhen und alte Stände umwandeln.
- `js/anzeige.js`: zeichnet den Stand, ändert ihn nie. `js/main.js` verbindet alles.
- `sw.js`: neue Dateien in `DATEIEN` eintragen (ein Test prüft `js/`).

## 3D-Version (`3D/`)

- Eigenständige Kopie des Spiels, nur der Raum ist 3D. Eigener Spielstand, eigenes `sw.js`.
- `automat.js`, `balance.js`, `main.js`, `spiel.js`, `symbole.js` und `ton.js` müssen in beiden Versionen gleich sein (ein Test prüft das): in `js/` ändern, dann nach `3D/js/` kopieren.
- `3D/js/halle.js`: zeigt den Spielstand als Halle. Ändert ihn nie.
- `3D/js/teile/`: Modelle aus Batverse als Module. `helfer.js` fasst einfarbige Teile zu einem Netz zusammen, das hält die Zeichenaufrufe klein.
- `3D/lib/`: Three.js 0.160.0, gleiche Version wie Batverse, nicht bearbeiten.

## Regeln

- Nur Spielgeld: keine Zahlungen, echten Gewinne oder Werbung.
- Keine Tricks: keine gestellten Beinahe-Gewinne, versteckten Quoten, künstlicher Zeitdruck oder Strafen fürs Aufhören. Angezeigte Chancen müssen zu `automat.js` passen.
- Man kann nie festhängen. Das nächste Ziel ist immer sichtbar.
- Schlichte Namen, die sagen, was etwas ist.
- Ziel für Stockwerk 1: ungefähr 10 bis 15 Minuten.
- Lokaler Port ist 4195. Nicht 4190, den sperren Browser.
- 3D-Teile dürfen aus Batverse kopiert werden. In Batverse selbst nichts ändern.
