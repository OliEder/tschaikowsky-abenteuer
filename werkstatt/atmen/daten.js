"use strict";
/* Daten je Figur für die Werkstatt „Atmen“. Maße in Pixeln des Standbilds (img/fig/<id>.webp bzw. img/spieler/<id>.webp).
   hoehe: Höhe der Figur in Einheiten der Szene (100 = Bühnenhöhe), wie im Spiel am vorderen Weg (Kind 30, Erwachsene 30 mal 1,27, Pip halb so groß wie das Kind).
   trenn: Hals und Hüfte in Prozent der Höhe von oben (Voreinstellung 22 und 55; Pip hat einen großen Kopf: 36 und 62).
   augen: Lage der Augen {x,y,w,h} (Mitte und Größe des Felds, das der Lidschlag abdeckt), haut: Hautfarbe an den Augen, strich: Farbe des Lidstrichs.
   lid: Ausschnitt aus der Ruhe-Bildfolge (Weg i), nur dort, wo ein Bild mit geschlossenem Auge vorhanden ist. */
const ATMEN_FIGUREN=(()=>{
  const ERW=38.1;
  const haupt={
    maedchen:{name:'Mädchen',bild:'../../img/spieler/maedchen.webp',b:300,h:500,hoehe:30,ruhe:'../../img/anim/spieler/maedchen-ruhe.webp',ruheB:384,
      augen:[{x:166,y:68.5,w:16,h:15},{x:188.5,y:68,w:11,h:16}],haut:'#fcceab',strich:'#3a2418'},
    junge:{name:'Junge',bild:'../../img/spieler/junge.webp',b:300,h:500,hoehe:30,ruhe:'../../img/anim/spieler/junge-ruhe.webp',ruheB:384,
      augen:[{x:155.5,y:70.5,w:13,h:13},{x:182.5,y:71.5,w:9,h:13}],haut:'#f9cba7',strich:'#3a2418'},
    pip:{name:'Pip',bild:'../../img/fig/pip.webp',b:380,h:620,hoehe:15,ruhe:'../../img/anim/fig/pip-ruhe.webp',ruheB:392,neu:'medien/pip-neu.webp',
      trenn:{hals:36,hueft:62},
      augen:[{x:220,y:157.5,w:34,h:33},{x:310,y:151,w:20,h:30}],haut:'#d1965d',strich:'#2a160c',
      lid:{bild:'medien/pip-lid.webp',x:194,y:126,b:134,h:58}},
    tsch:{name:'Tschaikowski',bild:'../../img/fig/tsch.webp',b:276,h:620,hoehe:ERW,ruhe:'../../img/anim/fig/tsch-ruhe.webp',ruheB:328,neu:'medien/tsch-neu.webp',
      augen:[{x:125.5,y:72,w:17,h:10},{x:152.5,y:71.5,w:13,h:11}],haut:'#f9cdaa',strich:'#3b2a22'}};
  /* weitere Figuren (Auswahlliste): Standbild img/fig/<id>.webp 620 hoch, Ruhe-Folge img/anim/fig/<id>-ruhe.webp; Breiten aus den Dateien */
  const weitere={
    'buehnenbauer-bass':[208,'Bühnenbauer (Bass)'],buehnenbauer:[208,'Bühnenbauer'],clara:[208,'Clara'],dirigent:[276,'Dirigent'],erz:[276,'Erzähler'],
    fee:[276,'Zuckerfee'],haendlerin:[276,'Händlerin'],hafenarbeiter:[276,'Hafenarbeiter'],instrumentenbauer:[276,'Instrumentenbauer'],
    iwanow:[276,'Iwanow'],koenig:[276,'Mäusekönig'],'kolja-bank':[276,'Kolja (Bank)'],kolja:[276,'Kolja'],korrepetitor:[276,'Korrepetitor'],
    matrose:[276,'Matrose'],musiker:[276,'Musiker'],schiffsjunge:[276,'Schiffsjunge'],sonja:[276,'Sonja'],teedame:[276,'Teedame'],
    teetochter:[276,'Teetochter'],warja:[276,'Warja'],wirt:[276,'Wirt'],wirtssohn:[276,'Wirtssohn']};
  return{haupt,weitere,ERW,
    /* Eintrag einer Figur; Breiten der weiteren stehen nur als Näherung, die Seite liest die wahren Maße aus dem geladenen Bild */
    eintrag:id=>haupt[id]||(weitere[id]?{name:weitere[id][1],bild:'../../img/fig/'+id+'.webp',b:weitere[id][0],h:620,hoehe:id==='korrepetitor'?ERW*.85:ERW,
      ruhe:'../../img/anim/fig/'+id+'-ruhe.webp',ruheB:null,augen:null,haut:null,strich:null}:null)};
})();
if(typeof module!=='undefined')module.exports=ATMEN_FIGUREN;
