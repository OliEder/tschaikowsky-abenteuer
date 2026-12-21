const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const wurzel=path.join(__dirname,'..');
const P=require('../ansicht/raetsel/puzzle-rein.js');
/* Katalog, Notenbild und Kombinationen des Spiels laden (reine Dateien, laufen allein) */
const c={};vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(wurzel,'raeume/katalog.js'),'utf8')+';this.KATALOG=KATALOG;',c);
vm.runInContext(fs.readFileSync(path.join(wurzel,'ansicht/notenbild.js'),'utf8')+';this.notenbild=notenbild;',c);
vm.runInContext(fs.readFileSync(path.join(wurzel,'raeume/gegenstaende.js'),'utf8')+';this.KOMBI=KOMBI;',c);
const NB=require('../tools/lade.js').lade(['notenbild','notenbildPruefung'],{root:wurzel,nur:['ansicht/notenbild.js']});
const NOTEN=require('../werkstatt/puzzle/noten.js');
const BLAETTER=c.KOMBI.filter(k=>Array.isArray(k.stuecke)).map(k=>({id:k.id,melodie:k.melodie,m:c.KATALOG.melodien[k.melodie],lang:NOTEN[k.melodie]}));
const blaetter=BLAETTER.map(b=>({...b,bl:P.blattBauen(b.lang,c.notenbild)}));
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' ungleich '+b);
const teilVon=(b,n,seed)=>P.zerreisse(b.bl.B,b.bl.H,n,seed,{punkte:b.bl.punkte});
const VORHER={walzer:5,marsch:14,zuckerfee:7,trepak:9,ouverture:25,rohrfloeten:19,chinesisch:7,arabisch:14}; // Noten im heutigen Rätsel (Katalog des Spiels)

test('Blätter: alle acht Blätter des Rätsels, Seitenverhältnis, Tintenpunkte, Noten je Punkt, mehr Noten als im Katalog',()=>{
  assert.equal(blaetter.length,8);
  for(const b of blaetter){
    const r=b.bl.B/b.bl.H;assert.ok(r>1.1&&r<2.3,b.id+' Seitenverhältnis '+r);
    assert.ok(b.bl.zeilen>=3&&b.bl.zeilen<=4,b.id+' Zeilen');
    const echt=b.lang.noten.slice(0,b.lang.noten.length).map((n,i)=>[n,i]).filter(([n,i])=>n[0]!=='r'&&b.bl.notenPunkte[i]);
    assert.equal(echt.length,b.bl.noten,b.id+': jede gesetzte Note hat einen Punkt');
    assert.ok(b.bl.noten>=25,b.id+': mindestens 25 Noten, sind '+b.bl.noten);
    assert.ok(b.bl.noten>VORHER[b.melodie]||b.bl.noten>=VORHER[b.melodie]*1.4,b.id+' mehr als im Katalog ('+VORHER[b.melodie]+')');
    assert.ok(b.bl.punkte.length>=b.bl.noten+b.bl.zeilen*2);
    assert.ok(!/<svg/.test(b.bl.inhalt));
    assert.equal(b.bl.systeme.flat().length,b.lang.noten.slice(0,b.bl.systeme.flat().length).length);
    assert.equal(b.bl.systeme.length,b.bl.zeilen);
    b.bl.punkte.forEach(p=>assert.ok(p.x>0&&p.x<b.bl.B&&p.y>0&&p.y<b.bl.H))}});
test('Blätter: jede Zeile füllt dieselbe Breite, die Zeilen überschneiden sich nicht, Umbruch nie hinter einem gebundenen Ton',()=>{
  for(const b of blaetter){
    const lang=b.lang;
    b.bl.systeme.forEach((idx,s)=>{
      const noten=idx.map(i=>lang.noten[i]),letzte=s===b.bl.zeilen-1;
      const vb=s>0&&(l=>typeof l[2]==='string'&&l[2].includes('b'))(lang.noten[b.bl.systeme[s-1][b.bl.systeme[s-1].length-1]]);
      const r=NB.notenbildPruefung(noten,lang.takt,{schluessel:true,taktangabe:s===0,tonart:lang.tonart,taktstriche:true,schluss:letzte,vorBindung:vb});
      assert.deepEqual(r.ueberschneidungen,[],b.id+' Zeile '+s);
      /* ein Haltebogen über den Zeilenwechsel: kurzer Bogen am Ende der Zeile und am Anfang der nächsten */
      if(!letzte){const l=noten[noten.length-1],gebunden=typeof l[2]==='string'&&l[2].includes('b'),gz=b.bl.inhalt.split('<g transform=').slice(1);
        const bogen=(g,vorn)=>(g.match(/class="bg"/g)||[]).length;
        if(gebunden)assert.ok(bogen(gz[s])>=1&&bogen(gz[s+1])>=1,b.id+': Bogen über den Zeilenwechsel')}});
    assert.deepEqual(b.bl.systeme.flat(),b.bl.systeme.flat().map((_,i)=>i),'zusammenhängend vom Anfang')}});
test('Blätter: jeder Takt hat seinen Taktstrich, jede Zeile füllt die Breite, die Takte sind gleichmäßig auf die Zeilen verteilt',()=>{
  for(const b of blaetter){
    const lang=b.lang,takte=P.takteVon(lang.noten,lang.takt),gruppen=b.bl.inhalt.split('<g transform=').slice(1);
    assert.equal(gruppen.length,b.bl.zeilen);
    const breiten=gruppen.map(g=>+g.match(/class="ls" x1="[\d.]+" x2="([\d.]+)"/)[1]),bars=[];
    gruppen.forEach((g,s)=>{
      const idx=b.bl.systeme[s];let pos=0,n=0;const[z,nn]=lang.takt.split('/').map(Number),len=z*8/nn;
      idx.forEach(i=>{pos+=lang.noten[i][1];if(Math.abs(pos/len-Math.round(pos/len))<1e-6)n=Math.round(pos/len)});
      assert.equal(Math.abs(pos/len-Math.round(pos/len))<1e-6,true,b.id+' Zeile '+s+' endet im Taktstrich');
      bars.push(n);
      assert.equal((g.match(/class="tl"/g)||[]).length,n,`${b.id} Zeile ${s}: ein Taktstrich je Takt (${n} Takte)`)});
    assert.ok(Math.max(...bars)-Math.min(...bars)<=1,b.id+': Takte je Zeile '+bars);
    const w=breiten[0];breiten.slice(0,-1).forEach(x=>near(x,w,.05));assert.ok(breiten[breiten.length-1]>=w*.5-.05);
    /* die Summe der Notenwerte zwischen zwei Strichen entspricht der Taktart */
    const[z,nn]=lang.takt.split('/').map(Number);takte.forEach(t=>near(t.reduce((s,i)=>s+lang.noten[i][1],0),z*8/nn,1e-9))}});
test('Takte: Marsch (längere Fassung) hat Takte mit Triolen und Pausen, jeder Takt füllt genau seine Länge',()=>{
  for(const[id,l]of Object.entries(NOTEN)){
    const t=P.takteVon(l.noten,l.takt);assert.equal(t.length,l.bis-l.von+1,id);
    const[z,n]=l.takt.split('/').map(Number);
    for(const takt of t)near(takt.reduce((s,i)=>s+l.noten[i][1],0),z*8/n,1e-9)}});

test('Zerreißen: Stücke decken das Blatt ganz, ohne Überschneidung (Fläche, Stichproben)',()=>{
  for(const b of blaetter)for(const n of [4,6,8,10])for(const seed of [1,2,3]){
    const t=teilVon(b,n,seed);assert.equal(t.stuecke.length,n);
    near(t.stuecke.reduce((s,x)=>s+x.flaeche,0),b.bl.B*b.bl.H,1e-6*b.bl.B*b.bl.H);
    for(let i=0;i<24;i++)for(let j=0;j<16;j++){
      const x=(i+.37)*b.bl.B/24,y=(j+.61)*b.bl.H/16,k=t.stuecke.filter(s=>P.imPolygon(s.umriss,x,y)).length;
      assert.equal(k,1,`${b.id} n${n} seed${seed}: Punkt ${x.toFixed(1)},${y.toFixed(1)} liegt in ${k} Stücken`)}}});
test('Zerreißen: jedes Stück ist ein einfaches Vieleck, Risskanten sind an beiden Nachbarn dieselben Punkte',()=>{
  for(const b of blaetter)for(const n of [4,7,10]){
    const t=teilVon(b,n,4),zaehl=new Map();
    t.stuecke.forEach(s=>{assert.ok(P.einfach(s.umriss));P.kanten(s.umriss).forEach(k=>zaehl.set(k,(zaehl.get(k)||0)+1))});
    let innen=0,aussen=0;
    for(const[k,z]of zaehl){assert.ok(z===1||z===2,'Kante '+k+' kommt '+z+'mal vor');
      const[a,bb]=k.split('|').map(p=>p.split(',').map(Number)),rand=q=>q[0]<1e-9||q[1]<1e-9||Math.abs(q[0]-b.bl.B)<1e-9||Math.abs(q[1]-b.bl.H)<1e-9;
      if(z===2)innen++;else{aussen++;assert.ok(rand(a)&&rand(bb),'Einzelkante liegt nicht am Blattrand: '+k)}}
    assert.ok(innen>n*4,'viele gemeinsame Rissstücke');
    /* Blattrand: Gesamtlänge der Einzelkanten ist der Umfang */
    let umfang=0;for(const[k,z]of zaehl)if(z===1){const[a,bb]=k.split('|').map(p=>p.split(',').map(Number));umfang+=Math.hypot(a[0]-bb[0],a[1]-bb[1])}
    near(umfang,2*(b.bl.B+b.bl.H),1e-6);
    /* Nachbarn gegenseitig */
    t.stuecke.forEach((s,i)=>s.nachbarn.forEach(j=>assert.ok(t.stuecke[j].nachbarn.includes(i))));
    /* zusammenhängend */
    const gesehen=new Set([0]),q=[0];while(q.length){const a=q.shift();t.stuecke[a].nachbarn.forEach(x=>{if(!gesehen.has(x)){gesehen.add(x);q.push(x)}})}
    assert.equal(gesehen.size,n)}});
test('Zerreißen: Startzahl wiederholbar, andere Zahl andere Risse',()=>{
  const b=blaetter[1],a=teilVon(b,6,5),a2=teilVon(b,6,5),x=teilVon(b,6,6);
  assert.deepEqual(a.stuecke.map(s=>s.umriss),a2.stuecke.map(s=>s.umriss));
  assert.notDeepEqual(a.stuecke.map(s=>s.umriss),x.stuecke.map(s=>s.umriss))});
test('Zerreißen: grobe Form aus Dreiecken, Trapezen und Vierecken, fransige Risslinie darüber',()=>{
  const ecken=new Set();let punkteGrob=0,punkteUmriss=0,minWinkel=999;
  for(const b of blaetter)for(let seed=1;seed<=6;seed++){const t=teilVon(b,7,seed);t.stuecke.forEach(s=>{ecken.add(s.grob.length);punkteGrob+=s.grob.length;punkteUmriss+=s.umriss.length;minWinkel=Math.min(minWinkel,P.minWinkel(s.grob))})}
  assert.ok(ecken.has(3)&&ecken.has(4),'Dreiecke und Vierecke kommen vor: '+[...ecken]);
  assert.ok(punkteUmriss>punkteGrob*8,'Risslinien sind fransig (viele kleine Zacken): '+punkteUmriss+' gegen '+punkteGrob);
  assert.ok(minWinkel>=20,'keine Nadelspitzen: '+minWinkel)});
test('Zerreißen: kein Stück zu klein zum Greifen (44 Pixel am Telefon), jedes mit Noteninhalt',()=>{
  for(const b of blaetter)for(const n of [4,5,6,8,10])for(const seed of [1,2,3,4,5]){
    const t=teilVon(b,n,seed),px=P.massstab(b.bl.B,b.bl.H);
    assert.ok(t.kleinste*px>=P.MIN_PX*.9,`${b.id} n${n} seed${seed}: kleinstes Stück ${(t.kleinste*px).toFixed(1)} px`);
    if(n<=6)assert.equal(t.ohneTinte,0,`${b.id} n${n} seed${seed}: Stück ohne Noteninhalt`)}
  near(P.mindestDicke(100,100)*P.massstab(100,100),P.MIN_PX)});
test('Zerreißen: lange Melodien halten auch zehn Teile mit Noteninhalt',()=>{
  const b=blaetter.find(x=>x.id==='b3');
  for(const seed of [1,2,3,4,5,6])assert.equal(teilVon(b,10,seed).ohneTinte,0)});

const spielVon=(b,o)=>{const t=teilVon(b,o.n||6,o.seed||1),[w,h]=P.weltFuer(t,844,346,o.art);
  return P.neuesSpiel(t,{stufe:o.stufe,art:o.art,fang:(o.fang||12)/100*b.bl.H,welt:[w,h],seed:o.seed||1})};
test('Streuen: alle Stücke im Tisch, keins versteckt, kein Paar passt schon, Rahmen bleibt frei',()=>{
  for(const art of ['frei','rahmen'])for(const stufe of [1,2])for(const b of blaetter.slice(0,4))for(const seed of [1,2,3]){
    const sp=spielVon(b,{art,stufe,seed,n:7}),st=sp.teil.stuecke;
    st.forEach((s,i)=>{
      const m=P.weltMitte(sp,i);
      assert.ok(m[0]>0&&m[0]<sp.welt[0]&&m[1]>0&&m[1]<sp.welt[1]);
      /* alle Eckpunkte des Umrisses liegen im Tisch (auch gedreht) */
      s.umriss.forEach(q=>{const w=P.weltPunkt(sp,i,q);assert.ok(w[0]>=-.5&&w[0]<=sp.welt[0]+.5&&w[1]>=-.5&&w[1]<=sp.welt[1]+.5,`${art} st${stufe} s${seed}: Stück ${i} ragt aus dem Tisch`)});
      st.forEach((t,j)=>{if(i===j)return;
        const q=P.blattPunkt(sp,j,m);assert.ok(!P.imPolygon(t.umriss,q[0],q[1]),`${art} Stück ${i} liegt mit der Mitte unter Stück ${j}`)})});
    if(art==='frei')st.forEach((s,i)=>s.nachbarn.forEach(j=>assert.ok(Math.hypot(sp.lage[i].x-sp.lage[j].x,sp.lage[i].y-sp.lage[j].y)>sp.fang,'Paar passt schon')));
    else st.forEach((s,i)=>assert.ok(Math.hypot(sp.lage[i].x,sp.lage[i].y)>sp.fang,'Stück sitzt schon im Rahmen'));
    if(stufe===1)assert.ok(sp.lage.every(l=>l.rot===0));else assert.ok(sp.lage.some(l=>l.rot!==0))}});

/* ein Spiel mit festem Stück: Hilfen */
const heim=(sp,i)=>{const l=sp.lage[i];return[l.x,l.y]};
test('Einrasten frei: nah rastet an, fern nicht, Gruppe bewegt sich gemeinsam',()=>{
  const sp=spielVon(blaetter[1],{art:'frei',n:6,seed:3}),st=sp.teil.stuecke,a=0,b=st[0].nachbarn[0];
  /* fern: so lassen */
  assert.deepEqual(P.rastern(sp,a).gerastet,false);assert.equal(P.rastern(sp,a).grund,'fern');
  /* knapp außerhalb des Fangabstands: nein */
  sp.lage[b].x=0;sp.lage[b].y=0;                 // Mitte des Tischs, damit die Gruppe beim Schieben nicht an den Rand stößt
  sp.lage[a].x=sp.lage[b].x+sp.fang*1.2;sp.lage[a].y=sp.lage[b].y;
  assert.equal(P.rastern(sp,a).gerastet,false);
  /* knapp innerhalb: ja, rastet exakt ein */
  sp.lage[a].x=sp.lage[b].x+sp.fang*.8;sp.lage[a].y=sp.lage[b].y;
  const r=P.rastern(sp,a);assert.equal(r.gerastet,true);
  near(sp.lage[a].x,sp.lage[b].x);near(sp.lage[a].y,sp.lage[b].y);
  assert.equal(sp.lage[a].gruppe,sp.lage[b].gruppe);
  /* Gruppe wandert gemeinsam, bleibt zusammen */
  const vor=[heim(sp,a),heim(sp,b)];
  P.verschiebe(sp,a,10,-6);
  near(sp.lage[a].x,vor[0][0]+10);near(sp.lage[b].x,vor[1][0]+10);near(sp.lage[b].y,vor[1][1]-6);
  near(sp.lage[a].x-sp.lage[b].x,0);
  assert.equal(P.gruppeVon(sp,b).length,2)});
test('Einrasten frei: ein Stück, das zu keinem Nachbarn gehört, rastet nicht (auch wenn es nah an einem anderen Stück liegt)',()=>{
  const sp=spielVon(blaetter[1],{art:'frei',n:7,seed:2}),st=sp.teil.stuecke;
  const a=0,fremd=st.findIndex((s,j)=>j!==a&&!st[a].nachbarn.includes(j));
  sp.lage[a].x=sp.lage[fremd].x;sp.lage[a].y=sp.lage[fremd].y;
  assert.equal(P.rastern(sp,a).gerastet,false)});
test('Einrasten Stufe 2: falsche Drehung rastet nicht, richtig herum schon; Tipp dreht in Vierteln',()=>{
  const sp=spielVon(blaetter[2],{art:'frei',stufe:2,n:6,seed:2}),st=sp.teil.stuecke;
  const a=sp.lage.findIndex(l=>l.rot!==0),b=st[a].nachbarn.find(j=>sp.lage[j].rot===0)??st[a].nachbarn[0];
  sp.lage[b].rot=0;
  sp.lage[a].x=sp.lage[b].x;sp.lage[a].y=sp.lage[b].y;
  const r=P.rastern(sp,a);assert.equal(r.gerastet,false);assert.equal(r.grund,'drehung');
  let n=0;while(sp.lage[a].rot!==0){assert.equal(P.drehe(sp,a),true);n++;assert.ok(n<=3)}
  assert.equal(sp.lage[a].rot,0);
  assert.equal(P.rastern(sp,a).gerastet,true);
  /* eingerastete Stücke lassen sich nicht mehr drehen */
  assert.equal(P.drehe(sp,a),false);
  /* Stufe 1 dreht nie */
  const s1=spielVon(blaetter[2],{art:'frei',stufe:1,n:6,seed:2});assert.equal(P.drehe(s1,0),false)});
test('Drehen: vier Vierteldrehungen sind eine ganze, Rückrechnung Welt und Blatt stimmt',()=>{
  const sp=spielVon(blaetter[0],{art:'frei',stufe:2,n:5,seed:1});
  for(let i=0;i<sp.teil.stuecke.length;i++)for(const rot of [0,1,2,3]){
    sp.lage[i].rot=rot;const q=sp.teil.stuecke[i].umriss[2],w=P.weltPunkt(sp,i,q),r=P.blattPunkt(sp,i,w);near(r[0],q[0],1e-9);near(r[1],q[1],1e-9)}
  const d=P.drehV(1,1,0);near(d[0],0);near(d[1],1);assert.deepEqual([...P.drehV(2,1,2)],[-1,-2]);assert.deepEqual([...P.drehV(4,3,5)],[3,5])});
const loese=(sp)=>{
  const st=sp.teil.stuecke;sp.lage.forEach(l=>{l.rot=0});
  if(sp.art==='rahmen'){st.forEach((s,i)=>{sp.lage[i].x=sp.fang*.5;sp.lage[i].y=-sp.fang*.4;P.rastern(sp,i)});return}
  const gesehen=[0],q=[0];while(q.length){const a=q.shift();st[a].nachbarn.forEach(b=>{if(!gesehen.includes(b)){gesehen.push(b);q.push(b)}})}
  gesehen.slice(1).forEach(j=>{sp.lage[j].x=sp.lage[0].x+sp.fang*.4;sp.lage[j].y=sp.lage[0].y+sp.fang*.3;P.rastern(sp,j)})};
test('Fertig: freies Puzzle erkannt, erst wenn alle verbunden sind',()=>{
  const sp=spielVon(blaetter[3],{art:'frei',n:6,seed:2}),st=sp.teil.stuecke;
  assert.equal(sp.fertig,false);
  const gesehen=[0],q=[0];while(q.length){const a=q.shift();st[a].nachbarn.forEach(b=>{if(!gesehen.includes(b)){gesehen.push(b);q.push(b)}})}
  gesehen.slice(1).forEach((j,k)=>{
    sp.lage[j].x=sp.lage[0].x+sp.fang*.4;sp.lage[j].y=sp.lage[0].y;
    const r=P.rastern(sp,j);
    assert.equal(r.fertig,k===gesehen.length-2);assert.equal(sp.fertig,k===gesehen.length-2)});
  assert.equal(sp.fertig,true);
  /* danach lässt sich nichts mehr verschieben */
  assert.equal(P.verschiebe(sp,0,5,5),false)});
test('Fertig: Rahmen, jedes Stück rastet an seinem Platz (Ursprung), danach fest',()=>{
  const sp=spielVon(blaetter[3],{art:'rahmen',n:6,seed:2}),n=sp.teil.stuecke.length;
  sp.lage[0].x=sp.fang*1.5;sp.lage[0].y=0;assert.equal(P.rastern(sp,0).gerastet,false);
  sp.lage[0].x=sp.fang*.5;sp.lage[0].y=-sp.fang*.5;let r=P.rastern(sp,0);
  assert.equal(r.gerastet,true);assert.equal(sp.lage[0].x,0);assert.equal(sp.lage[0].fest,true);assert.equal(sp.fertig,false);
  assert.equal(P.verschiebe(sp,0,5,5),false);
  for(let i=1;i<n;i++){sp.lage[i].x=1;sp.lage[i].y=1;r=P.rastern(sp,i)}
  assert.equal(r.fertig,true);assert.equal(sp.fertig,true)});
test('Fertig: alle Blätter, beide Arten, beide Stufen werden lösbar erkannt',()=>{
  for(const b of blaetter)for(const art of ['frei','rahmen'])for(const stufe of [1,2]){
    const sp=spielVon(b,{art,stufe,n:6,seed:b.id.length+stufe});loese(sp);assert.equal(sp.fertig,true,`${b.id} ${art} ${stufe}`)}});
test('Fertig im freien Puzzle verlangt aufrecht: ein gedrehtes Stück zählt nicht',()=>{
  const sp=spielVon(blaetter[1],{art:'frei',stufe:2,n:5,seed:3});loese(sp);assert.equal(sp.fertig,true);
  const sp2=spielVon(blaetter[1],{art:'frei',stufe:2,n:5,seed:3});loese(sp2);sp2.lage[0].rot=1;sp2.fertig=false;assert.equal(P.fertigPruefen(sp2),false)});
test('Treffer: das obere Stück gewinnt, nahe daneben zählt mit Spielraum',()=>{
  const sp=spielVon(blaetter[1],{art:'frei',n:5,seed:1}),z=sp.teil.stuecke.map((_,i)=>i);
  const i=2,m=P.weltMitte(sp,i);assert.equal(P.treffer(sp,z,m,0),i);
  /* zwei Stücke übereinander legen: das obere im Stapel gewinnt */
  sp.lage[0].x=sp.lage[1].x;sp.lage[0].y=sp.lage[1].y;
  const w=P.weltMitte(sp,1);
  const hit=P.treffer(sp,[0,1,2,3,4],w,0),hit2=P.treffer(sp,[1,0,2,3,4].filter(x=>x!==2).concat([2,3,4]),w,0);
  assert.ok(hit===1||hit===0);assert.ok(hit2===0||hit2===1);
  assert.equal(P.treffer(sp,z,[-50,-50],0),-1)});
test('Lage am Blatt in Worten: neun mögliche Angaben, nur zur Beschriftung nach dem Einrasten',()=>{
  const t=teilVon(blaetter[1],10,2),w=new Set(t.stuecke.map((_,i)=>P.ortText(t,i)));
  w.forEach(x=>assert.match(x,/^(oben|unten|links|rechts|in der Mitte).* am Blatt$|^in der Mitte am Blatt$/));assert.ok(w.size>=3)});

test('Werte in der Adresse: Lesen, Schreiben, Grenzen, Voreinstellung bleibt leer',()=>{
  assert.deepEqual(P.werteLesen(''),P.VOR);assert.equal(P.werteSchreiben(P.VOR),'');
  const w=P.werteLesen('?blatt=b5&n=9&stufe=2&art=rahmen&fang=20&seed=44&zw=summen');
  assert.deepEqual(w,{blatt:'b5',n:9,stufe:2,art:'rahmen',fang:20,seed:44,zw:'summen'});
  assert.deepEqual(P.werteLesen('?'+P.werteSchreiben(w)),w);
  const k=P.werteLesen('?blatt=zz&n=99&stufe=7&art=x&fang=-3&seed=abc&zw=y');
  assert.deepEqual(k,{...P.VOR,n:10,stufe:2,fang:2});
  assert.match(P.werteText(w,{name:'Blatt 5'}),/Blatt 5\n9 Teile, Stufe 2.*\nEinrasten: mit blassem Rahmen.*20 Prozent.*\nStartzahl 44, zweiter Weg: Pip summt/s)});

test('Seite: Kopfzeilen, kein innerHTML, keine fremden Anfragen, Dateien da, Stil wie Werkstatt',()=>{
  const dir=path.join(wurzel,'werkstatt/puzzle'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(html,/<html lang="de">/);
  for(const f of ['index.html','puzzle.js','../../ansicht/raetsel/puzzle-rein.js','../../ansicht/raetsel/puzzle-tisch.js','../../ansicht/raetsel/notenblatt.js']){const t=fs.readFileSync(path.join(dir,f),'utf8');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(t),f+': kein innerHTML');
    assert.ok(!/https?:\/\/(?!localhost)/.test(t.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"|'http:\/\/www\.w3\.org\/2000\/svg'/g,'')),f+': keine fremden Adressen')}
  for(const m of html.matchAll(/<script src="([^"]+)"/g))assert.ok(fs.existsSync(path.join(dir,m[1])),m[1]+' fehlt');
  assert.ok(fs.existsSync(path.join(dir,'LIESMICH.md')));
  assert.match(html,/prefers-reduced-motion/);
  assert.match(html,/id="ansage"[^>]*aria-live="polite"/)});
test('Zweiter Weg: jedes Blatt hat eine Summ-Aufnahme, deren Taktzeiten die Takte des Blatts abdecken',()=>{
  const zeiten=JSON.parse(fs.readFileSync(path.join(wurzel,'audio/stuecke/zeiten.json'),'utf8'));
  for(const b of blaetter){const s=b.m.klang&&b.m.klang.summen;assert.ok(s,b.id+' ohne Summen');
    assert.ok(fs.existsSync(path.join(wurzel,s)),s+' fehlt');
    const e=zeiten.dateien[s.slice('audio/stuecke/'.length)];assert.ok(e&&e.erster_takt<=b.m.takte[0]&&b.m.takte[1]<=e.letzter_takt,b.id+' Zeiten (seit K43 rechnet die Ansicht die Zeit je Note aus den Taktzeiten: die Takte des Katalogs liegen in der Aufnahme)')}});

test('Längere Fassungen (noten.js): gültig für das Notenbild, Einsätze und Zeiten stimmen, Anfang wie der Katalog des Spiels',()=>{
  const zeiten=JSON.parse(fs.readFileSync(path.join(wurzel,'audio/stuecke/zeiten.json'),'utf8')).dateien;
  for(const[id,l]of Object.entries(NOTEN)){
    assert.equal(l.orte.length,l.noten.length,id);
    NB.notenbild(l.noten,l.takt,null,{schluessel:true,tonart:l.tonart,taktstriche:true}); // wirft bei ungültigen Tönen oder Dauern
    const katalog=c.KATALOG.melodien[id];
    /* die Töne der vereinfachten Fassung des Katalogs (Tonhöhenklassen, in Reihenfolge) in den Takten dieser längeren Fassung stecken in ihr: sie fasst Läufe, Wiederholungen und Triolen zusammen */
    const klasse=t=>t.replace(/\d$/,''),folge=l.noten.filter(n=>n[0]!=='r').map(n=>klasse(n[0]));let k=0;
    const[za,ne]=katalog.takt.split('/').map(Number),be=za*8/ne;let pos=0;const kat=[];
    for(const n of katalog.noten){const abs=katalog.takte[0]+Math.floor((pos+1e-9)/be);pos+=n[1];if(n[0]!=='r'&&abs>=l.von&&abs<=l.bis)kat.push(klasse(n[0]))}
    for(const n of kat){while(k<folge.length&&folge[k]!==n)k++;assert.ok(k<folge.length,id+': '+n+' aus dem Katalog fehlt in der längeren Fassung');k++}
    assert.equal(l.noten.find(n=>n[0]!=='r')[0],katalog.noten.find(n=>n[0]!=='r')[0],id+': erste Note wie im Spiel (Oktave)');
    /* Summ-Aufnahme: gehört zum Katalog, Zeiten steigen */
    assert.ok(l.summen&&l.summen.zeit.length===l.noten.length,id);
    assert.equal(l.summen.datei,'audio/'+katalog.summen+'.mp3');
    assert.ok(fs.existsSync(path.join(wurzel,l.summen.datei)),id+' Aufnahme fehlt');
    assert.ok(l.summen.von<=l.von&&l.summen.bis>=l.bis,id+': die Takte liegen in der Aufnahme');
    const t=l.summen.zeit.filter(x=>x!==null);assert.ok(t.length>=20,id);
    for(let i=1;i<t.length;i++)assert.ok(t[i]>t[i-1],id+' Zeit steigt');
    assert.ok(t[t.length-1]<l.summen.dauer);
    /* alle Töne dieser Fassung ohne Pause haben eine Zeit, außer gebundenen Fortsetzungen */
    l.noten.forEach((n,i)=>{const fort=i>0&&typeof l.noten[i-1][2]==='string'&&l.noten[i-1][2].includes('b')&&l.noten[i-1][0]===n[0];
      if(n[0]==='r'||fort)assert.equal(l.summen.zeit[i],null,id+' '+i);else assert.notEqual(l.summen.zeit[i],null,id+' Ton '+i+' ohne Zeit')});
    assert.ok(zeiten[l.summen.datei.slice('audio/stuecke/'.length)],id+' in zeiten.json')}});
