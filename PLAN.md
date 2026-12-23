# Plan

## Phase 1: Hinterzimmer (spielbar)

Automaten, Gäste, 5 Verbesserungen, Hausvorteil, Schulden in 3 Raten, Kundenkampf gegen die Spielhalle gegenüber, Spielstand, Offline-Einnahmen, Statistik.

## Phase 2: Bar mit Blackjack

- Stockwerke als eigene Bausteine, frühere Stockwerke verdienen weiter
- Blackjack selbst spielen, Gäste an Tischen, Dealer als Personal
- Eigener Rivale

## Phase 3: Saal mit Roulette

## Phase 4: Highroller mit Crash und Mines

## Phase 5: Penthouse mit Poker-Finale, danach Endlosmodus

## 3D-Version

Das Hinterzimmer gibt es in `3D/` schon in 3D. Übernommen aus Batverse (`C:\Source\random\sachen\batverse`, Kopieren erlaubt von Nicolas am 23.12.2026): Spielautomat, Figuren, Personal, Jetons, dazu Teppich, Wände, Theke und Kronleuchter nach dem Casino v2.

Nächste Schritte:

- Auf einem echten Handy ausprobieren
- Entscheiden, ob 3D die Hauptversion wird. Dann entfällt die doppelte Spiellogik
- Weitere Teile für spätere Stockwerke: Blackjack-, Roulette- und Pokertisch, Kasse und High-Limit-Raum aus `js/gotham/casino-v2.js` (`buildCasino2`), Spielregeln aus `js/ui/casino-spiele.js` und `js/ui/roulette.js`
