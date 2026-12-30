import { MORE } from './questions2'
import { MORE3 } from './questions3'
import { BLOCKS } from './fragen'
import { adjust } from './fragen/schwer'
import { read } from './fragen/lies'
import { sort } from './fragen/sorten'
import { stage, typed } from './fragen/stufen'
import NEW from './fragen/neu3'
import EMOJI from './fragen/emoji'
import SPRUCH from './fragen/spruch'
import YOUTUBE from './fragen/youtube'
import { PICS, STEPS_Q } from './fragen/bilder'

/**
 * Fragen. Format je Zeile: Schwierigkeit|Frage|Antwort;erlaubte Variante;…
 * Dies ist die alte Zählung 1 bis 3, `fragen/stufen.ts` macht daraus die fünf Stufen im Spiel.
 * 1 = gehört zur Allgemeinbildung, 2 = kann man wissen, 3 = schwer. Nichts, was jedes Kleinkind weiß („Wie viele Beine hat ein Pferd?“).
 * Vierter Teil: falsche Auswahlmöglichkeiten („x;y;z“) oder bei Schätzfragen die erlaubte Abweichung („~10“).
 * Fünfter Teil „+“: Die Frage versteht man auch ohne die Auswahl, sie taugt für die Bluff-Runde.
 * Fünfter Teil „?“: Wird frei beantwortet. Die Auswahl sieht man nur in „60 Sekunden“.
 * Schwierigkeit 3 hat immer eine Auswahl (Test prüft das).
 * Nur zeitlose Fakten mit kurzer, eindeutiger Antwort (wird am Handy getippt).
 */
export interface Question {
  c: string; d: number; q: string; a: string[]
  /** falsche Auswahlmöglichkeiten (3 = A bis D, 1 = Stimmt/Quatsch) */
  opts?: string[]
  /** falsche Antworten, die es nur in „60 Sekunden“ zu sehen gibt */
  alt?: string[]
  /** In Sonderrunden mit A bis D, in normalen Runden zum Tippen */
  abcd?: boolean
  /** geht auch ohne Auswahl (für die Bluff-Runde) */
  free?: boolean
  /** Bilderfrage: Name der Datei in public/bild (ohne .webp) */
  pic?: string
  /** Stationen, die nacheinander eingeblendet werden (z. B. Vereine eines Spielers) */
  steps?: string[]
  /** Schätzfrage: so weit darf man danebenliegen */
  tol?: number
}

export const CATS: Record<string, string> = {
  alltag: 'Alltag', schule: 'Schulwissen', mathe: 'Mathe', spruch: 'Sprüche & Wörter', englisch: 'Fremdsprachen', abk: 'Abkürzungen',
  geschichte: 'Geschichte', welt: 'Geschichte & Welt', politik: 'Politik', physik: 'Physik', chemie: 'Chemie', weltraum: 'Weltraum', technik: 'Technik & Erfindungen',
  koerper: 'Körper', tiere: 'Tiere', natur: 'Pflanzen & Natur', buch: 'Bücher', kunst: 'Kunst & Bauwerke', mythen: 'Götter, Glaube & Sagen',
  erde: 'Erdkunde', haupt: 'Hauptstädte', deutschland: 'Deutschland', promis: 'Promis', mode: 'Mode', marken: 'Marken', werbung: 'Werbesprüche', geld: 'Geld & Wirtschaft',
  autos: 'Autos', motor: 'Motorsport', fussball: 'Fußball', sport: 'Sport', musik: 'Musik', rap: 'Rap & Hip-Hop', deutsch: 'Deutsche Musik',
  film: 'Filme', serien: 'Serien & Shows', trick: 'Zeichentrick & Disney', marvel: 'Superhelden', games: 'Videospiele', netz: 'Internet', nostalgie: 'Kindheit & 90er',
  essen: 'Essen', trinken: 'Trinken', spiele: 'Karten- & Brettspiele',
  flaggen: 'Flaggen', zitate: 'Filmzitate', luft: 'Flugzeuge & Schiffe', verkehr: 'Straßenverkehr', recht: 'Recht & Gesetz', krimi: 'Gangster & Krimi', rekorde: 'Rekorde', urlaub: 'Reisen & Urlaub', werkzeug: 'Heimwerken',
  feste: 'Feste & Bräuche', gruender: 'Firmen & Gründer', dino: 'Dinos & Urzeit', fitness: 'Fitness', wetter: 'Wetter', usa: 'USA', ussport: 'US-Sport', kampf: 'Kampfsport & Wrestling',
  militaer: 'Krieg & Militär', skandal: 'Skandale & Betrug', luxus: 'Luxus & Uhren', psycho: 'Psychologie', medizin: 'Medizin', spion: 'Spione & Geheimdienste',
  kurios: 'Kurioses', dach: 'Österreich & Schweiz', adel: 'Könige & Adel', denker: 'Philosophen & Denker', comedy: 'Comedy', kata: 'Katastrophen', feiern: 'Festivals & Clubs', youtube: 'YouTube Prime',
  falle: 'Klingt leicht', emoji: 'Emoji-Rätsel', stimmts: 'Stimmt’s?', schaetz: 'Schätzfrage',
}

const RAW: Record<string, string> = {
  alltag: `
1|Wie viele Ecken hat ein Stoppschild?|8
1|Wie viel Prozent beträgt in Deutschland die normale Mehrwertsteuer?|19;19 Prozent|7;16;21|?
2|Wofür steht das „E“ in E-Mail?|Electronic;elektronisch|Einfach;Express;Extern|+
2|Wie viele Karten hat ein Skatspiel?|32|24;52;36|?
2|Welche Farbe hat die Biotonne in den meisten deutschen Städten?|Braun;Grün|Blau;Gelb;Schwarz|+
1|Wie viele Tage hat ein Schaltjahr?|366
1|Auf wie viele Beine kommen zwei Hunde und ein Huhn?|10|8;12;6|?
2|Wie viele verschiedene Euro- und Centmünzen gibt es?|8|6;7;10|+
1|Welcher Euro-Schein ist grün?|100;100 Euro;Hunderter|10 Euro;50 Euro;200 Euro|?
1|Welche Farbe hat der 20-Euro-Schein?|Blau|Rot;Grün;Orange|?
2|Welches Sternzeichen hat, wer am 1. Januar geboren ist?|Steinbock|Wassermann;Schütze;Fische|+
2|Was bedeutet die Abkürzung „z. Hd.“ in einem Brief?|zu Händen;zuhanden|zur Hälfte;zum Haus;zur Handhabung|+
2|Wofür steht TÜV: Technischer …?|Überwachungsverein;Überwachungs-Verein;Technischer Überwachungsverein|Überprüfungsverband;Übungsverein;Übergabevertrag|+
1|Wie viele Wochen hat ein Jahr ungefähr?|52
1|Wofür steht die Abkürzung „LKW“ ausgeschrieben?|Lastkraftwagen|Ladekraftwagen;Langkraftwagen;Landkreiswagen|?
3|Wie viele Millimeter breit ist ein DIN-A4-Blatt?|210;21 cm|200;297;250|+
2|Wie viele Punkte in Flensburg kosten dich den Führerschein?|8|3;5;12|?
2|Wie heißt die Angst vor engen Räumen mit Fachbegriff?|Klaustrophobie|Arachnophobie;Höhenangst;Agoraphobie|?
1|Wie viele Steine gehören beim Schach jedem Spieler?|16|8;12;18|?
3|Wie nennt man einen Menschen, der Briefmarken sammelt?|Philatelist|Numismatiker;Philosoph;Ornithologe|+
`,
  schule: `
1|Was ist 12 mal 12?|144
1|Wer schrieb „Faust“?|Goethe;Johann Wolfgang von Goethe|Schiller;Lessing;Kafka|?
1|Welches chemische Element hat das Zeichen O?|Sauerstoff|Osmium;Gold;Stickstoff|?
1|In welchem Jahr fiel die Berliner Mauer?|1989|1987;1990;1991|?
2|Welcher Planet ist der Sonne am nächsten?|Merkur|Venus;Mars;Erde|?
1|Welcher ist der größte Planet im Sonnensystem?|Jupiter|Saturn;Neptun;Uranus|?
1|In welchem Jahr endete der Zweite Weltkrieg?|1945|1943;1944;1949|?
1|Wer entwickelte die Relativitätstheorie?|Albert Einstein;Einstein|Isaac Newton;Stephen Hawking;Nikola Tesla|?
1|Wie lautet die chemische Formel von Wasser?|H2O|CO2;NaCl;O2|?
1|Was ist 15 Prozent von 200?|30|15;20;45|?
1|Wie viele Planeten hat unser Sonnensystem?|8|7;9;10|?
1|Wer war der erste Bundeskanzler der Bundesrepublik?|Konrad Adenauer;Adenauer|Willy Brandt;Ludwig Erhard;Helmut Schmidt|?
1|Wer schrieb „Romeo und Julia“?|William Shakespeare;Shakespeare|Goethe;Charles Dickens;Oscar Wilde|?
1|Wie viele Grad ergeben die Winkel im Dreieck zusammen?|180|90;270;360|?
1|Welches Gas atmen Menschen aus, das Pflanzen zum Wachsen brauchen?|CO2;Kohlendioxid;Kohlenstoffdioxid|Sauerstoff;Stickstoff;Helium|?
2|Wie heißt der Vorgang, mit dem Pflanzen aus Licht Energie machen?|Photosynthese;Fotosynthese|Osmose;Destillation;Verdauung|?
2|Welche römische Zahl steht für 50?|L|C;D;X|?
1|In welchem Jahr begann der Erste Weltkrieg?|1914|1912;1918;1933|?
1|Wer betrat als erster Mensch den Mond?|Neil Armstrong;Armstrong|Juri Gagarin;Buzz Aldrin;John Glenn|?
2|Welches chemische Element hat das Zeichen Fe?|Eisen|Fluor;Silber;Blei|?
2|Welches chemische Element hat das Zeichen Au?|Gold|Silber;Aluminium;Kupfer|?
1|Wie lautet die nächste Primzahl nach 13?|17|15;19;21|?
2|In welchem Jahr betrat der erste Mensch den Mond?|1969|1959;1965;1972|?
2|Wer schrieb „Die Verwandlung“?|Franz Kafka;Kafka|Thomas Mann;Hermann Hesse;Bertolt Brecht|?
1|Wie heißt die Kraft, die alles zum Erdmittelpunkt zieht?|Schwerkraft;Gravitation;Gravitationskraft;Erdanziehungskraft;Erdanziehung|Fliehkraft;Reibung;Auftrieb|?
2|Wie hieß das Pariser Gefängnis, das 1789 gestürmt wurde?|Bastille|Tower;Louvre;Alcatraz|?
3|Wie viele Bundespräsidenten hatte Deutschland vor Frank-Walter Steinmeier?|11|7;9;14|+
2|Was ist 2 hoch 10?|1024|20;512;2048|?
2|Wer malte die „Sternennacht“?|Vincent van Gogh;van Gogh|Claude Monet;Pablo Picasso;Salvador Dalí|?
`,
  erde: `
1|Wie viele Bundesländer hat Deutschland?|16|12;14;18|?
1|Wie heißt der höchste Berg Deutschlands?|Zugspitze
1|Was ist die Hauptstadt von Japan?|Tokio;Tokyo
2|Was ist die Hauptstadt von Australien?|Canberra|Sydney;Melbourne;Perth|?
2|Was ist die Hauptstadt von Kanada?|Ottawa|Toronto;Montreal;Vancouver|?
1|Was ist die Hauptstadt der Türkei?|Ankara|Istanbul;Izmir;Antalya|?
1|Was ist die Hauptstadt der USA?|Washington;Washington D.C.;Washington DC|New York;Los Angeles;Chicago|?
1|Was ist die Hauptstadt der Schweiz?|Bern|Zürich;Genf;Basel|?
1|Welcher ist der größte Ozean der Welt?|Pazifik;Pazifischer Ozean;Stiller Ozean|Atlantik;Indischer Ozean;Arktischer Ozean|?
1|Was ist die Hauptstadt von Portugal?|Lissabon|Porto;Faro;Madrid|?
1|Welches ist das flächenmäßig größte Land der Welt?|Russland|Kanada;China;USA|?
2|Was ist die Hauptstadt von Hessen?|Wiesbaden|Frankfurt;Kassel;Darmstadt|?
1|In welcher Stadt liegt der größte Hafen Deutschlands?|Hamburg|Bremerhaven;Rostock;Kiel|?
1|Welches ist das kleinste Land der Welt?|Vatikanstadt;Vatikan|Monaco;Liechtenstein;San Marino|?
1|Was ist die Hauptstadt von Griechenland?|Athen|Thessaloniki;Sparta;Korfu|?
1|Welcher Fluss fließt durch Köln?|Rhein
1|Welcher Fluss fließt durch London?|Themse|Seine;Donau;Tiber|?
2|In welchem Land steht Machu Picchu?|Peru|Mexiko;Bolivien;Chile|?
1|Was ist die Hauptstadt von Polen?|Warschau|Krakau;Danzig;Breslau|?
1|Auf welcher Insel liegt die Stadt Palma?|Mallorca|Ibiza;Kreta;Teneriffa|?
1|Wie heißt die riesige Wüste in Nordafrika?|Sahara|Gobi;Kalahari;Namib|?
3|Welches Land in Afrika hat die meisten Einwohner?|Nigeria|Ägypten;Südafrika;Äthiopien|+
2|Was ist die Hauptstadt von Brasilien?|Brasilia|Rio de Janeiro;São Paulo;Salvador|?
3|Was ist die Hauptstadt von Marokko?|Rabat|Marrakesch;Casablanca;Agadir|+
3|Was ist die Hauptstadt von Neuseeland?|Wellington|Auckland;Christchurch;Queenstown|+
2|Was ist die Hauptstadt von Sachsen-Anhalt?|Magdeburg|Halle;Dessau;Erfurt|?
1|Wie heißt die Meerenge zwischen Spanien und Marokko: Straße von …?|Gibraltar;Straße von Gibraltar|Hormus;Messina;Dover|?
2|Welche Hauptstadt liegt an der Moldau?|Prag|Wien;Budapest;Warschau|?
3|Wie heißt der größte See Afrikas?|Viktoriasee;Victoriasee|Tanganjikasee;Tschadsee;Malawisee|+
2|Was ist die Hauptstadt von Vietnam?|Hanoi|Ho-Chi-Minh-Stadt;Bangkok;Da Nang|?
2|An wie viele Länder grenzt Deutschland?|9|6;7;11|?
`,
  sport: `
1|Wie viele Pins stehen beim Bowling am Anfang auf der Bahn?|10|6;9;12|?
1|Welches Tier ist das Maskottchen des 1. FC Köln?|Geißbock;Ziegenbock;Ziege;Bock|Adler;Löwe;Fohlen|?
1|Wie heißt das Nationalstadion in London, berühmt für den Fußball?|Wembley;Wembley-Stadion|Old Trafford;Anfield;Camp Nou|?
1|Wie nennt man drei Tore eines Spielers in einem Spiel?|Hattrick|Triple;Dreierpack;Trikot|?
1|In welchem Jahr wurde Deutschland in Brasilien Fußball-Weltmeister?|2014|2006;2010;2018|?
1|Wer schoss im WM-Finale 2014 das Siegtor für Deutschland?|Mario Götze;Götze|Thomas Müller;Miroslav Klose;Toni Kroos|?
1|Wie viele Spieler stehen im Basketball pro Team auf dem Feld?|5|4;6;7|?
2|Wie viele Spieler stehen im Volleyball pro Team auf dem Feld?|6|5;7;8|?
1|Wie viele Spieler stehen im Handball pro Team auf dem Feld, mit Torwart?|7|6;8;9|?
1|Wie hoch endete das WM-Halbfinale 2014 Brasilien gegen Deutschland?|7:1;1:7;7 zu 1;7 1|5:1;4:0;6:2|?
1|Welcher Läufer hält den Weltrekord über 100 Meter?|Usain Bolt;Bolt|Carl Lewis;Tyson Gay;Asafa Powell|?
1|Welche Farbe trägt der Führende der Tour de France?|Gelb;Gelbes Trikot|Rot;Grün;Blau|?
2|In welchem Land fanden 2016 die Olympischen Sommerspiele statt?|Brasilien|China;Großbritannien;Griechenland|?
2|Wie viele Löcher hat eine volle Golfrunde?|18|9;12;24|?
1|Welcher Verein wird „die Fohlen“ genannt?|Borussia Mönchengladbach;Mönchengladbach;Gladbach|Eintracht Frankfurt;VfL Wolfsburg;1. FC Köln|?
1|Welcher Verein trägt seine Heimspiele in der Allianz Arena aus?|FC Bayern München;Bayern München;FC Bayern;Bayern|TSV 1860 München;VfB Stuttgart;RB Leipzig|?
1|Welcher Verein gehört zum Stadion Camp Nou?|FC Barcelona;Barcelona;Barca|Real Madrid;Atlético Madrid;FC Sevilla|?
1|Welche Nummer trug Lionel Messi beim FC Barcelona die meiste Zeit?|10|7;9;11|?
1|In welchem Jahr wurde Deutschland zum ersten Mal Fußball-Weltmeister?|1954|1950;1966;1974|?
1|Wie viele Kilometer ist ein Marathon lang, abgerundet?|42|26;38;50|?
1|Welcher Deutsche schoss bei Weltmeisterschaften insgesamt 16 Tore?|Klose;Miroslav Klose|Müller;Podolski;Völler|?
2|Wie viele Grand-Slam-Turniere gibt es pro Jahr im Tennis?|4|3;5;6|?
1|Wie viele Formel-1-Titel gewann Michael Schumacher?|7|4;5;9|?
1|Auf welchem Belag spielt man in Wimbledon?|Rasen;Gras|Sand;Hartplatz;Teppich|?
2|Welches Grand-Slam-Turnier wird auf rotem Sand gespielt?|French Open;Roland Garros;Paris|Wimbledon;US Open;Australian Open|?
1|Wie viele Punkte zählt im Darts das Bullseye?|50|25;60;100|?
1|Welche ist die höchste Punktzahl mit drei Darts?|180|150;170;200|?
`,
  musik: `
1|Wie viele Saiten hat eine normale Gitarre?|6|4;5;8|?
1|Welche Band sang „We Will Rock You“?|Queen
1|Wer wird „King of Pop“ genannt?|Michael Jackson
1|Aus welchem Land kommt die Band ABBA?|Schweden|Dänemark;Norwegen;Niederlande|?
1|Wer sang „Atemlos durch die Nacht“?|Helene Fischer
2|Auf welcher Insel wurde Rihanna geboren?|Barbados|Jamaika;Kuba;Trinidad|?
1|Wie heißt die Sängerin von „Bad Guy“ mit Vornamen Billie?|Eilish;Billie Eilish|Joel;Jean;Holiday|?
1|Wer sang „Rolling in the Deep“?|Adele|Amy Winehouse;Duffy;Beyoncé|?
1|Welcher Sänger hatte den Hit „Shape of You“?|Ed Sheeran|Justin Bieber;Shawn Mendes;Sam Smith|?
1|Aus welcher Stadt kamen die Beatles?|Liverpool|London;Manchester;Birmingham|?
1|Wer sang „Thriller“?|Michael Jackson
1|Wie hieß der Sänger von Queen?|Freddie Mercury;Mercury|David Bowie;Elton John;Mick Jagger|?
1|Wer komponierte „Für Elise“?|Ludwig van Beethoven;Beethoven|Mozart;Bach;Chopin|?
1|Wie hieß der Frontmann von Nirvana?|Kurt Cobain;Cobain|Axl Rose;Eddie Vedder;Chester Bennington|?
1|Welcher Rapper heißt bürgerlich Marshall Mathers?|Eminem|50 Cent;Drake;Macklemore|?
1|Welche Band sang „Wonderwall“?|Oasis|Blur;Coldplay;U2|?
2|Wer sang „Purple Rain“?|Prince|Michael Jackson;Stevie Wonder;Lionel Richie|?
1|Welcher Komponist schrieb „Die Zauberflöte“?|Mozart;Wolfgang Amadeus Mozart|Beethoven;Haydn;Wagner|?
1|Mit welchem Rapper ist Beyoncé verheiratet?|Jay-Z;Jay Z|Kanye West;Drake;Snoop Dogg|?
1|Welche Band sang „Highway to Hell“?|AC/DC;ACDC|Metallica;Iron Maiden;Guns N’ Roses|?
2|Aus welcher Stadt stammt die Band Rammstein?|Berlin|Hamburg;Leipzig;Düsseldorf|?
1|Welcher Rapper veröffentlichte „Hotline Bling“?|Drake|Travis Scott;Lil Wayne;Post Malone|?
2|Von wem stammt das Album „DAMN.“?|Kendrick Lamar|J. Cole;Drake;Travis Scott|?
1|Welcher Musiker nannte sich später nur noch „Ye“?|Kanye West;Kanye|Jay-Z;Snoop Dogg;Lil Wayne|?
2|Wie viele Tasten hat ein normales Klavier?|88|66;76;100|+
1|Wie heißt der Song von Peter Fox über ein Anwesen mit Kindern und Orangenbaumblättern: „Haus am …“?|See;Haus am See|Meer;Wald;Berg|?
1|Welcher Reggae-Star sang „No Woman, No Cry“?|Bob Marley;Marley|Peter Tosh;Shaggy;Sean Paul|?
1|Welche Band veröffentlichte „Smells Like Teen Spirit“?|Nirvana|Pearl Jam;Green Day;Metallica|?
1|Welches Duo veröffentlichte „Get Lucky“ mit Pharrell Williams?|Daft Punk|The Chemical Brothers;Justice;Modjo|?
2|Welche Band veröffentlichte „The Dark Side of the Moon“?|Pink Floyd|Led Zeppelin;Queen;Genesis|?
2|Welcher Komponist war bei der Uraufführung seiner 9. Sinfonie taub?|Ludwig van Beethoven;Beethoven|Mozart;Schubert;Brahms|?
2|Wie heißt der Rapper mit dem Album „Illmatic“?|Nas|Jay-Z;Tupac;Rakim|?
1|Mit welchem Song gewann Lena 2010 den Eurovision Song Contest?|Satellite|Taken by a Stranger;Euphoria;Fairytale|?
2|Wie viele Linien hat ein Notensystem?|5|4;6;7|?
1|Wie heißt die bekannteste Hip-Hop-Band aus Stuttgart um Smudo?|Die Fantastischen Vier;Fantastische Vier;Fanta 4;Fanta Vier|Freundeskreis;Fettes Brot;Fünf Sterne deluxe|?
3|Aus welchem Land stammt der Musiker Burna Boy?|Nigeria|Ghana;Südafrika;Kenia|+
2|Wer sang „Space Oddity“?|David Bowie;Bowie|Elton John;Sting;Mick Jagger|?
2|Welcher Rapper nahm „Juicy“ auf, bekannt als Biggie: The Notorious …?|B.I.G.;BIG;The Notorious B.I.G.|K.I.N.G.;M.C.;D.O.C.|?
`,
  film: `
1|Wie heißt der Löwenjunge in „Der König der Löwen“?|Simba
1|Welcher Superheld kommt aus Gotham City?|Batman
1|Wie heißt SpongeBobs bester Freund, der Seestern?|Patrick;Patrick Star
1|Wie heißt der Cowboy in „Toy Story“?|Woody
1|Wie viele Freunde bilden in „Friends“ die Hauptgruppe?|6|4;5;7|?
1|Welcher Pirat wird von Johnny Depp gespielt: Captain Jack …?|Sparrow;Jack Sparrow|Black;Jones;Silver|?
1|Welcher Schauspieler spielt Iron Man?|Robert Downey Jr.;Robert Downey Junior;Robert Downey|Chris Evans;Chris Hemsworth;Mark Ruffalo|?
2|Wie heißt das Café in „Friends“?|Central Perk|Monk’s Café;MacLaren’s;Café Nervosa|?
1|Wie heißt der Chemielehrer in „Breaking Bad“?|Walter White;Heisenberg|Jesse Pinkman;Saul Goodman;Hank Schrader|?
2|In welcher Stadt spielt „Breaking Bad“ hauptsächlich?|Albuquerque|Phoenix;Houston;Las Vegas|?
1|Welche Sitcom spielt in der Bar „MacLaren's“?|How I Met Your Mother;HIMYM|Friends;Cheers;New Girl|?
1|Wer führte Regie bei „Titanic“ und „Avatar“?|James Cameron;Cameron|Steven Spielberg;Ridley Scott;Christopher Nolan|?
1|Wie heißt der Bösewicht ohne Nase bei Harry Potter?|Voldemort;Lord Voldemort;Tom Riddle|Dumbledore;Snape;Malfoy|?
2|In welchem Berg wird in „Der Herr der Ringe“ der Ring vernichtet?|Schicksalsberg;Mount Doom|Einsamer Berg;Nebelgebirge;Wetterspitze|+
1|Welche Pille nimmt Neo in „Matrix“?|Rot;Die rote|Blau;Grün;Gelb|?
1|Welcher Schauspieler spielte den Terminator?|Arnold Schwarzenegger;Schwarzenegger|Sylvester Stallone;Bruce Willis;Dolph Lundgren|?
1|Wie heißt Darth Vaders Sohn?|Luke Skywalker;Luke|Han Solo;Obi-Wan Kenobi;Kylo Ren|?
2|Wie heißt die Firma, in der „Stromberg“ arbeitet?|Capitol;Capitol Versicherung;Capitol Versicherungen|Allianz;Versicherta;Hansa|?
1|Aus welchem Land kommt die Serie „Squid Game“?|Südkorea;Korea|Japan;China;Thailand|?
1|Welche Schauspielerin spielte Hermine Granger?|Emma Watson;Watson|Emma Stone;Keira Knightley;Bonnie Wright|?
2|Wie heißt die fiktive Stadt in „Stranger Things“?|Hawkins|Riverdale;Derry;Twin Peaks|?
1|Wie heißt in „Haus des Geldes“ der Kopf der Bande?|Der Professor;Professor;Sergio;El Profesor|Tokio;Berlin;Denver|?
1|Wer ist in „Friends“ Paläontologe?|Ross;Ross Geller|Chandler;Joey;Monica|?
1|Wer führte Regie bei „Pulp Fiction“?|Quentin Tarantino;Tarantino|Martin Scorsese;Guy Ritchie;David Fincher|?
1|Wer führte Regie bei „Inception“?|Christopher Nolan;Nolan|Steven Spielberg;James Cameron;David Fincher|?
1|In welcher Serie gibt es die Familien Stark und Lannister?|Game of Thrones;GoT|Vikings;The Witcher;Outlander|?
2|In welcher fiktiven Stadt spielt die deutsche Netflix-Serie „Dark“?|Winden|Hawkins;Falkenau;Finsterwald|?
2|Wie heißt Forrest Gumps große Liebe?|Jenny;Jenny Curran|Julia;Sally;Mary|?
1|Wie heißt der Joker-Darsteller aus „The Dark Knight“?|Heath Ledger;Ledger|Jack Nicholson;Jared Leto;Christian Bale|?
2|Welcher Schauspieler bekam für „Joker“ (2019) den Oscar?|Joaquin Phoenix;Phoenix|Brad Pitt;Leonardo DiCaprio;Adam Driver|?
3|Wie viele Oscars gewann „Titanic“?|11|7;9;13|+
2|Wie heißt der Volleyball in „Cast Away“?|Wilson|Spalding;Friday;Charlie|?
3|Wie heißt die Gameshow, für die Joey in „Friends“ vorspricht?|Bamboozled|Jeopardy;Wheel of Friends;Boggled|+
`,
  netz: `
1|Welches Tier ist im Logo von Twitter, bevor es X hieß?|Vogel;Blauer Vogel;Spatz|Fisch;Katze;Biene|?
1|Wie heißt die Fußball-Spielereihe, die heute „EA Sports FC“ heißt, mit altem Namen?|FIFA|PES;Anstoss;Champions|?
1|Welches Spiel hat einen Battle Bus?|Fortnite|Minecraft;Call of Duty;Roblox|?
1|In welchem Spiel sucht man unter bunten Astronauten den Impostor?|Among Us|Fall Guys;No Man’s Sky;Overcooked|?
1|Wie heißt die Prinzessin, die Mario ständig rettet?|Peach;Prinzessin Peach|Daisy;Zelda;Rosalina|?
1|Wie heißt der Held in „The Legend of Zelda“?|Link|Zelda;Ganon;Epona|?
1|Wer gründete Facebook?|Mark Zuckerberg;Zuckerberg|Jeff Bezos;Elon Musk;Bill Gates|?
1|Wofür steht „www“?|World Wide Web|World Web Wide;Wireless World Web;Web Without Wires|?
1|Welche Firma steckt hinter Android?|Google|Apple;Samsung;Microsoft|?
1|In welcher fiktiven Stadt spielt „GTA V“?|Los Santos|Liberty City;Vice City;San Fierro|?
1|Was bedeutet „GG“ am Ende eines Spiels?|Good Game|Go Go;Great Gun;Game Gone|?
2|Was bedeutet „AFK“?|Away from Keyboard|All for Kids;Ask for Kills;Away from Kitchen|?
2|Wie viele Megabyte sind ungefähr ein Gigabyte?|1000;1024|100;500;10000|+
1|Wie heißt der blaue Igel von Sega?|Sonic|Tails;Knuckles;Crash|?
1|Wie hieß das Handy-Spiel, bei dem man 2016 draußen Monster fing?|Pokémon Go;Pokemon Go
1|Wie heißt der Gegner von Mario mit dem Panzer?|Bowser|Wario;Toad;Yoshi|?
1|Welcher YouTuber heißt bürgerlich Jimmy Donaldson?|MrBeast;Mr Beast|PewDiePie;Logan Paul;Markiplier|?
1|Wie heißt die Streaming-Plattform mit dem lila Logo für Gamer?|Twitch|YouTube;Discord;Steam|?
1|Wie heißt das Spiel mit den fallenden Blöcken aus der Sowjetunion?|Tetris|Snake;Pac-Man;Pong|?
2|Welches Tier springt in „Crossy Road“ zuerst über die Straße?|Huhn;Hühnchen;Chicken|Frosch;Schaf;Ente|+
1|Welche Firma entwickelte ChatGPT?|OpenAI;Open AI|Google;Meta;Microsoft|?
1|Wer gründete Microsoft zusammen mit Paul Allen?|Bill Gates;Gates|Steve Jobs;Mark Zuckerberg;Larry Page|?
1|Wer gründete Apple zusammen mit Steve Wozniak?|Steve Jobs;Jobs|Bill Gates;Elon Musk;Tim Cook|?
2|In welchem Jahr erschien das erste iPhone?|2007|2004;2010;2012|?
1|Welches Studio entwickelte „GTA“?|Rockstar Games;Rockstar;Rockstar North|Ubisoft;Electronic Arts;Blizzard|?
2|Unter welchem Spitznamen kennt man den Erfinder von Minecraft?|Notch;Markus Persson|Steve;Herobrine;Dream|?
2|Was bedeutet „PDF“: Portable Document …?|Format|File;Folder;Font|?
1|Aus wie vielen Bit besteht ein Byte?|8|4;10;16|?
1|Wie heißt der Protagonist von „The Witcher“?|Geralt;Geralt von Riva|Arthur;Ezio;Dante|?
1|Aus welchem Land stammt Spotify?|Schweden|USA;Finnland;Deutschland|?
3|Wie heißt der stumme Physiker aus „Half-Life“?|Gordon Freeman;Freeman|Duke Nukem;Master Chief;Max Payne|+
`,
  essen: `
1|Welches Gemüse isst Popeye?|Spinat|Brokkoli;Karotten;Kohl|?
1|Welcher Pilz lässt Brotteig aufgehen?|Hefe
1|Was wird aus Trauben, wenn man sie trocknet?|Rosinen;Rosine
1|Woraus wird Guacamole gemacht?|Avocado;Avocados
1|Aus welchem Land kommt der Gouda?|Niederlande;Holland|Schweiz;Frankreich;Belgien|?
1|Aus welchem Land kommt Feta?|Griechenland|Türkei;Italien;Spanien|?
1|Woraus wird Hummus gemacht?|Kichererbsen;Kichererbse|Linsen;Erbsen;Bohnen|?
1|Woraus wird Tofu gemacht?|Soja;Sojabohnen;Sojamilch;Sojabohne|Reis;Milch;Weizen|?
1|Welche Zutat gibt einem Mojito den grünen Geschmack?|Minze;Pfefferminze|Basilikum;Gurke;Petersilie|?
1|Welcher Alkohol ist in einem Mojito?|Rum;Weißer Rum|Wodka;Gin;Tequila|?
2|Welcher Alkohol gehört in einen Moscow Mule?|Wodka;Vodka|Rum;Gin;Whiskey|?
2|Wie heißt die Schärfeskala für Chilis?|Scoville;Scoville-Skala|Richter;Celsius;Beaufort|?
2|Welche Nudelform sieht aus wie ein Schmetterling?|Farfalle|Penne;Fusilli;Rigatoni|+
1|Aus welcher Stadt kommt die Weißwurst ursprünglich?|München|Nürnberg;Wien;Stuttgart|?
1|Was ist die Hauptzutat von Sauerkraut?|Weißkohl;Kohl;Weißkraut;Kraut|Rotkohl;Rüben;Sellerie|?
1|Wie heißt rohes, dünn geschnittenes Rindfleisch aus Italien?|Carpaccio|Prosciutto;Bresaola;Vitello tonnato|?
2|Wie heißt der Espresso mit viel heißem Wasser?|Americano;Caffè Americano|Macchiato;Ristretto;Cappuccino|?
2|Was bedeutet „al dente“ wörtlich: auf den …?|Zahn;bissfest|Teller;Punkt;Gaumen|?
1|Welches Gewürz ist das teuerste der Welt?|Safran|Vanille;Zimt;Trüffel|?
2|Welche Zutat sorgt im Gin für den typischen Geschmack?|Wacholder;Wacholderbeeren|Anis;Zimt;Pfefferminze|?
2|Woraus wird Tequila gemacht?|Agave;Agaven;Blaue Agave|Mais;Zuckerrohr;Kartoffeln|?
1|Aus welchem Land stammt Kimchi?|Südkorea;Korea|China;Japan;Vietnam|?
1|Wie heißt die japanische scharfe grüne Paste?|Wasabi|Miso;Teriyaki;Sambal|?
3|Aus welcher Milch wird echter Mozzarella di Bufala gemacht?|Büffelmilch;Büffel;Wasserbüffel|Ziegenmilch;Schafsmilch;Kuhmilch|+
2|Welcher Cocktail besteht aus Gin, Campari und rotem Wermut?|Negroni|Martini;Manhattan;Cosmopolitan|?
3|Was ist eine Erdbeere botanisch gesehen?|Sammelnussfrucht|Beere;Steinfrucht;Gemüse|+
`,
  tiere: `
1|Wie viele Beine hat ein Insekt?|6
1|Wie heißt ein weibliches Schwein?|Sau|Kuh;Stute;Bache|?
1|Welches ist das größte Tier der Welt?|Blauwal;Wal
1|Welches ist das schnellste Landtier?|Gepard|Löwe;Antilope;Pferd|?
1|Was frisst ein Großer Panda fast nur?|Bambus|Fisch;Gras;Beeren|?
1|Was frisst ein Koala?|Eukalyptus;Eukalyptusblätter|Bambus;Gras;Bananen|?
1|Welcher Vogel ist der größte der Welt?|Strauß;Vogelstrauß|Adler;Albatros;Pelikan|?
1|Wie heißt ein männliches Pferd, das nicht kastriert ist?|Hengst|Wallach;Stute;Rappe|?
1|Welches Tier wechselt seine Farbe und hat eine lange klebrige Zunge?|Chamäleon|Gecko;Frosch;Leguan|?
2|Wie heißt das Junge vom Reh?|Kitz;Rehkitz|Kalb;Lamm;Frischling|?
2|Welcher Nadelbaum verliert im Winter seine Nadeln?|Lärche|Tanne;Fichte;Kiefer|?
1|Welcher Vogel legt seine Eier in fremde Nester?|Kuckuck|Amsel;Elster;Specht|?
2|Welches Tier wird auch „Meister Lampe“ genannt?|Hase;Feldhase|Fuchs;Dachs;Igel|?
2|Wie heißt der Fuchs in der Fabel?|Reineke;Reineke Fuchs|Isegrim;Grimbart;Adebar|+
2|Wie heißt der Dachs in der Fabel?|Grimbart|Reineke;Isegrim;Adebar|+
1|Wie viele Höcker hat ein Dromedar?|1|2;0;3|?
2|Wie viele Herzen hat ein Oktopus?|3|1;2;8|?
1|Welches Säugetier legt Eier und hat einen Schnabel?|Schnabeltier|Biber;Ameisenbär;Faultier|?
2|Welches Säugetier kann als einziges aktiv fliegen?|Fledermaus;Fledertier;Flughund|Flughörnchen;Flugeichhörnchen;Gleithamster|?
3|Welches Geschlecht trägt bei Seepferdchen die Jungen aus?|Männlich;Männchen;das Männchen;Vater;Mann|Weiblich;Beide;Keines|+
1|Wie heißt das härteste natürliche Mineral?|Diamant|Quarz;Rubin;Granit|?
2|Wie heißt der größte lebende Hai?|Walhai|Weißer Hai;Hammerhai;Tigerhai|?
1|Welches Metall ist bei Raumtemperatur flüssig?|Quecksilber|Blei;Zinn;Aluminium|?
3|Wie heißt der Fachbegriff für Tiere, die nur Pflanzen fressen?|Herbivoren;Herbivore;Pflanzenfresser|Karnivoren;Omnivoren;Amphibien|+
`,
  koerper: `
1|Welches Vitamin steckt vor allem in Zitronen?|C;Vitamin C|A;B12;D|?
1|Welches ist das größte Organ des Menschen?|Haut|Leber;Lunge;Darm|?
1|Wie viele Zähne hat ein Erwachsener mit Weisheitszähnen?|32|28;30;36|?
1|Welches Vitamin bildet der Körper durch Sonnenlicht?|D;Vitamin D;D3|A;B12;C|?
1|Wie heißt der Gegenspieler des Bizeps?|Trizeps;Triceps|Quadrizeps;Deltamuskel;Trapezius|?
1|Wie heißt der längste Knochen im Körper?|Oberschenkelknochen;Femur;Oberschenkel|Schienbein;Oberarmknochen;Wirbelsäule|?
1|Welches Organ baut Alkohol ab?|Leber|Niere;Milz;Lunge|?
2|Wie heißt der farbige Teil des Auges?|Iris;Regenbogenhaut|Pupille;Netzhaut;Linse|?
1|Was misst ein EKG?|Herz;Herzströme;Herzaktivität;Herzschlag|Gehirn;Lunge;Muskelkraft|?
2|Welche Blutgruppe gilt als Universalspender: A, B, AB oder 0?|0;0 negativ;Null|A;B;AB|?
1|Wie heißt der Arzt für Zahnspangen: Kiefer…?|Kieferorthopäde;Orthopäde|Kieferchirurg;Kieferanalytiker;Kieferpädagoge|?
1|Welcher Nährstoff ist für den Muskelaufbau am wichtigsten?|Protein;Eiweiß;Proteine|Fett;Zucker;Ballaststoffe|?
2|Wie heißt der Arzt für Haut?|Dermatologe;Hautarzt|Orthopäde;Urologe;Kardiologe|?
3|Wie viele Knochen hat ein erwachsener Mensch ungefähr?|206|106;156;306|+
2|Wo im Körper liegt der kleinste Knochen?|Ohr;Mittelohr;Innenohr|Nase;Finger;Fuß|?
1|Welches Hormon senkt den Blutzucker?|Insulin|Adrenalin;Testosteron;Cortisol|?
2|Welches Organ produziert Insulin?|Bauchspeicheldrüse;Pankreas|Leber;Niere;Schilddrüse|?
1|Welcher Zahn heißt auch „Achter“?|Weisheitszahn|Schneidezahn;Eckzahn;Milchzahn|?
2|Wie heißt der Muskel, der beim Schluckauf zuckt?|Zwerchfell|Bizeps;Herzmuskel;Kehlkopf|?
3|Wie viele Halswirbel hat ein Mensch?|7|5;9;12|+
1|Wie heißt das Schlafhormon?|Melatonin|Serotonin;Adrenalin;Dopamin|?
`,
  falle: `
1|Was wiegt mehr: ein Kilo Federn oder ein Kilo Steine?|Gleich;beides gleich;gleich viel;gleich schwer;keins;beide gleich;beide;nichts
1|Wie viele Monate haben 28 Tage?|Alle;12
1|Du überholst im Rennen den Zweiten. Auf welchem Platz bist du?|2;Zweiter;zweiten;Platz 2
1|Wie viele Tiere jeder Art nahm Mose mit auf die Arche?|Keine;0;keins;Noah;das war Noah
1|Ein Hahn legt ein Ei aufs Dach. Auf welche Seite rollt es?|Keine;gar keine;Hähne legen keine Eier;Hahn legt keine Eier
1|Was ist schwerer: 100 Gramm Gold oder 200 Gramm Watte?|Watte;200 Gramm Watte
1|Wie viele E stecken im Wort „Erdbeere“?|4
1|Dreh die Zahl 69 auf den Kopf. Welche Zahl siehst du?|69
1|Wie schreibt man „Hallo“ rückwärts?|Ollah
1|Welcher Buchstabe kommt zweimal in „Auto“ vor?|Keiner;gar keiner;keine
1|Wie viele Wochentage enden auf „tag“?|6
1|Wie viele Monate fangen mit J an?|3
2|Ein Schläger und ein Ball kosten 1,10 Euro. Der Schläger kostet 1 Euro mehr. Was kostet der Ball in Cent?|5;5 Cent;0,05|1;10;50|?
2|Wie lange dauerte der Hundertjährige Krieg in Jahren?|116|99;100;120|+
1|Annas Vater hat drei Töchter: Lala, Lele und …?|Anna|Lila;Lolo;Lulu|?
2|Wie oft kannst du 5 von 25 abziehen?|1;einmal;1 mal|5;4;0|+
2|5 Maschinen brauchen 5 Minuten für 5 Teile. Wie viele Minuten brauchen 100 Maschinen für 100 Teile?|5|1;20;100|?
2|Ein Arzt gibt dir 3 Tabletten, alle 30 Minuten eine. Nach wie vielen Minuten sind sie weg?|60;1 Stunde;eine Stunde|30;90;120|?
1|Seerosen verdoppeln sich täglich. Am Tag 30 ist der See voll. An welchem Tag war er halb voll?|29|15;20;25|?
1|Wie viele Monate fangen mit M an?|2
2|Was ist 30 geteilt durch ein Halb?|60|15;32;45|?
1|Welche Farbe hat die Blackbox im Flugzeug?|Orange;Rot|Schwarz;Blau;Gelb|?
1|Ein Bauer hat 17 Schafe. Alle bis auf 9 sterben. Wie viele leben noch?|9
1|Wie viele Nullen hat eine Milliarde?|9|6;8;12|?
1|Wie viele Sekunden hat eine Stunde?|3600|360;600;6000|?
1|In welchem Monat wird das Oktoberfest eröffnet?|September|Oktober;August;November|?
2|Was ist ein Viertel von einem Drittel als Bruch?|1/12;ein Zwölftel;Zwölftel|1/7;2/3;3/4|?
1|Welche Zahl kommt als Nächstes: 1, 1, 2, 3, 5, 8?|13|10;11;16|?
2|Welcher Buchstabe ist der zehnte im Alphabet?|J|H;I;K|?
2|In welchem Monat fand die Oktoberrevolution nach unserem Kalender statt?|November|Oktober;September;Dezember|+
2|Wie oft kommt die Ziffer 9 in den Zahlen von 1 bis 100 vor?|20|10;11;19|+
2|Wie viele Grad liegen um 3:15 Uhr zwischen den Uhrzeigern?|7,5|0;15;30|+
2|Wie viele Handschläge gibt es, wenn sich 5 Leute alle einmal die Hand geben?|10|5;15;20|?
2|Wie viele Quadrate hat ein Feld aus 2 mal 2 Kästchen insgesamt?|5|4;6;8|+
2|Welches Wort wird kürzer, wenn man zwei Buchstaben hinzufügt?|Kurz|Lang;Wort;Knapp|+
`,
}

const fmt = (n: string) => Number(n).toLocaleString('de-DE', { useGrouping: Number(n) > 2100 })
const hash = (x: string) => [...x].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
/** Auswahl in fester, gemischter Reihenfolge: auf allen Geräten gleich */
export const options = (q: Question): string[] | null =>
  !q.opts ? null : q.c === 'stimmts' ? ['Stimmt', 'Quatsch'] : [q.a[0], ...q.opts].sort((a, b) => hash(a + q.q) - hash(b + q.q))
export const solution = (q: Question) => (q.tol !== undefined ? fmt(q.a[0]) : q.a[0])

/** In „60 Sekunden“ wird getippt statt geschrieben: dort bekommt auch Wissbares eine Auswahl. */
export const quick = (q: Question): Question => (q.alt ? { ...q, opts: q.alt } : q)
/** So wird die Frage in Sonderrunden gestellt. A bis D gibt es nur dort, in normalen Runden wird immer getippt (Tims Vorgabe). */
export const full = (q: Question): Question => (q.abcd ? quick(q) : q)

function line(c: string, text: string): Question {
  const [d, q, a, x, plus] = text.split('|')
  const base = { c, d: Number(d), q, a: a.split(';') }
  // Trickfragen werden nur in „Der Dümmste fliegt“ gestellt und immer laut beantwortet
  if (c === 'falle') return base
  if (c === 'stimmts') return { ...base, opts: [a === 'Stimmt' ? 'Quatsch' : 'Stimmt'] }
  if (x?.startsWith('~')) return { ...base, tol: Number(x.slice(1)) }
  if (plus === '?') return { ...base, alt: x.split(';'), free: true }
  return x ? { ...base, opts: x.split(';'), free: plus === '+' } : base
}
const OLD = [RAW, MORE, MORE3].flatMap((x) => Object.entries(x)).flatMap(([c, block]) => block.trim().split('\n').map((x) => line(c, x)))
export const QUESTIONS: Question[] = adjust([...OLD, ...BLOCKS.flatMap((b) => read(b, line))]).map(sort).map(stage).concat([NEW, EMOJI, SPRUCH, YOUTUBE].flatMap((b) => read(b, line))).map(typed).concat(PICS, STEPS_Q)
