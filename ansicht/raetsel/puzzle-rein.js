"use strict";
/* Reine Rechenteile des Notenblatt-Puzzles (laufen in Node und im Browser; getestet in tests/werkstatt-puzzle.test.js). Das Spiel (ansicht/raetsel/notenblatt.js, puzzle-tisch.js) und die
   Werkstatt-Seite werkstatt/puzzle/ benutzen dieselbe Datei; sie lag bis zum Einbau (21.12.2026) in der Werkstatt.
   Längen in „Blatteinheiten“: das Blatt ist B mal H Einheiten groß, ein Linienabstand der Noten ist 3 Einheiten.
   Teile: 1. Das Blatt aufbauen (blattBauen, aus dem Notenbild des Spiels). 2. Zerreißen (zerreisse): grobe schräge Schnitte, darüber fransige Risslinien,
   an beiden Nachbarn dieselben Punkte. 3. Spielstand (neuesSpiel, streuen, verschiebe, drehe, rastern, fertig): Einrasten, Gruppen, Drehung.
   4. Werte in der Adresse (werteLesen, werteSchreiben, werteText; nur die Werkstatt).
   Enthält auf oberster Ebene: Puzzle (in Node: module.exports).
   Beim Laden: nichts; nur Deklarationen. */
const Puzzle=(()=>{
  const TAU=Math.PI*2;
  const klemme=(x,a,b)=>Math.max(a,Math.min(b,x));
  const zufall=seed=>{let a=(Math.floor(Math.abs(Number(seed)||0))+1)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};
  const zw=(r,a,b)=>a+(b-a)*r();

  /* ---------- Maße ---------- */
  const TISCH={b:844,h:354};            // Telefon quer: 844 mal 390 minus die Kopfleiste (36)
  const FUELL_B=.5,FUELL_H=.64;        // so viel vom Tisch füllt das ganze Blatt höchstens (Breite, Höhe)
  const MIN_PX=44;                      // kleinste Dicke eines Stücks am Telefon
  const massstab=(B,H,tisch)=>{const t=tisch||TISCH;return Math.min(FUELL_B*t.b/B,FUELL_H*t.h/H)}; // Pixel je Einheit
  const mindestDicke=(B,H)=>MIN_PX/massstab(B,H);

  /* ---------- Geometrie ---------- */
  const flaeche=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
  const schwerpunkt=p=>{let a=0,x=0,y=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],k=u[0]*v[1]-v[0]*u[1];a+=k;x+=(u[0]+v[0])*k;y+=(u[1]+v[1])*k}return a?[x/(3*a),y/(3*a)]:[p[0][0],p[0][1]]};
  const imPolygon=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
  const abstandStrecke=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?klemme(((x-a[0])*dx+(y-a[1])*dy)/l,0,1):0;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)};
  const abstandUmriss=(p,x,y)=>{let m=Infinity;for(let i=0;i<p.length;i++)m=Math.min(m,abstandStrecke(x,y,p[i],p[(i+1)%p.length]));return m};
  const kreuzt=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);return d1*d2<0&&d3*d4<0};
  const einfach=p=>{const n=p.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(kreuzt(p[i],p[(i+1)%n],p[j],p[(j+1)%n]))return false}return true};
  /* kleinste Breite eines konvexen Vielecks (Zangenmaß, kleinster Wert über alle Kantenrichtungen) */
  const minBreite=p=>{let m=Infinity;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-9)continue;let w=0;for(const q of p)w=Math.max(w,Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/l);m=Math.min(m,w)}return m};
  const minWinkel=p=>{let m=Infinity;const n=p.length;for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],w=Math.acos(klemme((u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1),-1,1));m=Math.min(m,w)}return m*180/Math.PI};

  /* ---------- 1. Das Blatt ---------- */
  const RAND_X=5,OBEN=10,UNTEN=10,SYS_ABSTAND=27,STAFF_OBEN=14,STAFF_H=12; // in SVG-Einheiten; Zeilen eines Blatts liegen 27 Einheiten untereinander (ein Linienabstand ist 3); OBEN: Papierrand bis zur ersten Linie
  const takteVon=(noten,takt)=>{
    const m=String(takt).match(/^(\d+)\/(\d+)$/),j=m?+m[1]*8/+m[2]:8,takte=[];let pos=0,akt=[];
    noten.forEach((n,i)=>{akt.push(i);pos+=n[1];if(Math.abs(pos-j*(takte.length+1))<1e-6){takte.push(akt);akt=[]}});
    if(akt.length)takte.push(akt);return takte};
  const blattHoehe=k=>OBEN+STAFF_H+(k-1)*SYS_ABSTAND+UNTEN;
  /* lang: {noten:[[Ton,Dauer,Zeichen]], takt, tonart} (werkstatt/puzzle/noten.js); notenbild: die Funktion des Spiels (ansicht/notenbild.js).
     Setzt so viele Takte vom Anfang auf das Blatt, wie auf 3 oder 4 Zeilen passen (Breite etwa das 1,6fache der Höhe). Rückgabe:
     {B,H,inhalt (SVG-Text der Zeilen), punkte (Tintenpunkte), notenPunkte (je Eintrag, Pausen null), systeme:[[Einträge]], takte, noten} */
  function blattBauen(lang,notenbild,opt){
    const o=opt||{},ziel=o.seitenverhaeltnis||1.75,tonart=lang.tonart||0,alle=lang.noten,takte=takteVon(alle,lang.takt);
    const memo={};
    const svgVon=(i,j,erste,letzte,breite)=>{
      const idx=takte.slice(i,j).flat();
      return{idx,svg:notenbild(idx.map(x=>alle[x]),lang.takt,null,{schluessel:true,taktangabe:erste,tonart,taktstriche:true,schluss:letzte,breite,vorBindung:i>0&&bindungEnde(i-1)})}};
    const natBreite=(i,j,erste,letzte)=>{const k=i+','+j+','+(erste?1:0)+','+(letzte?1:0);return memo[k]||(memo[k]=+svgVon(i,j,erste,letzte).svg.match(/viewBox="0 0 ([\d.]+) 40"/)[1])};
    /* Ein gebundener Ton über den Zeilenwechsel bekommt einen kurzen Bogen am Zeilenende und am Anfang der nächsten Zeile */
    const bindungEnde=t=>{const l=alle[takte[t][takte[t].length-1]];return l&&typeof l[2]==='string'&&l[2].includes('b')};
    /* Die ersten nb Takte auf k Zeilen: gleich viele Takte je Zeile (höchstens einer Unterschied), Umbruch nie hinter einem gebundenen Takt; unter den Verteilungen
       die mit der kleinsten größten Zeilenbreite. Rückgabe {w, teil: Enden der Zeilen} oder null. */
    const teilen=(nb,k)=>{
      const lo=Math.max(1,Math.floor(nb/k)-1),hi=Math.ceil(nb/k)+1;let best=null;
      const rek=(i,q,teil)=>{
        if(q===k){if(i===nb){
          const zahlen=teil.map((j,x)=>j-(x?teil[x-1]:0)),streu=Math.max(...zahlen)-Math.min(...zahlen);
          let w=0;teil.forEach((j,x)=>{w=Math.max(w,natBreite(x?teil[x-1]:0,j,x===0,j===nb))});
          if(!best||streu<best.streu||(streu===best.streu&&w<best.w))best={w,teil:teil.slice(),streu}}return}
        for(let n=lo;n<=hi&&i+n<=nb-(k-q-1);n++){
          const j=i+n;
          teil.push(j);rek(j,q+1,teil);teil.pop()}};
      rek(0,0,[]);return best};
    let waehle=null;
    const minSkala=o.minSkala||2.0,maxAspekt=o.maxAspekt||2.2;
    for(const k of o.zeilen||[3,4]){
      const kk=Math.min(k,takte.length),H=blattHoehe(kk);
      for(let nb=takte.length;nb>=kk;nb--){
        const r=teilen(nb,kk);if(!r||r.streu>1)continue;   // gleichmäßig: höchstens ein Takt Unterschied zwischen den Zeilen
        const B=Math.ceil(r.w)+2*RAND_X,sk=massstab(B,H),n=takte.slice(0,nb).flat().filter(x=>alle[x][0]!=='r').length;
        if(sk<minSkala||B/H>maxAspekt)continue;
        if(!waehle||n>waehle.n||(n===waehle.n&&sk>waehle.sk))waehle={k:kk,nb,r,n,H,sk};
        break}}
    if(!waehle){const kk=Math.min(3,takte.length);let nb=takte.length,r=null;while(nb>kk&&!(r=teilen(nb,kk)))nb--;r=r||teilen(nb,kk);waehle={k:kk,nb,r,n:0,H:blattHoehe(kk)}}
    const{k,nb,r}=waehle,grenzen=[0,...r.teil],W=r.w,B=Math.ceil(W)+2*RAND_X,H=blattHoehe(k);
    let inhalt='';const punkte=[],notenPunkte=new Array(alle.length).fill(null),systeme=[];
    for(let s=0;s<k;s++){
      const i=grenzen[s],j=grenzen[s+1],erste=s===0,letzte=s===k-1,nat=natBreite(i,j,erste,letzte);
      const dehnen=!letzte||nat>=.5*W;                // jede Zeile füllt die Breite; nur eine sehr kurze letzte Zeile bleibt, wie sie ist
      const{idx,svg}=svgVon(i,j,erste,letzte,dehnen?W:undefined),y0=OBEN-STAFF_OBEN+s*SYS_ABSTAND;
      inhalt+=`<g transform="translate(${RAND_X} ${y0})">${svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</g>`;
      systeme.push(idx);
      let n=0;const naechste=()=>{while(n<idx.length&&alle[idx[n]][0]==='r')n++;return idx[n++]};
      for(const m of svg.matchAll(/<ellipse class="n[^"]*" cx="([\d.]+)" cy="([\d.-]+)"/g)){const e=naechste(),p={x:RAND_X+ +m[1],y:y0+ +m[2],art:'note'};punkte.push(p);notenPunkte[e]=p}
      for(const m of svg.matchAll(/<path class="(?:sl|tk|vorz|paus|tz)"[^>]*translate\(([\d.-]+) ([\d.-]+)\)/g))punkte.push({x:RAND_X+ +m[1],y:y0+ +m[2],art:'zeichen'});
      for(const m of svg.matchAll(/<line class="tl" x1="([\d.]+)"[^>]*y1="([\d.-]+)" y2="([\d.-]+)"/g))punkte.push({x:RAND_X+ +m[1],y:y0+(+m[2]+ +m[3])/2,art:'strich'})}
    return{B,H,inhalt,punkte,notenPunkte,systeme,takte:nb,noten:takte.slice(0,nb).flat().filter(i=>alle[i][0]!=='r').length,zeilen:k,lang}}

  /* ---------- 2. Zerreißen ---------- */
  /* Grobe Form: ein Rechteck wird wiederholt von einer schrägen Geraden geteilt (Vielecke mit Kantenmarke: -1 = Blattrand, sonst Nummer des Risses). */
  const teileVieleck=(poly,nx,ny,d,riss)=>{
    const A=[],Bv=[],schn=[],n=poly.length;
    for(let i=0;i<n;i++){
      const p=poly[i],q=poly[(i+1)%n],sp=nx*p.x+ny*p.y-d,sq=nx*q.x+ny*q.y-d;
      if(Math.abs(sp)<1e-7||Math.abs(sq)<1e-7)return null;
      (sp>0?A:Bv).push({x:p.x,y:p.y,tag:p.tag});
      if(sp*sq<0){
        const t=sp/(sp-sq),I={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};
        schn.push({x:I.x,y:I.y,tag:p.tag});
        (sp>0?A:Bv).push({x:I.x,y:I.y,tag:riss});
        (sp>0?Bv:A).push({x:I.x,y:I.y,tag:p.tag})}}
    if(schn.length!==2||A.length<3||Bv.length<3)return null;
    return{A,B:Bv,schnitt:schn}};
  const arr=p=>p.map(v=>[v.x,v.y]);
  const parameter=(riss,x,y)=>{const dx=riss.b.x-riss.a.x,dy=riss.b.y-riss.a.y;return((x-riss.a.x)*dx+(y-riss.a.y)*dy)/(dx*dx+dy*dy)};

  function grobTeilen(B,H,n,r,mind){
    const polys=[{poly:[{x:0,y:0,tag:-1},{x:B,y:0,tag:-1},{x:B,y:H,tag:-1},{x:0,y:H,tag:-1}],flaeche:B*H}];
    const risse=[],gesamt=B*H;
    while(polys.length<n){
      polys.sort((a,b)=>b.flaeche-a.flaeche);
      const P=polys[0];let best=null;
      for(let versuch=0;versuch<160&&!best;versuch++){
        const lock=versuch>=80?.8:1,winkelMin=versuch>=80?22:28;
        const phi=(r()<.5?zw(r,20,70):zw(r,110,160))*Math.PI/180,nx=-Math.sin(phi),ny=Math.cos(phi);
        const ds=P.poly.map(v=>nx*v.x+ny*v.y),lo=Math.min(...ds),hi=Math.max(...ds),ziel=zw(r,.3,.7)*P.flaeche;
        let a=lo+1e-3,b=hi-1e-3,d=(a+b)/2;
        for(let k=0;k<30;k++){d=(a+b)/2;const tl=teileVieleck(P.poly,nx,ny,d,risse.length);if(!tl)break;if(Math.abs(flaeche(arr(tl.A)))>ziel)a=d;else b=d}
        const tl=teileVieleck(P.poly,nx,ny,d,risse.length);if(!tl)continue;
        const fA=Math.abs(flaeche(arr(tl.A))),fB=Math.abs(flaeche(arr(tl.B))),amin=.5*gesamt/n;
        if(fA<amin||fB<amin)continue;
        if(minBreite(arr(tl.A))<mind*lock||minBreite(arr(tl.B))<mind*lock)continue;
        if(minWinkel(arr(tl.A))<winkelMin||minWinkel(arr(tl.B))<winkelMin)continue;
        best={tl,fA,fB}}
      if(!best)return null;
      const{tl}=best,[s0,s1]=tl.schnitt;
      /* Endpunkte des Risses: auf welcher Kante (Marke) sie liegen, und wo */
      const riss={id:risse.length,a:{x:s0.x,y:s0.y},b:{x:s1.x,y:s1.y},ea:s0.tag,eb:s1.tag,ta:null,tb:null,forciert:[]};
      if(s0.tag>=0){riss.ta=parameter(risse[s0.tag],s0.x,s0.y);risse[s0.tag].forciert.push(riss.ta)}
      if(s1.tag>=0){riss.tb=parameter(risse[s1.tag],s1.x,s1.y);risse[s1.tag].forciert.push(riss.tb)}
      risse.push(riss);
      polys.shift();polys.push({poly:tl.A,flaeche:best.fA},{poly:tl.B,flaeche:best.fB})}
    return{polys,risse}}

  /* Fransige Risslinien: jeder Riss bekommt eine Folge von Punkten {x,y,t}; an den Stellen, wo spätere Risse enden (forciert), liegen Punkte mit genau diesem t.
     Ein Riss, der auf einem anderen endet, beginnt an dessen Punkt. */
  function rissLinien(risse,r,staerke){
    const st=staerke==null?1:staerke;
    risse.forEach(c=>{
      const punktAuf=(tag,t,fallback)=>{if(tag<0)return fallback;const v=risse[tag].linie.find(p=>Math.abs(p.t-t)<1e-12);return v?{x:v.x,y:v.y}:fallback};
      const A=punktAuf(c.ea,c.ta,c.a),B=punktAuf(c.eb,c.tb,c.b),L=Math.hypot(B.x-A.x,B.y-A.y),dx=(B.x-A.x)/L,dy=(B.y-A.y)/L;
      const feste=[...new Set(c.forciert)].sort((a,b)=>a-b).filter(t=>t>1e-9&&t<1-1e-9);
      const ts=[0];let t=0;
      for(;;){
        t+=zw(r,.7,1.9)/L;
        if(t>=1-.8/L)break;
        if(feste.some(f=>Math.abs(f-t)<.7/L))continue;
        ts.push(t)}
      ts.push(...feste,1);ts.sort((a,b)=>a-b);
      const l1=zw(r,20,30),l2=zw(r,9,13),l3=zw(r,3.5,5),p1=zw(r,0,TAU),p2=zw(r,0,TAU),p3=zw(r,0,TAU),a1=zw(r,.8,1.5)*st,a2=zw(r,.5,.9)*st,a3=zw(r,.25,.45)*st;
      let vz=r()<.5?1:-1;
      c.linie=ts.map(tt=>{
        const s=tt*L,w=klemme(Math.min(s,L-s)/5,0,1),glatt=w*w*(3-2*w);
        vz=r()<.8?-vz:vz;
        const off=glatt*(a1*Math.sin(s*TAU/l1+p1)+a2*Math.sin(s*TAU/l2+p2)+a3*Math.sin(s*TAU/l3+p3)+vz*zw(r,.12,.5)*st);
        return{x:A.x+dx*s-dy*off,y:A.y+dy*s+dx*off,t:tt}});
      c.linie[0].x=A.x;c.linie[0].y=A.y;c.linie[c.linie.length-1].x=B.x;c.linie[c.linie.length-1].y=B.y})}

  /* Umrisse der Stücke aus den groben Vielecken und den Risslinien */
  function umrisse(polys,risse){
    return polys.map(P=>{
      const v=P.poly,n=v.length,umriss=[],runs=[];
      for(let i=0;i<n;i++){
        const a=v[i],b=v[(i+1)%n];
        if(a.tag<0){umriss.push([a.x,a.y]);continue}
        const c=risse[a.tag],ta=parameter(c,a.x,a.y),tb=parameter(c,b.x,b.y);
        let kette=c.linie.filter(p=>p.t>=Math.min(ta,tb)-1e-12&&p.t<=Math.max(ta,tb)+1e-12);
        if(ta>tb)kette=kette.slice().reverse();
        const pts=kette.map(p=>[p.x,p.y]);
        pts.slice(0,-1).forEach(q=>umriss.push(q));runs.push(pts)}
      return{umriss,runs}})}

  const kanten=p=>{const s=new Set();for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ka=a[0]+','+a[1],kb=b[0]+','+b[1];s.add(ka<kb?ka+'|'+kb:kb+'|'+ka)}return s};

  /* zerreisse(B,H,n,seed,opt): opt.punkte = Tintenpunkte {x,y} des Blatts (jedes Stück soll einen enthalten), opt.mindest = kleinste Dicke eines Stücks.
     Rückgabe {B,H,n,seed,stuecke:[{id,umriss,risse,grob,flaeche,mitte,radius,nachbarn,tinte,dicke}],mindest,ohneTinte,kleinste} */
  function zerreisse(B,H,n,seed,opt){
    const o=opt||{},punkte=o.punkte||[],mind=o.mindest==null?mindestDicke(B,H):o.mindest;
    n=klemme(Math.round(n),2,24);
    let best=null;
    for(let versuch=0;versuch<120;versuch++){
      const r=zufall(Number(seed)*1000+versuch),g=grobTeilen(B,H,n,r,mind);if(!g)continue;
      let ur=null;
      for(let v=0;v<12&&!ur;v++){
        rissLinien(g.risse,zufall(Number(seed)*7919+versuch*131+v+5),v<6?1:.6);
        const u=umrisse(g.polys,g.risse);if(u.every(x=>einfach(x.umriss)))ur=u}
      if(!ur)continue;
      const leer=ur.filter(u=>!punkte.some(q=>imPolygon(u.umriss,q.x,q.y))).length;
      const kl=Math.min(...g.polys.map(p=>minBreite(arr(p.poly)))),wert=[leer,-Math.min(kl,mind)];
      if(!best||wert[0]<best.wert[0]||(wert[0]===best.wert[0]&&wert[1]<best.wert[1]))best={g,ur,wert};
      if(leer===0&&kl>=mind*.999)break}
    if(!best)throw new Error('Zerreißen gescheitert');
    const{g,ur}=best;
    const stuecke=ur.map((u,i)=>{
      const m=schwerpunkt(u.umriss),f=Math.abs(flaeche(u.umriss)),grob=arr(g.polys[i].poly);
      return{id:i,umriss:u.umriss,risse:u.runs,grob,flaeche:f,mitte:m,radius:Math.max(...u.umriss.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1]))),halb:[Math.max(...u.umriss.map(p=>Math.abs(p[0]-m[0]))),Math.max(...u.umriss.map(p=>Math.abs(p[1]-m[1])))],
        nachbarn:[],tinte:punkte.filter(q=>imPolygon(u.umriss,q.x,q.y)).length,dicke:minBreite(grob)}});
    const ks=stuecke.map(s=>kanten(s.umriss));
    stuecke.forEach((s,i)=>stuecke.forEach((t,j)=>{if(i<j&&[...ks[i]].some(k=>ks[j].has(k))){s.nachbarn.push(j);t.nachbarn.push(i)}}));
    return{B,H,n,seed,stuecke,mindest:mind,ohneTinte:stuecke.filter(s=>!s.tinte).length,kleinste:Math.min(...stuecke.map(s=>s.dicke))}}

  /* ---------- 3. Spielstand ---------- */
  /* Lage eines Stücks: Punkt q des Blatts liegt in der Welt bei O + c + t + R(q - c), R = rot Vierteldrehungen im Uhrzeigersinn (y nach unten), c = Mitte des Stücks, t = (x,y). */
  const drehV=(rot,dx,dy)=>{switch(((rot%4)+4)%4){case 1:return[-dy,dx];case 2:return[-dx,-dy];case 3:return[dy,-dx];default:return[dx,dy]}};
  const weltPunkt=(sp,i,q)=>{const s=sp.teil.stuecke[i],p=sp.lage[i],d=drehV(p.rot,q[0]-s.mitte[0],q[1]-s.mitte[1]);return[sp.ursprung[0]+s.mitte[0]+p.x+d[0],sp.ursprung[1]+s.mitte[1]+p.y+d[1]]};
  const weltMitte=(sp,i)=>[sp.ursprung[0]+sp.teil.stuecke[i].mitte[0]+sp.lage[i].x,sp.ursprung[1]+sp.teil.stuecke[i].mitte[1]+sp.lage[i].y];
  const blattPunkt=(sp,i,w)=>{const s=sp.teil.stuecke[i],p=sp.lage[i],d=drehV(4-p.rot,w[0]-sp.ursprung[0]-s.mitte[0]-p.x,w[1]-sp.ursprung[1]-s.mitte[1]-p.y);return[s.mitte[0]+d[0],s.mitte[1]+d[1]]};
  const gruppeVon=(sp,i)=>sp.lage.map((p,k)=>k).filter(k=>sp.lage[k].gruppe===sp.lage[i].gruppe);
  const rahmenRechteck=sp=>[sp.ursprung[0],sp.ursprung[1],sp.ursprung[0]+sp.teil.B,sp.ursprung[1]+sp.teil.H];
  const rechteckAbstand=(p,r)=>Math.hypot(Math.max(r[0]-p[0],0,p[0]-r[2]),Math.max(r[1]-p[1],0,p[1]-r[3]));

  /* Stücke verstreut auf den Tisch legen: nichts liegt verdeckt (höchstens ein kleiner Rand überlappt), kein Paar passt schon, im Rahmen-Modus bleibt der Rahmen frei.
     Geprüft wird mit Probepunkten im Stück gegen die groben Vielecke der anderen. */
  function streuen(sp,seed){
    const r=zufall(Number(seed)*31+17),st=sp.teil.stuecke,W=sp.welt[0],Hh=sp.welt[1],rand=7;
    st.forEach((s,i)=>{sp.lage[i].rot=sp.stufe===2&&r()<.8?1+Math.floor(r()*3):0});
    const rahmen=sp.art==='rahmen'?rahmenRechteck(sp):null;
    const info=st.map((s,i)=>{
      const rot=sp.lage[i].rot,m=s.mitte,rel=q=>drehV(rot,q[0]-m[0],q[1]-m[1]);
      const poly=s.grob.map(rel),proben=[],schritt=Math.max(s.radius/4,3);
      for(let x=m[0]-s.radius;x<=m[0]+s.radius;x+=schritt)for(let y=m[1]-s.radius;y<=m[1]+s.radius;y+=schritt)if(imPolygon(s.grob,x,y))proben.push(rel([x,y]));
      if(!proben.length)proben.push([0,0]);
      const ur=s.umriss.map(rel);
      return{poly,ur,proben,hx:Math.max(...ur.map(q=>Math.abs(q[0]))),hy:Math.max(...ur.map(q=>Math.abs(q[1])))}});
    const innen=(proben,d,poly)=>proben.filter(q=>imPolygon(poly,q[0]+d[0],q[1]+d[1])).length/proben.length;
    const mitteHeim=i=>[sp.ursprung[0]+st[i].mitte[0],sp.ursprung[1]+st[i].mitte[1]];
    const reihe=st.map((s,i)=>i).sort((a,b)=>st[b].radius-st[a].radius),gesetzt=[];
    for(const i of reihe){
      const F=info[i];let ok=null,beste=null;
      for(let versuch=0;versuch<4000&&!ok;versuch++){
        const tol=.03; // frei genug: sofort nehmen; sonst bleibt das Beste von 4000 Versuchen
        const w=[zw(r,F.hx+rand,W-F.hx-rand),zw(r,F.hy+rand,Hh-F.hy-rand)];
        const h=mitteHeim(i),t=[w[0]-h[0],w[1]-h[1]];
        if(rahmen&&Math.hypot(t[0],t[1])<sp.fang*3)continue;
        if(sp.art==='frei'&&gesetzt.some(g=>st[i].nachbarn.includes(g.i)&&Math.hypot(t[0]-g.t[0],t[1]-g.t[1])<sp.fang*2.5))continue;
        let ov=0,verdeckt=false;
        for(const g of gesetzt){
          if(Math.hypot(g.w[0]-w[0],g.w[1]-w[1])>st[i].radius+st[g.i].radius)continue;
          /* keine Mitte unter einem anderen Stück: so bleibt jedes Stück zu greifen */
          if(imPolygon(info[g.i].ur,w[0]-g.w[0],w[1]-g.w[1])||imPolygon(F.ur,g.w[0]-w[0],g.w[1]-w[1])||abstandUmriss(info[g.i].ur,w[0]-g.w[0],w[1]-g.w[1])<4||abstandUmriss(F.ur,g.w[0]-w[0],g.w[1]-w[1])<4){verdeckt=true;break}}
        if(verdeckt)continue;
        if(rahmen)ov=Math.max(ov,.4*F.proben.filter(q=>w[0]+q[0]>rahmen[0]&&w[0]+q[0]<rahmen[2]&&w[1]+q[1]>rahmen[1]&&w[1]+q[1]<rahmen[3]).length/F.proben.length);
        for(const g of gesetzt){
          if(Math.hypot(g.w[0]-w[0],g.w[1]-w[1])>st[i].radius+st[g.i].radius)continue;
          ov=Math.max(ov,innen(F.proben,[w[0]-g.w[0],w[1]-g.w[1]],info[g.i].poly),innen(info[g.i].proben,[g.w[0]-w[0],g.w[1]-w[1]],F.poly))}
        if(!beste||ov<beste.ov)beste={i,w,t,ov};
        if(ov<=tol)ok={i,w,t}}
      gesetzt.push(ok||beste);
      sp.lage[i].x=(ok||beste).t[0];sp.lage[i].y=(ok||beste).t[1]}
    return sp}

  /* neuesSpiel(teil, opt): opt {stufe 1|2, art 'frei'|'rahmen', fang (Einheiten), welt:[b,h], seed} */
  function neuesSpiel(teil,opt){
    const o=opt||{},welt=o.welt||[teil.B*2.2,teil.H*2.2];
    const sp={teil,stufe:o.stufe===2?2:1,art:o.art==='rahmen'?'rahmen':'frei',fang:o.fang==null?.12*teil.H:o.fang,welt,
      ursprung:[(welt[0]-teil.B)/2,(welt[1]-teil.H)/2],lage:teil.stuecke.map((s,i)=>({rot:0,x:0,y:0,gruppe:i,fest:false})),fertig:false};
    return streuen(sp,o.seed==null?teil.seed:o.seed)}

  /* Gruppe um (dx,dy) verschieben, die Mitten bleiben im Tisch */
  function verschiebe(sp,i,dx,dy){
    if(sp.fertig||sp.lage[i].fest)return false;
    const g=gruppeVon(sp,i),m=6,pos=g.map(k=>weltMitte(sp,k));
    let ax=dx,ay=dy;
    const lo=Math.min(...pos.map(p=>p[0]+ax)),hi=Math.max(...pos.map(p=>p[0]+ax)),lo2=Math.min(...pos.map(p=>p[1]+ay)),hi2=Math.max(...pos.map(p=>p[1]+ay));
    if(lo<m)ax+=m-lo;if(hi>sp.welt[0]-m)ax-=hi-(sp.welt[0]-m);
    if(lo2<m)ay+=m-lo2;if(hi2>sp.welt[1]-m)ay-=hi2-(sp.welt[1]-m);
    g.forEach(k=>{sp.lage[k].x+=ax;sp.lage[k].y+=ay});return true}

  /* Ein Tipp dreht ein einzelnes Stück um eine Vierteldrehung (nur Stufe 2, nicht in einer Gruppe, nicht festgesetzt) */
  function drehe(sp,i){
    if(sp.fertig||sp.stufe!==2||sp.lage[i].fest||gruppeVon(sp,i).length>1)return false;
    sp.lage[i].rot=(sp.lage[i].rot+1)%4;return true}

  const fertigPruefen=sp=>{
    const L=sp.lage;
    sp.fertig=sp.art==='rahmen'?L.every(p=>p.fest):L.every(p=>p.gruppe===L[0].gruppe&&p.rot===0);
    return sp.fertig};
  /* Einrasten nach dem Loslassen des Stücks i (und seiner Gruppe). Rückgabe {gerastet, grund?:'fern'|'drehung'|'fertig', fertig, neu:[Stücke, die jetzt verbunden sind]} */
  function rastern(sp,i,fang){
    const F=fang==null?sp.fang:fang,L=sp.lage,st=sp.teil.stuecke;
    if(sp.fertig)return{gerastet:false,grund:'fertig',fertig:true,neu:[]};
    const G=gruppeVon(sp,i);
    if(G.some(k=>L[k].rot!==0))return{gerastet:false,grund:'drehung',fertig:false,neu:[]};
    if(sp.art==='rahmen'){
      if(L[i].fest)return{gerastet:false,grund:'fertig',fertig:false,neu:[]};
      if(Math.hypot(L[i].x,L[i].y)>F)return{gerastet:false,grund:'fern',fertig:false,neu:[]};
      L[i].x=0;L[i].y=0;L[i].fest=true;return{gerastet:true,fertig:fertigPruefen(sp),neu:[i]}}
    let best=null;
    for(const k of G)for(const j of st[k].nachbarn){
      if(G.includes(j)||L[j].rot!==0)continue;
      const dx=L[j].x-L[k].x,dy=L[j].y-L[k].y,d=Math.hypot(dx,dy);
      if(d<=F&&(!best||d<best.d))best={d,dx,dy}}
    if(!best){
      /* schon deckungsgleiche Nachbarn (zum Beispiel nach Tastaturschritten) auch ohne Verschiebung verbinden */
      const gl=G.some(k=>st[k].nachbarn.some(j=>!G.includes(j)&&L[j].rot===0&&Math.hypot(L[j].x-L[k].x,L[j].y-L[k].y)<1e-6));
      if(!gl)return{gerastet:false,grund:'fern',fertig:false,neu:[]}}
    else G.forEach(k=>{L[k].x+=best.dx;L[k].y+=best.dy});
    const neu=new Set(G);let verbunden=false;
    for(const k of G)for(const j of st[k].nachbarn){
      if(L[j].gruppe===L[i].gruppe||L[j].rot!==0)continue;
      if(Math.hypot(L[j].x-L[k].x,L[j].y-L[k].y)<1e-6){const alt=L[j].gruppe;L.forEach(p=>{if(p.gruppe===alt)p.gruppe=L[i].gruppe});verbunden=true}}
    gruppeVon(sp,i).forEach(k=>neu.add(k));
    return{gerastet:verbunden,fertig:fertigPruefen(sp),neu:[...neu]}}

  /* Wer liegt an diesem Punkt der Welt obenauf? z = Stapel von unten nach oben; weich: Finger-Spielraum in Einheiten */
  function treffer(sp,z,w,weich){
    for(let k=z.length-1;k>=0;k--){const i=z[k],q=blattPunkt(sp,i,w);if(imPolygon(sp.teil.stuecke[i].umriss,q[0],q[1]))return i}
    if(weich>0){let best=null;for(let k=z.length-1;k>=0;k--){const i=z[k],q=blattPunkt(sp,i,w),d=abstandUmriss(sp.teil.stuecke[i].umriss,q[0],q[1]);if(d<=weich&&(!best||d<best.d))best={i,d}}return best?best.i:-1}
    return -1}

  /* Lage am Blatt in Worten, erst nach dem Einrasten genannt */
  function ortText(teil,i){
    const m=teil.stuecke[i].mitte,sx=m[0]/teil.B,sy=m[1]/teil.H,sp=sx<1/3?0:sx>2/3?2:1,ze=sy<1/3?0:sy>2/3?2:1;
    const t=[['oben links','oben in der Mitte','oben rechts'],['links in der Mitte','in der Mitte','rechts in der Mitte'],['unten links','unten in der Mitte','unten rechts']][ze][sp];
    return t+' am Blatt'}

  /* Der Tisch füllt den Raum nach Maß: Welt in Einheiten und Pixel je Einheit */
  function weltFuer(teil,breitePx,hoehePx,art){
    const f=art==='rahmen'?.88:1,sc=f*Math.min(FUELL_B*breitePx/teil.B,FUELL_H*hoehePx/teil.H);
    return[breitePx/sc,hoehePx/sc,sc]}

  /* ---------- 4. Werte in der Adresse ---------- */
  const VOR={blatt:'b2',n:6,stufe:1,art:'frei',fang:12,seed:1,zw:'aus'};
  const ARTEN=['frei','rahmen'],ZWEGE=['aus','summen'];
  const zahlWert=(v,a,b,d)=>{const x=parseInt(v,10);return Number.isFinite(x)?klemme(x,a,b):d};
  function werteLesen(suche,gueltigeBlaetter){
    const p=new URLSearchParams(suche||''),bl=gueltigeBlaetter||['b1','b2','b3','b4','b5','b6','b7','b8'];
    return{blatt:bl.includes(p.get('blatt'))?p.get('blatt'):VOR.blatt,n:zahlWert(p.get('n'),4,10,VOR.n),stufe:zahlWert(p.get('stufe'),1,2,VOR.stufe),
      art:ARTEN.includes(p.get('art'))?p.get('art'):VOR.art,fang:zahlWert(p.get('fang'),2,30,VOR.fang),seed:zahlWert(p.get('seed'),0,999999,VOR.seed),zw:ZWEGE.includes(p.get('zw'))?p.get('zw'):VOR.zw}}
  function werteSchreiben(w){
    const p=new URLSearchParams();Object.keys(VOR).forEach(k=>{if(w[k]!==VOR[k])p.set(k,w[k])});return p.toString()}
  const ART_NAME={frei:'frei auf dem Tisch, Nachbarn rasten aneinander',rahmen:'mit blassem Rahmen, Stücke rasten an ihrem Platz'};
  function werteText(w,info){
    return['Notenblatt-Puzzle (Werkstatt): '+(info&&info.name?info.name:w.blatt),
      w.n+' Teile, Stufe '+w.stufe+(w.stufe===2?' (Stücke in Vierteldrehungen verdreht, ein Tipp dreht weiter)':' (nur schieben)'),
      'Einrasten: '+ART_NAME[w.art]+', Fangabstand '+w.fang+' Prozent der Blatthöhe',
      'Startzahl '+w.seed+', zweiter Weg: '+(w.zw==='summen'?'Pip summt, die Stücke leuchten':'aus')].join('\n')}

  return{zufall,klemme,flaeche,schwerpunkt,imPolygon,einfach,minBreite,minWinkel,abstandUmriss,TISCH,FUELL_B,FUELL_H,MIN_PX,massstab,mindestDicke,
    takteVon,blattBauen,zerreisse,neuesSpiel,streuen,verschiebe,drehe,rastern,treffer,ortText,weltFuer,weltPunkt,weltMitte,blattPunkt,gruppeVon,fertigPruefen,drehV,
    VOR,ARTEN,ZWEGE,werteLesen,werteSchreiben,werteText,kanten};
})();
if(typeof module!=='undefined')module.exports=Puzzle;
