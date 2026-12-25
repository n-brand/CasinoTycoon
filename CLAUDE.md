# CasinoTycoon

HTML, CSS und JS-Module ohne Framework und ohne Abhängigkeiten. Start und Tests: siehe README.md, nächste Schritte: PLAN.md.

## Aufbau

- `js/balance.js`: alle Zahlen. Nach Änderungen `npm test` und `npm run simulation`.
- `js/aussehen.js`: welches Aussehen zu welchem Ausbau gehört: Geräte (`GENERATIONEN`, `TRABANTEN`), Wände, Boden und Licht (`STILE`, je Zimmergrösse) und was mit Werbung, Getränken und Personal dazukommt (`SCHMUCK`), alles in `balance.js`. Reine Rechnung, im Spielstand steht nichts davon. Was noch fehlt: `docs/ausbau-sichtbar.md`.
- `js/automat.js`: Gewinntabelle und Ziehung des Spielautomaten. `js/spiele.js`: alle fünf Spiele mit gleicher Schnittstelle (`tabelle`, `ziehen`), jedes zahlt genau 1 - Hausvorteil aus.
- `js/selbstspielen.js`: Spielfelder zum Selbstspielen. Erst `einsetzen`, dann `abrechnen`, dazwischen liegt der Einsatz in `stand.offen`. Das Fenster sieht aus wie das Gerät im Raum: `spieldesign` (`aussehen.js`) sagt welches von sechs, `geraete.css` gestaltet sie über `data-design`, beim Crash fliegt dasselbe Gerät wie auf den Automaten (`js/teile/flieger.js`). Tische wachsen mit denselben Schwellen mit.
- `js/zahlen.js`: Beträge lesbar machen (Mio., Mrd., Bio. ...) und das Datum im Spiel.
- `js/erfolge.js`: Liste der Erfolge, Meilensteine ohne Belohnung. Geprüft und gespeichert werden sie in `spiel.js`.
- `js/spiel.js`: Spiellogik, kein DOM, Zufall wird übergeben. `stand.zimmer[i]` gehört zu `ZIMMER[i]` in `balance.js`, jedes Zimmer hat eigenen Ausbau, Hausvorteil und Gäste. Stimmung, Raten und Rivale gelten fürs ganze Haus.
- `js/speicher.js`: localStorage. Ändert sich die Form des Spielstands unverträglich, `VERSION` in `spiel.js` erhöhen und alte Stände umwandeln.
- `js/anzeige.js`: zeichnet den Stand, ändert ihn nie. Anzeigen liegen in den Ecken über der Halle, dazu höchstens ein offenes Fenster (`fenster-...` in `index.html`). `js/main.js` verbindet alles und wählt die Raumansicht.
- `js/halle.js`: der Raum in 3D (normal). `js/raum2d.js`: der Raum in 2D (`/?2d` und ohne WebGL). Gleiche Schnittstelle: `zeichnen`, `ereignis`, `anhalten`, `personImBild`, `platzMachen`, `beiKlick`, `eigenerAutomat`, `eigeneRunde`, `atmosphaere`. In 3D pendelt die Kamera von allein (`PENDEL`), drehen kann man sie nicht.
- Besuche: Jeder Gast ist eine Person (`gast.person`, `stand.leute`). Sie kommt durch den Eingang, geht von Zimmer zu Zimmer und durch den Eingang wieder hinaus (Ereignis `raus`). Name und Aussehen hängen nur an ihrer Nummer. Wer in ein Zimmer kommt, ändert nie etwas am Geld.
- Folgen: Ein Klick auf eine Person setzt `stand.leute.folgt`. Das Spiel ist schneller als die Figuren, darum wechselt die Ansicht erst, wenn die Figur aus dem Bild gegangen ist (`folgenZeichnen` in `anzeige.js`), und nie, solange ein Fenster offen ist.
- Der Eingang ist die einzige Ansicht von aussen (`aussenBauen`): Fassade, Gehweg, Strasse, durch die Türen sieht man die Eingangshalle. Es gibt nur einen Eingang, `einheiten` ist seine Grösse. Den Aufbau je Grösse bestimmt `PORTALE` in `js/teile/einrichtung.js`, die Wege hinein und hinaus `SPUREN`: Schiebetüren, neben denen festes Glas so breit wie ein Flügel steht, ab Grösse 5 Drehtüren (`drehtuerenBewegen` in `halle.js`). Rechts daneben steht ab Stufe 3 der VIP-Betreuung ein eigener VIP-Eingang, der alle 3 Stufen ausgebaut wird (`vipRang` in `spiel.js`, `vipEingangBauen`). Jeder Ausbau lässt VIPs mehr setzen (`vipFaktor`). Je offene Schuldenrate steht dort ein bewaffneter Geldeintreiber. Security und VIP-Bereich erscheinen erst mit dem Ausbau.
- `js/teile/`: Modelle aus oder nach Batverse als Module. `helfer.js` fasst einfarbige Teile zu einem Netz zusammen, das hält die Zeichenaufrufe klein.
- Automaten und Crash gibt es in sechs Generationen, von der Blechkiste bis zum Diamanten (`js/teile/automaten.js`, das Gehäuse ab der dritten in `gehaeuse.js`, alles Gemalte in `automatenbild.js`). In der Reihe schlank (höchstens 1.3 × 3.0 × 1.35 m und 5'000 Dreiecke, ein Test prüft es), nur der eigene ist fein und steht auf einem Podest. Neue Geräte ebenso mit `bausatz.js` bauen: ein Netz für alle Flächen, eines für alle Lichter, die laufen auf der Grafikkarte.
- Zimmer: `js/teile/raum.js` baut Boden, Wände und Licht in sechs Stilen vom Hinterzimmer bis zum Palast, `raumbild.js` malt sie. Jedes Zimmer behält in jedem Stil seine Farben (`FARBEN`). Licht und Schatten stehen in den Ecken der Flächen, nicht in echten Lampen. An den Wänden ragt nichts weiter als 35 cm in den Raum, sonst stünde es Gästen im Weg.
- `js/teile/schmuck.js`: Schild, Laufband, Glücksrad, Getränke, Snacks, alles fürs Personal. Jede Verbesserung hat ihren festen Platz. Neue Teile in `TEILE` ergänzen und in `schmuckBauen` aufstellen, sie landen im gemeinsamen Netz. `test/raum.test.js` prüft für jedes Zimmer, dass Plätze und Tür frei bleiben.
- Beim Vergrössern wachsen die neuen Wände aus dem Boden (`einzug` in `halle.js`), Kleineres erscheint mit Funken. Nie beim Laden, beim Zimmerwechsel oder unter einem dunklen Fenster. Das Personal trägt erst T-Shirt, dann Weste, am Schluss Gold (`KLEIDER`, `dienst`). Ein Kellner geht ab Stufe 10 der Getränke von Gast zu Gast.
- Kommt beim Ausbauen eine neue Generation, tauschen die Automaten nacheinander mit Lichtring und Funken (`aussehenAbgleichen` in `halle.js`, `funken.js`). Nie beim Laden oder Zurücksetzen. Verdunkelt ein Fenster den Raum, warten sie, bis man sie wieder sieht. Auf Anzeigen an Geräten stehen nur echte Beträge.
- Dreck in 3D: `js/teile/dreck.js`. Jede Stelle am Boden lässt sich einzeln wegnehmen (`zeigen`), die Putzkraft geht in `putzenBewegen` (`halle.js`) von Stelle zu Stelle. Selbst putzt man mit höchstens vier Knöpfen über dem Dreck (`putzknoepfeAbgleichen`), nie unter einer Anzeige oder neben dem Bild. Zehn Klicks reichen für jedes Zimmer (`DRECK.jeKlick`), das prüft `test/selbstputzen.test.js`.
- Tests der Halle laufen ohne Browser: `test/buehne.js` ersetzt Grafikkarte und DOM, `test/halle.test.js` prüft Abläufe, Speicher und Budget (je Zimmer höchstens 300 Zeichenaufrufe und 300'000 Dreiecke).
- `js/schaerfe.js`: Kommt die Grafikkarte nicht nach, zeichnet `halle.js` von selbst mit weniger Bildpunkten (`FEIN` bis `GROB`) und später wieder scharf. Mehr als 100 Bilder pro Sekunde gibt es nie.
- Figuren: `js/teile/figur.js` (Körper, Kleidung), `kopf.js`, `form.js` (Werkzeug), `leute.js` (wer trägt was), `haltung.js` (Gang und Posen), `gehen.js` (Wege ohne Zusammenstoss). Die letzten beiden sind reine Rechnung mit eigenen Tests. Jede Figur ist ein einziges Netz, jede Ecke hängt starr an einem Gelenk, immer über `figurHolen` kopieren. Auch die Schatten aller Leute sind zusammen ein Netz (`schattenBauen`). Röcke hängen an der Hüfte, nur der Stoff darunter gibt nach (`rock.stoff`), in einer einzigen weichen Schwingung (`rockschwung`). Gäste nie in Anzug oder Abendkleid, VIPs immer festlich und mit etwas Goldenem.
- Eine Figur geht los, wenn man `f.weg` neu setzt (`figurSchicken` in `halle.js`), leer heisst angekommen. Nie in jedem Bild neu setzen, sonst wird jedes Mal neu geplant. Hindernisse liest `umgebungLesen` aus dem gebauten Raum, neue Möbel werden von selbst umgangen. Wer neu kommt (`f.kommt`), erscheint erst, wenn an seinem Anfang Platz ist.
- `js/ton.js`: alle Klänge und Lautstärken. Per Web Audio erzeugt, keine Dateien. Start erst nach dem ersten Klick, im Hintergrund-Tab still.
- `js/musik.js`: ruhige Hintergrundmusik. `STUECKE` enthält eigene Akkordfolgen, `stueckSchreiben` macht daraus jedes Mal eine etwas andere Fassung. Keine fremden Melodien nachbauen. `js/klavier.js`: Klavierton, Kopie aus SoundtracksCreatedwithAI.
- `lib/`: Three.js 0.160.0, gleiche Version wie Batverse, nicht bearbeiten.
- `3D/index.html`: leitet nur die alte Adresse weiter.
- `sw.js`: neue Dateien in `DATEIEN` eintragen (ein Test prüft `js/` und `lib/`).
- Das Büro ist kein Eintrag in `ZIMMER`, sondern ein Fenster (`fenster-verwalten`): alle Zimmer verwalten, Aktionen fürs ganze Haus (`AKTIONEN` in `balance.js`) und Statistik. „Ausbauen“ öffnet dasselbe Fenster nur für das gezeigte Zimmer. Es steht rechts neben dem Raum (auf dem Handy darunter), der Raum bleibt hell und rückt zur Seite (`platzMachen` in `halle.js`): Beim Kaufen soll man immer sehen, was sich verändert.

## Regeln

- Die Seite scrollt nie. Nur Erfolge und Meldungen dürfen in ihrem Fenster scrollen, alle anderen Fenster müssen ab 1366 × 730 auch bei vollem Ausbau ganz hineinpassen. Auf dem Handy scrollen Fenster.
- Unterste Zeile (`.fusszeile`): Räume und Büro, die Werte des gezeigten Zimmers mit Bild (`raumwerte` in `anzeige.js`), die Knöpfe. Die Werte sind immer da, und bei keiner Breite darf sich etwas überlappen, auch nicht mit Beträgen wie „160 Mrd. $/min“.
- Escape schliesst ein offenes Fenster, sonst kommt die Pause. In der Pause läuft nichts: kein Takt, kein 3D-Bild, kein Ton. Die Zeit zählt nicht.
- Geld wird überall pro Minute angezeigt (`/min`), nie pro Sekunde, und nur alle paar Sekunden neu gerechnet (`ruhigerWert`).
- Nur Spielgeld: keine Zahlungen, echten Gewinne oder Werbung.
- Keine Tricks: keine gestellten Beinahe-Gewinne, versteckten Quoten, künstlicher Zeitdruck oder Strafen fürs Aufhören. Angezeigte Chancen müssen zu `automat.js` passen.
- Diamant-VIP (`DIA`): kommt alle 15 gespielten Minuten, gezählt ab der letzten Abfahrt, das steht oben neben der Uhr. Er setzt 10-mal so viel wie ein VIP. Limousine und Leibwächter am Eingang laufen nach `dia.zeit` im Spielstand (`auftrittBewegen` in `halle.js`).
- Eine Minute nach seiner Abfahrt schreibt die Zeitung über ihn (`js/zeitung.js`, zu lesen bei den Meldungen), bis dahin ist der nächste Besuch „Unbekannt“. Seine Bewertung (`diaBewerten` in `spiel.js`) hängt vor allem am Hausvorteil, solange er spielte, dazu an Sauberkeit und Kundenzufriedenheit. Über 50 % kommen 5 Minuten lang 50 % mehr Gäste, je 10 % darüber kommt der nächste eine Minute früher.
- Dreck (`DRECK`, Regeln in `docs/dreck-und-putzkraft.md`): Sauber, Dreckig nach einem Spieltag, Sehr dreckig nach zweien. Zimmer, die am Anfang offen sind, beginnen sehr dreckig, gekaufte sauber. Je Stufe kommen weniger Gäste und bleiben kürzer. Pro Zimmer lässt sich eine „Putzkraft“ (nie „Putzfrau“) einstellen und entlassen, ihr Lohn ist fest und steigt nur mit der Zimmergrösse. Oben steht das Einkommen nach Abzug der Löhne.
- Infos über den Köpfen gibt es nur bei Geldeintreibern und beim Diamant-VIP (`schildZeigen`), die Erklärung beim Darüberfahren. Wem man folgt, der trägt nur einen Pfeil, alles andere steht links im Feld.
- Verluste klingen nie wie Gewinne, auch nicht, wenn höchstens der Einsatz zurückkommt.
- Man kann nie festhängen. Das nächste Ziel ist immer sichtbar, aber eingeklappt, damit die Halle frei bleibt.
- Schlichte Namen, die sagen, was etwas ist.
- Ausbau: Anzeige „Stufe n“, am Ende „Max.“, nie „n von m“. Jede Verbesserung hat zwei Zeilen: was sie tut und eine klare Wirkung in Prozent oder Geld, auch bei „Max.“. Wirkungen fürs ganze Haus zählen einfach zusammen (`beitrag`), keine versteckten Bedingungen. Jede Stufe bringt mehr als die vorige.
- Zimmer heissen nach dem, was drin ist. `art` in `ZIMMER`: `spiel`, `verkauf` (Bar) oder `service` (Eingang, Toiletten: keine Einnahmen, Nutzen fürs ganze Haus).
- Neue Zimmer dürfen überall in `ZIMMER` dazwischen: Spielstände ordnen nach `id`, wer schon weiter war, bekommt das Zimmer geschenkt.
- Eigener Einsatz ist ein Anteil der Kasse, höchstens 25 % (`EIGENER_EINSATZ`).
- Von Anfang an offen sind Automaten, Bar und alle Zimmer ohne Einnahmen. Die Bar soll das Haus beleben und bringt anfangs nur wenig, darum ist ihr Ausbau vergleichsweise teuer (`wert`). Von den gesperrten wird nur das nächste gezeigt.
- Zielzeiten für gutes Spiel: Blackjack ungefähr 6, Roulette 16, Crash 25 und Poker 33 Minuten, gemütlich etwa doppelt bis dreimal so lange (`npm run simulation`, ein Test prüft es).
- Einsätze rechnen in ganzen Dollar, nur Zimmer mit Grundpreis unter 10 $ (Bar) auf den Cent. Die Rundung bestimmt das Tempo mit, nie ohne Simulation ändern.
- Ein Spieltag dauert 10 gespielte Minuten (`TAG`). Die Uhr ist nur Anzeige und schliesst um Mitternacht die Tagesbilanz für „Gestern“ ab, sie verändert nichts am Spiel.
- Ausbau soll man in 3D sehen, aber nicht jede Stufe. Bestehende Bilder aus `js/symbole.js` bleiben, neue Knopfbilder sind einfache Striche (`LINIE` in `anzeige.js`).
- Das Spiel soll vorerst simpel bleiben. Der Parkplatz ist abgeschaltet (`aus: true` in `balance.js`), der Code liegt noch da.
- Lokaler Port ist 4195. Nicht 4190, den sperren Browser.
- 3D-Teile dürfen aus Batverse kopiert werden. In Batverse selbst nichts ändern.
