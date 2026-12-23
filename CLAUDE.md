# CasinoTycoon

HTML, CSS und JS-Module ohne Framework und ohne Abhängigkeiten. Start und Tests: siehe README.md, nächste Schritte: PLAN.md.

## Aufbau

- `js/balance.js`: alle Zahlen. Nach Änderungen `npm test` und `npm run simulation`.
- `js/automat.js`: Gewinntabelle und Ziehung einer Runde.
- `js/spiel.js`: Spiellogik, kein DOM, Zufall wird übergeben.
- `js/speicher.js`: localStorage. Ändert sich die Form des Spielstands unverträglich, `VERSION` in `spiel.js` erhöhen und alte Stände umwandeln.
- `js/anzeige.js`: zeichnet den Stand, ändert ihn nie. `js/main.js` verbindet alles.
- `sw.js`: neue Dateien in `DATEIEN` eintragen (ein Test prüft `js/`).

## Regeln

- Nur Spielgeld: keine Zahlungen, echten Gewinne oder Werbung.
- Keine Tricks: keine gestellten Beinahe-Gewinne, versteckten Quoten, künstlicher Zeitdruck oder Strafen fürs Aufhören. Angezeigte Chancen müssen zu `automat.js` passen.
- Man kann nie festhängen. Das nächste Ziel ist immer sichtbar.
- Schlichte Namen, die sagen, was etwas ist.
- Ziel für Stockwerk 1: ungefähr 10 bis 15 Minuten.
- Lokaler Port ist 4195. Nicht 4190, den sperren Browser.
- 3D-Teile dürfen aus Batverse kopiert werden. In Batverse selbst nichts ändern.
