"use strict";
/* Inhalt der Spielwelt: Räume, Orte, Kombinationen (Strang Kern). Hier steht vorerst nur das leere Gerüst. */
const RAEUME={};
const KOMBI=[];
const GEGENSTAENDE={};
const KARTE={punkte:{},pfad:[],raumPunkt:{}};
const START={raum:'markt',eingang:'start'};
const ZIEL=z=>false;
if(typeof module!=='undefined')module.exports={RAEUME,KOMBI,GEGENSTAENDE,KARTE,START,ZIEL};
