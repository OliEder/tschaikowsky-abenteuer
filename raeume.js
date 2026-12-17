"use strict";
/* Einstieg für Node (Tests und Werkzeuge): Der Inhalt der Spielwelt liegt in raeume/ (eine Datei je Raum, dazu gegenstaende, saetze, katalog, karte, akte;
   die Reihenfolge steht in skripte.json). Der Browser lädt diese Datei nicht. Sie führt dieselben Dateien aus (tools/lade.js) und liefert dieselben Namen
   wie früher, als hier der ganze Inhalt stand. */
const L=require('./tools/lade.js');
module.exports=L.lade(['RAEUME','KOMBI','GEGENSTAENDE','KATALOG','KARTE','LEER','PIP_WARTE','KARTE_DRINNEN','HAND_SAETZE','START','ZIEL','ZIEL_AKT1','ZIEL_AKT3','AKTE','BLAETTER_GESAMT','FIGUREN'],
  {root:__dirname,nur:L.liste(__dirname).filter(f=>f.startsWith('raeume/'))});
