# Dreck und Putzkraft

Stand 25.12.2026.

## Wunsch von Nicolas

- „mach auch das die toiletten und der ganze raum am anfang sehr dreckig ist, alle räume die man bei start des spiels direkt hat sollen dreckig sein“
- „pro raum putzkraft einstellen und austellen möglich, bekommt fixbetrag pro minute“, „wenn ein raum grösser wird steigen auch kosten“, „es soll im spiel Putzkraft heissen, genderneutral“
- „wenn man einen neuen raum kauft ist er am anfang sauber, wird nach 1 tag dreckig und nach 2 tagen noch dreckiger“, „wenn man putz feuert wird es nach einem tag wieder dreckig“
- „dreck senkt, wie lange kunden da sind und wie viele kunden in den raum gehen“
- „selbst per knopf an der stelle wo dreck ist“

## Regeln

| | Sauber | Dreckig | Sehr dreckig |
|---|---|---|---|
| ohne Putzkraft | sofort nach dem Putzen, neue Zimmer | nach 1 Spieltag (10 gespielte Minuten) | nach 2 Spieltagen |
| Gäste, die kommen | alle | 15 % weniger | 30 % weniger |
| so lange bleiben sie | normal | 10 % kürzer | 20 % kürzer |
| Eingang und Toiletten | ganze Wirkung | 15 % weniger Wirkung | 30 % weniger Wirkung |

- Automaten, Bar, Eingang und Toiletten sind am Anfang sehr dreckig, mit so viel Dreck wie nach drei Tagen. Mehr wird es nie.
- Eine Putzkraft schafft den Dreck eines Tages in 40 Sekunden, ein ganz verdrecktes Zimmer ist nach 80 Sekunden wieder sauber und nach zwei Minuten blitzblank.
- Der Lohn ist fest und wird laufend bezahlt. Er steht bei jedem Zimmer in `balance.js` und ist mit jeder Vergrösserung fünfmal so hoch, beim Eingang mit jeder Eingangsgrösse. Die Kasse geht dadurch nie ins Minus.
- Selbst putzen kostet nichts: Zehn Klicks machen das dreckigste Zimmer blitzblank, nach vieren ist es nur noch dreckig, nach sieben sauber. Der letzte Klick nimmt auch mit, was inzwischen dazukam.
- Alte Spielstände: Alle Zimmer sind beim Laden sauber, danach gilt dasselbe wie sonst. Während man weg ist oder Pause macht, wird nichts dreckig.

## Ansätze

| Ansatz | Dafür | Dagegen |
|---|---|---|
| **A: Dreck als Zahl in Tagen, drei Zustände (gewählt)** | leicht zu verstehen, genau so beschrieben | die Wirkung kommt in zwei Schritten |
| B: Wirkung wächst stufenlos | keine Sprünge | „nach 1 Tag dreckig“ wäre nirgends zu sehen, die Zahlen im Fenster änderten sich dauernd |
| C: Putzkraft als weitere Ausbaustufe | kein neues Bedienelement | man könnte sie nicht entlassen, und der Lohn ginge unter |

Selbst putzen:

| Ansatz | Dafür | Dagegen |
|---|---|---|
| **A: Höchstens vier Knöpfe über dem Dreck, jeder Klick nimmt die nächsten Flecken mit (gewählt)** | der Raum bleibt übersichtlich, man sieht, wo etwas zu tun ist | nicht jeder Fleck hat einen eigenen Knopf |
| B: Ein Knopf je Fleck | genau an jeder Stelle | bei bis zu 60 Flecken ein Bild voller Knöpfe und viel Klickerei |
| C: Ein Knopf im Hinweis links | nichts im Raum | man putzt nicht an der Stelle, wo es dreckig ist |

## Zu sehen

- Knöpfe mit Besen, solange das Zimmer dreckig ist und keine Putzkraft da ist, danach bis alles weg ist. Sie verteilen sich über den Raum und erscheinen nur, wo man die Stelle auch sieht. Liegt der Rest neben dem Bild (Handy), sitzt der Knopf am Rand.

- Flecken, Pfützen, Papier und Becher am Boden, je mehr Dreck, desto mehr davon. In den Toiletten zusätzlich Klopapier und Pfützen, beim Eingang liegt der Müll auf dem Gehweg.
- Die Putzkraft läuft mit dem Wischmopp von Fleck zu Fleck, und genau dort verschwindet er.
- Müllsäcke in den Ecken, Schimmel an den Wänden und Spinnweben gibt es erst, wenn es schlimm ist.
- Im Fenster „Ausbauen“ und im Büro eine Zeile „Putzkraft“ mit Zustand, Wirkung und Lohn. Bei einem dreckigen Zimmer ohne Putzkraft steht links ein kleiner Hinweis.
- Das Einkommen oben ist nach Abzug der Löhne.
- Bei den Toiletten heisst die Verbesserung „Reinigung“ neu „Service“, damit man sie nicht mit der Putzkraft verwechselt.
