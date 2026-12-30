import type { Question } from '../questions'

/** Beim Gegenlesen aussortiert: zu leicht, nicht eindeutig oder doppelt gestellt (genauer Wortlaut) */
const OUT = new Set(`Auf wie viele Beine kommen zwei Hunde und ein Huhn?
Wie nennt man das Ergebnis einer Plus-Aufgabe?
Wie nennt man jemanden, der Bücher verkauft?
Wie nennt man jemanden, der Höhlen erforscht?
Wie nennt man jemanden, der keine Farben sieht?
Was ist das Gegenteil von „Maximum“?
Welches Tier wird beim Polo geritten?
Wie heißt das Gerät, das die Temperatur misst?
Womit schlägt man einen Nagel in die Wand?
Was hat mehr Volt: eine AA-Batterie oder eine Steckdose?
Was ist schneller: Licht oder Schall?
Wer ist das Maskottchen der Sparer: ein rosa …?
Aus welchem Stoff sind Jeans?
Welches Tier ist das: das mit dem längsten Hals?
Welches Tier ist das: der „König der Tiere“?
Bei wie viel Grad Celsius gefriert Wasser?
Wie nennt man jemanden, der aus Altersgründen nicht mehr arbeitet?
Welche deutsche Stadt heißt „Venedig des Nordens“ unter anderem?
Welches Organ oder Körperteil ist gemeint: schlägt beim Schluckauf über die Stränge?
Was brennt auf der Haut, wenn man reinfasst?
Wie nennt man einen extrem guten Schuss über Distanz ohne Zielfernrohr?
Wie heißt der Nachbarplanet, zu dem Elon Musk will?
Welche Firma gründete Elon Musk für Raketen?
Wie viele Kilometer ist ein Marathon lang, abgerundet?
Wie viele Punkte kann man beim Darts mit drei Pfeilen höchstens holen?
Wer segelte mit drei Schiffen los und landete 1492 in Amerika?
Was kommt bei einem Radler zum Bier?
Welches Metall ist bei Raumtemperatur flüssig?
Wie heißt der See zwischen Deutschland, Österreich und der Schweiz?
Wie hieß das virtuelle Haustier aus Japan zum Füttern?
Welche Pummelfiguren mit Antenne lebten im Kinderfernsehen: Tinky-Winky, Dipsy, Laa-Laa und …?
Mit welchem Messenger mit „Oh-oh“-Ton chattete man um 2000?
Welches Handyspiel kannte man vom Nokia 3310?
Wie viele Ecken hat das Schild „Vorfahrt gewähren“?
Welche Richtgeschwindigkeit gilt auf der Autobahn?
Wie heißt der Boxer, der sich „The Greatest“ nannte?
Welches Tier ist das Symbol der Demokraten?
Wie viele Steine gehören beim Schach jedem Spieler?
An wie viele Länder grenzt Deutschland?
Wer stellt bei „Wer wird Millionär?“ die Fragen?
Welche Sitcom spielt in der Bar „MacLaren's“?
Welches Gas macht Luftballons leicht und die Stimme hoch?
Welche Sportart macht Dirk Nowitzki berühmt?`.split('\n'))

/** Zu obskur für eine freie Antwort: bekommt A bis D. Ohne eigene Auswahl zählen die Antworten der Nachbarzeilen */
export const HARD: Record<string, string | null> = Object.fromEntries(`In welcher Sportart wurde Sebastian Brendel berühmt?
In welcher Sportart wurde Ole Einar Bjørndalen berühmt?
Für welches Land spielte oder spielt Dimitar Berbatow?
Für welches Land spielte oder spielt Jan Oblak?
Für welches Land spielte oder spielt George Weah?
Welcher Fluss fließt durch Kassel?
Welcher Fluss fließt durch Turin?
Welcher Fluss fließt durch Belgrad?
Welche Sprache spricht man in Moldau hauptsächlich?
Mit welcher Währung bezahlt man in Albanien?
Mit welcher Währung bezahlt man in Marokko?
Mit welcher Währung bezahlt man in Südafrika?
In welcher Stadt steht das Schloss Benrath?
Wer schrieb „Schuld und Sühne“?
Von wem stammt das klassische Werk „Der Barbier von Sevilla“?
Welche Spirituose gehört in einen Paloma?
Bei welcher Band singt oder sang Judith Holofernes?
Wer führte Regie bei „Das Parfum“?
Aus welcher Spielereihe kennt man Pyramid Head?
Aus welcher Spielereihe kennt man Gordon Freeman?
Aus welchem Land kommt ursprünglich Poutine, Pommes mit Käse und Soße?
Für welches Land steht der Länderaufkleber „FL“ am Auto?
Für welche Stadt oder welchen Kreis steht das Kennzeichen NF?
Für welche Stadt oder welchen Kreis steht das Kennzeichen LB?
Aus welchem Land kommt die Automarke Nio?
Welche Marke baut oder baute den Elise?
Für welches chemische Element steht „Sn“?
Für welches chemische Element steht „W“?
Von wem ist der Song „The Less I Know the Better“?
Von wem ist der Song „Sweater Weather“?
Wie heißt die Hauptstadt von Montenegro?
Wie nennt man jemanden, der Insekten erforscht?=Ornithologe;Botaniker;Etymologe
Wie nennt man jemanden, der Schriften von Hand deutet?=Kalligraf;Philologe;Typograf
Wie nennt man jemanden, der fremde Bücher als eigene ausgibt?=Ghostwriter;Editor;Lektor
Wie heißt die Stammkneipe in „How I Met Your Mother“?=Central Perk;Moe’s;Paddy’s Pub
In welcher fiktiven Stadt spielt die deutsche Netflix-Serie „Dark“?=Hawkins;Bergheim;Finsterwalde
Wie viele Jahre ist man bei der Rosenhochzeit verheiratet?=5;15;20
Wer bekam 2006 im Elfmeterschießen gegen Argentinien den berühmten Spickzettel?=Oliver Kahn;Timo Hildebrand;Manuel Neuer
Wie heißt der Muskel, der beim Schluckauf zuckt?=Kehlkopf;Herzmuskel;Bauchmuskel`.split('\n').map((x) => { const i = x.lastIndexOf('?='); return i < 0 ? [x, null] : [x.slice(0, i + 1), x.slice(i + 2)] }))

/** Gegengelesen am 30.12.2026: Aussortiertes weg, Obskures auf Schwierigkeit 3 mit Auswahl */
export function adjust(list: Question[]): Question[] {
  return list.filter((q) => !OUT.has(q.q)).map((q) => {
    if (!(q.q in HARD) || q.opts) return q
    const opts = HARD[q.q]?.split(';') ?? q.alt
    return opts && opts.length === 3 ? { ...q, d: 3, opts, alt: undefined } : q
  })
}
