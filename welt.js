"use strict";
/* Regeln der Spielwelt, ohne DOM, damit alles in Node testbar ist.
   Daten (R = Räume, K = Kombinationen) kommen aus raeume.js.
   Zustand z: {raum, pos, tasche, flaggen, erledigt, blaetter, stufe}
   Ort-Arten: ansehen | gegenstand | figur | raetsel | ausgang
   braucht: Flaggen, die gesetzt sein müssen. mit: Gegenstand, der in der Tasche liegt und angetippt (benutzt) werden muss.
   Eine einmal mit "mit" aufgeschlossene Sperre bleibt offen (der Ort steht dann in erledigt).
   Ein Rätsel-Ort mit "mit" wird erst nach geloest erledigt, die Sperre öffnet sich dort also nicht vorzeitig.
   ausloesen, geloest, kombinieren und hinweis ändern z. geloest prüft braucht nicht, das macht ausloesen.
   wirkung wird bei den wiederholbaren Arten (ansehen, figur, ausgang) bei jedem Antippen erneut angewendet, ist aber idempotent:
   der Gegenstand gibt kommt nur beim ersten Mal in die Tasche, auch wenn er inzwischen verbraucht wurde.
   Das Ergebnis eines Ausgangs trägt gibt und blatt nicht, die Ansicht vergleicht dafür die Tasche.
   hinweis zählt bei jedem Aufruf die Stufe weiter, also genau einmal pro Antippen von Pip aufrufen; stufe im Ergebnis zählt ab 0.
   hinweis betrachtet nur den aktuellen Raum. Kombinationshinweise haben Vorrang vor Ort-Hinweisen.
   Ein offener Ort ist ein Ort, der nicht erledigt ist; die Reihenfolge von orte bestimmt, welcher zuerst einen Hinweis bekommt.
   Zurückgegebene lines (auch von kombinieren) und raetsel sind Verweise in die Daten und dürfen nicht verändert werden.
   Prüfung der Daten und Suchlauf stehen in pruefung.js (nur für Tests, nicht im Browser). */
const WELT=(()=>{
  const key=(raum,id)=>raum+'.'+id;
  const klon=z=>JSON.parse(JSON.stringify(z));
  const raumVon=(R,raum)=>{if(!R[raum])throw new Error('Raum fehlt: '+raum);return R[raum]};
  const eingang=(R,raum,e)=>{const p=raumVon(R,raum).eingaenge[e];if(!p)throw new Error('Eingang fehlt: '+key(raum,e));return p.slice()};
  const neu=(R,start)=>({raum:start.raum,pos:eingang(R,start.raum,start.eingang),tasche:[],flaggen:{},erledigt:{},blaetter:[],stufe:{}});
  const ort=(R,raum,id)=>{const o=raumVon(R,raum).orte.find(x=>x.id===id);if(!o)throw new Error('Ort fehlt: '+key(raum,id));return o};
  const fehlt=(z,o,k,benutzt)=>{
    const f=(o.braucht||[]).filter(n=>!z.flaggen[n]);
    if(o.mit&&!z.erledigt[k]&&!(benutzt===o.mit&&z.tasche.includes(o.mit)))f.push(o.mit);
    return f};

  /* Alle gesprochenen Zeilen ("X|Text") eines Orts beziehungsweise einer Kombination */
  const zeilenVon=o=>[o.sperrgrund,...(o.lines||[]),...(o.nach||[]),...(o.hinweise||[]),...(o.reaktionen||[]).flat(),o.raetsel&&o.raetsel.why,o.raetsel&&o.raetsel.intro].filter(Boolean);
  const zeilenKombi=k=>[...(k.lines||[]),...(k.hinweise||[])];

  /* Wirkungen eines erfolgreich ausgelösten Orts */
  function wirkung(z,raum,o){
    if(o.gibt&&!z.erledigt[key(raum,o.id)]&&!z.tasche.includes(o.gibt))z.tasche.push(o.gibt);
    if(o.flagge)z.flaggen[o.flagge]=true;
    if(o.blatt&&!z.blaetter.includes(o.blatt))z.blaetter.push(o.blatt);
    z.erledigt[key(raum,o.id)]=true}

  /* Tippen auf einen Ort. benutzt = in der Leiste gewählter Gegenstand oder null. */
  function ausloesen(z,R,id,benutzt=null){
    const raum=z.raum,o=ort(R,raum,id),k=key(raum,id);
    const fe=fehlt(z,o,k,benutzt);
    if(fe.length)return{art:'gesperrt',sperrgrund:o.sperrgrund||'P|Das geht noch nicht.',fehlt:fe,hatGegenstand:fe.length===1&&fe[0]===o.mit&&z.tasche.includes(o.mit)};
    switch(o.art){
      case 'ausgang':{const[r,e]=o.ziel,p=eingang(R,r,e);wirkung(z,raum,o);z.raum=r;z.pos=p;
        return{art:'ausgang',raum:r,eingang:e,darstellung:o.darstellung||'platz'}}
      case 'gegenstand':
        if(z.erledigt[k])return{art:'leer'};
        wirkung(z,raum,o);return{art:'gegenstand',gibt:o.gibt||null,blatt:o.blatt||null,lines:o.lines||[]};
      case 'raetsel':
        if(z.erledigt[k])return{art:'leer'};
        return{art:'raetsel',raetsel:o.raetsel,ort:id};
      case 'figur':{const n=z.stufe['r:'+k]||0,L=o.reaktionen;z.stufe['r:'+k]=n+1;wirkung(z,raum,o);
        return{art:'figur',lines:L[n%L.length]}}
      default:wirkung(z,raum,o);return{art:'ansehen',lines:o.lines||[]}}}

  /* Ein Rätsel-Ort wurde gelöst. */
  function geloest(z,R,id){
    const o=ort(R,z.raum,id);
    if(o.art!=='raetsel'||z.erledigt[key(z.raum,id)])return{art:'geloest',gibt:null,blatt:null,lines:[]};
    wirkung(z,z.raum,o);
    return{art:'geloest',gibt:o.gibt||null,blatt:o.blatt||null,lines:o.nach||[]}}

  /* Zwei Gegenstände aus der Tasche zusammenfügen. Der neue ersetzt beide. */
  function kombinieren(z,K,a,b){
    if(a===b||!z.tasche.includes(a)||!z.tasche.includes(b))return{ok:false};
    const e=K.find(k=>(k.a===a&&k.b===b)||(k.a===b&&k.b===a));
    if(!e)return{ok:false};
    z.tasche=z.tasche.filter(n=>n!==a&&n!==b);if(!z.tasche.includes(e.ergibt))z.tasche.push(e.ergibt);
    return{ok:true,ergibt:e.ergibt,lines:e.lines||[]}}

  /* Pip: nächste Hinweisstufe für das, was gerade offen ist. Zählt je Sperre, bleibt auf Stufe 3. */
  function hinweis(z,R,K){
    let h=null,kk=null;
    const kb=K.find(k=>k.hinweise&&z.tasche.includes(k.a)&&z.tasche.includes(k.b));
    if(kb){h=kb.hinweise;kk='h:k:'+kb.a+'+'+kb.b}
    else{const o=raumVon(R,z.raum).orte.find(x=>x.hinweise&&!z.erledigt[key(z.raum,x.id)]);if(o){h=o.hinweise;kk='h:'+key(z.raum,o.id)}}
    if(!h)return null;
    const n=Math.min(z.stufe[kk]||0,h.length-1);z.stufe[kk]=n+1;
    return{text:h[n],stufe:n}}

  return{neu,klon,ort,ausloesen,geloest,kombinieren,hinweis,key,zeilenVon,zeilenKombi};
})();
if(typeof module!=='undefined')module.exports=WELT;
