# CasinoTycoon

HTML, CSS und JS-Module ohne Framework und ohne Abhängigkeiten. Start und Tests: siehe README.md, nächste Schritte: PLAN.md.

## Aufbau

- `js/balance.js`: alle Zahlen. Nach Änderungen `npm test` und `npm run simulation`.
- `js/automat.js`: Gewinntabelle und Ziehung des Spielautomaten. `js/spiele.js`: alle fünf Spiele mit gleicher Schnittstelle (`tabelle`, `ziehen`), jedes zahlt genau 1 - Hausvorteil aus.
- `js/selbstspielen.js`: Spielfelder zum Selbstspielen. Erst `einsetzen`, dann `abrechnen`, dazwischen liegt der Einsatz in `stand.offen`.
- `js/zahlen.js`: Beträge lesbar machen (Mio., Mrd., Bio. ...).
- `js/spiel.js`: Spiellogik, kein DOM, Zufall wird übergeben. `stand.zimmer[i]` gehört zu `ZIMMER[i]` in `balance.js`, jedes Zimmer hat eigenen Ausbau, Hausvorteil und Gäste. Stimmung, Raten und Rivale gelten fürs ganze Haus.
- `js/speicher.js`: localStorage. Ändert sich die Form des Spielstands unverträglich, `VERSION` in `spiel.js` erhöhen und alte Stände umwandeln.
- `js/anzeige.js`: zeichnet den Stand, ändert ihn nie. `js/main.js` verbindet alles und wählt die Raumansicht.
- `js/halle.js`: der Raum in 3D (normal). `js/raum2d.js`: der Raum in 2D (`/?2d` und ohne WebGL). Gleiche Schnittstelle: `zeichnen`, `ereignis`, `eigenerAutomat`, `eigeneRunde`, `atmosphaere`.
- Der Eingang ist die einzige Ansicht von aussen (`aussenBauen`): Fassade, Gehweg, Strasse. Je offene Schuldenrate steht dort ein Geldeintreiber. Security und VIP-Bereich erscheinen erst mit dem Ausbau.
- `js/teile/`: Modelle aus oder nach Batverse als Module. `helfer.js` fasst einfarbige Teile zu einem Netz zusammen, das hält die Zeichenaufrufe klein.
- `js/ton.js`: alle Klänge und Lautstärken. Per Web Audio erzeugt, keine Dateien. Start erst nach dem ersten Klick, im Hintergrund-Tab still.
- `js/musik.js`: ruhige Hintergrundmusik. `STUECKE` enthält eigene Akkordfolgen, `stueckSchreiben` macht daraus jedes Mal eine etwas andere Fassung. Keine fremden Melodien nachbauen. `js/klavier.js`: Klavierton, Kopie aus SoundtracksCreatedwithAI.
- `lib/`: Three.js 0.160.0, gleiche Version wie Batverse, nicht bearbeiten.
- `3D/index.html`: leitet nur die alte Adresse weiter.
- `sw.js`: neue Dateien in `DATEIEN` eintragen (ein Test prüft `js/` und `lib/`).
- Das Büro ist kein Eintrag in `ZIMMER`, sondern nur eine Ansicht (`bueroOffen` in `anzeige.js`): Aktionen fürs ganze Haus (`AKTIONEN` in `balance.js`), Übersicht aller Zimmer und Statistik, keine Einnahmen, von Anfang an offen.

## Regeln

- Geld wird überall pro Minute angezeigt, nie pro Sekunde, und nur alle paar Sekunden neu gerechnet (`ruhigerWert`).
- Nur Spielgeld: keine Zahlungen, echten Gewinne oder Werbung.
- Keine Tricks: keine gestellten Beinahe-Gewinne, versteckten Quoten, künstlicher Zeitdruck oder Strafen fürs Aufhören. Angezeigte Chancen müssen zu `automat.js` passen.
- Verluste klingen nie wie Gewinne, auch nicht, wenn höchstens der Einsatz zurückkommt.
- Man kann nie festhängen. Das nächste Ziel ist immer sichtbar.
- Schlichte Namen, die sagen, was etwas ist.
- Ausbau: Anzeige „Stufe n“, am Ende „Max.“, nie „n von m“. Jede Verbesserung hat zwei Zeilen: was sie tut und eine klare Wirkung in Prozent oder Geld, auch bei „Max.“. Wirkungen fürs ganze Haus zählen einfach zusammen (`beitrag`), keine versteckten Bedingungen. Jede Stufe bringt mehr als die vorige.
- Zimmer heissen nach dem, was drin ist. `art` in `ZIMMER`: `spiel`, `verkauf` (Bar) oder `service` (Eingang, Toiletten: keine Einnahmen, Nutzen fürs ganze Haus).
- Neue Zimmer dürfen überall in `ZIMMER` dazwischen: Spielstände ordnen nach `id`, wer schon weiter war, bekommt das Zimmer geschenkt.
- Eigener Einsatz ist ein Anteil der Kasse, höchstens 25 % (`EIGENER_EINSATZ`).
- Zimmer ohne Einnahmen (Eingang, Toiletten, Büro) sind von Anfang an offen. Von den gesperrten wird nur das nächste gezeigt.
- Zielzeiten für gutes Spiel: Blackjack ungefähr 6, Bar 12, Roulette 18, Crash 27 und Poker 34 Minuten, gemütlich etwa doppelt bis dreimal so lange (`npm run simulation`, ein Test prüft es).
- Das Spiel soll vorerst simpel bleiben. Der Parkplatz ist abgeschaltet (`aus: true` in `balance.js`), der Code liegt noch da.
- Lokaler Port ist 4195. Nicht 4190, den sperren Browser.
- 3D-Teile dürfen aus Batverse kopiert werden. In Batverse selbst nichts ändern.
