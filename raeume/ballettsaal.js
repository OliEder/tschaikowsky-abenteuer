"use strict";
/* Raum ballettsaal („Ballettsaal“). Gehört zu Akt 2; enthält auch Orte aus Akt 3, 4. */
 /* ======== Akt 2: Durch den Schnee ins Süßigkeitenreich (Entwurf docs/superpowers/specs/2026-12-16-akt2-ablauf.md, Änderungen vom 16.12.2026) ========
    Sprecher: G Dirigent, H Händlerin, Z Bühnenbauer, Kinder der Tanzgruppe W Warja, N Kolja (Nikolai), S Sonja. Kolja fällt in Akt 3 aus.
    Ballettsaal (hinter der Rundbogentür): Hier üben die Kinder, am Klavier begleitet; er öffnet mit dem Auftrag des Dirigenten (auftrag2). Das Orchester probt im
    Orchestergraben unter dem Zuschauerraum (hinter der blau-goldenen Tür, dem Übergang von Akt 1 zu Akt 2). */
RAEUME.ballettsaal={musik:'klavier',titel:'Ballettsaal',bild:'img/szenen/ballettsaal.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Ballettsaal.','Lass uns in den Ballettsaal gehen und uns dort noch einmal genau umsehen.'),massstab:1.4,
  weg:[[14,92],[80,92],[146,92]],
  eingaenge:{tuer:[46,92]},
  /* Akt 3: Beim ersten Betreten nach dem Ende von Akt 2 probt Ballettmeister Iwanow mit den Kindern (der Pianist spielt den Trepak), dann gibt er den Auftrag (geführt).
     Im Ballettsaal steht nur ein Klavier (musik:'klavier'): Jede Musik hier spielt der Pianist am Klavier. */
  eintritt:[{akt:3,wenn:['akt2_ende'],nicht:['gehoert:trepak'],ort:'korrepetitor'},{akt:3,wenn:['akt2_ende'],nicht:['auftrag3'],ort:'iwanow_auftakt'},
   {akt:3,wenn:['tee_gehoert','tanztafel'],nicht:['kolja_aus'],ort:'iwanow'}, // Koljas Unfall, sobald die Stücke A und B gefunden sind
   {akt:3,wenn:['ersatz_gefunden'],nicht:['kolja_lohn'],ort:'kolja_bank'}],
  orte:[
   {id:'tuer',art:'ausgang',x:5,y:74,cap:'Zurück ins Foyer',darstellung:'platz',fuehrt:'Foyer',flaeche:[[0,68,12,100]],ziel:['foyer','ballettsaal']},
   {id:'korrepetitor',art:'hoeren',melodie:'trepak',fassung:'klavier',nennt:true,flagge:'hat_gehoert',x:139,y:87,cap:'Pianist',figur:'korrepetitor',
    probe:{akt:3,wenn:['akt2_ende'],nicht:['auftrag3'],pause:['E|Der Pianist blättert in seinen Noten. Bei jeder Probe spielt er die Musik auf dem Klavier.']},
    lines:['E|Am Klavier spielt ein Pianist einen wilden, schnellen Tanz. Die Kinder springen dazu in die Luft.','I|Halt! Das war der Trepak, ein russischer Tanz. Noch einmal, und leichter!']},
   {id:'iwanow_auftakt',akt:3,art:'gespraech',x:120,y:78,cap:'Iwanow',figur:'iwanow',zeige:{wenn:['akt2_ende'],nicht:['auftrag3']},gefuehrt:true,
    start:[{knoten:'probe'}],
    knoten:{
     probe:{lines:['I|Eins, zwei, drei, und hopp! Ah, da bist du ja. Ich bin Lew Iwanow, der Ballettmeister.','I|Ballettmeister Petipa ist krank, darum probe ich heute die Tänze aus dem Reich der Süßigkeiten.'],wissen:'petipa',
       verweis:['I|Wer ich bin, steht in deinem Notizbuch. Heute proben wir die Tänze aus dem Reich der Süßigkeiten.'],optionen:[
       {text:'Welche Tänze sind das?',weiter:'taenze'}]},
     taenze:{lines:['I|Jeder Tanz steht für eine Köstlichkeit aus einem fernen Land: Schokolade, Kaffee, Tee und noch mehr.','I|Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'],wissen:'taenze_laender',
       verweis:['I|Welche Köstlichkeit zu welchem Tanz gehört, steht in deinem Notizbuch.'],optionen:[
       {text:'Und was fehlt Ihnen?',weiter:'auftrag'}]},
     auftrag:{lines:['I|Für zwei Tänze fehlen mir die Noten, und keiner weiß mehr genau, wie sie klingen.','I|Hör dich in der Stadt um, wo Kaffee und Tee herkommen. Vielleicht spielt dort jemand diese Musik.'],optionen:[
       {text:'Ich höre mich um!',setzt:['auftrag3'],ende:true}]}}},
   {id:'iwanow',akt:3,art:'gespraech',x:120,y:78,cap:'Iwanow',figur:'iwanow',zeige:{wenn:['auftrag3']},
    start:[{wenn:['tee_gehoert','tanztafel'],nicht:['kolja_aus'],knoten:'unfall'},{wenn:['ersatz_gefunden'],knoten:'ersatz_da'},{wenn:['kolja_aus'],knoten:'suche'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['I|Na, was hast du in der Stadt gehört? Kaffee, Tee, Schokolade?'],optionen:[
       {text:'Welche Tänze gibt es noch einmal?',weiter:'taenze'},
       {text:'Bis später!',ende:true}]},
     taenze:{lines:['I|Jeder Tanz steht für eine Köstlichkeit aus einem fernen Land: Schokolade, Kaffee, Tee und noch mehr.','I|Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'],wissen:'taenze_laender',
       verweis:['I|Das habe ich dir schon erzählt. Schau in dein Notizbuch!'],optionen:[
       {text:'Danke!',weiter:'hallo'}]},
     /* K31c, die Katastrophe: Kolja kommt bei einem Sprung unglücklich auf (niemand ist schuld), er tanzt im Chinesischen Tanz, in zwei Tagen ist Hauptprobe */
     unfall:{lines:['I|Halt, halt, halt! Das ist ein Unglück: Kolja ist bei einem Sprung unglücklich aufgekommen.','I|Sein Bein steckt in einer Schiene. Schuld ist niemand, so etwas passiert.'],optionen:[
       {text:'Was bedeutet das für den Tanz?',weiter:'tanz'}]},
     tanz:{lines:['I|Kolja tanzt im Chinesischen Tanz, und in zwei Tagen ist Hauptprobe!','I|Wer soll nur für ihn springen?'],optionen:[
       {text:'Kann ich helfen?',weiter:'hilfe'}]},
     hilfe:{lines:['I|Such in der Stadt ein Kind, das den Takt des Chinesischen Tanzes trifft. Der Sohn des Kaffeehauswirts, die Tochter der Teedame und der Schiffsjunge kommen in Frage.','I|Probier mit jedem den Takt. Du hörst und siehst, wer ihn trifft: Die betonten Zählzeiten leuchten.'],optionen:[
       {text:'Ich suche Ersatz!',setzt:['kolja_aus'],ende:true}]},
     suche:{lines:['I|Hast du schon jemanden gefunden? Probier den Takt mit dem Sohn des Kaffeehauswirts, mit der Tochter der Teedame und mit dem Schiffsjungen.'],optionen:[
       {text:'Ich suche weiter!',ende:true}]},
     ersatz_da:{lines:['I|Du hast ein Kind gefunden, das den Takt trifft! Wunderbar. Kolja zeigt ihm von der Bank aus die Schritte.','I|Die anderen beiden helfen auf ihre Art. Hier ist niemand schlecht, jeder hat seine Aufgabe.'],optionen:[
       {text:'Gern geschehen!',ende:true}]}}},
   /* Stück B von Blatt 5: Iwanows Tafel mit den Tänzen, vier Tänze den Ländern zuordnen (nur wer alle vier gehört und benannt bekam). Entwurf: Die Tafel soll im Lauf des Akts wachsen. */
   {id:'tafel',akt:3,art:'raetsel',x:14,y:26,cap:'Tafel mit den Tänzen',flaeche:[[4,8,23,40]],zeige:{wenn:['auftrag3']},braucht:['kennt:trepak','kennt:chinesisch','kennt:arabisch','kennt:spanisch'],gibt:'blatt5_b',flagge:'tanztafel',
    sperrgrund:'P|Iwanows Tafel ist ganz durcheinander. Hör dich erst nach allen vier Tänzen um: Trepak, Chinesischer, Arabischer und Spanischer Tanz.',
    nachFund:[{hat:['blatt5_a'],ohne:['blatt5_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_c'],ohne:['blatt5_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_a','blatt5_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'taenze',frage:['I|Jeder Tanz steht für ein Land, das sich Tschaikowski ausgedacht hat. Ordne sie mir zu!','I|Du hast sie alle schon gehört.'],
     paare:[{id:'t_trepak',text:'Der Trepak',passt:'russland'},{id:'t_chinesisch',text:'Der Chinesische Tanz',passt:'china'},{id:'t_arabisch',text:'Der Arabische Tanz',passt:'arabien'},{id:'t_spanisch',text:'Der Spanische Tanz',passt:'spanien'}],
     antworten:[{id:'russland',text:'Russland'},{id:'china',text:'China'},{id:'arabien',text:'Arabien'},{id:'spanien',text:'Spanien'}],
     falsch:['I|Hm, denk an die Orte: Der Tee kam aus China, der Kaffee aus Arabien, und zur Schokolade gehört der Spanische Tanz.','I|Und der Trepak ist ein russischer Tanz.'],wissen:'taenze_zugeordnet'},
    nach:['I|Alles am richtigen Platz! Und schau: Hinter der Tafel steckt ein Notenstück.'],
    hinweise:['P|An der Wand hängt Iwanows Tafel.','P|Zu jedem Tanz gehört ein Land. Hast du schon alle vier Tänze gehört?','P|Der Tee kam aus China, der Kaffee aus Arabien, zur Schokolade gehört der Spanische Tanz, und der Trepak ist russisch.']},
   /* Kinder der Tanzgruppe: Warja (lebhaft, vorlaut, herzlich), Kolja (verträumt), Sonja (ernst, fleißig, tanzt die Clara) */
   {id:'warja',art:'gespraech',x:72,y:92,cap:'Warja',figur:'warja',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['W|Hallo! Ich bin Warja. Du bist doch die mit den Notenblättern, oder?','W|Meine Tante hat den Süßwarenladen in der Stadt. Da gibt es Marzipan in allen Farben!'],optionen:[
       {text:'Was tanzt du?',weiter:'tanz'},
       {text:'Bis später!',ende:true}]},
     tanz:{lines:['W|Ich bin eine Schneeflocke! Wir wirbeln über die Bühne, so schnell wir können.','W|Iwanow ruft dann immer: Leichter, Warja, leichter!'],optionen:[
       {text:'Viel Spaß!',ende:true}]}}},
   {id:'kolja',art:'gespraech',x:88,y:80,cap:'Kolja',figur:'kolja',zeige:{nicht:['kolja_aus']},
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['N|Oh, hallo. Entschuldige, ich habe gerade geträumt.','N|Ich bin Kolja. Ich tanze einen Zinnsoldaten in der Schlacht gegen die Mäuse.'],optionen:[
       {text:'Wovon hast du geträumt?',weiter:'traum'},
       {text:'Bis später!',ende:true}]},
     traum:{lines:['N|Von Schiffen! Im Hafen liegen Schiffe aus aller Welt.','N|Beim Tanzen denke ich manchmal auch daran. Dann stolpere ich fast über meine eigenen Füße.'],optionen:[
       {text:'Pass gut auf dich auf!',ende:true}]}}},
   {id:'sonja',art:'gespraech',x:104,y:92,cap:'Sonja',figur:'sonja',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['S|Psst, ich übe gerade. Ich bin Sonja und tanze die Clara.','S|Clara ist das Mädchen, das den Nussknacker geschenkt bekommt.'],optionen:[
       {text:'Bist du aufgeregt?',weiter:'zaehlen'},
       {text:'Bis später!',ende:true}]},
     zaehlen:{lines:['S|Ein bisschen. Darum zähle ich immer leise mit: eins, zwei, drei.','S|Wer gut zuhört, verpasst keinen Einsatz.'],optionen:[
       {text:'Das merke ich mir!',ende:true}]}}},
   /* K31c: nach dem Unfall sitzt Kolja mit geschientem Bein auf der Bank; mit dem Ersatzkind gibt er Stück C von Blatt 5 aus seinem Schuhbeutel */
   {id:'kolja_bank',akt:3,art:'gespraech',x:48,y:78,cap:'Kolja auf der Bank',figur:'kolja-bank',zeige:{wenn:['kolja_aus']},
    start:[{wenn:['kolja_lohn'],knoten:'danach'},{wenn:['ersatz_gefunden'],knoten:'lohn'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['N|Autsch! Ich bin bei einem Sprung unglücklich aufgekommen. Niemand ist schuld, so etwas passiert.','N|Jetzt sitze ich mit meiner Schiene auf der Bank und schaue nur zu. Dabei tanze ich im Chinesischen Tanz!'],optionen:[
       {text:'Gute Besserung!',ende:true}]},
     lohn:{lines:['N|Du hast jemanden gefunden, der den Takt trifft! Ich zeige ihm von der Bank aus alle Schritte.','N|Warte, in meinem Schuhbeutel steckt noch ein Notenstück. Ich hatte es zum Glück nicht verloren. Nimm es!'],optionen:[
       {text:'Danke, Kolja!',gibt:'blatt5_c',setzt:['kolja_lohn'],ende:true}]},
     danach:{lines:['N|Es geht schon ein bisschen besser. Von der Bank aus zähle ich die Schritte mit: eins, zwei, drei, vier.'],optionen:[
       {text:'Weiter so!',ende:true}]}}},
   {id:'ersatz_wirtssohn',akt:3,art:'gespraech',x:88,y:80,cap:'Sohn des Wirts',figur:'wirtssohn',zeige:{wenn:['kolja_aus','ersatz_wirtssohn'],nicht:['ersatz_teetochter','ersatz_schiffsjunge']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['U|Kolja zeigt mir die Schritte von der Bank aus. Eins, zwei, drei, vier, und hopp!','U|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Mein Vater bringt den Tänzern heißen Kaffee.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   {id:'ersatz_teetochter',akt:3,art:'gespraech',x:88,y:80,cap:'Tochter der Teedame',figur:'teetochter',zeige:{wenn:['kolja_aus','ersatz_teetochter'],nicht:['ersatz_wirtssohn','ersatz_schiffsjunge']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['Y|Kolja zeigt mir die Schritte von der Bank aus. Ich zähle laut mit, dann verliere ich den Takt nicht.','Y|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Meine Mutter schickt Tee für alle.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   {id:'ersatz_schiffsjunge',akt:3,art:'gespraech',x:88,y:80,cap:'Schiffsjunge',figur:'schiffsjunge',zeige:{wenn:['kolja_aus','ersatz_schiffsjunge'],nicht:['ersatz_wirtssohn','ersatz_teetochter']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['J|Kolja zeigt mir die Schritte von der Bank aus. Hier schaukelt zum Glück nichts!','J|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Aufs Tanzen freue ich mich mehr als auf jede Seefahrt.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   /* Akt 4, Blatt 7 Stück C (Entwurf: den Takt mittippen; gebaut als Hörfrage, das Notenspiel ist noch in der Werkstatt) */
   {id:'trepak_probe',akt:4,art:'raetsel',x:100,y:32,cap:'Trepak-Probe',zeige:{wenn:['auftrag4']},braucht:['kennt:trepak'],gibt:'blatt7_b',flagge:'trepak_getippt',
    sperrgrund:'P|Iwanow probt mit den Kindern einen wilden Tanz. Hast du ihn schon richtig gehört? Hör dich noch einmal um!',
    nachFund:[{hat:['blatt7_a'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Iwanow lässt den Trepak am Klavier spielen, und die Kinder stampfen im Takt. Wie viele Schläge zählt er in jedem Takt?',a:['Zwei, schnell und kräftig','Drei, schwingend wie bei einem Walzer','Vier, ruhig und langsam'],
     klaenge:[{melodie:'trepak',fassung:'klavier'}],
     why:'I|Hör genau hin und stampf mit: Der Trepak geht eins, zwei, eins, zwei, schnell und kräftig.'},
    nach:['I|Zwei Schläge, genau! Und seht nur: Auf dem Klavier lag ein Notenstück, das der Pianist vergessen hat.'],
    hinweise:['P|Iwanow probt den Trepak mit den Kindern.','P|Hör genau hin und stampf mit. Wie viele Schläge gehören zusammen?','P|Der Trepak geht eins, zwei, eins, zwei: zwei Schläge in jedem Takt.']},
   /* Akt 4, Blatt 8 Stück A (Entwurf: vier Abschnitte der Melodie nach Gehör ordnen; gebaut als Hörfrage hoch und tief) */
   {id:'warja_ueben',akt:4,art:'raetsel',x:68,y:28,cap:'Warja am Klavier',zeige:{wenn:['blatt7_benannt']},braucht:['kennt:zuckerfee'],gibt:'blatt8_a',flagge:'warja_geholfen',
    sperrgrund:'P|Warja übt einen zarten Tanz am Klavier. Kennst du die Melodie schon? Hör dich in einem Laden voller Bücher um.',
    nachFund:[{hat:['blatt8_b'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Warja übt den Tanz der Zuckerfee am Klavier und kommt immer an derselben Stelle heraus. Hör gut zu: Klingt die Melodie am Ende höher oder tiefer als am Anfang?',a:['Tiefer: Am Schluss sinkt sie nach unten und bleibt lange liegen','Höher: Am Schluss steigt sie immer weiter nach oben','Gleich hoch: Sie bleibt immer auf demselben Ton'],
     klaenge:[{melodie:'zuckerfee',fassung:'klavier'}],
     why:'W|Hör auf den Schluss: Die letzten Töne sinken nach unten, und der allerletzte klingt lange.'},
    nach:['W|Genau, tiefer! Jetzt weiß ich, wo ich herauskomme. Danke! Hier, das lag in meinem Notenheft.'],
    hinweise:['P|Warja übt am Klavier.','P|Vergleiche den Anfang mit dem Schluss: Wo klingt es höher, wo tiefer?','P|Die Melodie beginnt hoch und sinkt am Schluss nach unten.']},
   {id:'bank',art:'ansehen',x:48,y:66,cap:'Bank mit Ballettschuhen',zeige:{nicht:['kolja_aus']}, // nach dem Unfall sitzt Kolja dort (kolja_bank)
    flaeche:[[35,60,62,76]],
    reaktionen:[{id:'schuhe',wissen:'spitzenschuhe',lines:['E|Auf der Bank liegen Ballettschuhe. Bei einigen ist die Spitze ganz hart.','P|Damit tanzen die großen Ballerinas auf den Zehenspitzen!']}],
    sonst:[['E|Ein Paar Schuhe ist mit Bändern zusammengeknotet.'],['P|Wie die wohl riechen? Lieber nicht schnuppern.']]},
   /* Im Ballettsaal steht nur ein Klavier (musik:'klavier'): Jede Probe hier spielt der Pianist am Klavier, nie das Orchester. */
   {id:'klavier',art:'ansehen',x:150,y:70,cap:'Klavier',flaeche:[[146,48,160,88]],
    reaktionen:[{id:'still',lines:['E|Im Ballettsaal steht nur ein Klavier. Zu jeder Probe spielt der Pianist darauf die Musik.','P|Pst, das Klavier macht gerade Pause.']}],
    sonst:[['E|Auf dem Notenständer des Klaviers liegt ein Blatt mit Tanzschritten.'],['E|Eine Taste klemmt ein bisschen.']]},
   nuss(150,40,{art:'wissen',id:'kolophonium'},['E|Auf dem Klavier sitzt ein winziger Nussknacker. Er flüstert: Tänzer reiben ihre Schuhsohlen mit Kolophonium ein, dann rutschen sie nicht.','P|Gut zu wissen! Und jetzt weiter.'])]};
