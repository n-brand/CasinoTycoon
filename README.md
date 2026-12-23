# CasinoTycoon

Aufbauspiel im Browser: Du erbst ein pleitegegangenes Hinterzimmer mit drei Automaten und Schulden. Ziel ist das ganze Casino-Hochhaus. Von Anfang an offen sind Büro, Eingang, Toiletten und Spielautomaten. Freischalten kann man Blackjack, Bar, Roulette, Crash und Poker, danach endlos.

Nur Spielgeld: keine Zahlungen, keine echten Gewinne, keine Werbung.

## Starten

```powershell
node C:\Source\CasinoTycoon\tools\server.js
```

Dann http://localhost:4195 öffnen. Die Halle ist in 3D. Eine 2D-Ansicht mit demselben Spielstand gibt es unter http://localhost:4195/?2d, sie springt auch ein, wenn ein Browser kein 3D kann.

Alles liegt im Projekt, auch Three.js. Spielstand und Lautstärken speichert der Browser.

Beenden mit Strg+C. Node 22.2 oder neuer reicht, es gibt nichts zu installieren.

## Prüfen

```powershell
npm test
```

```powershell
npm run simulation
```

Die Simulation spielt das ganze Spiel mit zwei Spielweisen durch und zeigt, wann welches Zimmer aufgeht.

## So funktioniert das Geld

- Vom Einsatz jedes Gastes geht der Hausvorteil in deine Kasse, der Rest in den Gewinntopf für die Gäste.
- Mehr Hausvorteil bringt mehr pro Runde, aber Gäste gehen früher. Bei leeren Plätzen lohnt sich weniger, bei vollem Haus mehr.
- Jedes Spiel zahlt im Schnitt genau 100 % minus Hausvorteil aus. Alle Chancen stehen im Spiel, die Statistik zeigt daneben die gemessene Quote.
- Während du weg bist, zählen höchstens 60 Minuten zu 5 % der normalen Einnahmen.
- Der Reiter „Cheats“ gibt Geld zum Testen. Die Statistik führt es getrennt.
