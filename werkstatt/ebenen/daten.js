"use strict";
/* Daten der Werkstatt „Bildebenen mit Tiefe“. Die Lage der freigestellten Stücke steht in stuecke-daten.js (erzeugt von stuecke.py).
   Je Szene: Bild, Maßstab wie im Spiel (massstab des Raums), begehbarer Boden (Einheiten der Bühne 160 x 100), Regler für die Fußlinien.
   Ein Regler (eine Fußlinie, y) kann mehrere Stücke steuern (alle Fußlampen). vor = Voreinstellung, aus dem Bild abgelesen:
   Fußlampen: Unterkanten der Sockel liegen bei y 93 bis 97, der Gang des Kindes im Spiel bei y 93; mit 95 liegen alle Lampen immer davor.
   Kiste und Klavier: die Füße stehen bei Pixel-y 571 von 714, also y 80. Tresen: Unterkante der Pfosten bei Pixel-y 629, also y 88. */
const EBENEN_DATEN=(()=>{
  const S=EBENEN_STUECKE;
  const lampen=['lampe1','lampe2','lampe3','lampe4','lampe5','lampe6','lampe7','lampe8','lampe9'];
  return{
    probe:{
      name:'Probebühne',bild:'../../img/szenen/probebuehne.jpg',massstab:1.2,
      boden:{x:[6,154],y:[66,99]},start:{x:80,y:90},pipStart:{x:66,y:90},
      regler:[
        {id:'lampen',name:'Fußlampen',vor:95,min:60,max:100},
        {id:'kiste',name:'Kiste',vor:80,min:60,max:100},
        {id:'klavier',name:'Klavier',vor:80,min:60,max:100}],
      stuecke:[
        ...lampen.map((id,i)=>({id,name:'Fußlampe '+(i+1),regler:'lampen',...S.probe[id]})),
        {id:'kiste',name:'Kiste mit Deckel',regler:'kiste',...S.probe.kiste},
        {id:'klavier',name:'Klavier mit Brett',regler:'klavier',...S.probe.klavier}],
      befund:[
        'Herausgelöst: neun Fußlampen, Kiste mit Deckel, Klavier mit Brett. Kanten bei dreifacher Vergrößerung sauber (kein Saum); die Lampen 1 und 9 am Bildrand sind etwas ungenauer, im Spiel sind sie dort halb abgeschnitten.',
        'Hinter Klavier und Kiste fehlt im Bild alles: Rückwand (heller Malgrund) und Boden. Klavier und Brett sind je rund 300 mal 280 Pixel, die Lücke ist groß, „grob aufgefüllt“ verschmiert sie. Das braucht ein Hintergrundstück nur dann, wenn das Stück sich bewegt oder verschwindet; steht es fest, deckt es die Lücke selbst.',
        'Hinter den Lampen fehlt nur ein Streifen Boden, der Schein der Lampen bleibt als helle Flecken im Szenenbild zurück.',
        'Im Spiel läuft das Kind nur auf der Linie y 93, der Gang in die Tiefe (y 66 bis 92) kommt dort nicht vor. Mit Fußlinie 95 liegen die Lampen auf diesem Weg immer vor Kind und Pip (sie decken die Füße ab).']},
    buch:{
      name:'Buchhandlung',bild:'../../img/szenen/buchladen.jpg',massstab:.8,
      boden:{x:[6,154],y:[70,99]},start:{x:56,y:94},pipStart:{x:44,y:94},
      regler:[{id:'tresen',name:'Tresen',vor:88,min:60,max:100}],
      stuecke:[{id:'tresen',name:'Tresen mit Laterne, Buch, Feder',regler:'tresen',...S.buch.tresen}],
      haendler:{
        bild:'../../img/fig/buch.webp',b:236,h:620,
        platz:{x:84,y:84},bis:71,           // so steht er im Spiel (figurBei, mit Beschneiden bei y 71); sonst steht er bei x 54, y 88
        /* Wege (Fußpunkte). Der Spalt rechts neben dem Tresen liegt bei x 108 bis 118 (Pixel 838 bis 915). */
        regal:[{x:98,y:81.5},{pause:1400},{x:84,y:84}],
        fenster:[{x:113,y:83.5},{x:113,y:90},{x:40,y:90}],
        vorn:[{x:113,y:90},{x:113,y:83.5},{x:84,y:84}]},
      befund:[
        'buchladen.jpg enthält keinen Buchhändler: Der Tresen ist leer, es ist kein halber Körper ins Bild gemalt. Er ist im Spiel nur die Figur (img/fig/buch.webp, 236 mal 620), der Ort „buchhaendler“ in raeume/buchladen.js.',
        'Heute steht er bei x 54, y 88 vor dem Regal. Ab „blatt2_suche“ steht er bei x 84, y 84 („figurBei“) und wird bei y 71 abgeschnitten („bis: 71“), damit der Tresen ihn verdeckt. Der Halbkörper entsteht also erst im Spiel (siehe „aus“: das Abschneiden zerschneidet auch das offene Buch auf dem Tresen).',
        'Mit Fußlinie braucht es das Abschneiden nicht: Seine Füße liegen bei y 84, der Tresen bei 88, er steht dahinter und der Tresen verdeckt ihn von selbst, auch wenn er sich bewegt.',
        'Hinter dem Tresen fehlt im Bild die Nische unter der Platte (Rückwand, Schrank, Boden, rund 330 mal 125 Pixel). Sie wird nie sichtbar, solange der Tresen steht. Wer rechts am Tresen vorbeikommt, geht über gemalten Boden (Spalt zwischen Tresen und Pfosten, x 108 bis 118).',
        'Größe: 28 Einheiten bei y 84 (Maßstab 0,8, Erwachsenenfaktor 1,27); die Platte (y 71) liegt etwa auf Gürtelhöhe. Das passt. Die Tür links ist dagegen 40 Einheiten hoch, 1,4 mal so hoch wie er: im Bild gemalt groß.',
        'Keine Laufbildfolge für ihn (nur ein Standbild von vorn): Er gleitet, und beim Gang nach hinten zum Regal fehlt die Rückenansicht. Das Kind kann hier überall hin; im Spiel liefe es nur auf y 92. Boden hinter dem Tresen gibt es nur in der Nische.']}
  }
})();
if(typeof module!=='undefined')module.exports=EBENEN_DATEN;

/* Figuren: Standbilder und Laufstreifen wie in ansicht/figuren.js (LAUF_STREIFEN, STAND_BILD; der Test vergleicht beides). Pfade ab werkstatt/ebenen/.
   hoehe: Höhe des Bilds im Grundmaß (Kind 20, Pip 10); stand.b: gezeichnete Breite bei dieser Höhe; lauf.<ansicht>.b: Breite eines Bilds des Streifens in Pixeln (Höhe 640, 8 Bilder). */
const EBENEN_FIGUREN=(()=>{
  const P='../../';
  const kind=(id,l)=>({hoehe:20,schritt:12,stand:{vorn:{bild:P+'img/spieler/'+id+'.webp',b:12},hinten:{bild:P+'img/spieler/'+id+'-rueck.webp',b:12}},
    lauf:Object.fromEntries(Object.entries(l).map(([a,b])=>[a,{datei:P+'img/anim/spieler/'+id+'-lauf-'+a+'.webp',b}]))});
  return{
    maedchen:kind('maedchen',{vorn:240,hinten:244,links:296,rechts:296}),
    junge:kind('junge',{vorn:284,hinten:268,links:272,rechts:272}),
    pip:{hoehe:10,schritt:8,stand:{vorn:{bild:P+'img/fig/pip.webp',b:6.1},hinten:{bild:P+'img/fig/pip-rueck.webp',b:6.63}},
      lauf:Object.fromEntries(Object.entries({vorn:424,hinten:424,links:360,rechts:360}).map(([a,b])=>[a,{datei:P+'img/anim/fig/pip-lauf-'+a+'.webp',b}]))}};
})();
if(typeof module!=='undefined')module.exports.figuren=EBENEN_FIGUREN;
