"use strict";
/* Start (START), Ziele und Akte (ZIEL_AKT1, ZIEL, ZIEL_AKT3, ZIEL_AKT4, BLAETTER_GESAMT, AKTE) und die Größe der Figuren (FIGUREN). Gilt für alle vier Akte. */
const START={raum:'foyer',eingang:'eingang'};
/* Die Akte: je ein Ziel (die Blätter auf dem Pult) und ob der Akt im Spiel freigegeben ist. Ein Ausgang mit akt_ende:n führt in Akt n+1;
   ist Akt n+1 nicht freigegeben, zeigt die Ansicht dort nur den Abschluss von Akt n und tritt nicht ein (der veröffentlichte Ausschnitt endet nach Akt n). */
const ZIEL_AKT1=z=>z.blaetter.includes('b1')&&z.blaetter.includes('b2');
const ZIEL=z=>['b1','b2','b3','b4'].every(b=>z.blaetter.includes(b)); // Akt 2: vier Blätter benannt (Ziel des Hauptlaufs, der am Ende von Akt 2 hält)
const ZIEL_AKT3=z=>['b1','b2','b3','b4','b5','b6'].every(b=>z.blaetter.includes(b)); // Akt 3: sechs Blätter benannt (eigener Suchlauf ab dem Ende von Akt 2)
/* Szene „Ende von Akt n“: titel und ausblick je Akt (der Ausblick verspricht nichts, was noch nicht freigegeben ist), BLAETTER_GESAMT für „zwei von acht Notenblättern“ */
const ZIEL_AKT4=z=>['b1','b2','b3','b4','b5','b6','b7','b8'].every(b=>z.blaetter.includes(b)); // Akt 4: alle acht Blätter benannt (eigener Suchlauf ab dem Ende von Akt 3)
const BLAETTER_GESAMT=8;
const AKTE=[
 {akt:1,titel:'Ankunft und Auftrag',raeume:['foyer','theater_aussen','plakatwand','markt','buero','arbeitszimmer','buchladen_aussen','buchladen'],ziel:ZIEL_AKT1,freigegeben:true,ausblick:['E|Zwei von Tschaikowskis Notenblättern liegen wieder auf seinem Pult. Die übrigen sind noch irgendwo in der Stadt verstreut.']},
 {akt:2,titel:'Durch den Schnee ins Süßigkeitenreich',raeume:['ballettsaal','zuschauerraum','orchestergraben','suesswaren_aussen','suesswaren','buehnenbau_aussen','buehnenbau'],ziel:ZIEL,freigegeben:true,ausblick:['E|Vier Notenblätter sind gefunden. Im Hafen wird eine geheimnisvolle Kiste aus Paris erwartet.']},
 {akt:3,titel:'Im Reich der Süßigkeiten',raeume:['kaffeehaus_aussen','kaffeehaus','teestube','hafen','instrumentenbauer_aussen','instrumentenbauer'],ziel:ZIEL_AKT3,freigegeben:true,ausblick:['E|Sechs Notenblätter liegen auf dem Pult, und die Celesta ist heil angekommen.']},
 {akt:4,titel:'Orchester und Uraufführung',raeume:['probebuehne','kulissenlager','loge'],ziel:ZIEL_AKT4,freigegeben:true,ausblick:['E|Alle acht Notenblätter liegen auf dem Pult, die Celesta klingt wieder, und der Nussknacker ist uraufgeführt.']}];
/* Größe der Figuren gegen einen stehenden Erwachsenen (die Bilder in img/fig sind alle gleich hoch, die Menschen darauf nicht): der Pianist sitzt, die Kinder der
   Tanzgruppe sind so groß wie das Spielkind (1/1,22), am Kontrabass ragt die Schnecke über den Kopf des Bühnenbauers. Ohne Eintrag gilt 1. */
const FIGUREN={'kolja-bank':{groesse:0.66},wirtssohn:{groesse:0.82},teetochter:{groesse:0.82},schiffsjunge:{groesse:0.82},korrepetitor:{groesse:0.85},warja:{groesse:0.82},kolja:{groesse:0.82},sonja:{groesse:0.82},'buehnenbauer-bass':{groesse:1.07}};
