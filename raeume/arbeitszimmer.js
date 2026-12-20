"use strict";
/* Raum arbeitszimmer („Tschaikowskis Arbeitszimmer“). Gehört zu Akt 1; enthält auch Orte aus Akt 3, 4. */
RAEUME.arbeitszimmer={titel:'Tschaikowskis Arbeitszimmer',bild:'img/szenen/arbeitszimmer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, bei Tschaikowski.','Lass uns zu Tschaikowski ins Arbeitszimmer gehen. Erzähl ihm, was du gefunden hast.'),massstab:1.45,
  weg:[[15,92],[69,92],[134,92]],
  eingaenge:{tuer:[30,92]}, // Pip steht rechts (links ragte er aus dem Bild), nicht vor „Zurück ins Büro“ (massstab 1.45)
  eintritt:[{wenn:['blatt1_benannt'],nicht:['blatt2_suche'],ort:'tsch'}], // nach Blatt 1 spricht Tschaikowski das Kind an (auch alte Stände beim nächsten Besuch)
  orte:[
   /* rat: Kommt das Kind zum dritten Mal ohne Neues, gibt Tschaikowski von sich aus einen Hinweis (zerstreuter Lehrer, erst allgemein, dann genauer),
      passend zum Stand; die erste passende Reihe zählt. Für spätere Blätter kommen Reihen dazu. */
   {id:'tsch',art:'gespraech',x:68,y:86,cap:'Tschaikowski',figur:'tsch',
    rat:{ab:3,reihen:[ // das jüngste Blatt zuerst: seine Reihen gelten erst nach dem vorigen
     {id:'b8_nennen',wenn:['tsch_blatt8','kennt:zuckerfee'],nicht:['blatt8_benannt'],hinweise:['T|Mein achtes Blatt … klingt es nicht zart und geheimnisvoll, wie kleine Glöckchen?','T|Im Buchladen spielt eine Musikdose genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b8_zeigen',wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],hinweise:['T|Das letzte Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b8_zusammen',hat:['blatt8_a','blatt8_b'],nicht:['blatt8_ganz'],hinweise:['T|Zwei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b8_suchen',wenn:['blatt7_benannt'],nicht:['blatt8_ganz'],hinweise:['T|Das letzte Blatt? Im Ballettsaal übt Warja einen zarten Tanz am Klavier.','T|Und ich wollte dir etwas auf der Probebühne zeigen. Dort steht unser Geheimnis, die Celesta.']},
     {id:'b7_nennen',wenn:['tsch_blatt7','kennt:trepak'],nicht:['blatt7_benannt'],hinweise:['T|Mein siebtes Blatt … ist die Melodie nicht schnell und stampfend, wie ein wilder Tanz?','T|Auf dem Weihnachtsmarkt dreht jemand diese Melodie, und im Ballettsaal spielt sie das Klavier. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b7_zeigen',wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],hinweise:['T|Schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b7_zusammen',hat:['blatt7_a','blatt7_b'],nicht:['blatt7_ganz'],hinweise:['T|Zwei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b7_suchen',wenn:['auftrag4'],nicht:['blatt7_ganz'],hinweise:['T|Das siebte Blatt? Der Dirigent braucht den Trepak für das Orchester.','T|Im Orchestergraben und im Ballettsaal wird gerade dafür geübt.']},
     {id:'b6_nennen',wenn:['tsch_blatt6','kennt:arabisch'],nicht:['blatt6_benannt'],hinweise:['T|Mein sechstes Blatt … ist die Melodie nicht langsam und geheimnisvoll, fast wie ein Schlaflied?','T|Im Kaffeehaus spielt in der Ecke jemand genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b6_zeigen',wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],hinweise:['T|Schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b6_zusammen',hat:['blatt6_a','blatt6_b','blatt6_c'],nicht:['blatt6_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b6_suchen',wenn:['blatt5_benannt'],nicht:['blatt6_ganz'],hinweise:['T|Das sechste Blatt? Im Kaffeehaus, im Hafen und beim Instrumentenbauer liegt bestimmt noch etwas.','T|Meine Kiste aus Paris wartet im Hafen. Frag den Hafenarbeiter danach!']},
     {id:'b5_nennen',wenn:['tsch_blatt5','kennt:chinesisch'],nicht:['blatt5_benannt'],hinweise:['T|Mein fünftes Blatt … klingt es nicht hoch und hüpfend, und unten tupft immer dasselbe Muster?','T|In der Teestube spielt eine Spieluhr genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b5_zeigen',wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b5_zusammen',hat:['blatt5_a','blatt5_b','blatt5_c'],nicht:['blatt5_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b5_suchen',wenn:['auftrag3'],nicht:['blatt5_ganz'],hinweise:['T|Das nächste Blatt? Iwanow sucht Noten für Tänze aus fernen Ländern.','T|Hör dich dort um, wo Tee und Kaffee zu Hause sind, und frag im Ballettsaal nach.']},
     {id:'b4_nennen',wenn:['tsch_blatt4','kennt:rohrfloeten'],nicht:['blatt4_benannt'],hinweise:['T|Mein viertes Blatt … hüpft es nicht wie kleine Flöten?','T|Bei einer Probe im Orchestergraben spielen Flöten genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b4_zeigen',wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b4_zusammen',hat:['blatt4_a','blatt4_b','blatt4_c'],nicht:['blatt4_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'unglueck',wenn:['blatt3_benannt'],nicht:['buehnenbild_steht'],hinweise:['T|Ich habe gehört, in der Werkstatt ist etwas passiert. Der Bühnenbauer ist ganz verzweifelt.','T|Hilf ihm, die Kulissen so aufzustellen, wie die Geschichte weitergeht, und jeder ihre Stimmung zu geben.']},
     {id:'b4_suchen',wenn:['blatt3_benannt'],nicht:['blatt4_ganz'],hinweise:['T|Das nächste Blatt? Vielleicht bei der Probe mit dem Bühnenbild, oder dort, wo es nach Marzipan duftet.','T|Frag den Dirigenten nach der Probe und die Händlerin nach ihren Süßigkeiten.']},
     {id:'b3_nennen',wenn:['tsch_blatt3','kennt:ouverture'],nicht:['blatt3_benannt'],hinweise:['T|Mein drittes Blatt … klingt es nicht wie ein Wirbel aus Schnee?','T|Im Orchestergraben wird genau diese Musik geprobt. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b3_zeigen',wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b3_zusammen',hat:['blatt3_a','blatt3_b','blatt3_c'],nicht:['blatt3_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b3_suchen',wenn:['auftrag2'],nicht:['blatt3_ganz'],hinweise:['T|Der Dirigent wartet auf das nächste Blatt? Dann sprich mit allen, die heute für die Probe arbeiten.','T|Im Orchestergraben, im Süßwarenladen und in der Werkstatt wird für die Probe gearbeitet. Überall dort kannst du helfen.']},
     {id:'b2_nennen',wenn:['tsch_blatt2','kennt:marsch'],nicht:['blatt2_benannt'],hinweise:['T|Mein zweites Blatt auf dem Pult … klingt es nicht nach Schritten?','T|Auf dem Weihnachtsmarkt dreht jemand genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'b2_hoeren',wenn:['tsch_blatt2'],nicht:['blatt2_benannt','kennt:marsch'],hinweise:['T|Eins, zwei, drei, vier … Wo habe ich diese Melodie nur gehört? Irgendwo draußen.','T|Jetzt weiß ich es wieder: Auf dem Weihnachtsmarkt dreht jemand eine Kurbel!']},
     {id:'b2_zeigen',wenn:['blatt2_ganz'],nicht:['tsch_blatt2'],hinweise:['T|Du schaust schon wieder so geheimnisvoll drein. Hast du etwas für mich?','T|Noch ein ganzes Notenblatt? Zeig es mir, dann legen wir es zusammen aufs Pult!']},
     {id:'b2_zusammen',hat:['blatt2_a','blatt2_b','blatt2_c'],nicht:['blatt2_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Notenschlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b2_suchen',wenn:['blatt2_suche'],nicht:['blatt2_ganz'],hinweise:['T|Das nächste Blatt … es gehört zum Anfang der Geschichte. Wer sie kennt, findet es vielleicht.','T|Frag im Buchladen nach der Geschichte, schau in mein Fotoalbum, und lies das Plakat vor dem Theater!']},
     {id:'nennen',wenn:['tsch_blatt1','kennt:walzer'],nicht:['blatt1_benannt'],hinweise:['T|Hm, wo war ich? Ach ja, mein Blatt auf dem Pult. Kam dir die Melodie nicht bekannt vor?','T|Im Büro nebenan klimpert genau diese Melodie. Wie heißt sie? Sag es mir am Pult!']},
     {id:'hoeren',wenn:['tsch_blatt1'],nicht:['blatt1_benannt','kennt:walzer'],hinweise:['T|Hm, mein Blatt auf dem Pult … Wo habe ich diese Melodie nur zuletzt gehört? Ganz in der Nähe, glaube ich.','T|Jetzt fällt es mir ein! Im Büro nebenan klimpert etwas genau so. Hör es dir an!']},
     {id:'zeigen',wenn:['blatt_ganz'],nicht:['tsch_blatt1'],hinweise:['T|Du schaust so geheimnisvoll drein. Hast du nicht etwas für mich?','T|Ein ganzes Notenblatt? Zeig es mir, dann legen wir es zusammen aufs Pult!']},
     {id:'zusammen',hat:['blatt_a','blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Zwei Stücke Papier … Wie ein Rätsel, nicht wahr? Vielleicht passen sie ja zusammen.','T|Leg die Stücke nebeneinander, bis die Notenlinien passen. Der Notenschlüssel steht immer am Anfang.']},
     {id:'stueck_a',hat:['blatt_a'],ohne:['blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Ein halbes Blatt … Wo mag das andere Stück sein? Papier fliegt ja nicht weit.','T|Im Büro nebenan liegt so viel Papier herum. Hast du dort schon überall nachgesehen?']},
     {id:'stueck_b',hat:['blatt_b'],ohne:['blatt_a'],nicht:['blatt_ganz'],hinweise:['T|Ein halbes Blatt … Wo mag das andere Stück sein?','T|Ich war zuletzt auf dem Weihnachtsmarkt. Vielleicht liegt dort noch etwas?']},
     {id:'kein',ohne:['blatt_a','blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Meine Notenblätter, meine Notenblätter … Wo hatte ich sie nur zuletzt?','T|Auf dem Weihnachtsmarkt! Da war ich zuletzt. Such dort einmal ganz genau.']}]},
    start:[{wenn:['blatt8_benannt'],nicht:['generalprobe'],knoten:'ende4'},{wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],knoten:'gefunden8'},{wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],knoten:'gefunden7'},{wenn:['blatt2_benannt'],nicht:['akt1_ende'],knoten:'ende1'},{wenn:['blatt1_benannt'],nicht:['blatt2_suche'],knoten:'blatt2'},{wenn:['blatt4_benannt'],nicht:['akt2_ende'],knoten:'ende2'},{wenn:['blatt6_benannt'],nicht:['akt3_ende'],knoten:'ende3'},{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],knoten:'gefunden3'},{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],knoten:'gefunden4'},{wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],knoten:'gefunden5'},{wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],knoten:'gefunden6'},{wenn:['t_gruss'],knoten:'wieder'},{knoten:'hallo'}], // nach Blatt 1 zuerst der Auslöser für Blatt 2
    knoten:{ // man kennt sich aus der Anfangsszene: keine Vorstellung, sondern Tiefe (Lebenslauf, Auftrag, Melodien); er ist die Anlaufstelle für jeden Fund
     hallo:{lines:['T|Schön, dass du vorbeischaust! Hast du schon etwas gefunden?'],optionen:[
       {text:'Ich habe etwas gefunden!',nicht:['blatt2_benannt'],setzt:['t_gruss'],weiter:'fund'}, // Anlaufstelle: ein ganzes Blatt oder ein Stück (Zwischenknoten fund, höchstens vier Antworten)
       {text:'Wie sind Sie Komponist geworden?',setzt:['t_gruss'],weiter:'leben'}, // der Auftrag folgt auf Lebenslauf und Werke (höchstens vier Antworten)
       {text:'Ich habe unterwegs Melodien gehört.',braucht:['hat_gehoert'],setzt:['t_gruss'],weiter:'melodien'},
       {text:'Ich schaue mich noch um.',setzt:['t_gruss'],ende:true}]},
     wieder:{lines:['T|Ja? Hast du etwas gefunden?'],optionen:[
       {text:'Ich habe etwas gefunden!',nicht:['blatt2_benannt'],weiter:'fund'},
       {text:'Wie sind Sie Komponist geworden?',weiter:'leben'},
       {text:'Ich habe unterwegs Melodien gehört.',braucht:['hat_gehoert'],weiter:'melodien'},
       {text:'Ich schaue mich noch um.',ende:true}]},
     fund:{lines:['T|Zeig her! Was hast du denn?'],optionen:[
       {text:'Ein ganzes Notenblatt!',braucht:['blatt_ganz'],nicht:['tsch_blatt1'],weiter:'gefunden'}, // je Blatt eine Antwort (höchstens vier: Blatt 1, Blatt 2, Stück, nichts)
       {text:'Ein ganzes Notenblatt!',braucht:['blatt2_ganz'],nicht:['tsch_blatt2'],weiter:'gefunden2'},
       {text:'Ein zerrissenes Stück Notenblatt.',weiter:'stueck'},
       {text:'Ach, doch noch nichts.',ende:true}]},
     stueck:{lines:['T|Ein zerrissenes Notenblatt! Wo ein Stück ist, sind die anderen nicht weit.','T|Such alle Stücke und setz sie zusammen. Dann zeig mir das ganze Blatt!'],optionen:[
       {text:'Mach ich!',ende:true}]}, // verrät nicht, wo die Stücke liegen
     blatt2:{lines:['T|Danke dir! Ich fürchte, meine anderen Blätter liegen auch zerrissen irgendwo in der Stadt.','T|Das nächste gehört zum Anfang der Geschichte, zur Weihnachtsfeier. Wer die Geschichte kennt, findet es vielleicht.'],optionen:[
       {text:'Ich suche es!',setzt:['blatt2_suche','t_gruss'],ende:true}]}, // Auslöser für Blatt 2
     ende1:{lines:['T|Zwei Blätter liegen wieder auf meinem Pult! Jetzt kennst du den Nussknacker: ein Ballett in zwei Akten, nach einem alten Märchen, mit meiner Musik.','T|Gleich beginnt im Orchestergraben die Probe. Die übrigen Blätter suchen wir danach. Danke dir!'],wissen:'akt1',
       verweis:['T|Zwei Blätter liegen auf meinem Pult. Gleich beginnt die Probe!'],optionen:[ // Ende von Akt 1
       {text:'Auf zur Probe!',setzt:['akt1_ende'],ende:true}]},
     ende2:{lines:['T|Vier Blätter liegen auf meinem Pult, die Hälfte ist geschafft! Jetzt kannst du Musik beschreiben, und du kennst die ganze Geschichte.','T|Im Ballettsaal proben schon die Tänze aus dem Reich der Süßigkeiten. Und im Hafen wird eine geheimnisvolle Kiste aus Paris erwartet!'],wissen:'akt2',
       verweis:['T|Vier Blätter liegen auf meinem Pult. Im Ballettsaal wird schon geprobt!'],optionen:[ // Ende von Akt 2
       {text:'Auf in den Ballettsaal!',setzt:['akt2_ende'],akt_ende:2,ende:true}]},
     /* K31e: Ende von Akt 3 (wie ende2): Die Celesta ist heil und bleibt Tschaikowskis Geheimnis; die Antwort meldet akt_ende 3 (die Ansicht prüft die Freigabe vorher) */
     ende3:{lines:['T|Sechs Blätter liegen auf meinem Pult! Und die Celesta ist heil angekommen, niemand hat sie vor mir benutzt.','T|Sie steht jetzt auf der Probebühne und bleibt bis zur Aufführung unser Geheimnis.'],optionen:[
       {text:'Wie klingt sie denn?',weiter:'ende3b'}]},
     ende3b:{lines:['T|Hör einmal! So geht der Tanz der Fee im Reich der Süßigkeiten, hier auf dem Klavier. Auf der Celesta klingt er wie aus Glas.','T|Als Nächstes probt das Orchester im Orchestergraben. Komm mit!'],vorspiel:{instrument:'klavier',melodie:'zuckerfee'},wissen:'akt3',
       verweis:['T|Sechs Blätter liegen auf meinem Pult. Als Nächstes probt das Orchester!'],optionen:[
       {text:'Auf zum Orchestergraben!',setzt:['akt3_ende'],akt_ende:3,ende:true}]},
     /* Akt 4: Blatt 7 und 8, dann die Generalprobe */
     gefunden8:{lines:['T|Das letzte Blatt! Jetzt sind es alle acht.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt8'],ende:true}]},
     gefunden7:{lines:['T|Das siebte Blatt! Jetzt fehlt nur noch eins.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt7'],ende:true}]},
     ende4:{lines:['T|Acht Blätter liegen auf meinem Pult! Du hast die ganze Stadt abgelaufen und das ganze Orchester kennengelernt.','T|Jetzt kann die Generalprobe beginnen. Komm mit auf die Probebühne, dort steht die Celesta!'],optionen:[
       {text:'Auf zur Generalprobe!',setzt:['generalprobe'],ende:true}]},
     gefunden6:{lines:['T|Das sechste Blatt! Jetzt fehlen nur noch zwei.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt6'],ende:true}]},
     gefunden5:{lines:['T|Das fünfte Blatt! Ein Tanz aus dem Reich der Süßigkeiten. Jetzt fehlen nur noch drei.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt5'],ende:true}]},
     gefunden4:{lines:['T|Das vierte Blatt! Jetzt fehlen nur noch vier.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt4'],ende:true}]},
     gefunden3:{lines:['T|Das dritte Blatt! Da wird sich der Dirigent aber freuen.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[ // Akt 2: Tschaikowski erkennt ein ganzes Blatt sofort (start), statt eines Zwischenknotens
       {text:'Gern!',setzt:['tsch_blatt3'],ende:true}]},
     gefunden2:{lines:['T|Wunderbar, das zweite Blatt! Wieder ein Stück aus meinem Ballett.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt2'],ende:true}]},
     gefunden:{lines:['T|Tatsächlich, ein Stück aus meinem Ballett!','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[ // auch das Notenpult führt hierher (leitet)
       {text:'Gern!',setzt:['tsch_blatt1'],ende:true}]}, // schaltet genau ein Rätsel frei: das Notenpult (je Blatt eine Flagge)
     maerchen:{lines:['T|Ah, du warst im Buchladen! Ja, Hoffmanns Märchen ist der Anfang von allem.','T|Im Ballett tanzt ihr die Geschichte, und das Orchester erzählt sie mit Musik.'],optionen:[
       {text:'Danke!',ende:true}]},
     leben:{lines:['T|Ich wurde 1840 in Wotkinsk geboren, einer kleinen Stadt weit weg von hier.','T|Als Kind hörte ich ein Orchestrion, eine große mechanische Orgel. Später lernte ich bei Anton Rubinstein.'],wissen:'lebenslauf',
       verweis:['T|Ich komme aus Wotkinsk und habe bei Anton Rubinstein gelernt.'],optionen:[
       {text:'Und was haben Sie komponiert?',weiter:'werke'},
       {text:'Wie kam der Nussknacker zu Ihnen?',weiter:'auftrag'},
       {text:'Danke, das merke ich mir.',ende:true}]},
     werke:{lines:['T|Ich schrieb Schwanensee und Dornröschen. Jetzt wird der Nussknacker einstudiert.'],optionen:[
       {text:'Wie kam der Nussknacker zu Ihnen?',weiter:'auftrag'},
       {text:'Danke!',ende:true}]},
     auftrag:{lines:['T|Der Leiter der Theater in Sankt Petersburg bat mich um ein neues Ballett. Es erzählt vom Nussknacker.','T|1891 begann ich mit der Musik. Bald wird im Mariinski-Theater dazu getanzt.'],wissen:'auftrag',
       verweis:['T|Der Leiter der Theater wollte ein neues Ballett, und ich begann 1891 mit der Musik.'],optionen:[
       {text:'Das Märchen kenne ich aus dem Buchladen!',braucht:['gelernt:hoffmann'],weiter:'maerchen'}, // Variante, wer schon im Buchladen war
       {text:'Erzählen Sie mir die ganze Geschichte?',braucht:['blatt2_suche'],weiter:'keine_zeit'}, // B12: er hat keine Zeit und schickt zum Buchhändler
       {text:'Danke, das merke ich mir.',ende:true}]},
     keine_zeit:{lines:['T|Ach, das würde ich gern! Aber gleich beginnt die Probe, und auf meinem Pult wartet so viel Arbeit.','T|Frag den Buchhändler. Er hat Zeit, und er kennt das Märchen ganz genau.'],optionen:[
       {text:'Das mache ich!',ende:true}]},
     melodien:{lines:['T|Melodien? Die liebe ich! Welche ist dir im Kopf geblieben?'],optionen:[
       {text:'Den Marsch von der Drehorgel.',braucht:['kennt:marsch'],weiter:'marsch'}, // die Namen kennt das Kind von den Hören-Orten
       {text:'Den Blumenwalzer aus der Spieluhr.',braucht:['kennt:walzer'],weiter:'walzer'},
       {text:'Den Tanz der Zuckerfee aus der Musikdose.',braucht:['kennt:zuckerfee'],weiter:'zuckerfee'},
       {text:'Ich überlege noch.',ende:true}]},
     marsch:{lines:['T|Der Marsch! So beginnt im Ballett die Weihnachtsfeier der Kinder. Hör den gleichmäßigen Schritt.'],optionen:[
       {text:'Und den Blumenwalzer aus der Spieluhr?',braucht:['kennt:walzer'],weiter:'walzer'},
       {text:'Und den Tanz der Zuckerfee aus der Musikdose?',braucht:['kennt:zuckerfee'],weiter:'zuckerfee'},
       {text:'Danke!',ende:true}]},
     walzer:{lines:['T|Der Blumenwalzer! Im Ballett tanzen dazu die Blumen.'],optionen:[ // der Lernkern (eins, zwei, drei) kommt erst am Pult
       {text:'Und den Marsch von der Drehorgel?',braucht:['kennt:marsch'],weiter:'marsch'},
       {text:'Und den Tanz der Zuckerfee aus der Musikdose?',braucht:['kennt:zuckerfee'],weiter:'zuckerfee'},
       {text:'Danke!',ende:true}]},
     zuckerfee:{lines:['T|Der Tanz der Zuckerfee! Es klingt, als würden kleine Glöckchen tanzen.'],optionen:[
       {text:'Und den Marsch von der Drehorgel?',braucht:['kennt:marsch'],weiter:'marsch'},
       {text:'Und den Blumenwalzer aus der Spieluhr?',braucht:['kennt:walzer'],weiter:'walzer'},
       {text:'Danke!',ende:true}]}}},
   /* Das Klavier ist keine Sperre: vorher verweist Tschaikowski aufs Pult, nach der Lösung spielt er den Walzer noch einmal (spielt, immer) */
   /* Klavier: erst die Reaktion (Verweis aufs Pult oder noch einmal vorspielen), dann bietet die Ansicht Selbst spielen an (spielbar, WELT.spielen);
      Tschaikowskis Satz danach nennt nie das Blatt, auch nicht, solange die Frage am Pult offen ist. */
   {id:'klavier',art:'ansehen',x:136,y:66,cap:'Klavier',spielbar:'klavier',spielsaetze:{
     marsch:['T|Bravo! Eins, zwei, drei, vier: Bei dir marschiert die Musik richtig los.'],
     walzer:['T|Wunderbar! Eins, zwei, drei, eins, zwei, drei: Da möchte man sich gleich im Kreis drehen.'],
     zuckerfee:['T|Wie zart das klingt! Ganz leise und geheimnisvoll, wie ein Glitzern in der Nacht.'],
     ouverture:['T|Schnell und leicht, ganz ohne tiefe Töne. So wirbelt der Schnee!'],
     rohrfloeten:['T|Wie das hüpft! Hell und leicht, wie drei kleine Flöten.'],
     trepak:['T|Das ist der Trepak! Schnell und wild, so tanzen die Russen.'],
     chinesisch:['T|Hoch und hüpfend, und unten tupfen die Fagotte immer dasselbe Muster. Der Tee tanzt!'],
     arabisch:['T|Langsam und geheimnisvoll, fast wie ein Schlaflied. So duftet der Kaffee.']},reaktionen:[
     {id:'rohr',wenn:['blatt4_benannt','kennt:rohrfloeten'],immer:true,spielt:'rohrfloeten',lines:['T|Noch einmal den Tanz der Rohrflöten? Gern!']},
     {id:'ouv',wenn:['blatt3_benannt','kennt:ouverture'],immer:true,spielt:'ouverture',lines:['T|Noch einmal die Ouvertüre? Gern!']},
     {id:'marsch',wenn:['blatt2_benannt','kennt:marsch'],immer:true,spielt:'marsch',lines:['T|Noch einmal den Marsch? Gern!']},
     {id:'nochmal',wenn:['blatt1_benannt','kennt:walzer'],immer:true,spielt:'walzer',lines:['T|Noch einmal den Blumenwalzer? Gern!']},
     {id:'pult',nicht:['blatt1_benannt'],immer:true,lines:['T|Am Klavier spiele ich dir gern vor. Leg dein Notenblatt auf das Pult daneben!']}]},
   /* Notenpult (Rätsel benennen): mit dem ganzen Blatt und vor dem Besuch bei Tschaikowski führt es in sein Gespräch (leitet), danach summen, vorspielen, benennen.
      Nötig ist nur der Name des Blumenwalzers (Spieluhr im Büro); summen und vorspielen gehen ohne einen einzigen Hören-Ort. Je Blatt dasselbe Muster. */
   {id:'notenpult',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{nicht:['blatt1_benannt']},braucht:['tsch_blatt1'],mit:'notenblatt',nimmt:true,blatt:'b1',flagge:'blatt1_benannt', // ein offenes Blatt zur Zeit (danach steht hier notenpult2); nimmt: das Blatt bleibt beim Ablegen auf dem Pult
    leitet:{wenn:['blatt_ganz'],nicht:['tsch_blatt1'],ort:'tsch',knoten:'gefunden'},
    sperrgrund:'E|Auf das Notenpult gehört ein ganzes Notenblatt. Noch hast du keins.',
    raetsel:{benennen:'walzer',nachhoeren:true,wissen:'blatt1',
     summen:['T|Summ doch erst einmal, was auf dem Blatt steht.'],
     vorspielen:['T|Jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Hast du diese Melodie in der Stadt schon gehört? Weißt du, wie das Stück heißt?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich um. Irgendwo in der Stadt spielt jemand genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch. Zähl mit: eins, zwei, drei, vier. Und jetzt hör noch einmal mein Blatt!'],
      zuckerfee:['T|So klingt der Tanz der Zuckerfee, wie kleine Glöckchen. Hörst du den Unterschied zu meinem Blatt?']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Blumenwalzer! Hör nur: eins, zwei, drei, eins, zwei, drei. So zählt man den Walzer.','T|Das Blatt bleibt hier auf dem Pult. Das erste von acht! Komm, ich muss dir noch etwas sagen.'],
    hinweise:['P|In der Stadt spielt überall Musik. Hast du gut hingehört?','P|Jede Melodie hat einen Namen. Manchmal steht er sogar dabei.','P|Im Büro nebenan klimpert etwas. Hör doch mal hin!']},
   /* Notenpult für Blatt 2: dieselbe Stelle, sichtbar nach Blatt 1 (Blatt 1 liegt weiter darauf, WELT.notenblaetter). Lösung: der Marsch (Name vom Drehorgelspieler). */
   {id:'notenpult2',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt'],nicht:['blatt2_benannt']},braucht:['tsch_blatt2'],mit:'notenblatt2',nimmt:true,blatt:'b2',flagge:'blatt2_benannt',
    leitet:{wenn:['blatt2_ganz'],nicht:['tsch_blatt2'],ort:'tsch',knoten:'gefunden2'},
    sperrgrund:'E|Auf dem Pult liegt das erste Blatt. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'marsch',nachhoeren:true,wissen:'blatt2',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Kennst du diese Melodie aus der Stadt? Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich in der Stadt um. Irgendwo spielt jemand genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht anders, hör noch einmal!'],
      zuckerfee:['T|So klingt der Tanz der Zuckerfee, wie kleine Glöckchen. Hörst du den Unterschied zu meinem Blatt?']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Marsch! Hör nur: eins, zwei, drei, vier, wie Schritte.','T|Auf der Weihnachtsfeier im Ballett marschieren die Kinder dazu. Das zweite Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir unterwegs eine Melodie vorgespielt und ihren Namen gesagt?','P|Auf dem Weihnachtsmarkt dreht sich eine Kurbel. Hör noch einmal hin!']},
   /* Notenpult für Blatt 3: dieselbe Stelle, sichtbar nach Blatt 2 (die Blätter darauf meldet WELT.notenblaetter). Lösung: die Ouvertüre (Name vom Dirigenten). */
   {id:'notenpult3',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt'],nicht:['blatt3_benannt']},braucht:['tsch_blatt3'],mit:'notenblatt3',nimmt:true,blatt:'b3',flagge:'blatt3_benannt',
    leitet:{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],ort:'tsch',knoten:'gefunden3'},
    sperrgrund:'E|Auf dem Pult liegen schon zwei Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'ouverture',nachhoeren:true,wissen:'blatt3',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Musik wird im Theater geprobt. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich um, wo geprobt wird. Dort spielt man genau diese Musik.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch: eins, zwei, drei, vier, wie Schritte. Mein Blatt wirbelt viel leichter, hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt hüpft im Zweiertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, die Ouvertüre! Sie ist das Stück ganz am Anfang, bevor der Vorhang aufgeht.','T|Hörst du, wie hell sie klingt? Die tiefen Streicher haben Pause. Das dritte Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Musik hat einen Namen.','P|Wer hat dir den Namen dieser Musik gesagt? Jemand, der probt.','P|Denk an die Probe im Orchestergraben. Wie hat der Dirigent das Stück genannt?']},
   /* Notenpult für Blatt 4: dieselbe Stelle, sichtbar nach Blatt 3. Lösung: der Tanz der Rohrflöten (Name vom Dirigenten bei der Flötenprobe). */
   {id:'notenpult4',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt'],nicht:['auftrag3']},braucht:['tsch_blatt4'],mit:'notenblatt4',nimmt:true,blatt:'b4',flagge:'blatt4_benannt',
    leitet:{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],ort:'tsch',knoten:'gefunden4'},
    sperrgrund:'E|Auf dem Pult liegen schon drei Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'rohrfloeten',nachhoeren:true,wissen:'blatt4',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie hüpft ganz schön. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich bei der Probe um. Dort spielt man genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{ouverture:['T|So klingt die Ouvertüre: Sie wirbelt wie Schnee. Mein Blatt hüpft eher wie ein kleiner Vogel. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht im Zweiertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Tanz der Rohrflöten! Drei Flöten spielen die Melodie, hell und hüpfend.','T|Wenn du eine Flöte hast, nimm sie aus der Tasche und spiel es nach! Das vierte Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der probt.','P|Denk an die Flöten im Orchestergraben. Wie hat der Dirigent das Stück genannt?']},
   {id:'notenpult5',akt:3,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','auftrag3'],nicht:['blatt5_benannt']},braucht:['tsch_blatt5'],mit:'notenblatt5',nimmt:true,blatt:'b5',flagge:'blatt5_benannt',
    leitet:{wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],ort:'tsch',knoten:'gefunden5'},
    sperrgrund:'E|Auf dem Pult liegen schon vier Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'chinesisch',nachhoeren:true,wissen:'blatt5',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist hoch und hüpft ganz leicht. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich in der Stadt um, wo Tee und Kaffee herkommen.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{rohrfloeten:['T|So klingen die Rohrflöten: Sie hüpfen auch, aber ohne das tupfende Muster darunter. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht im Vierertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Chinesische Tanz! Die Flöten spielen hoch und hüpfend, darunter tupfen die Fagotte immer dasselbe Muster.','T|Im Ballett steht er für den Tee. Das fünfte Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Tee ausschenkt.','P|Denk an die Spieluhr in der Teestube. Wie hat die Teedame das Stück genannt?']},
   /* Stück B von Blatt 2: Tschaikowskis Fotoalbum auf dem Klavier, Bilder seines Lebens ordnen (braucht sein Gespräch über den Lebenslauf) */
   {id:'notenpult6',akt:3,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','auftrag3','blatt5_benannt'],nicht:['blatt6_benannt']},braucht:['tsch_blatt6'],mit:'notenblatt6',nimmt:true,blatt:'b6',flagge:'blatt6_benannt',
    leitet:{wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],ort:'tsch',knoten:'gefunden6'},
    sperrgrund:'E|Auf dem Pult liegen schon fünf Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'arabisch',nachhoeren:true,wissen:'blatt6',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist langsam und geheimnisvoll, fast wie ein Schlaflied. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal dort um, wo der Kaffee herkommt.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{chinesisch:['T|So klingt der Chinesische Tanz: hoch und hüpfend. Mein Blatt ist langsamer und dunkler. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei, schwingend und weit. Mein Blatt klingt leiser und geheimnisvoller. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Arabische Tanz! Die Streicher spielen gedämpft, und darüber seufzen die Holzbläser.','T|Im Ballett steht er für den Kaffee. Das sechste Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Kaffee ausschenkt.','P|Denk an den Musiker im Kaffeehaus. Wie hat der Wirt das Stück genannt?']},
   /* Akt 4: Pult 7 (Trepak, Name vom Drehorgelspieler und vom Pianisten) und Pult 8 (Tanz der Zuckerfee, Name von der Musikdose im Buchladen) */
   {id:'notenpult7',akt:4,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','blatt5_benannt','blatt6_benannt','auftrag3','akt3_ende'],nicht:['blatt7_benannt']},braucht:['tsch_blatt7'],mit:'notenblatt7',nimmt:true,blatt:'b7',flagge:'blatt7_benannt',
    leitet:{wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],ort:'tsch',knoten:'gefunden7'},
    sperrgrund:'E|Auf dem Pult liegen schon sechs Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'trepak',nachhoeren:true,wissen:'blatt7',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist schnell und stampfend. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal um, wo man eine Kurbel dreht und wo geübt wird.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch: eins, zwei, drei, vier, wie Schritte. Mein Blatt ist viel wilder und schneller. Hör noch einmal!'],
      chinesisch:['T|So klingt der Chinesische Tanz: hoch und hüpfend. Mein Blatt stampft. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Trepak! Ein russischer Tanz, schnell, laut und stampfend, und am Schluss wird er immer schneller.','T|In vielen Aufführungen tanzen dazu Zuckerstangen. Das siebte Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der eine Kurbel dreht, oder jemand am Klavier.','P|Denk an den Weihnachtsmarkt und an den Ballettsaal. Wie wurde das Stück dort genannt?']},
   {id:'notenpult8',akt:4,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','blatt5_benannt','blatt6_benannt','blatt7_benannt','auftrag3','akt3_ende'],nicht:['blatt8_benannt']},braucht:['tsch_blatt8'],mit:'notenblatt8',nimmt:true,blatt:'b8',flagge:'blatt8_benannt',
    leitet:{wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],ort:'tsch',knoten:'gefunden8'},
    sperrgrund:'E|Auf dem Pult liegen schon sieben Blätter. Für das letzte brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'zuckerfee',nachhoeren:true,wissen:'blatt8',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist zart und geheimnisvoll, wie kleine Glöckchen. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal dort um, wo Bücher stehen und eine Musikdose spielt.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei, weit und schwingend. Mein Blatt glitzert leiser und zarter. Hör noch einmal!'],
      trepak:['T|So klingt der Trepak: schnell und stampfend. Mein Blatt ist ganz zart. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Tanz der Zuckerfee! Es klingt, als würden kleine Glöckchen tanzen.','T|Alle acht Blätter liegen jetzt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das letzte Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Bücher verkauft.','P|Denk an die Musikdose im Buchladen. Wie hat der Buchhändler das Stück genannt?']},
   /* K31d, Stück B von Blatt 6: Tschaikowskis Frachtbrief für die Kiste aus Paris; er liegt erst da, wenn der Hafenarbeiter nach ihm gefragt hat (kiste_gefragt) */
   {id:'frachtbrief',akt:3,art:'gegenstand',x:90,y:66,cap:'Frachtbrief',zeige:{wenn:['kiste_gefragt']},gibt:'frachtbrief',flagge:'frachtbrief_da',
    lines:['E|Auf dem Schreibtisch liegt ein Zettel mit Stempel und Unterschrift: der Frachtbrief für die Kiste aus Paris.','T|Ach, du holst meine Kiste? Hier ist der Frachtbrief, ich habe ihn schon unterschrieben. Aber verrate niemandem, was darin ist!'],
    hinweise:['P|Tschaikowski hat etwas auf den Schreibtisch gelegt.','P|Der Hafenarbeiter hat nach einem Brief verlangt.','P|Nimm den Frachtbrief vom Schreibtisch mit, dann gibt der Hafenarbeiter die Kiste heraus.']},
   {id:'album',art:'raetsel',x:126,y:39,cap:'Fotoalbum',zeige:{wenn:['blatt2_suche']},flaeche:[[120,34,146,42]],braucht:['gelernt:lebenslauf'],gibt:'blatt2_b',
    sperrgrund:'P|Das ist Tschaikowskis Fotoalbum. Frag ihn doch erst, wie er Komponist geworden ist!',
    nachFund:[{hat:['blatt2_a'],ohne:['blatt2_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_c'],ohne:['blatt2_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_a','blatt2_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'lebenslauf',frage:['T|Oh, mein Album! Die Bilder sind herausgefallen. Weißt du noch, wie mein Leben verlaufen ist?'],
     karten:[{id:'l_wotkinsk',bild:'img/karten/l_wotkinsk.webp',text:'Ein Junge in Wotkinsk hört ein Orchestrion.'},
      {id:'l_rubinstein',bild:'img/karten/l_rubinstein.webp',text:'Der junge Tschaikowski lernt bei Anton Rubinstein.'},
      {id:'l_ballette',bild:'img/karten/l_ballette.webp',text:'Tschaikowski schreibt Schwanensee und Dornröschen.'},
      {id:'l_auftrag',bild:'img/karten/l_auftrag.webp',text:'Der Leiter der Theater bittet ihn um den Nussknacker.'}],
     falsch:['T|Hm, lass mich nachdenken. Zuerst war ich ein Kind in Wotkinsk, dann lernte ich bei Anton Rubinstein.','T|Danach kamen meine Ballette, und zuletzt der Auftrag für den Nussknacker.']},
    nach:['T|Genau so war es! Und sieh mal: Im Album liegt ein Notenstück.'],
    hinweise:['P|Auf dem Klavier liegt ein dickes Album.','P|Die Bilder erzählen ein Leben, von klein bis groß. Der Schwan gehört zu Schwanensee, das Schloss mit den Rosen zu Dornröschen.','P|Erst Wotkinsk, dann Rubinstein, dann die Ballette, zuletzt der Nussknacker.']},
   nuss(46,28,{art:'tipp',id:'tipp_musik'},['E|Auf einem Regalbrett steht ein winziger Nussknacker. Sein Tipp: Wer Musik gut erkennen will, muss sie vorher gehört haben.','P|Merk dir das! Und jetzt weiter.']),
   {id:'treppe',art:'ausgang',x:6,y:80,cap:'Zurück ins Büro',darstellung:'platz',ziel:['buero','tuer'],fuehrt:'Büro',flaeche:[[0,18,6,76],[0,76,14,90]]}]}; // Tür und Stufe links, im Ausschnitt nur schmal zu sehen
