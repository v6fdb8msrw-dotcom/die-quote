# Die Quote

Partyspiel für 2 bis 10 Leute in einem Raum: Fernseher oder Laptop zeigt den 3D-Pub, gespielt wird am Handy. Man wettet darauf, ob die anderen ihre Frage wissen. Auftraggeber ist Tim (kein Programmierer, Deutsch, duzen).

## Feste Vorgaben

- Es gewinnt, wer am besten tippt. Absichtlich falsch zu antworten darf sich nie lohnen. Kein Moderator.
- **Runde (Tims Vorgabe):** Jeder war genau einmal dran, oder alle spielen zusammen. Längen 10, 15, 20, 30, 40 (`LENGTHS`, `makePlan`, `turnOf`), ein Test sichert das ab.
- **Minus und Kredit sind gewollt:** Strafen sind Prozente der eigenen Chips mit Mindestbetrag (`BAD`, `cut`) und dürfen ins Minus drücken. Feste Beträge wachsen mit dem Durchschnitt am Tisch (`scaled`, `up`, `s.lvl`). Kredit klein oder groß (`loanOffer`) gleicht das Minus aus, zurück kommt er am Ende mit Zinsen.
- All-in ist immer erlaubt und wird **nicht** gebremst (Tim: eigenes Risiko).
- Einsätze sind geheim: Der Fernseher zeigt nur grob wenig, mittel oder viel.
- Die Quote erscheint groß, bevor die Frage kommt. Danach Kamera von oben auf den Tisch.
- Chips fliegen in den Lostopf, der am Haken nach oben aus dem Bild gezogen wird.
- Grafik: 3D-Pub mit Holzboden. Die Figuren sind die **Pechvögel** (16 wählbare Vögel mit Croupier-Fliege, `FIGS`), sie sind das Erkennungszeichen des Spiels. Keine Menschen.
- Alles kostenlos, kein Cloudflare. Veröffentlicht unter https://v6fdb8msrw-dotcom.github.io/die-quote/ (von Tim freigegeben): Jeder Push auf `main` geht nach wenigen Minuten online (`.github/workflows/deploy.yml`). Das Repo ist öffentlich, deshalb Commits nur mit der noreply-Adresse.

## Spezialrunden

Liste und Mindestspielerzahl: `SPECIALS` in `engine.ts`, Namen und Erklärung: `ROUND` in `parts.tsx`. In der Lobby einzeln abschaltbar (`settings.off`). Einzelspieler-Runden (`isTurn`) zählen als Zug in einer Reihum-Runde, die anderen sind eine eigene Runde.

- „Der Dümmste fliegt“ kommt ab drei Leuten in jeder Partie vor, nie in der ersten Runde. Antwort wird am Handy getippt (nicht mehr von den anderen bewertet, Tims Vorgabe), bis 4 Leute 3 Leben, ab 5 Leuten 2. Wer rausfliegt, zahlt 25 % an die anderen.
- Alte: Alle gegen alle, Kopf an Kopf, Der Dümmste fliegt, Team-Buzzer. Neu: Bluff (`bluff`), Pleitegeier (`geier`), Auktion (`auktion`), Schätzduell (`near`), 60 Sekunden (`blitz`), Wer von uns? (`wer`, Sätze in `prompts.ts`).
- Schätzduell: Bei der eigenen Wette zählt die eigene Schätzung nicht mit, sonst lohnt sich absichtlich falsches Schätzen.
- Sabotage wollte Tim nicht.

## Besucher (Sonderfiguren)

Kommen nicht nach Plan, sondern wenn am Tisch etwas passiert (`invite` in `engine.ts`): je Figur höchstens zweimal pro Partie (kurz: einmal), dazwischen mindestens `VISIT_GAP` Runden. In der Lobby abschaltbar.

- **Sheriff** (`kopfgeld`): wenn jemand klar führt (`LEAD`). Weiß der Gejagte die Antwort, bekommt er `BOUNTY`, sonst wird geschossen und er verliert 25 % an alle, die dagegen gewettet haben. Der Schuss ist ein Revolver-Duell mit Zeitlupe (`call` in `stage.ts`, Kameras `iron` und `bullet`). Nie zweimal derselbe Spieler, Pause = Spielerzahl plus 3 Runden (`sheriffGap`, Tims Vorgabe: darf niemanden dauerhaft treffen).
- **Don Krähone** (`don`): nach verlorenem All-in oder Kredit, sonst einmal im letzten Drittel. Eine Frage für alle, Falsche zahlen 20 % an die Richtigen.
- **Richter Marabu** (`gericht`): besucht den mit den meisten Schulden, erscheint im Rauch an seinem Pult. Richtig streicht die Hälfte der Schulden, falsch kommen 10 % dazu. Nicht zweimal derselbe.
- **Bankvogel** bei jedem Kredit.

## Extras zwischen den Runden

Höchstens eins zwischen zwei Runden (Tims Vorgabe, `roundOver` in `engine.ts`, Test sichert es ab). Hauptsache bleibt: Fragen beantworten.

- **Schrotflinte** für zwei richtige Wetten in Folge (`STREAK`), bleibt geladen bis zum Schuss (`p.armed`, Anzeige am Handy), danach `RELOAD` Züge Ruhe. Darf als Einziges mitten in eine Runde. Kostet 15 %.
- **Besetzung** (`cast`, `GUESTS`, `makeCast`): Tim „ganz wichtig“: Nie treten alle Sonderfiguren in einer Partie auf. Je Partie 4 bis 8 von 11 (Sheriff, Don, Richter, Barkeeper, Dynamit, Boxkampf, Elster, Uhu, Razzia, Schwarzmarkt, Hochzeit), wer letztes Mal fehlte, ist eher dran. `makeExtras` verteilt die Überraschungen der Besetzung (je höchstens zweimal, in langen Partien dreimal), `fitsNow` verschiebt, was vor der nächsten Runde nicht passt. Alle in der Lobby abschaltbar. Casino, Halbzeit, Finale und Bankvogel gibt es immer.
- **Boxkampf** (`kampf`, `hiebe`, `ko`, Werte `BOX`): Zwei zufällige Spieler boxen im Ring auf dem Tisch, wer am Handy in 12 Sekunden öfter drückt, gewinnt (höchstens 15 Schläge pro Sekunde zählen). Die anderen wetten, der Sieger bekommt ein Viertel aller Einsätze, der Verlierer zahlt nichts.
- **Elster** (`elster`, `raten`, `ertappt`): Dieb mit Sturmmaske beklaut heimlich einen zufälligen Spieler. Bis zur Auflösung sind alle Kontostände verdeckt, auch die eigenen (`hidden`, gilt auch in `viewFor`). Alle raten, bei wem.
- **Wahrsager-Uhu** (`uhu`, `orakel`): drei konkrete Visionen mit Namen oder Zahl für die nächste Runde (`Omen`: leicht 200, mittel 400, schwer 800), jeder wählt eine. „X macht Plus, ja oder nein“ war Tim zu unkonkret. `block` sperrt Visionen, die man durch absichtlich falsches Antworten selbst wahr machen könnte.
- **Razzia und Käfig** (`razzia`, `verhoer`, `kaefig`): Zwei Polizisten (blaue Uniform, Tims Wunsch) stellen allen dieselbe A–D-Frage (kein Reaktionsknopf, Tims Wunsch). Von denen, die falsch liegen, muss der Langsamste in den Käfig: 10 % Strafe und eine ganze Runde nicht mitwetten (`jail`), die eigene Frage bekommt er trotzdem. Wissen es alle, sitzt keiner. Jeder höchstens einmal pro Partie. Tim: Der Käfig darf **keine** Strafe für die Schrotflinte sein. Die Zeit misst das Handy selbst.
- **Schwarzmarkt** (`koffer`, `auf`): Kuckuck Kalle bietet einem Spieler einen Koffer an, Geld (rund 30 %, mindestens 300) oder Bombe (20 %, mindestens 150), 50 zu 50, nehmen oder ablehnen.
- **Hochzeit** (`hochzeit`, `scheidung`, `ehe`): ab drei Spielern traut Pater Storch zwei zufällige. Eine Runde lang teilen sie Gewinn und Verlust, abgerechnet wird am Rundenende. Zylinder und Schleier über `Figure.wed`.
- **Abgelehnt von Tim, nicht wieder einbauen:** Spiegel gegen die Flinte, Geldregen, Lupe, Bremse für Endbeträge.
- **Abgelehnt:** Lupe (heimlich fremde Wetten sehen), Bremse für hohe Endbeträge (war gebaut, Tim wollte sie wieder raus: über 20.000 ist nicht schlimm), vorerst keine neuen Spiele.
- **Dynamit** (`nade`, Phasen `granate`, `heiss`, `boom`; im Code heißt es noch Granate): je nach Länge ein- bis viermal. Reihum tippt jeder einen Begriff zur Kategorie, jeder zählt nur einmal, die Lunte wird immer kürzer (`FUSE`). Wer nichts weiß, zahlt 15 % an die anderen. Fehlt ein richtiger Begriff, kann die Mehrheit ihn gelten lassen. Kategorien: `begriffe.ts`, mindestens 30 Einträge. Modell: `src/pub/dynamite.ts`.
- **Verkohlt** bleibt man genau eine Runde (`marked` in `stage.ts`).
- **Barkeeper** (`bar`, Phasen `tresen`, `zeche`): Der Letzte schickt ihn zu jemandem, der 25 % seiner Chips Trinkgeld zahlt (`tipOf`). Das Geld bekommt der Letzte. Verschwommene Fragen wollte Tim nicht.
- **Casino** (`casino`, Regeln in `src/casino.ts`, 3D in `src/pub/casino.ts`): Roulette und Blackjack je genau einmal, eins in der Mitte, eins direkt vor dem Finale, Reihenfolge zufällig. Mitmachen ist Pflicht, mindestens 10 %, höchstens die Hälfte der Chips, auf eine Zahl höchstens 2 %. Tim: super, so lassen. Croupière ist Elster Estelle (`CROUPIER`).
- **Halbzeit** (`halbzeit`): Kamerafahrt vom Letzten zum Ersten.
- **Finale** (`finale`): immer die letzte Runde. Geheimer Einsatz (mindestens ein Fünftel), dann bis zu drei Fragen für alle, jede schwerer. Nach jeder: aussteigen oder weiter (`weiter`, `STEPS`: Einsatz 2-, 4- oder 8-fach zurück). Falsch = Einsatz weg.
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
- `src/pub/solo.ts`: einzelner 3D-Vogel für die Figurenwahl am Handy. `src/pub/chips.ts`: Chips. `src/pub/furniture.ts`: Käfig, Richterpult, Boxring, Koffer.
- Neue Vögel: `BIRD` und `spec` in `figures.ts`, `COLORS`/`LOOKS` in `parts.tsx`, `featherMats` in `stage.ts`, `FIGS` in `engine.ts`, Kleidung in `dress`, dann bei laufendem Dev-Server `node tools/portraits.mjs [Nummern]`. Nummern 10 bis 14 und 22 bis 27 (Polizist, Elster, Uhu, Richter, Kuckuck, Storch) sind Besucher. Handy-Hintergrund: `node tools/backdrop.mjs`.

## Am Spieleabend

- Nachzügler landen in `s.waiting` und sitzen ab der nächsten Runde mit eigener Runde am Tisch (`seatWaiting`). Der Code steht während der Partie oben links.
- Wer getrennt ist, hält niemanden auf: `playable` schiebt seine Runden nach hinten, Gruppenrunden laufen nur mit Anwesenden (`here`). Gewinnen kann nur, wer noch da ist.
- „Der Dümmste fliegt“ passt die Leben an die Zahl der Leute an (`r.lives`), sonst dauert sie bei zehn Leuten über 40 Minuten.
- Bildschirm bleibt wach (`main.tsx`). Hört ein Handy 13 Sekunden nichts vom Fernseher, lädt es sich neu und setzt sich wieder an seinen Platz (`Phone.tsx`).
- Bei Fragen nach Menschen genügt der Nachname (`surnames` in `engine.ts`).

## Testen

- `npm run dev` (Port 5185), `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `?net=local&bots=5` spielt mit Testspielern ohne Internetverbindung zwischen Tabs, `?speed=N` beschleunigt, `?join=CODE` ist die Handy-Ansicht.
- Echte Handys im selben WLAN: Dev-Server laufen lassen, `http://localhost:5185` öffnen, QR-Code scannen. Der Dev-Server reicht die Nachrichten weiter (`vite.config.ts`, `net.ts`). Die veröffentlichte Fassung nutzt stattdessen WebRTC und braucht https. Tim hat zu zweit mit echten Handys gespielt, es lief.
