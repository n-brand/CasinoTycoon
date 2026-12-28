# CasinoTycoon

**Live:** [https://n-brand.github.io/CasinoTycoon/](https://n-brand.github.io/CasinoTycoon/)

Aufbauspiel im Browser: Du erbst ein pleitegegangenes Hinterzimmer und Schulden. Ziel ist das ganze Casino-Hochhaus. Am Anfang wählst du zwei von sieben Spielen: Slots, Blackjack, Roulette, Crash, Poker, Pferderennen oder Mines. Das erste ist sofort offen, dazu Bar, Eingang und Toiletten, das zweite kommt als Nächstes. Für jeden weiteren Raum wählst du eines der übrigen, jede Reihenfolge ist ungefähr gleich schnell. Danach geht es endlos weiter.

Nur Spielgeld: keine Zahlungen, keine echten Gewinne, keine Werbung.

## Starten

```powershell
node C:\Source\CasinoTycoon\tools\server.js
```

Dann http://localhost:4195 öffnen. Die Halle ist in 3D. Eine 2D-Ansicht mit demselben Spielstand gibt es unter http://localhost:4195/?2d, sie springt auch ein, wenn ein Browser kein 3D kann.

Alles liegt im Projekt, auch Three.js. Spielstand und Lautstärken speichert der Browser.

Beenden mit Strg+C. Node 22.2 oder neuer reicht, es gibt nichts zu installieren.

## Bedienung

- Die Halle füllt den Bildschirm, die Kamera pendelt langsam. In den Einstellungen kannst du den Raum auch fest stellen oder mit dem Finger drehen und mit zwei Fingern zoomen. Mit dem Ausbau kommt Deko dazu, und die Automaten und Tische werden immer prächtiger, von der verbeulten Blechkiste bis zum Diamanten.
- „Aufgaben“ unten links zeigt, was zu tun ist und wie viel davon offen ist: Geldeintreiber vor dem Eingang (einer nach dem anderen), dreckige Räume, der nächste Raum. Im „Büro“ sind alle Räume im Überblick, mit dem besten und dem schlechtesten Spielraum, dazu Aktionen und Statistik. Ein Klick auf einen Raum bringt dich hin, die Pfeile links und rechts wechseln zum nächsten.
- „Selbst spielen“ öffnet ein grosses Fenster im Stil des Geräts. Beim Crash kannst du jederzeit aussteigen. Wann der Flieger abstürzt, wird in Sekunden ausgelost, egal wie hoch er ist. Mal steigt er langsam, mal schiesst er plötzlich hoch, bis zu 32-fach in einer Sekunde. Beim Poker bekommst du fünf Karten, tippst an, welche bleiben, und tauschst die anderen einmal. Ein Tipp sagt, was im Schnitt am meisten bringt. Bei Mines deckst du Felder auf: Jeder Diamant erhöht den Gewinn, bei einer Bombe ist der Einsatz weg. Wie viele Bomben es sind, wählst du, auszahlen kannst du nach jedem Diamanten.
- Unten in der Mitte stehen immer die Werte des gezeigten Zimmers: Einnahmen pro Minute, Preis und Dauer einer Runde, Anzahl Automaten oder Tische und Gäste. Auf dem Handy öffnet ein Tipp darauf die Details mit Erklärung. Rechts daneben sind Hausvorteil, Selbst spielen und Ausbauen. Das Fenster „Ausbauen“ zeigt immer das gezeigte Zimmer. Am PC ist es von Anfang an offen, auf dem Handy öffnest du es mit dem goldenen Knopf. Der Raum bleibt daneben zu sehen, so siehst du sofort, was dazukommt.
- Oben stehen Kasse, Uhr und Datum im Spiel. Ein Spieltag dauert 10 gespielte Minuten. Unter der Glocke stehen die Meldungen, unter dem Pokal die Erfolge: zwölf Karten mit fünf Stufen von Bronze bis Diamant. Für jede Stufe holst du dir einen Bonus ab, zum Beispiel 2 Minuten lang 50 % mehr Gäste. Er bleibt im Büro liegen, bis du ihn einsetzt, der von Diamant gilt für immer. Links oben siehst du, was gerade wirkt und wie lange noch.
- Escape öffnet das Pausenmenü (auf dem Handy über die Einstellungen). Alles steht still und braucht kaum Leistung. Am PC gibt es oben einen Knopf für Vollbild, Escape beendet es wieder.
- Im Pferderennen wetten alle Gäste auf dasselbe Rennen. Spielst du selbst, wählst du eines der sechs Tiere und gibst den Start frei, die Kamera folgt ihm bis ins Ziel. Mit höheren Einsätzen werden aus Eseln Ponys, Rennpferde und am Schluss Einhörner aus Diamant.
- VIPs tragen Anzug oder Abendkleid mit etwas Gold und setzen in den Spielzimmern ein Mehrfaches. Mehr davon bringt der Eingang, ab Stufe 3 der VIP-Betreuung mit einer eigenen Tür.
- Alle 15 Minuten fährt ein Diamant-VIP mit Limousine und Leibwächtern vor. Er setzt 10-mal so viel wie ein VIP. Mit „Folgen“ in der Meldung, oben neben der Uhr oder einem Klick auf ihn geht die Ansicht mit ihm mit, vom Vorfahren bis zur Abfahrt. Danach schreibt die „Gotham Newspaper“ über ihn, und 5 Minuten lang kommen mehr Gäste. Fährt man mit der Maus über ihn oder einen Geldeintreiber, steht da, was es mit ihm auf sich hat.
- Am Anfang ist alles sehr dreckig, und Dreck vertreibt Gäste. Klick auf die Besen über dem Dreck und putze selbst, oder stelle je Zimmer eine Putzkraft ein, sie kostet einen festen Lohn pro Minute.

## Prüfen

```powershell
npm test
```

```powershell
npm run simulation
```

Die Simulation spielt das ganze Spiel mit zwei Spielweisen durch und zeigt, wann welches Zimmer aufgeht. Mit `-- rennen,crash` dahinter zeigt sie eine bestimmte Wahl, mit `-- reihenfolgen` vergleicht sie 500 der 5040 Reihenfolgen der sieben Spiele.

## So funktioniert das Geld

- Vom Einsatz jedes Gastes geht der Hausvorteil in deine Kasse, der Rest in den Gewinntopf für die Gäste.
- Mehr Hausvorteil bringt mehr pro Runde, aber Gäste gehen früher. Bei leeren Plätzen lohnt sich weniger, bei vollem Haus mehr.
- Jedes Spiel zahlt im Schnitt genau 100 % minus Hausvorteil aus. Alle Chancen stehen im Spiel, die Statistik zeigt daneben die gemessene Quote.
- Während du weg bist, zählen höchstens 60 Minuten zu 5 % der normalen Einnahmen.
- Die Cheats in den Einstellungen geben Geld zum Testen. Die Statistik führt es getrennt.

Erstellt von [Nicolas Brand](https://n-brand.github.io/portfolio/).
