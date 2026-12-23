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

## Phase 6: 3D-Halle

Die Halle ersetzt nur die 2D-Ansicht des Raums, Spiellogik und Bedienfelder bleiben. 2D bleibt für schwache Geräte wählbar. Zuerst nur das Hinterzimmer in 3D ausprobieren, dann entscheiden, ob das früher als Phase 6 kommt.

Nicolas hat am 23.12.2026 erlaubt, 3D-Teile aus Batverse (`C:\Source\random\sachen\batverse`) zu kopieren:

| Teil | Datei in Batverse | Einstieg |
|------|-------------------|----------|
| Spielautomat, viele davon als Instanzen | `js/gotham/spielautomat-modell.js` | `buildSpielautomat`, `spielautomatInstanzen` |
| Halle mit Tischen, Bar und Kasse | `js/gotham/casino-v2.js` | `buildCasino2` |
| Personal-Figur | `js/gotham/gotham-casino.js` | `figurPersonal` |
| Jeton-Stapel und Jeton-Automat | `js/ui/jetons.js` | `jetStack`, `buildJetonAutomat` |

Beim Kopieren beachten: Die Dateien sind klassische Skripte und nutzen Globales aus Batverse (`THREE`, `scene`, `canvasTex`, `dkAdd`, `gates`). Sie müssen in Module umgebaut und von Kollision und Bedienung getrennt werden. Three.js (dort 0.160.0) lokal ablegen, damit das Spiel offline läuft. Namen wie „Gotham“ ersetzen.

Vorlagen für die Spielregeln: `js/ui/casino-spiele.js`, `js/ui/roulette.js`.
