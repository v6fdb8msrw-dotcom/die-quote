import type { Question } from '../questions'

/** Feinere Kategorien: verteilt die großen Themen auf kleinere. Die erste passende Regel gilt, sonst bleibt die alte Kategorie. */
const RAP = /Eminem|Drake|50 Cent|Snoop|Dr\. Dre|Jay-Z|Kanye|Travis Scott|Kendrick|Tupac|2Pac|Notorious|Post Malone|Lil |Cardi B|Nicki Minaj|Macklemore|Coolio|Cypress|Outkast|Wu-Tang|Run[- ]DMC|Beastie|Capital Bra|Bushido|Sido|Apache 207|Luciano|RAF Camora|Bonez|187|Haftbefehl|Kollegah|Farid Bang|Samra|Kool Savas|Marteria|Casper|Cro\b|Fler|Shindy|Kontra K|Ufo361|Shirin David|Loredana|Eko Fresh|Fettes Brot|Fantastischen Vier|Fanta 4|Beginner|Deichkind|K\.I\.Z|Alligatoah|Genetikk|Olexesh|Gzuz|Mero|Eno|Summer Cem|Badmómzjay|Ski Aggu|Pashanim|Nina Chuba|Rapper|Rap\b|Hip-Hop/
const RULES: Record<string, [string, RegExp, RegExp?][]> = {
  schule: [
    ['abk', /^Wofür steht die Abkürzung/],
    ['englisch', /auf Deutsch\?|für Danke\?|Sprache sagt man/],
    ['chemie', /chemisch|Wassermolekül|pH-Wert|Messing|Gas atmen|Metall|Säure|Bronze|Salz|Element/],
    ['physik', /In welcher Einheit|Kraft|Fahrenheit|Celsius|Schwerkraft|Licht|Schall|Strom|Magnet|siedet|kocht/],
    ['weltraum', /Planet|Sonnensystem|Mond|Galaxie/],
    ['kunst', /malte|Maler|Bildhauer|Gemälde/],
    ['buch', /^Wer schrieb|Roman|Dichter|Gedicht|Märchen/],
    ['politik', /wählt|Partei|EU-|Würde des Menschen|Bundespräsident|Bundestag|Grundgesetz|Bundesrat|Minister|Bundesland|Bundesländer/],
    ['mythen', /Siegfried|Troja|nahm und den Armen/],
    ['geschichte', /In welchem Jahr|Bundeskanzler der Bundes|Luftbrücke|Rom\b|Caligula|Ägypter|Deutschen Ei|Weltwunder|Weltkrieg|Demokratie ab|Vorgängerhauptstadt|Luft 1948|Seuche|Volk|Pyramiden|Antoinette|„Krieg“|Jahrhundert|Roter? Baron|Titanic|sank|Kaiser|König|Mauer|Krieg|römische[rn]? (Reich|Feldherr)|1858|1989/],
    ['mathe', /mal \d|Prozent|Winkel|Kreis|Pi\b|Würfel|Zahl|Nullen|Ergebnis|Wurzel|Dreieck|Seiten hat|Flächen|Ecken|Pythagoras|Primzahl|geteilt|plus|minus|Spielwürfel|Umfang/],
    ['spruch', /Mehrzahl|Fall erfragt|Dativ|Verb|Gegenteil|Wortart|Adjektiv|Substantiv/],
  ],
  welt: [
    ['mythen', /Götterwelt/],
    ['kunst', /Maler|Künstler|Straßenkünstler|Bildhauer/],
    ['film', /Kino/],
    ['physik', /Relativitätstheorie|Schwerkraft/],
    ['weltraum', /Mond|im All|Weltall/],
    ['politik', /Kanzler|Präsident|Staatschef/],
    ['marken', /Coca-Cola/],
    ['essen', /Pizza/],
    ['geschichte', /./],
  ],
  technik: [
    ['weltraum', /Planet|Galaxie|Himmelskörper|Mond|Sonne|Apollo|Astronaut|ISS|Venus|Satellit|All\?|Rakete|Komet|Stern|NASA|ESA\b/],
    ['abk', /^Wofür steht die Abkürzung/],
    ['physik', /Barometer|Dezibel|Seismograf|Geigerzähler|misst/],
    ['chemie', /Bleistift/],
  ],
  alltag: [
    ['mythen', /Apostel|Judas|Bibel|Muslime|Juden|Adventskranz|Pfingst|Heiligabend|Feiertag|Sternzeichen|Ostern|Fasten/],
    ['spiele', /Schach|UNO|Poker|Blackjack|Roulette|Lotto|Skat|Tabu|Mühle|Catan|Karten|Monopoly|Würfel|Kniffel|Spiel/],
    ['mode', /Wäschezeichen|Jeans/],
    ['mathe', /Dutzend|Zentner|Meile/],
  ],
  marken: [
    ['spiele', /Monopoly/],
    ['werbung', /wirbt oder warb/],
    ['geld', /Aktien|Geld|DAX|Bitcoin|Börse|Euro|Dollar|Münze|Kurse|Schein|Geschäft erkennt/],
    ['mode', /Adidas|Puma|Nike|Prada|Gucci|Lacoste|H&M|Zara|Ray-Ban|Desigual|Uniqlo|Birkenstock|Swarovski|Pandora|Jeans|Crocs|Vans|Levi|Boss|Rolex|Mode|Sportartikel/],
  ],
  netz: [
    ['games', /Spiel|Sega|Game|Pokémon|Mario|Sonic|Minecraft|GTA|Pikachu|Tetris|Pac-Man|League|Dark Souls|FIFA|Switch|Xbox|PlayStation|Konsole|Witcher|Half-Life|„CoD“|God of War|Vice City|Shooter|Zelda|Nintendo|„GG“|V-Bucks|Battle Bus|Candy Crush|Angry Birds|Arthur Morgan|Trophäe|hundert Prozent/],
  ],
  sport: [
    ['motor', /Formel-1|Formel 1|Rennstrecke|MotoGP|Rallye|Nürburgring|Rennfahrer|Boxenstopp/],
    ['fussball', /Für welches Land spielte|Verein|Bundesliga|Fußball|Champions League|WM-Finale|Weltmeister der Männer|Elfmeter|DFB|Abseits|Tor(e|schütze|wart|jäger)?\b|Ballon|Trainer|Stadion|Nationalelf|EM\b|WM\b/],
  ],
  musik: [
    ['deutsch', /deutschen Song/],
  ],
  film: [
    ['marvel', /Marvel|Superheld|Batman|Superman|Spider-Man|Joker|Avengers|Gotham|Iron Man|Wonder Woman|Hulk/],
    ['trick', /Disney|Pixar|Zeichentrick|Simpsons|SpongeBob|Homer|Bart |Schlümpfe|Biene Maja|Family Guy|South Park|Nemo|König der Löwen|Shrek|Minions|Eiskönigin|Toy Story|Tom und Jerry|Anime|Dragon Ball|Pumuckl|Micky|Donald|Arielle|Aladdin|Dschungelbuch|Benjamin Blümchen|Bibi/],
    ['serien', /Serie|Sitcom|Staffel|Tatort|Breaking Bad|Friends|Game of Thrones|Stromberg|Netflix|Dschungelcamp|Sendung|Show|RTL|Moderator|DSDS/],
  ],
  essen: [
    ['trinken', /Getränk|Spirituose|Bier|Wein|Cocktail|Schnaps|Whisk|Wodka|Rum\b|Gin\b|Kaffee|Tee\b|Alkohol|trinkt|Sekt|Champagner|Cola|Mojito|Promille|Likör|Tequila|Limonade|Espresso|Cappuccino/],
  ],
  erde: [
    ['haupt', /Hauptstadt von/],
    ['deutschland', /Landeshauptstadt|Bundesland|Bundesländer|Deutschland|deutsche[rsn]?\b|Berlin|Hamburg|München|Köln/],
  ],
  tiere: [
    ['natur', /baum|Baum|Blume|Pflanze|Pilz|Bernstein|Mineral|Blätter|Blüte|Frucht|Wald\b/],
    ['chemie', /Metall/],
  ],
}
export function sort(q: Question): Question {
  if (q.c === 'musik' && !/deutschen Song/.test(q.q) ? RAP.test(q.q + q.a[0]) : q.c === 'musik' && RAP.test(q.a[0])) return { ...q, c: 'rap' }
  const hit = RULES[q.c]?.find(([, x]) => x.test(q.q))
  return hit ? { ...q, c: hit[0] } : q
}
