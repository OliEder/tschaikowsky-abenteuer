"use strict";
/* Gemeinsamer Anfang des Inhalts (die Dateien unter raeume/ in der Reihenfolge von skripte.json): Beschreibung der Spielwelt, Hilfen für die Räume (nuss, weiter, ersatz) und das leere RAEUME, in das jede Raumdatei ihren Raum einträgt. */
/* Akt-1-Ausschnitt der Spielwelt (Prototyp 2): Markt, Theater (Außenansicht, Foyer als Verteiler, Büro, Arbeitszimmer), Buchladen (Außenansicht, Laden). Koordinaten 160×100.
   Die Lagen der Orte, Wege und Stationen sind aus den Bildern unter img/szenen/ und img/karte.jpg gelesen. Die Ansicht zeigt jedes Bild (1280×714) unverzerrt und
   seitlich beschnitten (image 160×100, preserveAspectRatio xMidYMid slice): y = Pixel/7,14 und x = (Pixel − 640)/7,14 + 80; sichtbar sind die Pixel 69 bis 1211.
   Was links oder rechts davon liegt, gibt es im Spiel nicht (abgeschnitten sind die rechte Tür im Büro zur Hälfte, die linke Tür im Arbeitszimmer fast ganz,
   die blaue Tür im Foyer zur Hälfte). Wege und Eingänge liegen so, dass die Figur mit dem Maßstab des Raums ganz im Bild steht.
   Die Texte laufen ohne Aufnahme (fertig:false). Sprecher wie in data.js: E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, B Buchhändler, D Drehorgelspieler;
   seit Akt 2 G Dirigent, H Händlerin, Z Bühnenbauer, W Warja, N Kolja, S Sonja; seit Akt 3 I Iwanow, R Wirt, L Teedame, M Matrose, F Hafenarbeiter, C Instrumentenbauer,
   O Kaffeehausmusiker, J Schiffsjunge, U Wirtssohn, Y Tochter der Teedame.
   Das Spiel beginnt im Foyer mit der Anfangsszene (foyer.tsch_anfang, ausgelöst durch eintritt beim Betreten, bis pip_da). Sie setzt das Vorwissen
   (kennt_tsch, hat_karte, pip_da, nb_da, blatt_geklaut, kennt_ballett) und gibt den Stadtplan; erst danach öffnen sich die Türen des Foyers.
   Alle Texte außerhalb des Foyers dürfen dieses Wissen voraussetzen (Entwurf 2026-12-15-akt1-ablauf-und-dramaturgie.md).
   Zehn-Uhr-Tor: Die Bürotür im Foyer braucht zehn_uhr; die Flagge setzt der Fund am Marktstand (die Turmuhr schlägt). Büro und Arbeitszimmer erreicht man nur durch diese Tür.
   Anlaufstelle: Das Klavier braucht tsch_blatt1. Die Flagge setzt Tschaikowski im Arbeitszimmer, nachdem das Kind ihm das ganze Blatt gezeigt hat
   (Antwort „Ich habe etwas gefunden!“, sichtbar mit blatt_ganz, das die Kombination der Hälften setzt, und bis tsch_blatt1). Je Notenblatt eine solche Flagge.
   Figuren (figur:'<name>', Bild img/fig/<name>.webp) stehen mit dem Fußpunkt x,y auf dem Boden.
   massstab je Raum (Standard 1, erlaubt 0.6 bis 2.2): Faktor für die Größe aller Figuren des Raums; die Ansicht zeichnet das Kind vorn (y 92) mit 30, hinten (y 64)
   mit 22 Einheiten mal massstab, Erwachsene ohne hoehe als Vielfaches davon. Bestimmt aus dem Bild: Pixel je Meter am Laufweg aus mindestens zwei Bezugsgrößen
   neben dem Weg (Türklinke 1,05 m, Zimmertür 2,1 m, Tisch 0,75 m, Kommode 0,95 m, Hocker 0,5 m, Theke 0,95 m); wo sich der Horizont bestimmen lässt
   (Fluchtpunkt von Türkanten, zwei gleiche Laternen), auf die Tiefe des Laufwegs umgerechnet. Sollhöhe des Kindes = 1,375 m mal Pixel je Meter durch 7,14
   (Pixel je Einheit, das Bild füllt die Szenenhöhe); massstab = Sollhöhe durch die Höhe des Kindes am Laufweg, auf 0,05 gerundet (Messwerte in docs/arbeit/kern.md).
   Die Ausgänge zur Stadt (ziel:'karte') haben eine große Tippfläche (flaeche) über Straße oder Weg aus dem Bild; andere Orte darin gehen vor. */
/* Versteckter Nussknacker: nach dem Fund ist er am Fundort fort (B15), gesammelt zeigt ihn das Aufgabenbuch */
const nuss=(x,y,lohn,lines)=>({id:'nuss',art:'versteck',x,y,cap:'Versteckter Nussknacker',lohn,lines});
/* Pips Weg-Hinweis zu einem Raum (WELT.hinweis, wenn im aktuellen Raum nichts offen ist): Stufe 1 fertig hier, Stufe 2 die Richtung, Stufe 3 der Raum. */
const weiter=(richtung,raum)=>['P|Hier bist du fertig. Schau einmal auf den Stadtplan.','P|'+richtung,'P|'+raum];
/* K31c: Die drei Kinder, aus denen das Kind einen Ersatz für Kolja wählt (Entwurf Akt 3, Entscheidung 3): Das zuletzt besuchte der drei trifft den Takt.
   Jedes Kind steht in seinem Raum; nach Koljas Unfall (kolja_aus) lässt es das Kind den Takt des Chinesischen Tanzes probieren (Knoten mit takt, die Ansicht spielt die Melodie
   und zeigt das Mittippen) und setzt am Ende probiert_<id> (erst mit der letzten Antwort, damit ein Abbruch mitten im Knoten keine Sackgasse macht). Sind die beiden anderen schon probiert, trifft dieses den Takt (ersatz_gefunden, ersatz_<id>) und steht danach im Ballettsaal.
   Niemand scheitert: Wer den Takt nicht trifft, hilft später anders. a und b sind die beiden anderen Kinder, t die Texte. */
const ersatz=(id,cap,x,y,a,b,t)=>{const p='probiert_'+id,pa='probiert_'+a,pb='probiert_'+b,takt={melodie:'chinesisch',fassung:t.fassung};
  return{id,art:'gespraech',x,y,cap,figur:id,zeige:{nicht:['ersatz_'+id]},
   start:[{wenn:['ersatz_gefunden'],knoten:'danach'},{wenn:['kolja_aus',pa,pb],nicht:[p],knoten:'anfrage_treffer'},{wenn:['kolja_aus'],nicht:[p],knoten:'anfrage'},{wenn:['kolja_aus',p],knoten:'nochmal'},{knoten:'hallo'}],
   knoten:{
    hallo:{lines:t.hallo,optionen:[{text:'Bis bald!',ende:true}]},
    anfrage:{lines:t.hallo,optionen:[{text:'Kolja hat sich verletzt. Kannst du für ihn tanzen?',weiter:'frage'},{text:'Bis bald!',ende:true}]}, // das Kind sagt es zuerst, danach reagiert das Kind (Durchsicht 19.12.2026)
    anfrage_treffer:{lines:t.hallo,optionen:[{text:'Kolja hat sich verletzt. Kannst du für ihn tanzen?',weiter:'treffer'},{text:'Bis bald!',ende:true}]},
    frage:{lines:t.frage,optionen:[{text:'Probieren wir den Takt!',weiter:'fehl'},{text:'Später vielleicht.',ende:true}]},
    fehl:{takt,lines:t.fehl,optionen:[{text:'Das üben wir noch!',setzt:[p],ende:true}]},
    treffer:{lines:t.frage,optionen:[{text:'Probieren wir den Takt!',weiter:'trifft'},{text:'Später vielleicht.',ende:true}]},
    trifft:{takt,lines:t.trifft,optionen:[{text:'Komm mit in den Ballettsaal!',setzt:['ersatz_gefunden','ersatz_'+id,p],ende:true}]},
    nochmal:{lines:t.nochmal,optionen:[{text:'Bis bald!',ende:true}]},
    danach:{lines:t.danach,optionen:[{text:'Danke!',ende:true}]}}}};
const RAEUME={};
