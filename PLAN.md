# Plan

## Fertig: zehn Zimmer

Slots, Blackjack, Bar (verkauft Getränke), Roulette, Eingang (Security, zieht VIPs an), Toiletten (Zufriedenheit), Crash, Poker, Pferderennen, Mines. Der Parkplatz ist gebaut, aber abgeschaltet (`aus: true`). Dazu das Büro mit Aktionen (Werbekampagne, Gutscheine, Freilose), Übersicht und Statistik. Der erste Spielraum, Bar, Eingang, Toiletten und Büro sind von Anfang an offen. Jeder weitere Spielraum kostet einmal Geld, kommt mit einem bis drei Geräten, hat eigenen Ausbau und lässt sich vergrössern. Welches Spiel hineinkommt, wählt man selbst. Dazu Schulden in 3 Raten, Kampf gegen die Spielhalle, Stimmung fürs ganze Haus, Endlosziel.

Seit dem 24.12.2026: Layout ohne Scrollen mit Fenstern über der Halle, pendelnde Kamera, Spieluhr, Meldungen, Erfolge und Deko, die mit dem Ausbau dazukommt. Eingang, der wächst, eigener VIP-Eingang, Diamant-VIP mit Limousine, bewaffnete Geldeintreiber. Jede Person macht einen ganzen Besuch vom Eingang bis zum Heimweg.

Seit dem 26.12.2026: Auch Blackjack-, Roulette- und Pokertische in sechs Generationen, vom Klapptisch bis zum Diamanten (Teil 3 von `docs/ausbau-sichtbar.md`). Das Fenster „Ausbauen“ ist am PC von Anfang an offen. Neues letztes Zimmer nach Poker: das Pferderennen (`docs/pferderennen.md`), alle Gäste wetten auf dasselbe Rennen. Crash: Der Absturz wird in Sekunden ausgelost, Aussteigen geht jederzeit, plötzliche Schübe bis 32-fach. „Selbst spielen“ füllt fast drei Viertel des Bildschirms, die Automaten „für dich“ sind weg. Neue Übersicht der Räume mit eigenen Bildern, bestem und schlechtestem Spielraum, Pfeile zum Raumwechsel, Vollbild am PC, Büro und „Ausbauen“ auf dem Handy neu. Raumwahl (`docs/raumwahl.md`): In der Einführung wählt man zwei Spiele, bei jedem neuen Raum eines der übrigen, Preis und Einnahmen hängen nur daran, der wievielte Raum es ist. „Aufgaben“ unten links statt „Räume“, die Übersicht der Räume ist jetzt im Büro, ausgebaut wird nur noch im Raum selbst. Handy: 3D-Ansicht kleiner, freie Sicht, wenn der Diamant-VIP kommt, alle Fenster ganz gross, Kamerafahrt vor dem Selbstspielen. Seit dem 27.12.2026 auch eine eigene Ansicht fürs Handy quer, Details zum Raum hinter der Leiste, Hausvorteil als Menü unter dem Raum, und der Raum lässt sich in den Einstellungen fest stellen oder drehen und dann auch zoomen. Poker kann man selbst spielen, mit einmal Karten tauschen. Diamant-VIP ohne Bewertung und ohne Ankündigung, dafür acht feste Artikel in der „Gotham Newspaper“. Erfolge kommen nacheinander. „Slots“ statt Spielautomaten, neue Bilder für Slots, Blackjack und Pferderennen, am Schluss hängt in jedem Raum ein Diamantschild.

Seit dem 25.12.2026: Automaten und Crash-Automaten in sechs Generationen, die beim Ausbauen sichtbar wechseln. Zimmer in sechs Stilen vom Hinterzimmer bis zum Palast, dazu Werbung, Getränke, Snacks und Personal, die mit jeder Schwelle sichtbar dazukommen (Teil 1 und 2 von `docs/ausbau-sichtbar.md`). Das Fenster zum Selbstspielen macht die sechs Generationen mit. Der Eingang hat je Grösse eine eigene Fassade, vom Bröckelputz bis zum Diamantpalast. Dreck in jedem Zimmer, den man selbst wegklickt oder einer Putzkraft überlässt, Diamant-VIP nach Zeitplan, ihm (und nur ihm) kann man folgen. Leistung: jeder Mensch nur noch ein Zeichenaufruf (volles Roulette 140 statt 665), Auflösung nach Bedarf.

Seit dem 28.12.2026: Statistik im Büro mit Bildern und passend für schmale Handys. Mines als siebter Spielraum (Vorbild „Diamond Mines“ aus Batverse): 6 × 5 Felder, 3 bis 25 Bomben, auszahlen nach jedem Diamanten, eigene Automaten in sechs Generationen von der Spitzhacke bis zur Kristallbombe. Erfolge neu nach dem Vorbild von Rider: zwölf Karten mit fünf Stufen, Medaillen, goldener Knopf zum Abholen und Boni, die man aufhebt und einsetzt, wann man will. Die früheren einzelnen Meilensteine sind darin aufgegangen oder weggefallen.

## Warum jeder weitere Automat 10-mal so viel kostet

- Übliche Incrementals verteuern einzelne Stufen um 1.07 bis 1.15 und ganze neue Einnahmequellen um rund 12 (AdVenture Capitalist). Quellen: https://www.kongregate.com/en/pages/the-math-of-idle-games-part-i und https://github.com/ac2522/IdleFramework/blob/main/IDLE_GAME_MECHANICS_RESEARCH.md
- Eigene Simulation mit 3, 5, 8, 10, 12 und 20: Bei 3 bis 5 sind die Zimmer zu schnell voll, 8 bis 12 laufen fast gleich, bei 20 lohnt sich spät kaum noch ein Tisch. Darum 10 (`AUSBAU.einheit.wachstum`).

## Reihenfolge

Nicolas (23.12.2026): Zuerst die vorhandenen Räume inhaltlich perfektionieren, keine neuen Räume oder grossen Mechaniken. Das Spiel soll simpel, aber gut sein, darum ist auch der Parkplatz vorerst raus. Echte Karten und Rouletteergebnisse auf den 3D-Tischen braucht es nicht.

- Ausbau sichtbar machen (`docs/ausbau-sichtbar.md`), nach Teil 1 bis 3 und dem Eingang bleibt Teil 4: Bar und Toiletten mit Waschbecken in sechs Stufen. Jeder Teil wird angesehen, bevor der nächste beginnt
- Blackjack zum Selbstspielen noch ohne Verdoppeln und Teilen
- Ziel für das späte Spiel, wenn die Räume voll sind
- Tempo selbst testen, auf einem echten Handy testen
- Einleitung beim ersten Start: bisher ein Fenster mit Text und die Wahl der ersten zwei Spiele, mehr ist noch zu entwerfen
- Erster Raum, höhere Einsätze: Die erste Stufe bringt nichts, weil auf ganze Dollar gerundet wird (11 $ bleibt 11 $)

## Ideen

Von Nicolas für später: Im Büro Strom und Miete aufführen. Neue Räume, Automaten, Toiletten usw. brauchen Strom und kosten Unterhalt.

Von Nicolas gewünscht als Vorbild: RollerCoaster Tycoon (nur Mechaniken und Machart, keine Grafiken, Namen oder Texte daraus). Vorschläge, noch nicht entschieden:

- Gedanken und Bedürfnisse der Gäste (Durst, Harndrang, Geduld), nach denen sie ihr nächstes Zimmer wählen
- Hausbewertung mit klaren Gründen
- Automaten gehen kaputt, Techniker repariert, Putzkraft macht sauber
- Ganzes Haus als eine Ansicht statt einzelner Zimmer
- Szenarien mit Zielen, Werbekampagnen

Weitere:

- Poker gegen Figuren
- Eigener Rivale je Zimmer
- Neustart mit dauerhaftem Bonus für den Endlosmodus, zum Beispiel ein neues Haus in einer anderen Stadt

Aus dem Brainstorming vom 25.12.2026, noch nicht entschieden. Anlass: Gemütlich gespielt kommen in den ersten 30 Minuten je 10 Minuten nur eine grosse sichtbare Neuerung, zwischen Minute 40 und 70 acht und ab Minute 130 keine mehr.

- Der Direktor (Personal Stufe 12) baut sein Zimmer auf Wunsch selbst aus, das wäre rund ein Drittel aller Stufen
- Im Zimmer zurückblättern und sehen, wie es früher aussah
- Haus-Jackpot mit offen angezeigter Chance, Sterne fürs Haus über dem Eingang
- Tag und Nacht am Eingang, Musik je Stil, Festtage nach echtem Datum
- Kleine Ereignisse wie Reisebus oder Geburtstag, nie mit Strafe oder Zeitdruck

Zeitung (Wunsch vom 27.12.2026: Ideen sammeln, heute gibt es nur gute Artikel und immer denselben Bonus), noch nicht entschieden:

- Eigener Bonus je Artikel, passend zum Text: mehr Gäste, mehr VIPs, höhere Einsätze, Gäste bleiben länger, Trinkgeld an der Bar doppelt
- Schlechte Artikel nur mit echtem Grund (dreckiger Raum, Geldeintreiber vor der Tür, alles voll): etwas weniger Gäste, bis man den Grund behebt, dann sofort vorbei. Nie als Strafe fürs Wegsein
- Gemischte Artikel: „Überfüllt!“ bringt viel mehr Gäste, aber es wird schneller dreckig. „Nobel, aber teuer“ bringt mehr VIPs und weniger normale Gäste
- Ein Reporter ruft an, und man wählt eine von zwei Schlagzeilen mit verschiedenem Bonus
- Nachrichten aus Gotham ohne Diamant-VIP: Zahltag bei Wayne, Stromausfall, ein maskierter Held vertreibt Räuber vor dem Casino
- Sammelalbum: jede Titelseite hängt gerahmt im Büro, ein volles Album bringt einen kleinen dauerhaften Bonus

Weitere Räume für später (Wunsch vom 26.12.2026: Ideen sammeln). Pferderennen und Mines daraus sind gebaut, offen sind:

- Spiel: Bingo-Saal (viele Plätze, kleine Einsätze), Baccarat-Salon nur für VIPs, Glücksrad-Halle (das Rad gibt es schon), Würfeltisch
- Verkauf: Restaurant (Gäste bleiben länger im Haus), Juwelier (Gewinner geben ihr Geld gleich wieder aus), Hotel (Gäste kommen am nächsten Tag wieder)
- Service: Tresorraum (das eigene Geld als Berg, mehr Einnahmen in der Abwesenheit), Showbühne (Stimmung im ganzen Haus), Dachterrasse mit Helikopter (Diamant-VIP kommt öfter)

## 3D

3D ist seit dem 23.12.2026 die Hauptversion. Aus Batverse (`C:\Source\random\sachen\batverse`, Kopieren erlaubt von Nicolas) stammen Spielautomat, Figuren, Personal und Jetons, dazu Teppich, Wände, Theke und Kronleuchter nach dem Casino v2.

- Auf einem echten Handy ausprobieren

## Vor einer Veröffentlichung entscheiden

- Bleiben die Cheats in den Einstellungen sichtbar?
