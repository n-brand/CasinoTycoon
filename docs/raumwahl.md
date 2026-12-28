# Raumwahl: Welches Spiel steht in welchem Spielraum?

Stand 28.12.2026, mit Mines als siebtem Spiel.

## Wunsch von Nicolas

- „ich will dass man am anfang den inhalt der spielräume aussuchen kann - also dass ich sagen kann bei den ersten 2 sagen kann zb pferderennen und crash - am anfang im "tutorial" oder einführung“
- „wenn ein neuer raum dazukommt muss man dann erst neu auswählen welche automaten dort rein kommen also eine auswahl“
- „damit die räume alle unabhänig in welcher reihenfolge sie gewählt werden trotzdem perfekt incremental werden“

## Ablauf

- Neues Spiel und nach „Spiel zurücksetzen“: kurze Einführung, dann wählt man zwei Spiele. Der erste Raum ist sofort offen, der zweite kommt als Nächstes und ist dann schon bestimmt. Bis dahin steht das Spiel still.
- Jeder weitere Raum heisst „Neuer Raum“. Beim Freischalten wählt man eines der übrigen Spiele, bezahlt wird erst danach. Bleibt nur noch eines übrig, kommt keine Frage.
- Jedes Spiel gibt es einmal. Bar, Eingang und Toiletten bleiben, wie sie sind.
- Alte Spielstände behalten ihre Räume in der üblichen Reihenfolge, nur bei neuen Räumen wählt man.
- Der Cheat „Alle Räume freischalten“ stellt die übrigen Spiele wie üblich dahinter.
- Die Plakate am Eingang werben für die Spiele, die man gewählt hat.

## So entstehen die Zahlen

Die Zahlen in `balance.js` gelten für die übliche Reihenfolge: Slots, Blackjack, Roulette, Crash, Poker, Pferderennen, Mines. Dort ändert sich nichts. Steht ein anderes Spiel an einer Stelle, rechnet `spieleOrdnen` seine Zahlen um:

1. **Preis, Lohn und Verbesserungen** hängen nur daran, der wievielte Raum es ist. Der dritte kostet immer 12’000 $, egal was hineinkommt.
2. **Voll ausgebaut bringt jedes Spiel gleich viel.** Spiele mit wenigen Geräten bekommen dafür stärkere: 5 Tribünen setzen im ersten Raum so viel um wie 14 Slots, eine Tribüne zählt also wie 2.8 Slots (`gewicht`). Daraus folgt der Einsatz, auf zwei Stellen gerundet.
3. **Ein Gast setzt bei seinem Besuch im Ganzen gleich viel.** Ist der Einsatz je Runde doppelt so hoch, bleibt er halb so viele Runden (`mal`). So füllen gleich viele Gäste den Raum, und der Diamant-VIP bringt überall gleich viel.
4. **Weitere Geräte:** Zählt eines doppelt, kostet es viermal so viel, und der Preis wächst doppelt so schnell. Das liegt zwischen den beiden üblichen Geräten, die es ersetzt, denn die kosten einfach und zehnfach.
5. **Startgeräte:** so viele, dass der Raum mindestens vier Fünftel so viel schafft wie der übliche, höchstens so viele, wie in die kleinste Grösse passen. Der erste Raum beginnt mit 3 Slots, 2 Blackjack-, Roulette- oder Pokertischen, 3 Crash- oder Mines-Automaten oder 1 Tribüne. Weil am Anfang die Gäste knapp sind, verdienen alle gleich viel.
6. **Gerundet wird wie beim üblichen Spiel** auf ganze Dollar und erst dann umgerechnet. Im ersten Raum bestimmt diese Rundung das Tempo mit.

Dazu kommt eine einzige Zahl für ein einzelnes Spiel: Poker setzt an einer fremden Stelle 12 % weniger um. Es beginnt mit zwei Tischen und wäre im ersten Raum sonst zu stark (`RAUMWAHL` in `balance.js`).

Einsatz je Runde am Anfang, in Klammern die Startgeräte:

| Spiel | 1. Raum | 2. Raum | 3. Raum | 4. Raum | 5. Raum | 6. Raum | 7. Raum |
|---|---|---|---|---|---|---|---|
| Slots | **10 $ (3)** | 27 $ (2) | 690 $ (2) | 2.1 Mio. $ (1) | 110 Mrd. $ (2) | 4.3 Brd. $ (3) | 340 Trio. $ (1) |
| Blackjack | 15 $ (2) | **40 $ (1)** | 1’000 $ (1) | 3.1 Mio. $ (1) | 160 Mrd. $ (2) | 6.3 Brd. $ (2) | 500 Trio. $ (1) |
| Roulette | 9 $ (2) | 24 $ (1) | **600 $ (1)** | 1.9 Mio. $ (1) | 94 Mrd. $ (2) | 3.8 Brd. $ (2) | 300 Trio. $ (1) |
| Crash | 23 $ (3) | 64 $ (2) | 1’600 $ (2) | **5 Mio. $ (1)** | 250 Mrd. $ (2) | 10 Brd. $ (2) | 800 Trio. $ (1) |
| Poker | 12 $ (2) | 34 $ (1) | 840 $ (1) | 2.6 Mio. $ (1) | **150 Mrd. $ (1)** | 5.3 Brd. $ (2) | 420 Trio. $ (1) |
| Pferderennen | 84 $ (1) | 230 $ (1) | 5’800 $ (1) | 18 Mio. $ (1) | 900 Mrd. $ (1) | **36 Brd. $ (1)** | 2.9 Trd. $ (1) |
| Mines | 29 $ (3) | 80 $ (2) | 2’000 $ (2) | 6.3 Mio. $ (1) | 310 Mrd. $ (2) | 13 Brd. $ (2) | **1 Trd. $ (1)** |

## Woran wir „gleichmässig“ messen

`npm run simulation -- reihenfolgen` spielt 500 der 5040 Reihenfolgen mit gutem und mit gemütlichem Spiel durch, immer dieselben, und vergleicht sie mit der üblichen. Mit `5040` dahinter sind es alle. Eine einzelne Wahl zeigt `npm run simulation -- rennen,crash`.

| Was | Ziel |
|---|---|
| Zeit, bis Raum 2 bis 7 öffnet | höchstens 15 % neben der üblichen Reihenfolge, einzelne bis 25 %, immer in den Spannen des Tests |
| Was ein neuer Raum sofort bringt | ähnlich wie das übliche Spiel an dieser Stelle |
| Längste Zeit zwischen zwei Käufen | nicht deutlich länger als üblich |
| Voll ausgebaut | jedes Spiel an derselben Stelle gleich viel, höchstens 15 % daneben |
| Beste Reihenfolge | keine, die in allem vorne liegt |

## Ansätze

| Ansatz | Dafür | Dagegen |
|---|---|---|
| **A: Regeln für jede Stelle, ein Faktor für Poker (gewählt)** | gilt für alle Kombinationen, leicht zu erklären | Einsatz und Bleibedauer eines Spiels hängen davon ab, wo es steht |
| B: Gleicher Umsatz je Gerät, sonst keine Umrechnung | noch einfacher | gemessen: Raum 2 kommt mit gutem Spiel bis zu 2.6-mal so spät, voll ausgebaut bringen Slots 2.8-mal so viel wie Pferderennen |
| C: Eigene Zahlen für jedes Spiel an jeder Stelle | jede Abweichung liesse sich wegstellen | 42 Kombinationen von Hand, bei jeder Änderung von vorne |

## Ergebnisse

Alle 5040 Reihenfolgen, Zeiten in Minuten. „Daneben“ zählt Reihenfolgen, die mehr als 15 % abweichen, keine liegt mehr als 20 % daneben. In den Spannen des Tests liegen alle.

| Raum öffnet | Gut, üblich | alle Reihenfolgen | daneben | Gemütlich, üblich | alle Reihenfolgen | daneben |
|---|---|---|---|---|---|---|
| 2. Raum | 6.5 | 5.6 bis 7.2 | 0 | 12.8 | 10.2 bis 13.0 | 120 |
| 3. Raum | 16.6 | 15.0 bis 18.2 | 0 | 26.2 | 21.4 bis 26.2 | 240 |
| 4. Raum | 23.7 | 21.1 bis 25.7 | 0 | 51.4 | 45.4 bis 52.8 | 0 |
| 5. Raum | 31.4 | 28.2 bis 33.6 | 0 | 78.6 | 72.6 bis 82.4 | 0 |
| 6. Raum | 41.6 | 37.2 bis 46.6 | 0 | 109.6 | 102.8 bis 114.4 | 0 |
| 7. Raum | 51.8 | 45.2 bis 54.6 | 0 | 136.2 | 128.4 bis 144.6 | 0 |

- **Voll ausgebaut** bringt jedes Spiel 98 bis 104 % des üblichen, Poker an fremder Stelle 86 bis 89 %.
- **Längste Zeit zwischen zwei Käufen:** gut 2.3 bis 3.7 Minuten (üblich 2.7), gemütlich 6.2 bis 11.0 (üblich 11.0).
- **Beste Reihenfolge:** Es gibt keine für alle. Die schnellste mit gutem Spiel (Slots, Crash, Pferderennen, Mines, Blackjack, Roulette, Poker) öffnet den siebten Raum gemütlich nach 135.8 Minuten, also gleich schnell wie die übliche. Die schnellste mit gemütlichem Spiel (Pferderennen, Poker, Blackjack, Mines, Slots, Roulette, Crash) braucht mit gutem 48.7 statt 45.2 Minuten.
- **Neuer Raum:** Er beginnt 0.8- bis 2.4-mal so stark wie das übliche Spiel dort, meist 0.9- bis 1.6-mal. Am stärksten ist Pferderennen als vierter oder siebter Raum: Eine Tribüne ist ein Fünftel des vollen Raums, ein Crash- oder Mines-Automat nur ein Zwölftel, und eine halbe Tribüne gibt es nicht. Dafür kostet die zweite entsprechend mehr.

## Grenzen

- Beginnt man gemütlich mit Poker und Pferderennen, öffnet Raum 2 um 20 % früher, mit Pferderennen und Poker oder Slots Raum 3 um 16 bis 18 % früher. Der Vorsprung schrumpft danach, ab dem sechsten Raum sind es noch höchstens 6 %. Wegstellen liesse er sich nur mit eigenen Zahlen für einzelne Paare.
- Weniger als eine Runde spielt niemand. Beim Pferderennen lohnt sich darum im ersten und dritten Raum ein höherer Hausvorteil als bei anderen Spielen. In den Zeiten oben ist das enthalten.
- Das gemütliche Spiel in der Simulation entscheidet jetzt erst, wenn es hinschaut. Vorher hing es am Zufall, ob es zuerst die dritte Rate zahlt oder den dritten Raum kauft: Schon mit um 5 % verschobenen Preisen öffnete er heute irgendwo zwischen 25 und 40 Minuten. Mit gutem Spiel ist jede Zahl wie zuvor.
