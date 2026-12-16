# Die Quote

Partyspiel für 2 bis 10 Leute in einem Raum: Fernseher oder Laptop zeigt den 3D-Pub, gespielt wird am Handy. Man wettet darauf, ob die anderen ihre Frage wissen. Auftraggeber ist Tim (kein Programmierer, Deutsch, duzen).

## Feste Vorgaben

- Es gewinnt, wer am besten tippt. Absichtlich falsch zu antworten darf sich nie lohnen. Kein Moderator.
- Wer pleite ist, fliegt nicht raus, sondern bekommt einen Schuldschein. All-in ist immer erlaubt.
- Einsätze sind geheim: Der Fernseher zeigt nur grob wenig, mittel oder viel.
- Die Quote erscheint groß, bevor die Frage kommt. Danach Kamera von oben auf den Tisch.
- Chips fliegen in den Lostopf, der am Haken nach oben aus dem Bild gezogen wird.
- Grafik: 3D-Pub mit Holzboden. Die Figuren sind die **Pechvögel** (zehn Vögel mit Croupier-Fliege), sie sind das Erkennungszeichen des Spiels. Keine Menschen.
- Alles kostenlos, kein Cloudflare. Vor dem Veröffentlichen Tim fragen.

## Spezialrunden

Liste und Mindestspielerzahl: `SPECIALS` in `engine.ts`, Namen und Erklärung: `ROUND` in `parts.tsx`. In der Lobby einzeln abschaltbar (`settings.off`). Kurz/Normal/Lang = 4/7/10 Spezialrunden, erst wenn jede dran war, wiederholt sich eine.

- Alte: Alle gegen alle, Kopf an Kopf, Der Dümmste fliegt, Team-Buzzer. Neu: Bluff (`bluff`), Pleitegeier (`geier`), Auktion (`auktion`), Schätzduell (`near`), 60 Sekunden (`blitz`), Wer von uns? (`wer`, Sätze in `prompts.ts`).
- Schätzduell: Bei der eigenen Wette zählt die eigene Schätzung nicht mit, sonst lohnt sich absichtlich falsches Schätzen.
- Sabotage wollte Tim nicht.

## Aufbau

- `src/engine.ts`: alle Regeln, reine Funktionen (`act`, `tick`, `advance`, `viewFor`). Der Fernseher ist der Host und entscheidet, Handys bekommen nur ihre gefilterte Ansicht.
- `src/host.ts` Spielstand auf dem Fernseher, `src/net.ts` Verbindung (trystero/WebRTC), `src/bots.ts` Testspieler.
- `src/Tv.tsx` Fernseher, `src/Phone.tsx` Handy, `src/parts.tsx` Farben, Figurennamen, gemeinsame Teile.
- `src/pub/room.ts` Raum, `src/pub/figures.ts` Pechvögel, `src/pub/stage.ts` Kamera, Chips, Topf, Federn, Rausflug.
- `src/questions.ts` und `questions2.ts`: über 1.200 Fragen im Format `Schwierigkeit|Frage|Antwort;Variante|Zusatz`. Zusatz: drei falsche Antworten (A bis D) oder `~10` (Schätzfrage, erlaubte Abweichung). **Schwierigkeit (Tims Vorgabe):** 1 = Allgemeinbildung (Hauptstadt von Norwegen), 2 = kann man wissen, beide frei beantwortet. 3 und unbekannte Jahreszahlen immer mit A bis D (Test prüft das). Nichts, was jedes Kleinkind weiß („Wie viele Beine hat ein Pferd?“). Fünfter Teil „?“: frei, Auswahl nur in „60 Sekunden“; „+“: taugt auch für die Bluff-Runde. Schwerpunkt Sport, Autos, Erdkunde, Musik, Film (`WEIGHT` in `engine.ts`), neue Fragen in `questions3.ts`. Kategorie-Runde „Nenne fünf“: Listen in `lists.ts`, alles Richtige muss drinstehen, Wechselndes mit festem Zeitraum. „Der Dümmste fliegt“ nimmt nur offene leichte Fragen, Schätzfragen gibt es nur im Schätzduell.
- `src/pub/solo.ts`: einzelner 3D-Vogel für die Figurenwahl am Handy. `src/pub/chips.ts`: Chips.
- Neue Vögel: `BIRD` und `spec` in `figures.ts`, `COLORS`/`LOOKS` in `parts.tsx`, `featherMats` in `stage.ts`, dann `node tools/portraits.mjs`. Handy-Hintergrund: `node tools/backdrop.mjs`.

## Testen

- `npm run dev` (Port 5185), `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `?net=local&bots=5` spielt mit Testspielern ohne Internetverbindung zwischen Tabs, `?speed=N` beschleunigt, `?join=CODE` ist die Handy-Ansicht.
- Echte Handys im selben WLAN: Dev-Server laufen lassen, `http://localhost:5185` öffnen, QR-Code scannen. Der Dev-Server reicht die Nachrichten weiter (`vite.config.ts`, `net.ts`). Die veröffentlichte Fassung nutzt stattdessen WebRTC und braucht https, das ist noch nicht mit echten Handys getestet.
