# Die Quote

Partyspiel für 2 bis 10 Leute in einem Raum: Fernseher oder Laptop zeigt den 3D-Pub, gespielt wird am Handy. Man wettet darauf, ob die anderen ihre Frage wissen. Auftraggeber ist Tim (kein Programmierer, Deutsch, duzen).

## Feste Vorgaben

- Es gewinnt, wer am besten tippt. Absichtlich falsch zu antworten darf sich nie lohnen. Kein Moderator.
- Wer pleite ist, fliegt nicht raus, sondern bekommt einen Schuldschein. All-in ist immer erlaubt.
- Einsätze sind geheim: Der Fernseher zeigt nur grob wenig, mittel oder viel.
- Die Quote erscheint groß, bevor die Frage kommt. Danach Kamera von oben auf den Tisch.
- Chips fliegen in den Lostopf, der am Haken nach oben aus dem Bild gezogen wird.
- Grafik: 3D-Pub mit Holzboden. Die Figuren sind die **Pechvögel** (zehn Vögel mit Croupier-Fliege), sie sind das Erkennungszeichen des Spiels. Keine Menschen.
- Alles kostenlos, kein Cloudflare. Veröffentlicht unter https://v6fdb8msrw-dotcom.github.io/die-quote/ (von Tim freigegeben): Jeder Push auf `main` geht nach wenigen Minuten online (`.github/workflows/deploy.yml`). Das Repo ist öffentlich, deshalb Commits nur mit der noreply-Adresse.

## Spezialrunden

Liste und Mindestspielerzahl: `SPECIALS` in `engine.ts`, Namen und Erklärung: `ROUND` in `parts.tsx`. In der Lobby einzeln abschaltbar (`settings.off`). Kurz/Normal/Lang = 4/7/10 Spezialrunden, erst wenn jede dran war, wiederholt sich eine.

- „Der Dümmste fliegt“ kommt ab drei Leuten in jeder Partie vor, nie in der ersten Runde.
- Alte: Alle gegen alle, Kopf an Kopf, Der Dümmste fliegt, Team-Buzzer. Neu: Bluff (`bluff`), Pleitegeier (`geier`), Auktion (`auktion`), Schätzduell (`near`), 60 Sekunden (`blitz`), Wer von uns? (`wer`, Sätze in `prompts.ts`).
- Schätzduell: Bei der eigenen Wette zählt die eigene Schätzung nicht mit, sonst lohnt sich absichtlich falsches Schätzen.
- Sabotage wollte Tim nicht.

## Besucher (Sonderfiguren)

Kommen nicht nach Plan, sondern wenn am Tisch etwas passiert (`invite` in `engine.ts`): je Figur höchstens zweimal pro Partie (kurz: einmal), dazwischen mindestens `VISIT_GAP` Runden. In der Lobby abschaltbar.

- **Sheriff** (`kopfgeld`): wenn jemand klar führt (`LEAD`). Weiß der Gejagte die Antwort, bekommt er 300, sonst wird geschossen und er verliert 20 % an alle, die dagegen gewettet haben. Der Schuss ist ein Revolver-Duell mit Zeitlupe (`call` in `stage.ts`, Kameras `iron` und `bullet`). Nie zweimal derselbe Spieler, Pause = Spielerzahl plus 3 Runden (`sheriffGap`, Tims Vorgabe: darf niemanden dauerhaft treffen).
- **Don Krähone** (`don`): nach verlorenem All-in oder Kredit, sonst einmal im letzten Drittel. Eine Frage für alle, Falsche zahlen Schutzgeld an die Richtigen.
- **Bankvogel** bei jedem Kredit.

## Extras zwischen den Runden

Höchstens eins zwischen zwei Runden (Tims Vorgabe, `roundOver` in `engine.ts`, Test sichert es ab). Hauptsache bleibt: Fragen beantworten.

- **Schrotflinte** für zwei richtige Wetten in Folge (`STREAK`).
- **Dynamit** (`nade`, Phasen `granate`, `heiss`, `boom`; im Code heißt es noch Granate): ein- bis zweimal pro Partie. Reihum tippt jeder einen Begriff zur Kategorie, jeder zählt nur einmal, die Lunte wird immer kürzer (`FUSE`). Wer nichts weiß, verliert 150 Chips (`NADE`). Fehlt ein richtiger Begriff, kann die Mehrheit ihn gelten lassen. Kategorien: `begriffe.ts`, mindestens 30 Einträge. Modell: `src/pub/dynamite.ts`.
- **Verkohlt** bleibt man genau eine Runde (`marked` in `stage.ts`).
- **Barkeeper** (`bar`, Phasen `tresen`, `zeche`): Der Letzte schickt ihn zu jemandem, der 20 % seiner Chips Trinkgeld zahlt (100 bis 500, `tipOf`). Das Geld bekommt der Letzte. Verschwommene Fragen wollte Tim nicht.
- **Casino** (`casino`, Regeln in `src/casino.ts`, 3D in `src/pub/casino.ts`): Roulette und Blackjack je genau einmal, eins in der Mitte, eins direkt vor dem Finale, Reihenfolge zufällig. Mitmachen ist Pflicht, mindestens 50, höchstens die Hälfte der Chips, auf eine Zahl höchstens 20. Croupière ist Elster Estelle (`CROUPIER`).
- **Halbzeit** (`halbzeit`): Kamerafahrt vom Letzten zum Ersten.
- **Finale** (`finale`): immer die letzte Runde. Eine Frage für alle, geheimer Einsatz auf sich selbst, alles erlaubt.
- **Rundenstart** (`runde`): drei Kamerafahrten im Wechsel (`enter` in `stage.ts`) mit „Runde N“.
- **Themenwahl** (`wahl`): Wer allein Letzter ist und deutlich zurückliegt, wählt aus zwei Themen.
- **Erklärkarten** (`karte`): Texte in `regeln.ts`, müssen zu den Regeln passen. Haben alle „Verstanden“ gedrückt, geht es sofort weiter.
- **Keine Sterne:** Waren als zweite Wertung gebaut, Tim wollte sie wieder raus. Es zählen nur Chips.
- **Sitzordnung:** Alle sitzen rundum mit gleichem Abstand, egal wie viele (`stage.ts`, Tims Vorgabe). Deshalb schaut die Kamera bei Übersichten von weiter oben.

## Aufbau

- `src/engine.ts`: alle Regeln, reine Funktionen (`act`, `tick`, `advance`, `viewFor`). Der Fernseher ist der Host und entscheidet, Handys bekommen nur ihre gefilterte Ansicht.
- `src/host.ts` Spielstand auf dem Fernseher, `src/net.ts` Verbindung (trystero/WebRTC), `src/bots.ts` Testspieler.
- `src/Tv.tsx` Fernseher, `src/Phone.tsx` Handy, `src/parts.tsx` Farben, Figurennamen, gemeinsame Teile.
- `src/pub/room.ts` Raum, `src/pub/figures.ts` Pechvögel, `src/pub/stage.ts` Kamera, Chips, Topf, Federn, Rausflug.
- **Fragen:** rund 5.500 Fragen in 47 Kategorien (Tims Minimum: 30) und 135 Listen. `sorten.ts` verteilt ältere Fragen auf die feineren Kategorien. Neue Fragen gehören nach `src/fragen/` (eine Datei je Thema, eingebunden in `index.ts`, gelesen von `lies.ts`). Blockformat: `@kategorie|Schwierigkeit|Frage mit {}`, darunter Zeilen `Stichwort=Antwort;Variante`. `2!` = Schwierigkeit 2, aber immer mit Auswahl. `#kategorie` = danach das alte Zeilenformat. Vergleich von Antworten: `text.ts`.
- **Trickfragen** (Kategorie `falle`) kommen nur bei „Der Dümmste fliegt“ vor (Tims Vorgabe, ein Test sichert das ab).
- Nach neuen Fragen prüfen: `nice npx vitest run --config tools/fragen.config.ts` schreibt Auffälliges nach `/tmp/fragen.txt` und sinngleiche Fragen nach `/tmp/dopplungen.json`.
- Ältere Fragen stehen in `src/questions.ts` und `questions2.ts` im Format `Schwierigkeit|Frage|Antwort;Variante|Zusatz`. Zusatz: drei falsche Antworten (A bis D) oder `~10` (Schätzfrage, erlaubte Abweichung). **Schwierigkeit (Tims Vorgabe):** 1 = Allgemeinbildung (Hauptstadt von Norwegen), 2 = kann man wissen, beide frei beantwortet. 3 und unbekannte Jahreszahlen immer mit A bis D (Test prüft das). Nichts, was jedes Kleinkind weiß („Wie viele Beine hat ein Pferd?“). Fünfter Teil „?“: frei, Auswahl nur in „60 Sekunden“; „+“: taugt auch für die Bluff-Runde. Schwerpunkt Sport, Autos, Erdkunde, Musik, Film (`WEIGHT` in `engine.ts`), weitere ältere Fragen in `questions3.ts`. Kategorie-Runde „Nenne fünf“: Listen in `lists.ts` und `lists2.ts`, alles Richtige muss drinstehen, Wechselndes mit festem Zeitraum. „Der Dümmste fliegt“ nimmt nur offene leichte Fragen, Schätzfragen gibt es nur im Schätzduell.
- `src/pub/solo.ts`: einzelner 3D-Vogel für die Figurenwahl am Handy. `src/pub/chips.ts`: Chips.
- Neue Vögel: `BIRD` und `spec` in `figures.ts`, `COLORS`/`LOOKS` in `parts.tsx`, `featherMats` in `stage.ts`, dann `node tools/portraits.mjs`. Handy-Hintergrund: `node tools/backdrop.mjs`.

## Am Spieleabend

- Nachzügler landen in `s.waiting` und sitzen ab der nächsten Runde mit eigener Runde am Tisch (`seatWaiting`). Der Code steht während der Partie oben links.
- Wer getrennt ist, hält niemanden auf: `playable` schiebt seine Runden nach hinten, Gruppenrunden laufen nur mit Anwesenden (`here`). Gewinnen kann nur, wer noch da ist.
- „Der Dümmste fliegt“ passt Fragerunden und Leben an die Zahl der Leute an (`r.passes`, `r.lives`), sonst dauert sie bei zehn Leuten über 40 Minuten.
- Bildschirm bleibt wach (`main.tsx`). Hört ein Handy 13 Sekunden nichts vom Fernseher, lädt es sich neu und setzt sich wieder an seinen Platz (`Phone.tsx`).
- Bei Fragen nach Menschen genügt der Nachname (`surnames` in `engine.ts`).

## Testen

- `npm run dev` (Port 5185), `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `?net=local&bots=5` spielt mit Testspielern ohne Internetverbindung zwischen Tabs, `?speed=N` beschleunigt, `?join=CODE` ist die Handy-Ansicht.
- Echte Handys im selben WLAN: Dev-Server laufen lassen, `http://localhost:5185` öffnen, QR-Code scannen. Der Dev-Server reicht die Nachrichten weiter (`vite.config.ts`, `net.ts`). Die veröffentlichte Fassung nutzt stattdessen WebRTC und braucht https. Tim hat zu zweit mit echten Handys gespielt, es lief.
