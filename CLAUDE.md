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
- Grafik: 3D-Pub mit Holzboden. Die Figuren sind die **Pechvögel** (25 wählbare Vögel mit Croupier-Fliege, `FIGS`), sie sind das Erkennungszeichen des Spiels. Keine Menschen.
- Alles kostenlos, kein Cloudflare. Veröffentlicht unter https://v6fdb8msrw-dotcom.github.io/die-quote/ (von Tim freigegeben): Jeder Push auf `main` geht nach wenigen Minuten online (`.github/workflows/deploy.yml`). Das Repo ist öffentlich, deshalb Commits nur mit der noreply-Adresse.

## Spezialrunden

Liste und Mindestspielerzahl: `SPECIALS` in `engine.ts`, Namen und Erklärung: `ROUND` in `parts.tsx`. In der Lobby einzeln abschaltbar (`settings.off`). Einzelspieler-Runden (`isTurn`) zählen als Zug in einer Reihum-Runde, die anderen sind eine eigene Runde.

- „Der Dümmste fliegt“ kommt ab drei Leuten in jeder Partie vor, nie in der ersten Runde. Antwort wird am Handy getippt (nicht mehr von den anderen bewertet, Tims Vorgabe), bis 4 Leute 3 Leben, ab 5 Leuten 2, ab 7 Leuten nur 1 (Tims Vorgabe, gemessen mit 9 Leuten: gut 4 statt rund 15 Minuten). Mit nur einem Leben entfällt der Bonus für „kein Leben verloren“. Wer rausfliegt, zahlt 25 % an die anderen.
- Alte: Alle gegen alle, Kopf an Kopf, Der Dümmste fliegt, Team-Buzzer. Neu: Bluff (`bluff`), Pleitegeier (`geier`), Auktion (`auktion`), Schätzduell (`near`), 60 Sekunden (`blitz`), Wer von uns? (`wer`, Sätze in `prompts.ts`).
- Schätzduell: Bei der eigenen Wette zählt die eigene Schätzung nicht mit, sonst lohnt sich absichtlich falsches Schätzen.
- Sabotage wollte Tim nicht.

## Besucher (Sonderfiguren)

**Auftritte:** Jeder Gast kommt mit eigener Inszenierung (`stage.ts`): zu Fuß durch die Tür im Nebel, Kamera fährt von den Füßen zum Gesicht (`stride`, Kamera `entry`: Sheriff, Don, Elster, Kuckuck, Polizei), im Flug über den Tisch (`swoop`, Kamera `sky`: Bankvogel, Uhu, Storch, Spatz, Papagei), von der Decke (Richter samt Pult) oder aus dem Boden (Baron Kondor). Die Textkarte kommt erst nach dem Auftritt (`place` in `Tv.tsx`, `late`).

Kommen nicht nach Plan, sondern wenn am Tisch etwas passiert (`invite` in `engine.ts`): je Figur höchstens zweimal pro Partie (kurz: einmal), dazwischen mindestens `VISIT_GAP` Runden. In der Lobby abschaltbar.

- **Sheriff** (`kopfgeld`): wenn jemand klar führt (`LEAD`). Weiß der Gejagte die Antwort, bekommt er `BOUNTY`, sonst wird geschossen und er verliert 25 % an alle, die dagegen gewettet haben. Der Schuss ist ein Revolver-Duell mit Zeitlupe (`call` in `stage.ts`, Kameras `iron` und `bullet`). Nie zweimal derselbe Spieler, Pause = Spielerzahl plus 3 Runden (`sheriffGap`, Tims Vorgabe: darf niemanden dauerhaft treffen).
- **Don Krähone** (`don`): nach verlorenem All-in oder Kredit, sonst einmal im letzten Drittel. Eine Frage für alle, Falsche zahlen 20 % an die Richtigen.
- **Richter Marabu** (`gericht`): besucht den mit den meisten Schulden, erscheint im Rauch an seinem Pult. Richtig streicht die Hälfte der Schulden, falsch kommen 10 % dazu. Nicht zweimal derselbe.
- **Bankvogel** bei jedem Kredit.

## Extras zwischen den Runden

Höchstens eins zwischen zwei Runden (Tims Vorgabe, `roundOver` in `engine.ts`, Test sichert es ab). Hauptsache bleibt: Fragen beantworten.

- **Schrotflinte** für zwei richtige Wetten in Folge (`STREAK`), bleibt geladen bis zum Schuss (`p.armed`, Anzeige am Handy), danach `RELOAD` Züge Ruhe. Darf als Einziges mitten in eine Runde. Kostet 15 %.
- **Besetzung** (`cast`, `GUESTS`, `makeCast`): Tim „ganz wichtig“: Nie treten alle Sonderfiguren in einer Partie auf. Je Partie 4 bis 8 von 11 (Sheriff, Don, Richter, Barkeeper, Dynamit, Elster, Uhu, Razzia, Schwarzmarkt, Hochzeit, Testament), wer letztes Mal fehlte, ist eher dran. `makeExtras` verteilt die Überraschungen der Besetzung (je höchstens zweimal, in langen Partien dreimal), `fitsNow` verschiebt, was vor der nächsten Runde nicht passt. Alle in der Lobby abschaltbar. Casino, Halbzeit, Finale und Bankvogel gibt es immer.
- **Superhelden-Duell** (`kampf`, `hiebe`, `ko`, ersetzt seit 30.12.2026 den Boxkampf): Flattermann (Figur 21) und Doktor Würger (41) krachen durch die Fenster und kämpfen auf dem Tisch. Jeder wettet vorher auf einen von beiden, richtig verdoppelt. Reiner Zufall (`knockout`), höchstens einmal pro Partie und nur in etwa jeder zehnten (`DUEL_CHANCE`): **das seltenste Ereignis im Spiel (Tims Vorgabe)**. Beide sind keine Spielfiguren.
- **Molotow** (`wurf`, `brand`, `loeschen`, `src/pub/fire.ts`): Wer eine Frage richtig hat, obwohl der halbe Tisch dagegen wettete, wirft ihn auf jemanden. Der verliert mit jeder Frage Chips, bis er selbst eine richtig beantwortet. Dann löscht ihn die Feuerwehr (Figur 40). Feste Regel ohne Zufall, rund drei je Partie (`MOLO_MAX`, `MOLO_PAUSE`), seltener als die Schrotflinte (Tims Vorgabe).
- **Elster** (`elster`, `raten`, `ertappt`): Dieb mit Sturmmaske beklaut heimlich einen zufälligen Spieler. Bis zur Auflösung sind alle Kontostände verdeckt, auch die eigenen (`hidden`, gilt auch in `viewFor`). Alle raten, bei wem.
- **Wahrsager-Uhu** (`uhu`, `orakel`): drei konkrete Visionen mit Namen oder Zahl für die nächste Runde (`Omen`: leicht 200, mittel 400, schwer 800), jeder wählt eine. „X macht Plus, ja oder nein“ war Tim zu unkonkret. `block` sperrt Visionen, die man durch absichtlich falsches Antworten selbst wahr machen könnte.
- **Razzia und Käfig** (`razzia`, `verhoer`, `kaefig`): Zwei Polizisten (blaue Uniform, Tims Wunsch) stellen allen dieselbe A–D-Frage (kein Reaktionsknopf, Tims Wunsch). Von denen, die falsch liegen, muss der Langsamste in den Käfig: 10 % Strafe und eine ganze Runde nicht mitwetten (`jail`), die eigene Frage bekommt er trotzdem. Wissen es alle, sitzt keiner. Jeder höchstens einmal pro Partie. Tim: Der Käfig darf **keine** Strafe für die Schrotflinte sein. Die Zeit misst das Handy selbst.
- **Schwarzmarkt** (`koffer`, `auf`): Kuckuck Kalle bietet einem Spieler einen Koffer an, Geld (rund 30 %, mindestens 300) oder Bombe (20 %, mindestens 150), 50 zu 50, nehmen oder ablehnen.
- **Hochzeit** (`hochzeit`, `scheidung`, `ehe`): ab drei Spielern traut Pater Storch zwei zufällige. Eine Runde lang teilen sie Gewinn und Verlust, abgerechnet wird am Rundenende. Zylinder und Schleier über `Figure.wed`.
- **Testament** (`testament`, `erbe`, `siegel`, `erbt`, Texte in `kondor.ts`): Der Geist von Baron Kondor. Am Fernseher stehen sechs gewürfelte Sätze über sein Leben, dann drei A–D-Fragen dazu an alle. Wer am meisten weiß, erbt 600 (wächst mit), bei Gleichstand der Schnellste (das Handy misst). Weiß keiner etwas, erbt keiner.
- **Plapperpapagei** (`papagei`, `squawk`): Tim „ab und zu“. Nicht Teil der Besetzung, kommt in jeder zweiten Partie genau einmal mitten in eine normale Wette. Hat die Hälfte gesetzt, verrät er am Fernseher einen Einsatz mit Name, Betrag und Seite (`Blab`), die übrigen bekommen mindestens 15 Sekunden. Einzige Ausnahme von „Einsätze sind geheim“.
- **Abstauberrunde** (`spatz`, Phasen `dreck`, `stoss`, `schnapp`, Vogel Spatz Stibitz): Tims Vorgabe, genau zweimal pro Partie (ab drei Spielern). Liegt der Gefragte bei seiner Einzelfrage falsch, bleibt die Lösung geheim und die anderen buzzern am Handy (das Handy misst, 500 ms Sammelfenster). Wer richtig liegt, bekommt ein Drittel dessen, was der Gefragte verdient hätte (mindestens 100). Falsch kostet 5 %, dann darf der Nächste, höchstens drei Versuche (`TRIES`). Zählt die erste Antwort nach Einspruch doch, verfällt alles.
- **Abgelehnt von Tim, nicht wieder einbauen:** Stromausfall, Spiegel gegen die Flinte, Geldregen, Lupe (heimlich fremde Wetten sehen), Bremse für hohe Endbeträge (über 20.000 ist nicht schlimm). Vorerst keine neuen Spiele.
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

## Tempo mit vielen Leuten

Ab 7 Leuten laufen Kamerafahrten und Auflösungen schneller (`crowd`, `FAST`, `beatOf`). Ab 6 Leuten bleiben nur noch wenige Sekunden, sobald zwei Drittel fertig sind (`hurry`). `dauer.test.ts` misst mit menschlich langsamen Testspielern (`DAUER=datei.txt npx vitest run src/dauer.test.ts`): 9 Leute und 10 Runden rund 45 Minuten, 15 Runden rund 65. **Keine zusätzlichen Fragen einbauen, um Wartezeit zu füllen** (Tim: „zerstört unser Game“).

## Verbindung

Handys verbinden sich direkt mit dem Fernseher (`net.ts`, WebRTC über trystero). Klappt das nach 5 Sekunden nicht (Mobilfunk, strenge Router), läuft alles verschlüsselt über öffentliche Nostr-Vermittler (`funk.ts`, Schlüssel aus dem Spielcode, keiner davon bei Cloudflare) und wechselt zurück, sobald es direkt geht. `?net=funk` erzwingt den Ersatzweg, `node tools/funk-test.mjs` prüft die Vermittler. Getestet mit 9 Browsern bei gesperrter Direktverbindung, nicht mit echten Handys im Mobilfunknetz.

## Grafik und Animation

- **Gefieder** (`src/pub/plumage.ts`): Hunderte einzelne Federn je Vogel als InstancedMesh, ausgefranst per Alpha-Textur. `Figure.plume` legt sie über Rumpf, Kopf, Flügel und Schenkel; `Cover` lässt unter Kleidung, Schnabel und Augen frei. `air.lift` sträubt sie (Jubel, Schreck, Aufplustern).
- **Oberflächen** (`kit.ts`): `rich(textur, relief, glattWo, mattWo)` macht aus einer gezeichneten Textur auch Relief und Glanz. `wood`, `bricks`, `leather`, `plaster`, `damask`.
- **Kinobild** (`glow.ts`): Leuchten um Lampen und Feuer, Farbstimmung, Randabfall. Durchsichtiges braucht wenig `opacity`, weil im linearen Farbraum gemischt wird.
- **Leistung:** höchstens Full-HD-Bildpunkte. `pace` in `stage.ts` senkt bei schwacher Grafik erst die Auflösung, dann das Kinobild. Keine `clearcoat`/`sheen`-Materialien auf große Flächen, das kostete ein Viertel der Bildrate.
- **Einlagen** (`Bit`, `REPERTOIRE`, `play` in `figures.ts`): rund 37 kleine Animationen, je Stimmung eine eigene Auswahl. **Sie müssen zur Lage im Spiel passen (Tims Vorgabe):** `MOODY`, `REACT`, `verdict` und `direct` in `stage.ts` bestimmen, was wann kommt (Schadenfreude oder Applaus je nach eigener Wette, Hektik bei ablaufender Zeit, Getuschel und Zuprosten unter Nachbarn). Nichts davon darf geheime Einsätze verraten.
- **Gegenstände richtig halten (Tims Vorgabe, „ganz wichtig“):** Tabelle `HOLD` in `figures.ts`: Griffpunkt, Hand, Richtung je Figur. Der Gegenstand hängt am Körper und sitzt jeden Frame im Griff, die Finger schließen sich (`grab`). Einlagen, die beide Flügel brauchen, sind mit Gegenstand gesperrt (`BOTH`). Nach Änderungen jede Figur von vorn und der Seite ansehen.
- **Auftritte:** Jede Sonderfigur hat eine eigene Einlage `'solo'` (Hut lüften, Zigarre, Tablett, Kugel, Hammer …). `solo(sec)` in `stage.ts` startet sie nach der Ankunft, beim Gehen wird sie ignoriert. `still` schaltet Einlagen für Porträts ab.

## Aufbau

- `src/engine.ts`: alle Regeln, reine Funktionen (`act`, `tick`, `advance`, `viewFor`). Der Fernseher ist der Host und entscheidet, Handys bekommen nur ihre gefilterte Ansicht.
- `src/host.ts` Spielstand auf dem Fernseher, `src/net.ts` Verbindung (trystero/WebRTC), `src/bots.ts` Testspieler.
- `src/Tv.tsx` Fernseher, `src/Phone.tsx` Handy, `src/parts.tsx` Farben, Figurennamen, gemeinsame Teile.
- `src/pub/room.ts` Raum, `src/pub/figures.ts` Pechvögel, `src/pub/stage.ts` Kamera, Chips, Topf, Federn, Rausflug.
- **Fragen:** rund 6.100 Fragen in 77 Kategorien, ohne Anime und Poker (Tim will beides nicht) (Tims Minimum: 30) und 135 Listen. `sorten.ts` verteilt ältere Fragen auf die feineren Kategorien. Neue Fragen gehören nach `src/fragen/` (eine Datei je Thema, eingebunden in `index.ts`, gelesen von `lies.ts`). Blockformat: `@kategorie|Schwierigkeit|Frage mit {}`, darunter Zeilen `Stichwort=Antwort;Variante`. `2!` = Schwierigkeit 2, aber immer mit Auswahl. `#kategorie` = danach das alte Zeilenformat. Vergleich von Antworten: `text.ts`.
- **Gegenlesen:** `src/fragen/schwer.ts` nimmt zu leichte, doppelte und uneindeutige Fragen heraus (`OUT`) und gibt obskuren eine Auswahl A bis D (`HARD`). Die Fragenprüfung schreibt alle Fragen sortiert nach `/tmp/liste.txt` zum Durchlesen. Ändert sich die Fragenliste, den Speicherschlüssel `usedN` in `host.ts` hochzählen.
- **Bilderfragen und Stationen (Tims Vorgabe: rund 1/8 aller Fragen, wirklich herausfordernd, ein kleiner Teil leichter):** `src/fragen/bilder.ts` ist erzeugt, nicht von Hand ändern. Quelle: `tools/bilder/` (`karten.txt`, `verkehr.txt`, `fotos.txt`, `stationen.txt`), bauen mit `node tools/bilder/bauen.mjs`. Bilder liegen als webp in `public/bild/`, der Dateiname ist eine Zufallsnummer, damit er nichts verrät. Fotos nur von Wikimedia Commons, Urheber und Lizenz stehen in `public/bild/quellen.html` (Link auf dem Startbildschirm); neue Fotos mit `tools/bilder/fotos.mjs`. Jedes Foto vorher ansehen (falsche Person, Name im Bild). Anteil: `PIC_SHARE`. Felder `pic` und `steps`.
- **Emoji-Rätsel** (`emoji`) gibt es nur als eigene Sonderrunde: drei Rätsel, alle tippen gleichzeitig, schneller ist mehr wert.
- **YouTube Prime** (`youtube.ts`): vor allem deutsches YouTube 2010 bis 2020, dazu nur sehr Bekanntes aus USA und England, nicht zu schwer. Keine anderen Länder.
- **Trickfragen** (Kategorie `falle`) kommen nur bei „Der Dümmste fliegt“ vor (Tims Vorgabe, ein Test sichert das ab).
- **Fünf Stufen (Tims Vorgabe vom 30.12.2026):** 1 leicht, 2 mittel, 3 knifflig, 4 schwer, 5 Experte (`STUFEN`). In normalen Runden wird auf jeder Stufe getippt, nie A bis D (`typed` legt die Auswahl nach `alt` und setzt `abcd`). A bis D gibt es nur in Sonderrunden wie „60 Sekunden“, Don, Finale (`asked`, `full`). Was man nicht sinnvoll tippen kann (`LOOSE`, `EXPLAIN`), kommt nur dort dran. Expertenfragen gibt es in normalen Runden immer in zwei Kategorien zur Wahl (`offer`, Phase `wahl`), und auch der Letztplatzierte wählt aus zwei Kategorien, dann auf seiner normalen Stufe. Ältere Dateien zählen noch 1 bis 3, `src/fragen/stufen.ts` rechnet um und verschiebt per Regel. Neue Fragen gehören nach `neu3.ts`, dort gelten die fünf Stufen direkt.
- **Welche Stufe jemand bekommt** (`formOf`, `levelFor`, Tabelle `MIX`): nicht nach jeder richtigen Antwort eine Stufe höher, sondern nach dem Anteil richtiger Antworten in der ganzen Partie, dazu ein kleiner Teil nach Platzierung, mit viel Zufall. Normal sind 2 bis 4, 5 nur für Leute, bei denen es sehr gut läuft. Wer 4 oder 5 nicht weiß, bekommt danach mindestens eine Stufe weniger, bis er wieder etwas weiß (`cap`). Stufe 1 fast nur für Leute, die gar nichts wissen, und bei „Der Dümmste fliegt“.
- Nach neuen Fragen prüfen: `nice npx vitest run --config tools/fragen.config.ts` schreibt Auffälliges nach `/tmp/fragen.txt` und sinngleiche Fragen nach `/tmp/dopplungen.json`.
- Ältere Fragen stehen in `src/questions.ts` und `questions2.ts` im Format `Schwierigkeit|Frage|Antwort;Variante|Zusatz`. Zusatz: drei falsche Antworten (A bis D) oder `~10` (Schätzfrage, erlaubte Abweichung). **Schwierigkeit (Tims Vorgabe):** 1 = Allgemeinbildung (Hauptstadt von Norwegen), 2 = kann man wissen, beide frei beantwortet. 3 und unbekannte Jahreszahlen immer mit A bis D (Test prüft das). Nichts, was jedes Kleinkind weiß („Wie viele Beine hat ein Pferd?“). Fünfter Teil „?“: frei, Auswahl nur in „60 Sekunden“; „+“: taugt auch für die Bluff-Runde. Schwerpunkt Sport, Autos, Erdkunde, Musik, Film (`WEIGHT` in `engine.ts`), weitere ältere Fragen in `questions3.ts`. Kategorie-Runde „Nenne fünf“: Listen in `lists.ts` und `lists2.ts`, alles Richtige muss drinstehen, Wechselndes mit festem Zeitraum. „Der Dümmste fliegt“ nimmt nur offene leichte Fragen, Schätzfragen gibt es nur im Schätzduell.
- `src/pub/solo.ts`: einzelner 3D-Vogel für die Figurenwahl am Handy. `src/pub/chips.ts`: Chips. `src/pub/furniture.ts`: Käfig, Richterpult, Koffer.
- Neue Vögel: `BIRD` und `spec` in `figures.ts`, `COLORS`/`LOOKS` in `parts.tsx`, `featherMats` in `stage.ts`, `FIGS` in `engine.ts`, Kleidung in `dress`, dann bei laufendem Dev-Server `node tools/portraits.mjs [Nummern]`. Wählbar sind 0 bis 9, 15 bis 21 und 31 bis 39 (Schwan, Wiedehopf, Kolibri, Papageitaucher, Schuhschnabel, Eisvogel, Rotkehlchen, Gans, Kasuar); am Handy gibt es dafür Pfeile und die Übersicht `.aviary` (`look` mit `fig`). Puter, Wellensittich und den Erpel mit gelbem Hut hat Tim abgelehnt: jede Figur braucht etwas Eigenes. Nummern 10 bis 14 und 22 bis 30 (Polizist, Elster, Uhu, Richter, Kuckuck, Storch, Kondor, Plapperpapagei, Spatz) sind Besucher. Handy-Hintergrund: `node tools/backdrop.mjs`.

## Am Spieleabend

- Nachzügler landen in `s.waiting` und sitzen ab der nächsten Runde mit eigener Runde am Tisch (`seatWaiting`). Der Code steht während der Partie oben links.
- Wer getrennt ist, hält niemanden auf: `playable` schiebt seine Runden nach hinten, Gruppenrunden laufen nur mit Anwesenden (`here`). Gewinnen kann nur, wer noch da ist.
- „Der Dümmste fliegt“ passt die Leben an die Zahl der Leute an (`r.lives`), sonst dauert sie bei zehn Leuten über 40 Minuten.
- Bildschirm bleibt wach (`main.tsx`). Hört ein Handy 13 Sekunden nichts vom Fernseher, lädt es sich neu und setzt sich wieder an seinen Platz (`Phone.tsx`).
- Bei Fragen nach Menschen genügt der Nachname (`surnames` in `engine.ts`).

## Testen

- `chaos.test.ts` spielt ganze Partien mit Abbrüchen, Nachzüglern, Pausen und Unsinnseingaben. `render.test.tsx` zeichnet dabei jede Anzeige von Fernseher und Handy. Neue Phasen sind damit automatisch abgedeckt, wenn `bots.ts` sie bedient.
- `npm run dev` (Port 5185), `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `?net=local&bots=5` spielt mit Testspielern ohne Internetverbindung zwischen Tabs, `?speed=N` beschleunigt, `?join=CODE` ist die Handy-Ansicht.
- Echte Handys im selben WLAN: Dev-Server laufen lassen, `http://localhost:5185` öffnen, QR-Code scannen. Der Dev-Server reicht die Nachrichten weiter (`vite.config.ts`, `net.ts`). Die veröffentlichte Fassung nutzt stattdessen WebRTC und braucht https. Tim hat zu zweit mit echten Handys gespielt, es lief.
