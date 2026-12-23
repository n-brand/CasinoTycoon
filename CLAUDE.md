# CasinoTycoon

HTML, CSS und JS-Module ohne Framework und ohne Abhängigkeiten. Start und Tests: siehe README.md, nächste Schritte: PLAN.md.

## Aufbau

- `js/balance.js`: alle Zahlen. Nach Änderungen `npm test` und `npm run simulation`.
- `js/automat.js`: Gewinntabelle und Ziehung einer Runde.
- `js/spiel.js`: Spiellogik, kein DOM, Zufall wird übergeben.
- `js/speicher.js`: localStorage. Ändert sich die Form des Spielstands unverträglich, `VERSION` in `spiel.js` erhöhen und alte Stände umwandeln.
- `js/anzeige.js`: zeichnet den Stand, ändert ihn nie. `js/main.js` verbindet alles und wählt die Raumansicht.
- `js/halle.js`: der Raum in 3D (normal). `js/raum2d.js`: der Raum in 2D (`/?2d` und ohne WebGL). Gleiche Schnittstelle: `zeichnen`, `ereignis`, `eigenerAutomat`, `eigeneRunde`, `atmosphaere`.
- `js/teile/`: Modelle aus Batverse als Module. `helfer.js` fasst einfarbige Teile zu einem Netz zusammen, das hält die Zeichenaufrufe klein.
- `js/ton.js`: alle Klänge und Lautstärken. Per Web Audio erzeugt, keine Dateien. Start erst nach dem ersten Klick, im Hintergrund-Tab still.
- `js/musik.js`: ruhige Hintergrundmusik. `STUECKE` enthält eigene Akkordfolgen, `stueckSchreiben` macht daraus jedes Mal eine etwas andere Fassung. Keine fremden Melodien nachbauen. `js/klavier.js`: Klavierton, Kopie aus SoundtracksCreatedwithAI.
- `lib/`: Three.js 0.160.0, gleiche Version wie Batverse, nicht bearbeiten.
- `3D/index.html`: leitet nur die alte Adresse weiter.
- `sw.js`: neue Dateien in `DATEIEN` eintragen (ein Test prüft `js/` und `lib/`).

## Regeln

- Nur Spielgeld: keine Zahlungen, echten Gewinne oder Werbung.
- Keine Tricks: keine gestellten Beinahe-Gewinne, versteckten Quoten, künstlicher Zeitdruck oder Strafen fürs Aufhören. Angezeigte Chancen müssen zu `automat.js` passen.
- Verluste klingen nie wie Gewinne, auch nicht, wenn höchstens der Einsatz zurückkommt.
- Man kann nie festhängen. Das nächste Ziel ist immer sichtbar.
- Schlichte Namen, die sagen, was etwas ist.
- Ziel für Stockwerk 1: ungefähr 10 bis 15 Minuten.
- Lokaler Port ist 4195. Nicht 4190, den sperren Browser.
- 3D-Teile dürfen aus Batverse kopiert werden. In Batverse selbst nichts ändern.
