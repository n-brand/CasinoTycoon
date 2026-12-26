# Pferderennen

Entwurf vom 26.12.2026, von Nicolas freigegeben und am selben Tag gebaut. Was beim Bauen anders wurde, steht unten.

## Worum es geht

Nicolas hat aus der Liste der Raumideen das Pferderennen gewählt. Es soll der grösste und verrückteste Raum werden und am Schluss kommen: Nach Poker gibt es heute nichts Neues mehr. Anders als überall sonst spielt hier niemand für sich. Alle Gäste tippen auf dasselbe Rennen, schauen zusammen zu und jubeln.

## Ziele

- Man schaut gern einfach zu: sechs Tiere galoppieren sichtbar um die Wette, nicht nur Zahlen.
- Jeder Ausbau ist zu sehen wie in den anderen Zimmern.
- Selbst mitspielen dauert keine Minute und ist ohne Erklärung klar.

## Nicht dabei

- Kein eigener Stall, keine Zucht, kein Training. Das kann später dazukommen, wenn der Raum gefällt.
- Keine Wetten auf Platz zwei oder drei, nur auf den Sieg.

## Was nicht passieren darf

- Gestellte Spannung. Die Reihenfolge ist beim Start ehrlich ausgelost und hängt nie davon ab, worauf jemand setzt. Das Bild spielt sie nur nach.
- Falsche Zahlen auf der Tafel. Quote und Chance gehören immer zum nächsten Rennen.
- Pferde, die durcheinander hindurchlaufen, oder ein Raum, der ruckelt.

## Ansätze

| Ansatz | Dafür | Dagegen |
|---|---|---|
| **A: Echte Rennbahn im Raum, davor Tribünen (Vorschlag)** | Am spektakulärsten, alle erleben dasselbe Rennen | Am meisten Arbeit: Pferd, Bahn und ein gemeinsamer Takt sind neu |
| B: Tische mit kleinen mechanischen Pferden | Läuft wie die anderen Tische | Ist nur noch ein Tisch mehr |
| C: Wettbüro mit Bildschirmen | Wenig Arbeit | Zu sehen gibt es wenig |

## Regeln

- Ein Rennen dauert am Anfang 36 Sekunden: zwei Fünftel Pause zum Setzen, dann höchstens vier Runden. Mit „Personal“ folgen die Rennen schneller, ganz ausgebaut alle 10.6 Sekunden mit ein bis zwei Runden.
- Sechs Tiere mit den Chancen 26, 21, 18, 14, 12 und 9 Prozent. Wer Favorit ist, wird vor jedem Rennen neu ausgelost.
- Quote = (1 − Hausvorteil) / Chance, bei 8 % also 3.5- bis 10.2-fach. Im Schnitt zahlt das Rennen genau 1 − Hausvorteil aus, nachgerechnet mit zwei Millionen Rennen.
- Jeder Gast setzt auf ein Tier, eher auf Favoriten. Wer während eines Rennens kommt, ist beim nächsten dabei. Das Geld kommt nach dem Ziel auf einmal. Damit niemand eine Stunde dasitzt, bleiben Gäste hier nur ein Fünftel so viele Runden wie an den Tischen (`bleiben` in `ZIMMER`).
- Namen: Blitz, Karotte, Zuckerwürfel, Donner, Frau Möhre, Galoppo.

## Selbst spielen

- Pferd antippen, Einsatz wählen, „Start!“. Man gibt den Start selbst frei: Der Klick beendet nur die Pause, die Gäste sind im selben Rennen dabei. Läuft gerade eines, wartet man, bis es im Ziel ist.
- Die Kamera steht über den Tribünen und schwenkt mit dem eigenen Tier mit, darüber schwebt ein Pfeil in seiner Farbe.
- Das Fenster macht die sechs Ausführungen mit wie bei den anderen Spielen.

## Was man ausbaut

| Verbesserung | Wirkung | Was man sieht |
|---|---|---|
| Tribüne kaufen, höchstens 5 | 6 Gäste mehr | eine Tribüne mehr |
| Zimmer vergrössern, 5 Grössen | Platz für die nächste Tribüne | Stil wie überall (1, 2, 4, 5, 6), längere Bahn |
| Höhere Einsätze ab 0, 10, 25, 50, 75, 100 | mehr Geld je Rennen | Esel, Ponys, Rennpferde, Neonpferde, Goldpferde, Einhörner aus Diamant |
| Werbung, Gratis-Getränke | wie überall | wie überall |
| Personal | Rennen folgen schneller | wie überall |

## Zahlen

Letztes Zimmer nach Poker, Preis 20 Trio. $, erster Einsatz 36 Brd. $, 6 Gäste je Tribüne. Simuliert geht es bei gutem Spiel nach 42 Minuten auf (Poker 31), gemütlich nach 108 (Poker 79), und bringt sofort 15 bis 51 % mehr. Die Zeiten der anderen Zimmer ändern sich nicht.

## So ist es gebaut

- `js/rennen.js`: Masse der Bahn je Zimmergrösse, Zeiten und Lage aller Tiere, reine Rechnung mit Tests. Ausgelost wird in `js/spiele.js`. Der gemeinsame Takt steht im Spielstand des Zimmers, die übrige Rechnung bleibt wie in den anderen Spielzimmern.
- `js/teile/tiere.js`: ein Körperbau für alle sechs Arten, je Tier mit Reiter ein einziges Netz. `js/teile/rennbahn.js`: Bahn, Geländer, Tafel, Zielbogen, Tribünen und der Ablauf im Bild, alles Gemalte in `rennbahnbild.js`. In der hinteren Reihe stehen die Gäste eine Stufe höher.
- Voll ausgebaut und besetzt sind es rund 120 Zeichenaufrufe und 289'000 Dreiecke, erlaubt sind 300 und 300'000.
- Dazu Hufe, Startglocke und Jubel als Klang, eine einfache 2D-Ansicht mit sechs Bahnen, Bild und Wände mit Hufeisen.
- Tests: Jedes Tier gewinnt so oft wie angezeigt, die Auszahlung stimmt genau, im Bild gewinnt, wer im Spielstand gewinnt, kein Tier läuft in ein anderes, alle Gäste kommen an ihren Platz, alte Spielstände laden weiter, Budget und Zielzeiten.

## Anders als im Entwurf

- Das Ziel liegt links der Mitte, der Start rechts, beide auf der Geraden vor den Tribünen. So sieht man die Tiere in der Pause nebeneinander stehen, und der Zielbogen verdeckt die Mitte nicht.
- Mit dem Zimmer wachsen auch die Bahn und die Tiere, vom kleinen Oval im Hinterzimmer bis zur vollen Grösse.
- Beim Selbstspielen folgt die Kamera dem eigenen Tier. Von der Ziellinie aus sähe man es neben dem Fenster nur kurz vorbeilaufen.
