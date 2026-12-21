/* Geschichte, Rätsel und Wissen. Jede Zeile "X|Text" wird vertont.
   E = Erzählerin, T = Tschaikowski, P = Pip (Maus), K = Mäusekönig
   Bei Auswahlfragen ist die erste Antwort die richtige. */
"use strict";

const WHO = {E:['📖','Erzählerin'], T:['<img src="img/portraet.jpg" alt="">','Tschaikowski'], P:['🐭','Pip, die Maus'], K:['👑','Mäusekönig'], B:['📚','Buchhändler'], D:['🎶','Drehorgelspieler'], G:['🎼','Dirigent'], H:['🍬','Süßwarenhändlerin'], Z:['🔨','Bühnenbauer'], W:['🩰','Warja'], N:['🩰','Kolja'], S:['🩰','Sonja'], I:['🩰','Iwanow'], R:['☕','Kaffeehauswirt'], L:['🍵','Teedame'], M:['⚓','Matrose'], F:['📦','Hafenarbeiter'], C:['🎻','Instrumentenbauer'], O:['🎵','Musiker'], J:['⛵','Schiffsjunge'], U:['🥐','Sohn des Wirts'], Y:['🎀','Tochter der Teedame'], X:['🌰','Kleiner Nussknacker'], A:['🎹','Pianist']};

const INSTR = [
 // id, Name, Familie, Bild, Steckbrief
 ['violine','Violine (Geige)',0,'🎻','Das kleinste Streichinstrument. Sie klingt hoch und hell.'],
 ['bratsche','Bratsche',0,'🎻','Etwas größer als die Geige. Sie klingt dunkler und weicher.'],
 ['cello','Cello',0,'🎻','Man spielt es im Sitzen zwischen den Knien. Es klingt warm und tief.'],
 ['kontrabass','Kontrabass',0,'🎻','Das größte Streichinstrument. Es klingt am tiefsten.'],
 ['harfe','Harfe',0,'<img class="ei" src="img/harfe.svg" alt="">','Ihre Saiten werden mit den Fingern gezupft. Es klingt perlend.'],
 ['floete','Querflöte',1,'🪈','Sie ist heute aus Metall, gehört aber zu den Holzbläsern. Sie klingt weich und hell.'],
 ['piccolo','Piccoloflöte',1,'🪈','Die kleine Schwester der Flöte. Sie klingt sehr hoch und spitz.'],
 ['oboe','Oboe',1,'🪈','Man bläst durch ein doppeltes Rohrblatt. Sie klingt näselnd.'],
 ['klarinette','Klarinette',1,'🪈','Sie hat ein einfaches Rohrblatt. Sie klingt rund und warm.'],
 ['fagott','Fagott',1,'🪈','Ein langes Holzblasinstrument. Es klingt tief und ein bisschen brummig.'],
 ['trompete','Trompete',2,'🎺','Das höchste Blechblasinstrument. Sie klingt strahlend.'],
 ['horn','Horn',2,'📯','Sein Rohr ist rund gewickelt. Es klingt weich und feierlich.'],
 ['posaune','Posaune',2,'🎺','Man ändert die Töne mit einem langen Zug. Sie klingt kräftig.'],
 ['tuba','Tuba',2,'🎺','Das größte Blechblasinstrument. Sie klingt ganz tief.'],
 ['pauke','Pauke',3,'🥁','Ein großer Kessel mit Fell. Man kann sie auf bestimmte Töne stimmen.'],
 ['kleinetrommel','Kleine Trommel',3,'🥁','Sie schnarrt und knattert, wie beim Marschieren.'],
 ['grossetrommel','Große Trommel',3,'🥁','Sie macht ein dumpfes, tiefes Bumm.'],
 ['becken','Becken',3,'🔔','Zwei Metallscheiben, die man zusammenschlägt. Es zischt und kracht.'],
 ['triangel','Triangel',3,'🔺','Ein Dreieck aus Metall. Es klingelt hell.'],
 ['tamburin','Tamburin',3,'🪘','Eine kleine Trommel mit Schellen. Man schlägt und schüttelt es.'],
 ['glockenspiel','Glockenspiel',3,'🎼','Metallplatten, die man mit Schlägeln anschlägt. Jede hat ihren Ton.'],
 ['celesta','Celesta',4,'🎹','Sieht aus wie ein kleines Klavier und klingt wie Glöckchen. Hier ist ihr Klang nachgebaut.']
];
const FAM = ['Saiteninstrumente','Holzbläser','Blechbläser','Schlagwerk','Tasteninstrumente'];

const STUECKE = [
 ['marsch','Marsch','🥁','Gleichmäßig wie Schritte, man zählt eins, zwei.'],
 ['zuckerfee','Tanz der Zuckerfee','🧚','Zart und geheimnisvoll, mit der Celesta.'],
 ['trepak','Trepak (Russischer Tanz)','🕺','Sehr schnell, laut und wild.'],
 ['arabisch','Arabischer Tanz (Kaffee)','☕','Langsam, leise und träumerisch.'],
 ['chinesisch','Chinesischer Tanz (Tee)','🍵','Hohe Flöten hüpfen über tiefen Fagotten.'],
 ['walzer','Blumenwalzer','🌸','Schwingend im Dreiertakt: eins, zwei, drei.']
];

/* x,y in Bildkoordinaten 160 × 100; e:'' = Gegenstand, der im Bild schon zu sehen ist */
const CH = [
{t:'Der gestohlene Zauber', img:0, snow:18, steps:[
 {say:['E|Dezember. Auf dem Weihnachtsmarkt riecht es nach Zimt. An einem Stand steht ein geschnitzter Nussknacker. Hat er dir gerade zugezwinkert?']},
 {explore:[
  {x:116,y:70,e:'🪧',cap:'Schild',lines:['E|Auf dem Schild steht: Nussknacker, handgeschnitzt im Erzgebirge in Sachsen. Von dort kommen die berühmten Holz-Nussknacker.']},
  {x:62,y:60,e:'🎄',cap:'Baum',lines:['E|An jedem Zweig hängt eine kleine Glocke. Weihnachten ist ganz nah.']},
  {x:137,y:45,e:'💂',cap:'Nussknacker',lines:['E|Du drückst den Hebel in seinem Rücken. Knack! Schnee wirbelt, und alles dreht sich.']}]},
 {say:['P|Endlich! Ich bin Pip, eine Maus aus dem Theater. Du bist in Sankt Petersburg, in Russland, im Jahr 1892.',
       'K|Hihihi! Ich bin der Mäusekönig! Ich habe alle Notenblätter gestohlen. Ohne Noten keine Musik, ohne Musik kein Ballett!',
       'P|Sieben Blätter sind weg. Hilf dem Komponisten, sie zurückzuholen! Aber pass gut auf: Der Mäusekönig stellt Fragen zu allem, was du unterwegs hörst.']},
 {choice:'Woher kommen die berühmten geschnitzten Nussknacker?', a:['aus dem Erzgebirge','aus den Alpen','von der Nordsee','aus dem Schwarzwald'], why:'P|Denk an das Schild: aus dem Erzgebirge in Sachsen.'},
 {game:'mice', intro:'P|Schnell, die Mäuse laufen mit den ersten Noten davon! Tippe zehn Mäuse an, die eine Note tragen.'}],
 sheet:['Holz-Nussknacker kommen aus dem Erzgebirge in Sachsen.','Die Geschichte spielt in Sankt Petersburg in Russland, 1892.']},

{t:'Wir lernen Tschaikowski kennen', img:1, steps:[
 {say:['T|Oh, ein neuer Gehilfe! Gut, dass du da bist. Ich bin Peter Tschaikowski, ich bin Komponist. Ein Komponist erfindet Musik und schreibt sie auf.',
       'T|Schau dich in meinem Arbeitszimmer um. Vielleicht brauchst du später etwas von dem, was du hier erfährst.']},
 {explore:[
  {x:15,y:31,e:'',cap:'Globus',lines:['T|Hier ist Russland, meine Heimat. Geboren bin ich in Wotkinsk, nahe beim Ural-Gebirge, im Jahr 1840.']},
  {x:126,y:56,e:'',cap:'Klavier',lines:['T|Als ich klein war, brachte mein Vater ein mechanisches Klavier mit nach Hause. Es spielte von allein! Ich hörte genau zu und spielte die Melodien auf dem richtigen Klavier nach.']},
  {x:46,y:50,e:'',cap:'Zeugnisse',lines:['T|In Sankt Petersburg habe ich bei Anton Rubinstein Musik studiert. Danach war ich selbst Lehrer, am Konservatorium in Moskau. Das ist eine Hochschule für Musik.']},
  {x:54,y:26,e:'🎭',cap:'Plakate',lines:['T|Meine Ballette! Schwanensee, Dornröschen, und bald der Nussknacker.']}]},
 {say:['K|Hihi! Deine Schublade ist zu. Die Zahl für das Schloss ist mein Geheimnis!',
       'P|Ha, das Schloss hat vier Stellen. Ich wette, es ist das Geburtsjahr des Komponisten.']},
 {code:'Öffne die Schublade: In welchem Jahr wurde Tschaikowski geboren?', ans:'1840', why:'P|Er hat es dir beim Globus erzählt: achtzehnhundertvierzig.'},
 {order:'Bringe sein Leben in die richtige Reihenfolge.', items:['Geboren in Wotkinsk','Der Vater bringt ein mechanisches Klavier mit','Studium in Sankt Petersburg','Lehrer in Moskau','Er schreibt den Nussknacker'], why:'T|So war es: Geburt, mechanisches Klavier, Studium, Lehrer, Nussknacker.'},
 {choice:'Welche beiden Ballette stammen von Tschaikowski?', a:['Nussknacker und Schwanensee','Zauberflöte und Figaro','Peter und der Wolf','Die vier Jahreszeiten'], why:'T|Der Nussknacker und Schwanensee, beide von mir.'},
 {game:'melody', intro:'T|Als Kind habe ich Melodien nachgespielt. Kannst du das auch? Höre zu und tippe die Notensteine in der richtigen Reihenfolge.'}],
 sheet:['Peter Tschaikowski: russischer Komponist, geboren 1840 in Wotkinsk.','Als Kind: mechanisches Klavier vom Vater, gutes Gehör.','Studium in Sankt Petersburg (bei Anton Rubinstein), Lehrer in Moskau.','Ballette: Schwanensee, Dornröschen, Der Nussknacker.','Er starb 1893.']},

{t:'Der Auftrag', img:2, steps:[
 {say:['T|Das Mariinski-Theater hier in Sankt Petersburg hat mir einen Auftrag gegeben: ein neues Ballett!',
       'P|Was ist eigentlich ein Ballett? Schau dich um, dann weißt du es.']},
 {explore:[
  {x:115,y:52,e:'',cap:'Märchenbuch',lines:['T|Die Geschichte heißt Nussknacker und Mausekönig. Ein deutscher Dichter hat sie geschrieben: E. T. A. Hoffmann. Für das Ballett nehmen wir die Nacherzählung des Franzosen Alexandre Dumas.']},
  {x:79,y:47,e:'',cap:'Tanzplan',lines:['T|Ein Ballett ist eine Geschichte, die getanzt wird. Das Orchester spielt, die Tänzer erzählen mit ihrem Körper. Gesungen und gesprochen wird fast nicht.','T|Die Tanzschritte erfindet der Choreograf. Bei uns ist das Marius Petipa. Er hat einen Helfer: Lew Iwanow.']},
  {x:123,y:38,e:'',cap:'Kalender',lines:['T|Die Uraufführung ist am 18. Dezember 1892. Uraufführung heißt: Das Werk wird zum allerersten Mal gezeigt.']}]},
 {say:['K|Die Tür zum Theater bleibt zu! Außer du kennst das Zauberwort.']},
 {choice:'Zauberwort: Wie heißt das Theater?', a:['Mariinski-Theater','Bolschoi-Theater','Burgtheater','Scala'], why:'P|Tschaikowski hat es gleich am Anfang gesagt: das Mariinski-Theater.'},
 {choice:'Was ist ein Ballett?', a:['eine Geschichte, die zu Musik getanzt wird','ein Lied mit vielen Strophen','ein Theaterstück ohne Musik','ein Konzert für Klavier'], why:'T|Im Ballett wird getanzt, und das Orchester spielt dazu.'},
 {pairs:'Wer hat was gemacht?', p:[['Tschaikowski','die Musik'],['E. T. A. Hoffmann','das Märchen'],['Marius Petipa','die Tänze'],['Lew Iwanow','half bei den Tänzen']], why:'T|Ich die Musik, Hoffmann das Märchen, Petipa die Tänze, und Iwanow half ihm.'}],
 sheet:['Ballett = eine Geschichte wird zu Orchestermusik getanzt.','Titel: Der Nussknacker. Komponist: Peter Tschaikowski.','Vorlage: E. T. A. Hoffmann, „Nussknacker und Mausekönig“ (Fassung von Alexandre Dumas).','Auftrag vom Mariinski-Theater in Sankt Petersburg.','Choreografie (Tänze): Marius Petipa und Lew Iwanow.']},

{t:'Die Reise durch den Schnee', img:3, snow:34, steps:[
 {say:['E|Damit du die Musik verstehst, führt dich Pip mitten in die Geschichte. Sie beginnt am Weihnachtsabend.',
       'P|Ein Mädchen namens Clara bekommt von ihrem Paten Drosselmeier einen Nussknacker geschenkt. Ihr Bruder Fritz macht ihn aus Versehen kaputt.',
       'P|In der Nacht wird alles lebendig. Der Nussknacker und die Zinnsoldaten kämpfen gegen den Mäusekönig. Clara wirft ihren Pantoffel, und der Nussknacker gewinnt!',
       'P|Dann verwandelt er sich in einen Prinzen. Zusammen wandern sie durch einen verschneiten Wald.',
       'K|Ein Pantoffel! Das war unfair! Ich bin immer noch beleidigt.']},
 {explore:[
  {x:48,y:70,e:'👧',cap:'Clara',lines:['E|Clara staunt. Überall tanzen Schneeflocken. Im Ballett ist das der Schneeflockenwalzer.']},
  {x:90,y:56,e:'⏱️',cap:'Tempo',lines:['T|Wenn du Musik beschreibst, frag zuerst: Ist sie schnell oder langsam? Das nennt man das Tempo.']},
  {x:112,y:30,e:'📢',cap:'Lautstärke',lines:['T|Dann: Ist sie laut oder leise? Auf Italienisch heißt laut forte, und leise heißt piano.']},
  {x:125,y:78,e:'🌈',cap:'Höhe und Stimmung',lines:['T|Und: Klingt sie hoch oder tief? Fröhlich, traurig, zart oder wild? Das ist die Stimmung.']}]},
 {pairs:'Was bedeuten die Musikwörter?', p:[['forte','laut'],['piano','leise'],['Tempo','wie schnell'],['Stimmung','wie es sich anfühlt']], why:'T|Forte ist laut, piano ist leise, das Tempo sagt, wie schnell.'},
 {choice:'Wie muss Schneeflocken-Musik klingen?', a:['hoch, leicht und wirbelnd','tief, schwer und langsam','laut wie eine Blaskapelle','brummend und dunkel'], why:'T|Flocken sind klein und leicht. Also hoch, leicht und wirbelnd.'},
 {game:'catch', intro:'P|Der Mäusekönig wirft die Noten in den Schnee! Schieb deinen Korb hin und her und fange die Noten. Aber keine Käsebrocken!'}],
 sheet:['Clara bekommt am Weihnachtsabend von ihrem Paten Drosselmeier einen Nussknacker.','Ihr Bruder Fritz macht ihn kaputt. Nachts: Kampf gegen den Mäusekönig. Clara wirft ihren Pantoffel.','Der Nussknacker wird ein Prinz, beide reisen durch den Schneewald.','Musik beschreiben: Tempo (schnell/langsam), Lautstärke (forte = laut, piano = leise), Höhe, Stimmung.']},

{t:'Der Weg ins Süßigkeitenreich', img:4, steps:[
 {say:['E|Der Wald lichtet sich. Vor euch steht ein Schloss aus Zuckerguss.',
       'P|Das ist das Reich der Süßigkeiten! Hier regiert die Zuckerfee.']},
 {explore:[
  {x:17,y:30,e:'',cap:'Lutscher',lines:['E|Die Lutscher sind so groß wie Bäume.']},
  {x:92,y:64,e:'🧚',cap:'Zuckerfee',lines:['E|Die Zuckerfee begrüßt Clara und den Prinzen. Sie will ein Fest feiern, weil Clara so mutig war.']},
  {x:112,y:84,e:'📔',cap:'Festbuch',lines:['E|Im Festbuch steht: Erst tanzen Gäste aus vielen Ländern. Dann kommen die Blumen mit ihrem Walzer. Am Schluss tanzt die Zuckerfee mit ihrem Prinzen.']}]},
 {say:['K|Das Tor öffne ich nur, wenn du die Geschichte richtig erzählst!']},
 {order:'Erzähle die Geschichte in der richtigen Reihenfolge.', items:['Clara bekommt den Nussknacker','Fritz macht ihn kaputt','Kampf gegen den Mäusekönig','Reise durch den Schneewald','Fest im Süßigkeitenreich'], why:'P|Geschenk, kaputt, Kampf, Schnee, Fest.'},
 {pairs:'Wer ist wer?', p:[['Clara','das Mädchen mit dem Nussknacker'],['Drosselmeier','der Pate'],['Fritz','Claras Bruder'],['Zuckerfee','Herrscherin der Süßigkeiten']], why:'P|Clara ist das Mädchen, Drosselmeier der Pate, Fritz der Bruder, und die Zuckerfee regiert hier.'},
 {choice:'Womit hat Clara dem Nussknacker im Kampf geholfen?', a:['mit ihrem Pantoffel','mit einem Besen','mit einer Trompete','mit einem Stück Käse'], why:'K|Mit ihrem Pantoffel. Erinnere mich nicht daran!'}],
 sheet:['Im Reich der Süßigkeiten begrüßt die Zuckerfee Clara und den Prinzen.','Ablauf: Weihnachtsabend → Kampf → Schneewald → Fest der Süßigkeiten.','Figuren: Clara, Fritz, Drosselmeier, Nussknacker/Prinz, Mäusekönig, Zuckerfee.']},

{t:'Die Tänze', img:5, steps:[
 {say:['E|Vorhang auf für das Fest! Jetzt hörst du die echte Musik von Tschaikowski. Die Aufnahme ist sehr alt, darum knistert sie ein bisschen.',
       'T|Tippe jeden Tanz an und höre genau hin. Merke dir: Wie klingt er? Der Mäusekönig wird dich prüfen.']},
 {explore:[
  {x:30,y:72,e:'🥁',cap:'Marsch',snd:'nk/marsch',lines:['T|Der Marsch. Gleichmäßig wie Schritte. Du kannst dazu zählen: eins, zwei, eins, zwei.']},
  {x:54,y:72,e:'🕺',cap:'Russisch',snd:'nk/trepak',lines:['T|Der russische Tanz heißt Trepak. Er ist sehr schnell und kräftig, und am Ende wird er noch schneller.']},
  {x:78,y:72,e:'☕',cap:'Kaffee',snd:'nk/arabisch',lines:['T|Der arabische Tanz steht für den Kaffee. Langsam, leise und träumerisch, fast wie ein Schlaflied.']},
  {x:100,y:72,e:'🍵',cap:'Tee',snd:'nk/chinesisch',lines:['T|Der chinesische Tanz steht für den Tee. Oben hüpfen die Flöten, unten tupfen die Fagotte.']},
  {x:122,y:72,e:'🧚',cap:'Zuckerfee',snd:'nk/zuckerfee',lines:['T|Der Tanz der Zuckerfee. Die Streicher zupfen leise, und darüber klingt die Celesta.']},
  {x:134,y:44,e:'🌸',cap:'Blumen',snd:'nk/walzer',lines:['T|Der Blumenwalzer. Ein Walzer hat einen Dreiertakt: eins, zwei, drei, eins, zwei, drei.']}]},
 {say:['T|Es gibt noch den Tanz der Rohrflöten, mit drei Flöten. Und im ganzen Ballett auch einen spanischen Tanz, der für die Schokolade steht.',
       'T|Wenn man die schönsten Stücke ohne Tanz im Konzert spielt, heißt das Nussknacker-Suite.']},
 {hear:'Welcher Tanz ist das?', clip:'nk/trepak', a:['Trepak (Russischer Tanz)','Arabischer Tanz','Blumenwalzer'], why:'T|Sehr schnell und wild: das ist der Trepak.'},
 {hear:'Und dieser?', clip:'nk/zuckerfee', a:['Tanz der Zuckerfee','Marsch','Chinesischer Tanz'], why:'T|Die Glöckchen der Celesta verraten die Zuckerfee.'},
 {hear:'Welches Stück hörst du?', clip:'nk/arabisch', a:['Arabischer Tanz','Trepak','Marsch'], why:'T|Langsam und leise: der arabische Tanz.'},
 {hear:'Welches ist das?', clip:'nk/marsch', a:['Marsch','Blumenwalzer','Arabischer Tanz'], why:'T|Gleichmäßige Schritte: der Marsch.'},
 {hear:'Und das?', clip:'nk/walzer', a:['Blumenwalzer','Trepak','Tanz der Zuckerfee'], why:'T|Eins, zwei, drei: der Blumenwalzer.'},
 {hear:'Noch einer!', clip:'nk/chinesisch', a:['Chinesischer Tanz','Marsch','Arabischer Tanz'], why:'T|Hohe Flöten: der chinesische Tanz.'},
 {pairs:'Welches Getränk oder Land gehört dazu?', p:[['Trepak','Russland'],['Arabischer Tanz','Kaffee'],['Chinesischer Tanz','Tee'],['Spanischer Tanz','Schokolade']], why:'T|Russland, Kaffee, Tee und Schokolade.'},
 {game:'conduct', intro:'T|Jetzt dirigierst du den Marsch! Tippe genau dann, wenn der Ring die Mitte trifft.'}],
 sheet:['Suite: Ouvertüre, Marsch, Tanz der Zuckerfee, Trepak, Arabischer Tanz, Chinesischer Tanz, Tanz der Rohrflöten, Blumenwalzer.','Trepak = Russland, sehr schnell. Arabisch = Kaffee, langsam. Chinesisch = Tee, Flöten. Spanisch = Schokolade.','Zuckerfee: Celesta. Marsch: gleichmäßig. Walzer: Dreiertakt.']},

{t:'Das Geheimnis der Celesta', img:6, steps:[
 {say:['T|Pssst. Ich habe ein Geheimnis. Ein ganz neues Instrument! Aber der Mäusekönig hat die Kiste verschlossen.',
       'T|Schau dich um. Und hör gut zu.']},
 {explore:[
  {x:34,y:56,e:'',img:'img/harfe.svg',cap:'Harfe',snd:'instr/harfe',lines:['T|Die Harfe. Sie hat viele Saiten, und man zupft sie mit den Fingern. Am Anfang des Blumenwalzers darf sie ganz allein glänzen.']},
  {x:60,y:66,e:'✉️',cap:'Brief',lines:['T|Ein Brief von mir. 1891 war ich in Paris. Dort habe ich die Celesta zum ersten Mal gehört. Erfunden hat sie fünf Jahre vorher Auguste Mustel, im Jahr 1886.']},
  {x:20,y:86,e:'🐭',cap:'Pip',lines:['P|Er wollte nicht, dass ein anderer Komponist sie vor ihm benutzt. Darum sollte niemand davon wissen.']}]},
 {choice:'Zahlenschloss aus Buchstaben: In welcher Stadt hörte Tschaikowski die Celesta?', a:['Paris','Moskau','Wien','London'], why:'P|Das stand im Brief: in Paris.'},
 {say:['E|Klick! In der Kiste steht die Celesta. Sie sieht aus wie ein kleines Klavier. Drückt man eine Taste, schlägt ein Hämmerchen auf eine Metallplatte.']},
 {hear:'Harfe oder Celesta?', clip:'syn:celesta', a:['Celesta','Harfe'], why:'T|Helle Glöckchen: die Celesta.'},
 {hear:'Und jetzt?', clip:'instr/harfe', a:['Harfe','Celesta'], why:'T|Gezupfte Saiten: die Harfe.'},
 {pairs:'Wie entsteht der Ton?', p:[['Harfe','Saiten zupfen'],['Celesta','Tasten drücken'],['Geige','mit dem Bogen streichen'],['Flöte','hineinblasen']], why:'T|Harfe zupfen, Celesta Tasten, Geige streichen, Flöte blasen.'}],
 sheet:['Harfe: Saiten werden gezupft.','Celesta: Tasteninstrument, klingt wie Glöckchen, 1886 von Auguste Mustel erfunden.','Tschaikowski hörte sie 1891 in Paris und setzte sie im Tanz der Zuckerfee ein.']},

{t:'Das Orchester', img:7, steps:[
 {say:['E|Im Orchestergraben vor der Bühne sitzen die Musikerinnen und Musiker. Vorne steht der Dirigent. Er zeigt mit dem Taktstock Tempo und Einsätze und leitet das Orchester.',
       'T|Jetzt kommt das Wichtigste, lieber Gehilfe. Wer ein Orchester verstehen will, muss seine Instrumente am Namen und am Klang erkennen. Es gibt Familien.']},
 {say:['T|Die Streicher haben Saiten und werden mit einem Bogen gestrichen. Sie sitzen ganz vorne.']},
 {meet:[0,1,2,3,4]},
 {say:['T|Hinter den Streichern sitzen die Holzbläser. Man bläst hinein. Auch die Querflöte aus Metall gehört dazu, denn früher war sie aus Holz.']},
 {meet:[5,6,7,8,9]},
 {say:['T|Noch weiter hinten: die Blechbläser. Sie sind aus Metall, und die Lippen der Spieler schwingen im Mundstück.']},
 {meet:[10,11,12,13]},
 {say:['T|Ganz hinten steht das Schlagwerk. Hier wird geschlagen, geschüttelt und gerieben. Dazu kommt bei uns die Celesta, ein Tasteninstrument.']},
 {meet:[14,15,16,17,18,19,20,21]},
 {game:'sort', fams:[0,1,2], intro:'P|Der Mäusekönig hat alle Instrumente durcheinandergeworfen! Bring jedes zu seiner Familie zurück.'},
 {game:'sort', fams:[1,2,3], intro:'P|Und noch eine Runde!'},
 {game:'klang', n:8, fams:[0,1], intro:'T|Jetzt nur mit den Ohren. Welches Instrument spielt? Zuerst Saiten und Holz.'},
 {game:'klang', n:8, fams:[2,3,4], intro:'T|Und nun Blech, Schlagwerk und Tasten.'},
 {game:'orchestra', intro:'T|Stelle das Orchester auf! Wer sitzt wo? Tippe die Gruppen von vorne nach hinten an.'},
 {game:'memory', intro:'P|Zum Schluss ein Klang-Memory: Finde zu jedem Klang den richtigen Namen.'}],
 sheet:['Der Dirigent leitet das Orchester.','Saiten (vorne): Violine, Bratsche, Cello, Kontrabass, Harfe.','Holzbläser: Querflöte, Piccolo, Oboe, Klarinette, Fagott.','Blechbläser: Trompete, Horn, Posaune, Tuba.','Schlagwerk (hinten): Pauke, kleine und große Trommel, Becken, Triangel, Tamburin, Glockenspiel.','Tasten: Celesta, Klavier.']},

{t:'Die große Uraufführung', img:8, steps:[
 {say:['E|18. Dezember 1892. Der Saal im Mariinski-Theater ist voll. Am selben Abend wird auch Tschaikowskis Oper Jolanta gespielt.',
       'P|Sogar Kinder aus der Theaterschule tanzen mit! Aber wo ist der Mäusekönig?',
       'K|Hier! Du hast alle sieben Blätter? Dann beweise, dass du alles weißt. Sonst gibt es keine Vorstellung!']},
 {game:'duel'},
 {say:['K|Nein! Du weißt ja wirklich alles! Na gut. Darf ich wenigstens zuschauen?',
       'T|Bravo, mein Gehilfe! Beim ersten Mal war nicht jeder begeistert. Erst später wurde der Nussknacker auf der ganzen Welt zum Weihnachtsklassiker.',
       'E|Und jetzt darfst du noch dein eigenes Bühnenbild bauen.']},
 {game:'art'}],
 sheet:['Uraufführung: 18. Dezember 1892, Mariinski-Theater, Sankt Petersburg (zusammen mit der Oper „Jolanta“).','Kinder der Theaterschule tanzten mit.','Erst später wurde das Ballett zum Weihnachtsklassiker.']}
];

/* Prüfungswissen: Duell und Test-Training. Erste Antwort richtig. */
const QUIZ = [
 ['Wer hat die Musik zum Nussknacker komponiert?',['Peter Tschaikowski','Wolfgang Amadeus Mozart','Ludwig van Beethoven','Johann Strauss']],
 ['Aus welchem Land kommt Tschaikowski?',['Russland','Österreich','Frankreich','Italien']],
 ['Wann wurde Tschaikowski geboren?',['1840','1756','1900','1492']],
 ['Was bekam Tschaikowski als Kind von seinem Vater?',['ein mechanisches Klavier','eine Geige','eine Trommel','eine Harfe']],
 ['Was ist der Nussknacker?',['ein Ballett','eine Oper','ein Kinderlied','ein Film']],
 ['Wer schrieb das Märchen vom Nussknacker und Mausekönig?',['E. T. A. Hoffmann','die Brüder Grimm','Michael Ende','Astrid Lindgren']],
 ['In welcher Stadt war die Uraufführung?',['Sankt Petersburg','Moskau','Paris','Berlin']],
 ['Wie heißt das Mädchen in der Geschichte?',['Clara','Heidi','Gretel','Pippi']],
 ['Wer schenkt ihr den Nussknacker?',['der Pate Drosselmeier','die Zuckerfee','der Mäusekönig','der Weihnachtsmann']],
 ['Gegen wen kämpft der Nussknacker?',['den Mäusekönig','einen Drachen','die Schneekönigin','einen Wolf']],
 ['Wohin reisen Clara und der Prinz?',['ins Reich der Süßigkeiten','auf den Mond','in eine Höhle','ans Meer']],
 ['Welcher Tanz kommt aus Russland?',['Trepak','Walzer','Tango','Menuett']],
 ['Zu welchem Tanz gehört der Kaffee?',['zum Arabischen Tanz','zum Trepak','zum Marsch','zum Chinesischen Tanz']],
 ['Welches Instrument hört man beim Tanz der Zuckerfee?',['Celesta','Tuba','Kontrabass','Posaune']],
 ['Welchen Takt hat ein Walzer?',['Dreiertakt','Zweiertakt','Vierertakt','keinen Takt']],
 ['Was bedeutet forte?',['laut','leise','schnell','langsam']],
 ['Was bedeutet piano in den Noten?',['leise','laut','hoch','tief']],
 ['Was bedeutet Tempo?',['wie schnell die Musik ist','wie laut sie ist','wie hoch sie ist','wer sie spielt']],
 ['Wer leitet ein Orchester?',['der Dirigent','der Choreograf','der Komponist','der Trommler']],
 ['Zu welcher Familie gehört die Querflöte?',['Holzbläser','Blechbläser','Saiteninstrumente','Schlagwerk']],
 ['Welches ist ein Blechblasinstrument?',['Posaune','Oboe','Fagott','Cello']],
 ['Welches ist das größte Streichinstrument?',['Kontrabass','Violine','Bratsche','Cello']],
 ['Wie spielt man die Harfe?',['Man zupft die Saiten.','Man bläst hinein.','Man schlägt auf ein Fell.','Man drückt Tasten.']],
 ['Wo sitzen die Streicher im Orchester?',['vorne beim Dirigenten','ganz hinten','über der Bühne','im Publikum']]
];

/* Aufnahmen: Instrument, Titel, Lizenz, Quelle */
const CREDITS=[["Cello", "Bach, Cellosuite Nr. 1", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Bach_-_Cello_Suite_no._1_in_G_major,_BWV_1007_-_I._Pr%C3%A9lude.ogg"], ["Querflöte", "Scott Goff, Bach Partita", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Bach_-_Partita_For_Solo_Flute_-_Modern_Flute_-_4._Bouree.ogg"], ["Oboe", "Albinoni, Oboenkonzert (Musopen)", "CC0", "https://commons.wikimedia.org/wiki/File:Albinoni,_Concerto_for_Oboe_and_Strings_No._2_in_D_minor,_Op._9,_II._Adagio.ogg"], ["Klarinette", "Mozart, Klarinettenkonzert", "CC BY 2.5", "https://commons.wikimedia.org/wiki/File:Mozart_Clarinet_Concert_-_2._Adagio.ogg"], ["Fagott", "Mozart, Fagottkonzert", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Wolfgang_Amadeus_Mozart_-_bassoon_concerto_in_b_flat_major,_k._191_-_i._allegro.ogg"], ["Trompete", "Real Filharmonía de Galicia, Haydn", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Real_Filharmon%C3%ADa_de_Galicia_-_Haydn%27s_Trumpet_Concerto_in_E-flat_major,_Hob.VIIe-1_-_I._Allegro.ogg"], ["Horn", "Siegfrieds Hornruf", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Siegfried%27s_Horn_Call_E_flat_version_01.wav"], ["Pauke", "DrTrumpet, Paukenwirbel", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Paukenwirbel_auf_einer_Wiener_Pauke_mit_acht_verschiedenen_Schlegeln.ogg"], ["Triangel", "Freddythehat, Latin Triangle", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:LatinTriangle.ogg"], ["Tamburin", "Freddythehat, Tambourine", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Tambourine.ogg"], ["Becken", "aradlaw, Cymbal sounds", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Cymbal_sounds.ogg"], ["Celesta", "Läufe aus dem Tanz der Zuckerfee", "gemeinfrei", "https://commons.wikimedia.org/wiki/File:Cascading_arpeggios_on_celesta_from_Sugar_Plum_Fairy.wav"], ["Musik im neuen Abenteuer (Samples)", "VSCO 2 Community Edition, Versilian Studios", "CC0", "https://github.com/sgossner/VSCO-2-CE"], ["Musik im neuen Abenteuer (Bassklarinette)", "Sonatina Symphonic Orchestra, Mattias Westlund (bearbeitet)", "CC Sampling Plus 1.0", "https://creativecommons.org/licenses/sampling+/1.0/"], ["Musik im neuen Abenteuer (Celesta)", "stamperadam, freesound.org", "CC0", "https://freesound.org/people/stamperadam/packs/6166/"], ["Summen", "VocalSet, Wilkins, Seetharaman, Wahl, Pardo 2018 (Einzeltöne ausgeschnitten und bearbeitet)", "CC BY 4.0", "https://zenodo.org/records/1442513"], ["Noten (Abgleich der eigenen Abschrift)", "Nussknacker-Suite, Notensatz von Daniel Rosen bei IMSLP", "CC BY-NC-SA 4.0", "https://imslp.org/wiki/The_Nutcracker_(suite),_Op.71a_(Tchaikovsky,_Pyotr)"], ["Notenschrift im Notenbild (Bravura, Umrisse eingebettet)", "Steinberg Media Technologies GmbH, Bravura 1.482 (SMuFL)", "SIL Open Font License 1.1", "https://github.com/steinbergmedia/bravura"], ["Geräusche (Wind, Gemurmel, Glocke, Schlittenglöckchen, Kutsche)", "erzeugt mit ElevenLabs (Text-zu-Geräusch), 20.12.2026", "KI-erzeugt, kommerzielle Nutzung im Tarif Starter", "https://elevenlabs.io/"], ["Stimmen der Figuren", "erzeugt mit Artlist (Eleven v3) und ElevenLabs (eleven_v4), Dezember 2026", "KI-erzeugt, kommerzielle Nutzung im jeweiligen Tarif", "https://elevenlabs.io/"], ["Vorläufige Stimmen im dritten und vierten Teil", "erzeugt mit Qwen3-TTS auf dem eigenen Rechner, Dezember 2026", "KI-erzeugt, Modell unter Apache-2.0", "https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base"]];
