/** Sprichwörter zu Ende bringen (Tims Idee). Die Lösung ist der fehlende Teil, der ganze Spruch gilt auch. */
const S: [number, string, string][] = [
  [2, 'Morgenstund hat …', 'Gold im Mund'], [3, 'Der Krug geht so lange zum Brunnen, …', 'bis er bricht'], [3, 'Eine Schwalbe macht noch …', 'keinen Sommer'],
  [3, 'Wer den Pfennig nicht ehrt, …', 'ist des Talers nicht wert'], [2, 'Übermut tut …', 'selten gut'], [3, 'Gottes Mühlen …', 'mahlen langsam'],
  [3, 'Müßiggang ist …', 'aller Laster Anfang'], [3, 'Der Prophet gilt nichts …', 'im eigenen Land;im eigenen Lande'], [2, 'Aller guten Dinge …', 'sind drei'],
  [3, 'Undank ist …', 'der Welten Lohn;der Welt Lohn'], [3, 'Wes Brot ich ess, …', 'des Lied ich sing'], [3, 'Gebranntes Kind …', 'scheut das Feuer;scheut Feuer'],
  [3, 'In der Kürze …', 'liegt die Würze'], [3, 'Alter schützt …', 'vor Torheit nicht'], [3, 'Besser ein Ende mit Schrecken …', 'als ein Schrecken ohne Ende'],
  [3, 'Wer nicht hören will, …', 'muss fühlen'], [3, 'Den Seinen gibt’s …', 'der Herr im Schlaf'], [3, 'Wer Wind sät, …', 'wird Sturm ernten;erntet Sturm'],
  [3, 'Viele Hände …', 'machen bald ein Ende;machen schnell ein Ende'], [3, 'Vorsicht ist …', 'die Mutter der Porzellankiste;besser als Nachsicht'], [3, 'Man soll den Tag nicht …', 'vor dem Abend loben'],
  [3, 'Was der Bauer nicht kennt, …', 'das frisst er nicht;frisst er nicht;isst er nicht'], [3, 'Der Teufel scheißt immer …', 'auf den größten Haufen'], [3, 'In der Not frisst der Teufel …', 'Fliegen'],
  [3, 'Nachts sind alle …', 'Katzen grau'], [3, 'Reisende soll man …', 'nicht aufhalten'], [3, 'Papier ist …', 'geduldig'],
  [3, 'Quod licet Iovi, …', 'non licet bovi'], [3, 'Wer schläft, …', 'sündigt nicht'], [3, 'Kommt Zeit, …', 'kommt Rat'],
]
export default '#spruch\n' + S.map(([d, a, b]) => `${d}|Wie geht das Sprichwort weiter: „${a}“?|${[b, a.replace(' …', '') + ' ' + b.split(';')[0]].join(';')}`).join('\n')
