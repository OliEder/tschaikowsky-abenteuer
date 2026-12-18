"use strict";
/* Reine Rechenteile der Werkstatt „Bildebenen mit Tiefe“ (laufen in Node und im Browser; getestet in tests/werkstatt-ebenen.test.js).
   Bühne: 160 x 100 Einheiten, y nach unten, Fußpunkt unten in der Mitte einer Figur. Die Szenenbilder (1280 x 714) füllen die Bühne wie im Spiel
   (preserveAspectRatio slice): Höhe 100, Breite 179,3, links und rechts je 9,64 Einheiten abgeschnitten.
   Die Größen der Figuren sind die des Spiels (ansicht/rein.js: PROPORTION, skala); der Test vergleicht beide. */
const Ebenen=(()=>{
  const BILD={b:1280,h:714};
  const PROPORTION={Y_VORN:92,Y_HINTEN:64,HELD_VORN:30,HELD_HINTEN:22,ERWACHSEN:1.27,PIP:.5,HELD_BASIS:20};
  const GRUND_TEMPO=22,TIEFE_STRECKUNG=.5,PIP_ABSTAND=10.95;
  const klemme=(x,a,b)=>Math.max(a,Math.min(b,x));
  const zahl=(x,vor)=>typeof x==='number'&&Number.isFinite(x)?x:vor;

  /* ---------- Bild und Bühne ---------- */
  const EINHEIT_PRO_PX=100/BILD.h;                          // 0,14006
  const RAND=(BILD.b*EINHEIT_PRO_PX-160)/2;                 // 9,64 Einheiten links und rechts abgeschnitten
  const pxX=x=>x*EINHEIT_PRO_PX-RAND, pxY=y=>y*EINHEIT_PRO_PX;
  /* Rechteck [x, y, b, h] in Pixeln des Szenenbilds -> Einheiten der Bühne */
  const rechteck=px=>({x:pxX(px[0]),y:pxY(px[1]),b:px[2]*EINHEIT_PRO_PX,h:px[3]*EINHEIT_PRO_PX});

  /* ---------- Größen wie im Spiel ---------- */
  const massstab=m=>typeof m==='number'&&Number.isFinite(m)&&m>0?klemme(m,.6,2.2):1;
  /* Höhe des Kindes am Fußpunkt y (Einheiten der Bühne) im Maßstab m des Raums; Erwachsene mal ERWACHSEN, Pip mal PIP */
  function skala(y,m=1){
    const P=PROPORTION,f=massstab(m);
    if(typeof y!=='number'||!Number.isFinite(y))return P.HELD_VORN*f;
    const t=klemme((y-P.Y_HINTEN)/(P.Y_VORN-P.Y_HINTEN),0,1);
    return(P.HELD_HINTEN+t*(P.HELD_VORN-P.HELD_HINTEN))*f}
  const hoeheKind=(y,m)=>skala(y,m);
  const hoehePip=(y,m)=>skala(y,m)*PROPORTION.PIP;
  const hoeheErwachsen=(y,m)=>skala(y,m)*PROPORTION.ERWACHSEN;

  /* ---------- Reihenfolge des Zeichnens ----------
     dinge: [{id, art:'stueck'|'figur', fuss}], fuss = y der Fußlinie (größer = weiter vorn).
     Rückgabe: die ids von hinten nach vorn. an=false: wie heute, alle Stücke liegen im Bild dahinter, Figuren immer vorn (unter sich nach Fußlinie).
     Bei gleicher Fußlinie steht die Figur vor dem Stück (sie steht an der Kante, nicht dahinter); sonst entscheidet die Reihenfolge der Eingabe (stabil). */
  function ordnen(dinge,an=true){
    const rang=d=>d.art==='stueck'?0:1;
    const f=d=>zahl(d.fuss,0);
    const liste=dinge.map((d,i)=>({d,i}));
    liste.sort((a,b)=>{
      if(!an&&rang(a.d)!==rang(b.d))return rang(a.d)-rang(b.d);
      return f(a.d)-f(b.d)||rang(a.d)-rang(b.d)||a.i-b.i});
    return liste.map(e=>e.d.id)}
  /* Welche Figuren liegen gerade hinter, welche vor einem Stück (ohne Rücksicht auf Überdeckung im Bild)? */
  const hinterStueck=(stueck,figuren)=>figuren.filter(g=>zahl(g.fuss,0)<zahl(stueck.fuss,0)).map(g=>g.id);

  /* ---------- Gehen ---------- */
  /* Ansicht einer Figur, die sich um (dx,dy) bewegt: steiler als etwa 31 Grad nach oben/unten: hinten/vorn, sonst links/rechts (wie im Tiefenraum des Spiels) */
  function ansicht(dx,dy,vorher='vorn'){
    if(Math.abs(dx)<1e-9&&Math.abs(dy)<1e-9)return vorher;
    if(Math.abs(dy)>Math.abs(dx)*.6)return dy<0?'hinten':'vorn';
    return dx<0?'links':'rechts'}
  /* Tempo (Einheiten der Bühne je Sekunde) einer Figur der Höhe h in Richtung (ux,uy), Länge 1: Grundtempo mal Höhe/20, in die Tiefe kürzer */
  const tempo=(h,ux,uy)=>GRUND_TEMPO*h/PROPORTION.HELD_BASIS*(Math.abs(ux)+Math.abs(uy)*TIEFE_STRECKUNG);
  /* Nummer des Einzelbilds nach der gelaufenen Bodenstrecke (Grundmaß-Einheiten, Kind 20 hoch): ein Durchlauf je schritt, bilder Bilder */
  function bildNr(strecke,schritt,bilder){
    const u=strecke/schritt,a=u-Math.floor(u);
    return Math.min(bilder-1,Math.floor(a*bilder))}
  /* Ein Schritt zum Ziel: dt Sekunden, Höhe h der Figur; Grenzen {x:[a,b],y:[a,b]} halten sie im Bild. Rückgabe {x,y,dx,dy,da,bodenstrecke} */
  function gehen(pos,ziel,dt,h,grenzen){
    const z={x:klemme(ziel.x,grenzen.x[0],grenzen.x[1]),y:klemme(ziel.y,grenzen.y[0],grenzen.y[1])};
    const vx=z.x-pos.x,vy=z.y-pos.y,L=Math.hypot(vx,vy);
    if(L<1e-6)return{x:pos.x,y:pos.y,dx:0,dy:0,da:true,boden:0};
    const t=tempo(h,vx/L,vy/L),s=Math.min(L,t*dt);
    const dx=vx/L*s,dy=vy/L*s;
    /* Bodenstrecke wie im Spiel: Strecke im Bild durch (Höhe/20); der Gang in die Tiefe zählt nur halb (TIEFE_STRECKUNG), weil er im Bild kürzer aussieht */
    const boden=Math.hypot(dx,dy*TIEFE_STRECKUNG)/(h/PROPORTION.HELD_BASIS);
    return{x:pos.x+dx,y:pos.y+dy,dx,dy,da:s>=L-1e-9,boden}}
  /* Pfad (Liste von Punkten) abgehen: Rückgabe wie gehen plus den neuen Index; wer das Ende erreicht, steht dort */
  function wegFolgen(pos,weg,i,dt,h,grenzen){
    if(i>=weg.length)return{x:pos.x,y:pos.y,dx:0,dy:0,da:true,boden:0,i};
    const r=gehen(pos,weg[i],dt,h,grenzen);
    return r.da?{...r,i:i+1,da:i+1>=weg.length}:{...r,i,da:false}}
  /* Pips Ziel hinter dem Kind: seitlich versetzt gegen die Gehrichtung, auf ähnlicher Höhe */
  function pipZiel(kind,richtung,hKind){
    const f=hKind/PROPORTION.HELD_BASIS,a=PIP_ABSTAND*f;
    return{x:kind.x-(richtung<0?-1:1)*a,y:kind.y}}

  /* ---------- Werte in der Adresse ---------- */
  const SZENEN_IDS=['probe','buch'],KINDER=['maedchen','junge'],HINTERGRUENDE=['loch','fuell','ganz'];
  function werteLesen(suche,regler){
    const p=new URLSearchParams(suche),w={szene:'probe',kind:'maedchen',sort:true,linien:false,hinter:'loch',aus:[],f:{}};
    const s=p.get('s');if(SZENEN_IDS.includes(s))w.szene=s;
    const k=p.get('k');if(KINDER.includes(k))w.kind=k;
    if(p.get('so')==='aus')w.sort=false;
    if(p.get('l')==='1')w.linien=true;
    const h=p.get('h');if(HINTERGRUENDE.includes(h))w.hinter=h;
    const a=p.get('x');if(a)w.aus=a.split(',').filter(Boolean);
    const f=p.get('f');
    if(f)for(const t of f.split(',')){const[id,v]=t.split(':'),n=Number(v);if(id&&Number.isFinite(n)&&(!regler||regler[id]))w.f[id]=klemme(n,regler?regler[id].min:0,regler?regler[id].max:100)}
    return w}
  function werteSchreiben(w){
    const p=new URLSearchParams();
    p.set('s',w.szene);p.set('k',w.kind);if(!w.sort)p.set('so','aus');if(w.linien)p.set('l','1');if(w.hinter!=='loch')p.set('h',w.hinter);
    if(w.aus&&w.aus.length)p.set('x',w.aus.join(','));
    const f=Object.keys(w.f||{});if(f.length)p.set('f',f.map(k=>k+':'+w.f[k]).join(','));
    return '?'+p.toString().replace(/%2C/g,',').replace(/%3A/g,':')}
  const komma=n=>String(Math.round(n*10)/10).replace('.',',');
  const HINTER_NAME={loch:'ausgeblendete Stücke: Loch',fuell:'ausgeblendete Stücke: grob aufgefüllt',ganz:'ausgeblendete Stücke: Bild bleibt'};
  /* Text zum Kopieren: Fußlinien in Einheiten der Bühne (y, 0 oben, 100 unten) und als Datum für den Raum */
  function werteText(w,szeneName,reglerListe){
    const zeilen=['Bildebenen (Werkstatt): '+szeneName+', Kind: '+(w.kind==='junge'?'Junge':'Mädchen'),
      'Sortieren nach Fußlinie: '+(w.sort?'an':'aus (wie heute)')+', Hintergrund: '+HINTER_NAME[w.hinter],
      'Fußlinien (y): '+reglerListe.map(r=>r.name+' '+komma(w.f[r.id]!==undefined?w.f[r.id]:r.vor)).join('; ')];
    if(w.aus&&w.aus.length)zeilen.push('Ausgeblendet: '+w.aus.join(', '));
    return zeilen.join('\n')}

  return{BILD,PROPORTION,GRUND_TEMPO,TIEFE_STRECKUNG,PIP_ABSTAND,EINHEIT_PRO_PX,RAND,SZENEN_IDS,KINDER,HINTERGRUENDE,
    klemme,pxX,pxY,rechteck,massstab,skala,hoeheKind,hoehePip,hoeheErwachsen,ordnen,hinterStueck,ansicht,tempo,bildNr,gehen,wegFolgen,pipZiel,
    werteLesen,werteSchreiben,werteText,komma}
})();
if(typeof module!=='undefined')module.exports=Ebenen;
