/* Tests der Werkstatt „Bildebenen mit Tiefe“ (werkstatt/ebenen/: rein.js, daten.js, stuecke-daten.js, medien/): Zeichenreihenfolge nach Fußlinie, Größen wie im Spiel,
   Gehen, Adresse, Daten und Bilder. Ohne Browser. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=require('../tools/lade.js');
const{skala,PROPORTION,massstab,laufBildNr,LAUF_STREIFEN,STAND_BILD,RAEUME,figurHoehe}=L.lade(['skala','PROPORTION','massstab','laufBildNr','LAUF_STREIFEN','STAND_BILD','RAEUME','figurHoehe']);
const DIR=path.join(__dirname,'..','werkstatt','ebenen');
const E=require('../werkstatt/ebenen/rein.js');
global.EBENEN_STUECKE=require('../werkstatt/ebenen/stuecke-daten.js');
const DATEN=require('../werkstatt/ebenen/daten.js'),FIG=DATEN.figuren;
const nah=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ungleich '+b);
const stueck=(id,fuss)=>({id,art:'stueck',fuss}),figur=(id,fuss)=>({id,art:'figur',fuss});

/* ---------- Reihenfolge ---------- */
test('ordnen: von hinten nach vorn nach der Fußlinie, größeres y liegt weiter vorn',()=>{
  const d=[figur('kind',90),stueck('tresen',88),figur('haendler',84),stueck('lampen',95)];
  assert.deepEqual(E.ordnen(d),['haendler','tresen','kind','lampen']);
  assert.deepEqual(E.ordnen(d.slice().reverse()),['haendler','tresen','kind','lampen']);   // unabhängig von der Eingabereihenfolge
});
test('ordnen: gleiche Fußlinie, Figur steht vor dem Stück; gleiche Art bleibt in der Reihenfolge der Eingabe',()=>{
  assert.deepEqual(E.ordnen([figur('kind',88),stueck('tresen',88)]),['tresen','kind']);
  assert.deepEqual(E.ordnen([stueck('tresen',88),figur('kind',88)]),['tresen','kind']);
  assert.deepEqual(E.ordnen([figur('a',70),figur('b',70),figur('c',70)]),['a','b','c']);
  assert.deepEqual(E.ordnen([stueck('x',70),stueck('y',70)]),['x','y']);
  assert.deepEqual(E.ordnen([figur('b',70),figur('a',70)]),['b','a']);
});
test('ordnen aus: wie heute, alle Stücke dahinter, Figuren vorn (unter sich nach Fußlinie)',()=>{
  const d=[figur('kind',70),stueck('lampen',95),figur('pip',90),stueck('klavier',80)];
  assert.deepEqual(E.ordnen(d,false),['klavier','lampen','kind','pip']);   // Stücke unter sich nach Fußlinie, alle vor Figuren nie
  assert.deepEqual(E.ordnen(d,true),['kind','klavier','pip','lampen']);
});
test('ordnen: bewegt sich eine Figur, wechselt sie genau an der Fußlinie des Stücks die Seite',()=>{
  const lage=y=>E.ordnen([stueck('klavier',80),figur('kind',y)]);
  assert.deepEqual(lage(79.99),['kind','klavier']);       // dahinter: das Stück wird später gezeichnet
  assert.deepEqual(lage(80),['klavier','kind']);          // auf der Linie: davor (Gleichstand)
  assert.deepEqual(lage(80.01),['klavier','kind']);
  // ein Weg von hinten nach vorn: einmal dahinter, dann davor, nie zurück
  let seiten=[];for(let y=66;y<=99;y+=.5)seiten.push(E.ordnen([stueck('klavier',80),figur('kind',y)])[0]==='kind'?'hinter':'vor');
  const wechsel=seiten.filter((s,i)=>i&&s!==seiten[i-1]).length;assert.equal(wechsel,1);assert.equal(seiten[0],'hinter');assert.equal(seiten.at(-1),'vor');
});
test('ordnen: zwei bewegte Figuren und mehrere Stücke, jede Reihenfolge ist eine Sortierung nach (Fußlinie, Art, Eingabe)',()=>{
  for(let ky=66;ky<=99;ky+=3)for(let py=66;py<=99;py+=4){
    const d=[stueck('kiste',80),figur('kind',ky),stueck('lampen',95),figur('pip',py),stueck('tresen',88)];
    const r=E.ordnen(d),f=Object.fromEntries(d.map(x=>[x.id,x.fuss]));
    assert.equal(r.length,5);assert.equal(new Set(r).size,5);
    for(let i=1;i<r.length;i++)assert.ok(f[r[i-1]]<=f[r[i]],r.join()+' '+JSON.stringify(f));
  }
});
test('ordnen: Eingaben bleiben unverändert, fehlende Fußlinie zählt als 0',()=>{
  const d=[figur('kind',90),stueck('x',undefined)];const kopie=JSON.stringify(d);
  assert.deepEqual(E.ordnen(d),['x','kind']);assert.equal(JSON.stringify(d),kopie);
});
test('hinterStueck: Figuren mit kleinerem y liegen dahinter',()=>{
  assert.deepEqual(E.hinterStueck(stueck('t',88),[figur('a',84),figur('b',88),figur('c',92)]),['a']);
});

/* ---------- Größen wie im Spiel ---------- */
test('skala und Proportionen sind die des Spiels (ansicht/rein.js)',()=>{
  assert.deepEqual(E.PROPORTION,PROPORTION);
  for(const m of [undefined,.6,.8,1,1.2,2.2,5,-1,NaN])for(const y of [50,64,70,84,88,92,93,99,undefined])nah(E.skala(y,m),skala(y,m));
  for(const m of [.8,1.2])nah(E.massstab(m),massstab(m));
});
test('Höhe der Figuren: Kind, Erwachsener und Pip wie figurHoehe im Spiel; Raum-Maßstäbe aus den Daten',()=>{
  const buch=RAEUME.buchladen,probe=RAEUME.probebuehne;
  assert.equal(DATEN.buch.massstab,buch.massstab);assert.equal(DATEN.probe.massstab,probe.massstab);
  nah(E.hoeheErwachsen(84,buch.massstab),figurHoehe({y:84},buch.massstab));
  nah(E.hoeheKind(93,probe.massstab),36);nah(E.hoehePip(93,probe.massstab),18);
});
test('Figurendaten stimmen mit LAUF_STREIFEN und STAND_BILD des Spiels überein',()=>{
  for(const id of ['maedchen','junge','pip']){
    const f=FIG[id],lauf=LAUF_STREIFEN[id],stand=STAND_BILD[id];
    for(const a of ['vorn','hinten','links','rechts']){
      assert.equal(f.lauf[a].b,lauf[a].b,id+' '+a);assert.equal(f.lauf[a].datei,'../../'+lauf[a].datei);assert.equal(lauf[a].bilder,8);assert.equal(lauf[a].h,640)}
    assert.equal(f.schritt,lauf.vorn.schritt);
    for(const a of ['vorn','hinten']){assert.equal(f.stand[a].bild,'../../'+stand[a].bild);assert.equal(f.stand[a].b,stand[a].b)}
    for(const d of [...Object.values(f.lauf).map(x=>x.datei),...Object.values(f.stand).map(x=>x.bild)])assert.ok(fs.existsSync(path.join(DIR,d)),d);
  }
});
test('bildNr wie laufBildNr des Spiels',()=>{
  for(let s=0;s<40;s+=.7)for(const sch of [8,12])assert.equal(E.bildNr(s,sch,8),laufBildNr(s,sch,8));
});

/* ---------- Bild und Bühne ---------- */
test('Bühne: Bild füllt die Höhe, links und rechts fehlen je 9,636 Einheiten (slice wie im Spiel)',()=>{
  nah(E.RAND,(1280*100/714-160)/2);nah(E.RAND,9.636,1e-3);nah(E.pxY(714),100);nah(E.pxX(E.RAND/E.EINHEIT_PRO_PX),0);nah(E.pxX(1280-E.RAND/E.EINHEIT_PRO_PX),160);
  const r=E.rechteck([500,508,338,121]);nah(r.x,60.4,.05);nah(r.y,71.15,.01);nah(r.b,47.3,.05);nah(r.h,16.95,.01);
});

/* ---------- Gehen ---------- */
const G={x:[0,160],y:[0,100]};
test('ansicht: wie laufAnsicht im Tiefenraum (steiler als 0,6 mal waagrecht: hinten/vorn)',()=>{
  assert.equal(E.ansicht(5,0),'rechts');assert.equal(E.ansicht(-5,0),'links');assert.equal(E.ansicht(0,-3),'hinten');assert.equal(E.ansicht(0,3),'vorn');
  assert.equal(E.ansicht(5,2),'rechts');assert.equal(E.ansicht(5,4),'vorn');assert.equal(E.ansicht(0,0,'links'),'links');
});
test('gehen: kommt am Ziel an, Tempo wächst mit der Höhe, in die Tiefe langsamer, Grenzen halten im Bild',()=>{
  let p={x:10,y:90},n=0;
  while(n++<1000){const r=E.gehen(p,{x:60,y:90},.05,30,G);p={x:r.x,y:r.y};if(r.da)break}
  nah(p.x,60);nah(p.y,90);assert.ok(n<200);
  const q=E.gehen({x:0,y:50},{x:100,y:50},1,20,G),q2=E.gehen({x:0,y:50},{x:100,y:50},1,40,G);nah(q2.dx,2*q.dx);nah(q.dx,22);   // 22 Einheiten je Sekunde bei Höhe 20
  const t=E.gehen({x:0,y:50},{x:0,y:0},1,20,G);nah(Math.abs(t.dy),11);                                                        // die Hälfte in die Tiefe
  const g=E.gehen({x:150,y:80},{x:400,y:10},10,20,{x:[6,154],y:[66,99]});nah(g.x,154);nah(g.y,66);assert.equal(g.da,true);          // das Ziel außerhalb wird auf den Rand gelegt
});
test('gehen: Bodenstrecke wird in Grundmaß-Einheiten gezählt (Strecke geteilt durch Höhe/20)',()=>{
  const r=E.gehen({x:0,y:50},{x:100,y:50},1,40,G);nah(r.boden,r.dx/2);
  const t=E.gehen({x:0,y:50},{x:0,y:0},1,20,G);nah(t.boden,Math.abs(t.dy)*.5);
});
test('wegFolgen: geht Punkt für Punkt ab, am Ende ist da wahr',()=>{
  const weg=[{x:10,y:80},{x:10,y:90},{x:40,y:90}];let p={x:0,y:80},i=0,da=false,n=0;
  while(!da&&n++<5000){const r=E.wegFolgen(p,weg,i,.02,28,G);p={x:r.x,y:r.y};i=r.i;da=r.da}
  assert.equal(da,true);nah(p.x,40);nah(p.y,90);assert.equal(i,3);
});
test('pipZiel: Pip steht gegen die Gehrichtung, Abstand wie im Spiel (10,95 im Grundmaß)',()=>{
  const z=E.pipZiel({x:80,y:90},1,20);nah(z.x,80-10.95);nah(z.y,90);
  const z2=E.pipZiel({x:80,y:90},-1,40);nah(z2.x,80+21.9);
});

/* ---------- Adresse ---------- */
const REGLER={lampen:{min:60,max:100},tresen:{min:60,max:100}};
test('Werte: lesen, schreiben und zurücklesen; Unsinn wird verworfen oder begrenzt',()=>{
  const w=E.werteLesen('?s=buch&k=junge&so=aus&l=1&h=fuell&x=tresen&f=tresen:87.5,lampen:120,x:3',REGLER);
  assert.deepEqual(w,{szene:'buch',kind:'junge',sort:false,linien:true,hinter:'fuell',aus:['tresen'],f:{tresen:87.5,lampen:100}});
  assert.deepEqual(E.werteLesen(E.werteSchreiben(w),REGLER),w);
  const v=E.werteLesen('?s=weg&k=x&h=y&f=lampen:abc',REGLER);
  assert.deepEqual(v,{szene:'probe',kind:'maedchen',sort:true,linien:false,hinter:'loch',aus:[],f:{}});
  assert.equal(E.werteSchreiben(v),'?s=probe&k=maedchen');
});
test('werteText nennt Fußlinien mit Komma und die Sortierung',()=>{
  const t=E.werteText({szene:'probe',kind:'junge',sort:true,hinter:'loch',aus:[],f:{lampen:95.5}},'Probebühne',[{id:'lampen',name:'Fußlampen',vor:95},{id:'klavier',name:'Klavier',vor:80}]);
  assert.match(t,/Probebühne, Kind: Junge/);assert.match(t,/Fußlampen 95,5; Klavier 80/);assert.match(t,/Sortieren nach Fußlinie: an/);
});

/* ---------- Daten und Bilder ---------- */
function weboGroesse(datei){
  const b=fs.readFileSync(datei);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  const art=b.toString('ascii',12,16);
  if(art==='VP8X')return[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
  if(art==='VP8L'){const v=b.readUInt32LE(21);return[1+(v&0x3fff),1+((v>>14)&0x3fff)]}
  if(art==='VP8 ')return[b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
  throw new Error('WebP-Art '+art)}
test('stuecke-daten: jedes Stück hat Bild und Füllung, die Größe stimmt mit px überein, das Rechteck liegt im Szenenbild',()=>{
  for(const sz of Object.keys(EBENEN_STUECKE))for(const[id,s]of Object.entries(EBENEN_STUECKE[sz])){
    for(const f of [s.bild,s.fuell]){assert.ok(fs.existsSync(path.join(DIR,f)),f);const[w,h]=weboGroesse(path.join(DIR,f));assert.deepEqual([w,h],[s.px[2],s.px[3]],f)}
    assert.ok(s.px[0]>=0&&s.px[1]>=0&&s.px[0]+s.px[2]<=E.BILD.b&&s.px[1]+s.px[3]<=E.BILD.h,sz+' '+id);
  }
  const jpg=f=>{const b=fs.readFileSync(path.join(__dirname,'..',f));let i=2;while(i<b.length){if(b[i]!==0xFF){i++;continue}const m=b[i+1];if(m>=0xC0&&m<=0xC3)return[b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+b.readUInt16BE(i+2)}};
  assert.deepEqual(jpg('img/szenen/probebuehne.jpg'),[E.BILD.b,E.BILD.h]);assert.deepEqual(jpg('img/szenen/buchladen.jpg'),[E.BILD.b,E.BILD.h]);
});
test('Szenen: Regler, Stücke und Bilder passen zusammen; Voreinstellungen im erlaubten Bereich',()=>{
  for(const id of E.SZENEN_IDS){
    const s=DATEN[id],reg=new Set(s.regler.map(r=>r.id));
    assert.equal(reg.size,s.regler.length);
    for(const r of s.regler){assert.ok(r.vor>=r.min&&r.vor<=r.max);assert.ok(r.min>=0&&r.max<=100)}
    assert.ok(s.stuecke.length>0);for(const st of s.stuecke){assert.ok(reg.has(st.regler),st.id);assert.ok(st.px&&st.bild&&st.fuell)}
    assert.ok(fs.existsSync(path.join(DIR,s.bild)));
    assert.ok(s.start.x>=s.boden.x[0]&&s.start.x<=s.boden.x[1]&&s.start.y>=s.boden.y[0]&&s.start.y<=s.boden.y[1]);
    assert.ok(s.befund.length>0);
  }
});
test('Probebühne: die Fußlampen liegen auf dem Gang des Kindes im Spiel (y 93) immer davor; Klavier und Kiste stehen mit den Füßen bei y 80',()=>{
  const r=RAEUME.probebuehne,wegY=Math.max(...r.weg.map(p=>p[1]));
  const reg=Object.fromEntries(DATEN.probe.regler.map(x=>[x.id,x]));
  assert.ok(reg.lampen.vor>wegY);
  assert.deepEqual(E.ordnen([stueck('lampen',reg.lampen.vor),figur('kind',wegY)]),['kind','lampen']);
  nah(reg.klavier.vor,80);nah(reg.kiste.vor,80);
  // Lampensockel stehen bei y 93 bis 97 (Pixel 665 bis 692 von 714)
  for(const s of DATEN.probe.stuecke.filter(x=>x.regler==='lampen')){const unten=E.pxY(s.px[1]+s.px[3]);assert.ok(unten>=92.5&&unten<=97.5,s.id+' '+unten)}
});
test('Buchhandlung: Buchhändler hinter dem Tresen, ohne Abschneiden verdeckt; die Wege nehmen den Spalt rechts vom Tresen',()=>{
  const S=DATEN.buch,H=S.haendler,t=S.stuecke[0],fuss=S.regler[0].vor,r=E.rechteck(t.px),o=RAEUME.buchladen.orte.find(x=>x.id==='buchhaendler');
  assert.equal(o.figur,'buch');assert.deepEqual([H.platz.x,H.platz.y,H.bis],[o.figurBei[0].x,o.figurBei[0].y,o.figurBei[0].bis]);   // dieselbe Stelle wie im Spiel
  assert.deepEqual(E.ordnen([stueck('tresen',fuss),figur('haendler',H.platz.y)]),['haendler','tresen']);
  assert.ok(H.platz.y<fuss);
  // Höhe des Buchhändlers gegen die Platte: Platte (y 71) zwischen Hüfte und Brust (40 bis 65 Prozent der Höhe über den Füßen)
  const h=E.hoeheErwachsen(H.platz.y,S.massstab),anteil=(H.platz.y-H.bis)/h;assert.ok(anteil>.35&&anteil<.65,'Plattenhöhe '+anteil);
  // Weg zum Fenster und zurück: Wechsel von hinter zu vor dem Tresen nur rechts vom Tresen
  const rechtsEnde=r.x+r.b;
  for(const weg of [H.fenster,H.vorn]){
    let p=weg===H.fenster?H.platz:H.fenster.at(-1);
    for(const q of weg){if(q.pause)continue;
      if((p.y<fuss)!==(q.y<fuss)){const t=(fuss-p.y)/(q.y-p.y),x=p.x+(q.x-p.x)*t;assert.ok(x>rechtsEnde,'kreuzt den Tresen bei x '+x+' (Ende '+rechtsEnde+')')}
      p=q}}
  for(const q of [...H.regal,...H.fenster,...H.vorn].filter(q=>!q.pause)){assert.ok(q.x>=S.boden.x[0]&&q.x<=S.boden.x[1]&&q.y>=S.boden.y[0]&&q.y<=S.boden.y[1])}
  assert.ok(fs.existsSync(path.join(DIR,H.bild)));assert.deepEqual(weboGroesse(path.join(DIR,H.bild)),[H.b,H.h]);
});

/* ---------- Seiten ---------- */
test('Seite: Kopfzeilen, Skripte, Link in der Werkstatt, kein innerHTML',()=>{
  const html=fs.readFileSync(path.join(DIR,'index.html'),'utf8');
  assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  for(const s of ['rein.js','stuecke-daten.js','daten.js','ebenen.js'])assert.ok(html.includes('<script src="'+s+'">')&&fs.existsSync(path.join(DIR,s)),s);
  assert.ok(html.indexOf('rein.js')<html.indexOf('stuecke-daten.js')&&html.indexOf('stuecke-daten.js')<html.indexOf('daten.js"')&&html.indexOf('daten.js"')<html.indexOf('ebenen.js'));
  assert.doesNotMatch(html,/https?:\/\//);
  for(const f of ['rein.js','daten.js','ebenen.js'])assert.doesNotMatch(fs.readFileSync(path.join(DIR,f),'utf8'),/innerHTML|outerHTML|insertAdjacentHTML|document\.write/,f);
  assert.match(fs.readFileSync(path.join(__dirname,'..','werkstatt','index.html'),'utf8'),/<a href="ebenen\/">/);
});
