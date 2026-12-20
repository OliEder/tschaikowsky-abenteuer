"use strict";
/* Kurze Sätze ohne Raum: Pips Warte-Sätze (PIP_WARTE), die Antworten auf den Tipp auf den Stadtplan drinnen (KARTE_DRINNEN), die Sätze der Hand (HAND_SAETZE) und die Antworten auf einen Klick ohne Ort (LEER). Gilt für alle vier Akte. */
/* Pip ohne neue Handlung des Kindes: Er steigert die Hilfe nicht, sondern stupst freundlich. WELT.hinweis wählt, nie denselben zweimal hintereinander. */
const PIP_WARTE=['P|Ich glaube, du hast dich noch nicht überall umgesehen.','P|Mein Schnurrhaar sagt: Schau dich erst noch ein bisschen um.',
 'P|Ich denke noch nach. Tipp doch inzwischen mal etwas Neues an!','P|Hmm. Mir fällt erst wieder etwas ein, wenn du etwas Neues entdeckt hast.','P|Mäuse denken besser mit vollem Bauch. Und Kinder mit offenen Augen!',
 'P|Wer viel fragt, erfährt viel. Das sagt meine Oma immer.','P|Vielleicht hilft ein Blick in dein Notizbuch?','P|Mein Kopf ist gerade so leer wie meine Käsedose. Entdeck erst noch etwas!',
 'P|Manchmal hilft ein zweiter Blick. Oder ein ganz neuer Ort.']; // raumneutral: kein Satz setzt Menschen im Raum voraus

/* Tipp auf den Stadtplan in der Leiste in einem Raum ohne Ausgang zur Stadt (WELT.karteHier liefert null): Die Karte öffnet sich nur draußen.
   WELT.karteDrinnen wählt, nie denselben zweimal hintereinander; Pip spricht erst ab pip_da. Raumneutral, braucht eine Aufnahme, sobald ein Raum fertig ist. */
/* Sätze der Hand (WELT.ausloesen mit HAND_SAETZE): passt, wenn der Gegenstand in der Hand hier nicht passt; tasche, wenn ein Gegenstand aus der Tasche
   helfen würde, aber nicht in der Hand liegt (er wird nie von selbst benutzt). Nie derselbe zweimal hintereinander, Pip erst ab pip_da; nennen keinen Gegenstand. */
const HAND_SAETZE={
 passt:['E|Das passt hier nicht.','P|Damit kommen wir hier nicht weiter.','P|Nö, das passt hier nicht.','P|Hier hilft uns das nicht. Wir brauchen etwas anderes.','P|Hm, das gehört bestimmt woanders hin.'],
 tasche:['E|Vielleicht hilft etwas aus deiner Tasche.','P|Schau mal in deine Tasche. Da ist etwas, das hier helfen könnte.','P|Vielleicht hilft uns etwas aus deiner Tasche.']};
const KARTE_DRINNEN=['E|Den Stadtplan brauchst du draußen. Geh erst vor die Tür.','P|Hier drinnen verlaufen wir uns nicht. Den Stadtplan brauchen wir erst draußen!',
 'P|Der Stadtplan hilft nur draußen auf der Straße. Drinnen bleibt er zugeklappt.','P|Erst hinaus, dann aufklappen! So macht man das mit Stadtplänen.'];

/* Antworten auf einen Klick ohne Ort: kurz, freundlich, verraten nichts. WELT.leer wählt aus allgemein und dem Vorrat des Raums,
   nie dieselbe zweimal hintereinander; Pip spricht erst ab pip_da. Jede Zeile braucht eine Aufnahme, sobald ihr Raum fertig ist. */
const LEER={
 allgemein:[['E|Hier gibt es nichts. Nicht mal Mäuse.'],['P|Da ist nichts. Ich habe extra geschnuppert.'],['E|Du schaust ganz genau hin. Da ist wirklich nichts.'],
  ['P|Leer. Nicht mal ein Krümel.'],['E|Nur Luft. Sehr schöne Luft, aber eben nur Luft.'],['P|Wäre da etwas, hätte ich es längst gefressen. Äh, gefunden!']],
 markt:[['E|Eine Schneeflocke landet auf deiner Nase.'],['P|Hier duftet es nach Zimt und Zucker. Mein Magen knurrt!'],['E|In der Ferne klingeln die Glöckchen eines Schlittens.'],
  ['E|Ein Hund schnuppert an deinem Schuh und trottet weiter.'],['P|So viele Leute! Pass auf, dass dir keiner auf den Schwanz tritt. Äh, auf die Füße!']],
 foyer:[['E|Über dir funkelt der Kronleuchter.'],['P|Im Theater flüstert man. Ich flüstere sogar beim Niesen.'],['E|Der rote Teppich ist ganz weich.'],
  ['E|Deine Schritte hallen leise durch das Foyer.'],['P|Hier habe ich mal einen ganzen Keks gefunden. Heute leider nicht.']],
 buero:[['E|Papier, Papier und noch mehr Papier.'],['P|Hier riecht es nach Tinte und Staub. Hatschi!'],['E|Ein Stuhl knarrt, obwohl niemand darauf sitzt. Seltsam.'],
  ['P|Ordnung ist hier wohl ein Fremdwort. Gefällt mir!']],
 arbeitszimmer:[['E|Die Dielen knarren leise unter deinen Füßen.'],['P|Still, hier wird komponiert!'],['E|Es riecht nach Tinte und ein bisschen nach Tee.'],
  ['P|Hier klingt sogar die Stille ein bisschen nach Musik.']],
 buchladen:[['E|Irgendwo raschelt eine Buchseite.'],['P|So viele Bücher! Eins davon würde ich gern anknabbern.'],['E|Staub tanzt im Licht der Lampe.'],
  ['P|Ich dachte kurz, da sitzt eine Katze. Zum Glück war es nur ein Schatten!']],
 plakatwand:[['E|An der Hauswand glitzert der Reif.'],['P|Die Laterne ist schön warm. Hier bleibe ich stehen.'],['E|Der geschnitzte Rahmen trägt eine kleine Haube aus Schnee.'],['E|Die Bretter der Wand sind blassgrün gestrichen.']],
 theater_aussen:[['E|Die Laternen werfen gelbes Licht auf den Schnee.'],['P|Brr, ist das kalt! Meine Pfoten frieren.'],['E|Eine Kutsche rattert über das Pflaster.'],
  ['P|Ich baue mir eine Schneemaus. Na ja, eine sehr kleine.']],
 ballettsaal:[['E|Die Papierschneeflocken drehen sich leise an ihren Fäden.'],['P|Im Spiegel sehe ich zwei Pips. Einer reicht eigentlich!'],['E|Es riecht nach Kolophonium, dem Harz für die Schuhsohlen.'],
  ['E|Der Boden ist glatt getanzt.']],
 zuschauerraum:[['E|Die leeren Sitze warten auf die Gäste.'],['P|Hier ist es so still, ich höre mein eigenes Herz.'],['E|Der Teppich im Mittelgang dämpft jeden Schritt.'],
  ['E|Goldene Verzierungen glänzen an den Rängen.']],
 orchestergraben:[['E|Ein Notenständer quietscht leise.'],['P|So viele Stühle! Und keiner ist für eine Maus.'],['E|Über dir leuchten die Lampen am Rand der Bühne.'],
  ['E|Es riecht nach Holz und Kolophonium für die Geigenbögen.']],
 kaffeehaus_aussen:[['E|Aus der Tür duftet es nach gerösteten Bohnen.'],['P|Mein Bauch knurrt schon wieder.'],['E|Ein Schlitten fährt vorbei.'],['E|Die Laterne wirft gelbes Licht in den Schnee.']],
 kaffeehaus:[['E|Tassen klirren leise.'],['P|Kaffee ist nichts für Mäuse. Aber die Kekse dazu!'],['E|Jemand blättert in einer Zeitung.'],['E|Der Kaffeeröster brummt.']],
 teestube:[['E|Die Papierlaternen schaukeln sacht.'],['P|Hier ist es so still, ich flüstere lieber.'],['E|Der Samowar summt leise.'],['E|Auf dem Wandschirm fliegen gemalte Vögel.']],
 hafen:[['E|Der Wind pfeift über den Kai.'],['P|Meine Schnurrhaare sind ganz steif vor Kälte.'],['E|Eisschollen treiben auf dem Wasser.'],['E|Eine Möwe schreit.']],
 instrumentenbauer_aussen:[['E|Die Glocke über der Tür klingelt im Wind.'],['P|Hier wohnt bestimmt jemand Musikalisches.'],['E|Schnee fällt auf die Fensterläden.'],['E|Drinnen klingt eine Saite.']],
 probebuehne:[['E|Die Lampen am Bühnenrand werfen warmes Licht auf die Bretter.'],['P|So viel Stroh! Da könnte ich glatt ein Nickerchen machen.'],['E|Ein Vorhang aus rotem Samt bewegt sich leise.'],['E|Auf dem Boden liegen zerknüllte Papierkugeln.']],
 loge:[['E|Die Gäste unten im Parkett tuscheln leise.'],['P|Von hier oben sieht man die ganze Bühne.'],['E|Der türkisblaue Samt der Brüstung ist ganz weich.'],['E|Die Lichter der Ränge glitzern wie Sterne.']],
 kulissenlager:[['E|Von der Decke hängen Seile mit Rollen.'],['P|Hier riecht es nach Farbe und alten Kulissen.'],['E|Irgendwo knarrt eine Leiter.'],['E|Staub tanzt im Licht der Lampen.']],
 instrumentenbauer:[['E|Es riecht nach Holz und Leim.'],['P|Hobelspäne! Daraus baue ich mir ein Bett.'],['E|Eine Saite schwingt leise nach.'],['E|Die Lampen werfen warmes Licht auf die Geigen.']],
 suesswaren_aussen:[['E|Die Glocke über der Tür bimmelt im Wind.'],['P|Hier riecht sogar der Schnee nach Zucker.'],['E|Ein Junge drückt die Nase an die Scheibe.'],
  ['E|Die Kuppeln der Kirche glänzen golden.']],
 suesswaren:[['E|Bonbongläser glitzern in allen Farben.'],['P|Nur ein Krümel, bitte! Nur ein ganz kleiner!'],['E|Die Waage auf dem Ladentisch wippt ein wenig.'],
  ['E|Über dir schaukeln Papiersterne.']],
 buehnenbau_aussen:[['E|Frischer Schnee knirscht unter deinen Schuhen.'],['P|Hier riecht es nach Holz und Farbe.'],['E|Aus der Werkstatt klingt leises Klopfen.'],
  ['E|Ein Pinsel ist im Farbeimer eingefroren.']],
 buehnenbau:[['E|Sägespäne liegen auf dem Boden.'],['P|Vorsicht, nasse Farbe! Meine Pfoten sind schon grün.'],['E|Eine Lampe schaukelt leise an ihrer Kette.'],
  ['E|Es riecht nach Leim und frischem Holz.']],
 buchladen_aussen:[['E|Der Schnee knirscht unter deinen Schuhen.'],['P|Meine Schnurrhaare sind steif gefroren. Wie kleine Eiszapfen!'],['E|Ein Kind zieht einen Schlitten vorbei und winkt dir zu.'],
  ['E|Aus einem Schornstein steigt Rauch in den Winterhimmel.']]
};
