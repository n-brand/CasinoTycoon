# CasinoTycoon

Aufbauspiel im Browser: Du erbst ein pleitegegangenes Hinterzimmer mit drei Automaten und Schulden. Ziel ist das ganze Casino-Hochhaus. Spielbar ist Stockwerk 1.

Nur Spielgeld: keine Zahlungen, keine echten Gewinne, keine Werbung.

## Starten

```powershell
node C:\Source\CasinoTycoon\tools\server.js
```

Dann öffnen:

- 2D: http://localhost:4195
- 3D: http://localhost:4195/3D/

Beide Versionen haben einen eigenen Spielstand und laufen ohne Internet, auch Three.js liegt im Projekt.

Beenden mit Strg+C. Node 22.2 oder neuer reicht, es gibt nichts zu installieren.

## Prüfen

```powershell
npm test
```

```powershell
npm run simulation
```

Die Simulation spielt Stockwerk 1 je 30-mal mit zwei Spielweisen durch und zeigt die Dauer.

## So funktioniert das Geld

- Vom Einsatz jedes Gastes geht der Hausvorteil in deine Kasse, der Rest in den Gewinntopf für die Gäste.
- Mehr Hausvorteil bringt mehr pro Runde, aber Gäste gehen früher. Bei leeren Plätzen lohnt sich weniger, bei vollem Haus mehr.
- Der Automat zahlt im Schnitt genau 100 % minus Hausvorteil aus. Alle Chancen stehen im Spiel, die Statistik zeigt daneben die gemessene Quote.
- Während du weg bist, zählen höchstens 60 Minuten zu 5 % der normalen Einnahmen.
