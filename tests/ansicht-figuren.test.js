/* Tests der reinen Teile des Laufens (ansicht/figuren.js, ansicht/rein.js: Gang in die Tiefe), ohne Browser. Auftrag A: Laufen. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=require('../tools/lade.js');
const{laufAnsicht,laufBildNr,laufStreifen,standBild,standAnsicht,LAUF_STREIFEN,STAND_BILD,massBei,kindHoeheBei,pipLageTiefe,PIP_VERSATZ,skala,PROPORTION,RAEUME,WELT,pipFolgen,pipLageAn,pipAbstand,pipAnfang,PIP_ABSTAND}=
  L.lade(['laufAnsicht','laufBildNr','laufStreifen','standBild','standAnsicht','LAUF_STREIFEN','STAND_BILD','massBei','kindHoeheBei','pipLageTiefe','PIP_VERSATZ','skala','PROPORTION','RAEUME','WELT','pipFolgen','pipLageAn','pipAbstand','pipAnfang','PIP_ABSTAND']);
const nah=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);
const ROOT=path.join(__dirname,'..');

test('laufAnsicht: quer nach dx, im Tiefenraum steile Wege hinten (nach oben) und vorn (nach unten)',()=>{
  assert.equal(laufAnsicht(1,0,false),'rechts');assert.equal(laufAnsicht(-1,0,false),'links');
  assert.equal(laufAnsicht(0,-1,true),'hinten');assert.equal(laufAnsicht(0,1,true),'vorn');
  assert.equal(laufAnsicht(.2,-1,true),'hinten');assert.equal(laufAnsicht(-.2,1,true),'vorn');
  assert.equal(laufAnsicht(1,-.3,true),'rechts');assert.equal(laufAnsicht(-1,.5,true),'links'); // flach: quer
  assert.equal(laufAnsicht(1,-.7,true),'hinten'); // steiler als 0,6: in die Tiefe
});
test('laufAnsicht: ohne Tiefenweg immer quer, ohne Bewegung bleibt die vorige Ansicht',()=>{
  assert.equal(laufAnsicht(.1,-5,false),'rechts');assert.equal(laufAnsicht(-.1,5,false),'links');
  assert.equal(laufAnsicht(0,-5,false,'links'),'links');assert.equal(laufAnsicht(0,-5,false),'rechts');
  assert.equal(laufAnsicht(0,0,true,'hinten'),'hinten');assert.equal(laufAnsicht(0,0,true),null);
});

test('standAnsicht und standBild: nach dem Weg hinauf die Rückenansicht, herunter die Front; ohne Tiefenweg wie bisher',()=>{
  assert.equal(standAnsicht(true,'hinauf'),'hinten');assert.equal(standAnsicht(true,'herunter'),'vorn');
  assert.equal(standAnsicht(false,'hinauf'),'vorn');
  assert.equal(standBild('junge','hinten').bild,'img/spieler/junge-rueck.webp');assert.equal(standBild('junge','vorn').bild,'img/spieler/junge.webp');
  assert.equal(standBild('maedchen','hinten').bild,'img/spieler/maedchen-rueck.webp');assert.equal(standBild('maedchen','links').bild,'img/spieler/maedchen.webp');
  assert.equal(standBild('pip','hinten').bild,'img/fig/pip-rueck.webp');assert.equal(standBild('pip','vorn').bild,'img/fig/pip.webp');
  assert.equal(standBild('unbekannt','vorn'),null);assert.equal(standBild('constructor','vorn'),null);
  for(const f of Object.values(STAND_BILD))for(const a of Object.values(f))assert.ok(fs.existsSync(path.join(ROOT,a.bild)),a.bild);
});

test('laufBildNr: ein Durchlauf je schritt, Bilder der Reihe nach, danach von vorn',()=>{
  const n=8,s=17,nr=d=>laufBildNr(d,s,n);
  assert.equal(nr(0),0);assert.equal(nr(s/8-.01),0);assert.equal(nr(s/8),1);assert.equal(nr(s*7/8),7);assert.equal(nr(s-.001),7);assert.equal(nr(s),0);assert.equal(nr(s*2+s/8),1);
  const alle=new Set();for(let d=0;d<s;d+=.1)alle.add(nr(d));assert.equal(alle.size,8);
  for(let d=0;d<100;d+=.37){const k=nr(d);assert.ok(Number.isInteger(k)&&k>=0&&k<n)}
});

test('LAUF_STREIFEN: Junge, Mädchen und Pip in vier Richtungen; eine Figur ohne Streifen fällt auf das Standbild zurück; Maße stimmen mit den Dateien überein',()=>{
  for(const f of['junge','maedchen','pip'])for(const a of['vorn','hinten','links','rechts'])assert.ok(laufStreifen(f,a),f+' '+a);
  for(const a of['vorn','hinten','links','rechts'])assert.equal(laufStreifen('tsch',a),null);
  assert.equal(laufStreifen('constructor','links'),null);assert.equal(laufStreifen('junge','toString'),null);assert.equal(laufStreifen(undefined,'links'),null);
  for(const[f,t]of Object.entries(LAUF_STREIFEN))for(const[a,sk]of Object.entries(t)){
    const m=webpMass(path.join(ROOT,sk.datei));
    assert.equal(m.h,sk.h,f+' '+a+': Höhe');assert.equal(m.b,sk.bilder*sk.b,f+' '+a+': Breite = Bilder mal Bildbreite');
    assert.ok(sk.schritt>0&&sk.bilder>=2);
    assert.match(sk.datei,new RegExp(`^img/anim/(spieler|fig)/${f}-lauf-${a}\\.webp$`));
  }
});
/* Breite und Höhe einer WebP-Datei aus dem Kopf (VP8, VP8L, VP8X) */
function webpMass(datei){
  const b=fs.readFileSync(datei),art=b.toString('ascii',12,16);
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw new Error('kein WebP: '+datei);
  if(art==='VP8X')return{b:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)};
  if(art==='VP8L'){const v=b.readUInt32LE(21);return{b:1+(v&0x3fff),h:1+((v>>14)&0x3fff)}}
  if(art==='VP8 ')return{b:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff};
  throw new Error('WebP-Art '+art)}

test('massBei stimmt mit WELT.massstabBei überein (Raum mit und ohne Tiefenweg)',()=>{
  for(const raum of Object.keys(RAEUME))for(const y of[60,70,80,85,90,95,99])
    nah(massBei(RAEUME[raum],y),Math.max(.6,Math.min(2.2,WELT.massstabBei(RAEUME,raum,y))),1e-9);
});

const ZR=RAEUME.zuschauerraum,T=ZR.tiefe;
test('Zuschauerraum: unten groß (massUnten), oben klein (massOben), dazwischen stetig und kleiner nach oben',()=>{
  nah(massBei(ZR,T.yUnten),T.massUnten);nah(massBei(ZR,T.yOben),T.massOben);assert.equal(T.massUnten,ZR.massstab);assert.ok(T.massOben<T.massUnten&&T.massOben>=.6);
  let vor=Infinity;for(let y=T.yUnten;y>=T.yOben;y-=.5){const h=kindHoeheBei(ZR,y);assert.ok(h<=vor+1e-9,'y '+y);vor=h}
  nah(kindHoeheBei(ZR,95),skala(95,T.massUnten));assert.ok(kindHoeheBei(ZR,95)>1.5*kindHoeheBei(ZR,80));
});
test('Zuschauerraum: Laufbahn und Eingang liegen auf dem Läufer, der Gang beginnt auf der Laufbahn',()=>{
  const lauefer=y=>[62+(95-y)*.6,97-(95-y)*.6]; // Läufer: bei y 95 x 62 bis 97, bei y 80 x 71 bis 88 (aus dem Raumbild gemessen)
  for(const[x,y]of ZR.weg){const[a,b]=lauefer(y);assert.ok(x>=a&&x<=b,`weg ${x},${y} auf dem Läufer ${a}–${b}`)}
  for(const[x,y]of Object.values(ZR.eingaenge)){const[a,b]=lauefer(y);assert.ok(x>=a&&x<=b);assert.ok(ZR.weg.some(p=>p[0]===x&&p[1]===y))}
  assert.deepEqual(T.gang[0],[80,95]);assert.ok(ZR.weg.some(p=>p[0]===80&&p[1]===95));
});
test('pipLageTiefe: Pip steht immer eher hinten (hinauf: tiefer im Bild und größer; herunter: höher im Bild und kleiner), schräg versetzt, auf dem Läufer',()=>{
  for(let y=T.yUnten;y>=T.yOben;y-=1){
    const hinauf=pipLageTiefe(ZR,80,y,1),herunter=pipLageTiefe(ZR,80,y,-1),mitte=pipLageTiefe(ZR,80,y,0);
    assert.ok(hinauf.y>=y,'hinauf: Pip nicht höher als das Kind '+y);assert.ok(herunter.y<=y,'herunter: Pip nicht tiefer als das Kind '+y);
    assert.ok(hinauf.y>y||y>=PIP_VERSATZ.unten-.01,'hinauf: Pip tiefer im Bild '+y);assert.ok(herunter.y<y,'herunter: Pip höher im Bild '+y);
    assert.ok(hinauf.hoehe>=herunter.hoehe,'Pip hinauf größer als herunter '+y);
    nah(mitte.y,y);assert.ok(hinauf.x>80&&herunter.x>80,'seitlich versetzt');
    for(const l of[hinauf,herunter]){
      assert.ok(l.y<=PIP_VERSATZ.unten&&l.y>=T.yOben-2,'Pip im Bild auf dem Läufer, y '+l.y);
      const halbbreit=8.5+(l.y-80)*.6,pb=l.hoehe*.613/2;
      assert.ok(Math.abs(l.x-80)+pb<=halbbreit,`Pip ganz auf dem Läufer bei y ${l.y}: ${Math.abs(l.x-80)+pb} <= ${halbbreit}`)}
  }
});
test('pipLageTiefe: gleicher Maßstab der jeweiligen Höhe, Größenverhältnis Pip zu Kind überall PIP mal Höhenverhältnis; Pip nie größer als das Kind',()=>{
  for(let y=T.yUnten;y>=T.yOben;y-=2.5)for(const v of[-1,0,1]){
    const l=pipLageTiefe(ZR,80,y,v);
    nah(l.kind,kindHoeheBei(ZR,y));nah(l.hoehe,PROPORTION.PIP*kindHoeheBei(ZR,l.y));
    assert.ok(l.hoehe<l.kind,'Pip kleiner als das Kind');assert.ok(l.hoehe>=PROPORTION.PIP*kindHoeheBei(ZR,T.yOben-2)-1e-9);
  }
  /* unten am Bild bleibt Pip über dem Rand und gleich groß wie sein halbes Kind */
  const u=pipLageTiefe(ZR,80,95,1);nah(u.y,PIP_VERSATZ.unten);nah(u.hoehe,.5*kindHoeheBei(ZR,95),1e-9);
});
test('pipLageTiefe: eine Seite des Kindes kippt stetig, wenn v von 1 nach -1 geht (Pip gleitet, springt nicht)',()=>{
  let vor=null;for(let v=1;v>=-1;v-=.1){const l=pipLageTiefe(ZR,80,88,v);if(vor){assert.ok(Math.abs(l.y-vor.y)<=.2*l.kind*.1+1e-9);assert.ok(l.y<=vor.y+1e-9)}vor=l}
});

/* ---- Richtungswechsel (Entscheidung vom 18.12.2026): Pip wartet, bis das Kind vorbei ist, dreht sich um und folgt ---- */
/* Hilfe: das Kind geht in Schritten von s0 nach s1 (Richtung dir), Pip beginnt bei p; liefert die Folge der Zustände */
function geh(p,dir,von,bis,A,schritt=1){
  const lauf=[];let k=von;
  for(;(bis-k)*dir>0;k+=dir*schritt){const e=pipFolgen(k,dir,p,A);p=e.p;lauf.push({k,p,z:e.zustand})}
  const e=pipFolgen(bis,dir,p,A);p=e.p;lauf.push({k:bis,p,z:e.zustand});return{p,lauf}}
test('pipFolgen: geradeaus folgt Pip im Abstand, wie bisher (nach rechts und nach links)',()=>{
  const A=11;
  for(const dir of[1,-1]){
    const r=geh(100-dir*A,dir,100,100+dir*60,A);
    assert.ok(r.lauf.every(e=>e.z==='folgt'));
    for(const e of r.lauf)nah(e.p,e.k-dir*A);
    assert.equal(pipFolgen(50,dir,50-dir*A,A).zustand,'folgt')}
});
test('pipFolgen: Umkehr: Pip bleibt stehen, wartet, bis das Kind um den Folgeabstand an ihm vorbei ist, und folgt dann',()=>{
  const A=11,p0=60-A; // Kind bei 60 ging nach rechts, Pip steht bei 49; jetzt kehrt es um
  const r=geh(p0,-1,60,20,A);
  const wart=r.lauf.filter(e=>e.z==='wartet'),folg=r.lauf.filter(e=>e.z==='folgt');
  assert.ok(wart.length>0&&folg.length>0);
  assert.ok(wart.every(e=>e.p===p0),'Pip rührt sich beim Warten nicht');
  assert.ok(wart.every(e=>e.k>p0-A),'er wartet, solange das Kind nicht um A an ihm vorbei ist');
  nah(folg[0].k,p0-A);nah(folg[0].p,p0); // beim Umdrehen springt er nicht
  for(const e of folg)nah(e.p,e.k+A); // danach steht er hinter dem Kind (rechts von ihm)
  nah(r.p,20+A);
});
test('pipFolgen: Halt vor dem Passieren: Pip bleibt, wo er ist, auch beim Stehen und nach Umkehr zur alten Seite',()=>{
  const A=11,p0=49;
  const halb=geh(p0,-1,60,p0+5,A); // Kind kommt bis 5 vor Pip und bleibt
  assert.ok(halb.lauf.every(e=>e.z==='wartet'));assert.equal(halb.p,p0);
  assert.deepEqual(pipFolgen(p0+5,0,halb.p,A),{p:p0,zustand:'wartet'});
  // geht das Kind wieder nach rechts, folgt Pip, sobald es A vor ihm ist (nicht früher)
  const zurueck=geh(halb.p,1,p0+5,p0+40,A);
  assert.ok(zurueck.lauf.slice(0,5).every(e=>e.z==='wartet'));
  nah(zurueck.p,p0+40-A);assert.equal(zurueck.lauf[zurueck.lauf.length-1].z,'folgt');
});
test('pipFolgen: zweimal Umkehr kurz hintereinander: kein Springen, Pip bewegt sich nie weiter als das Kind ihn zieht',()=>{
  const A=11;let p=49,vor=p;
  const wege=[[1,60,75],[-1,75,70],[1,70,90],[-1,90,40],[1,40,70]];
  let k=60;
  for(const[dir,von,bis]of wege){
    for(let s=von;(bis-s)*dir>=0;s+=dir){
      const e=pipFolgen(s,dir,p,A);
      assert.ok(Math.abs(e.p-p)<=1+A*0+1e-9||e.zustand==='folgt'&&Math.abs(e.p-p)<=1+1e-9,`Sprung bei ${s}: ${p} -> ${e.p}`);
      p=e.p;k=s}}
  assert.ok((k-p)*1>=A-1e-9);
});
test('pipFolgen: ohne Gehrichtung bleibt Pip',()=>{
  assert.deepEqual(pipFolgen(10,0,3,11),{p:3,zustand:'wartet'});
});
test('Tiefenweg: gleiche Regel auf y; Pip steht beim Warten fest, das Kind geht an ihm vorbei, danach folgt er hinter ihm (im Bild darunter beim Hinaufgehen)',()=>{
  const ZR=RAEUME.zuschauerraum,A=y=>pipAbstand(ZR,y);
  // Kind geht hinauf (dir -1, y nimmt ab), Pip steht unterhalb; es kehrt um und kommt herunter (dir +1)
  let y=84,p=pipAnfang(ZR,80,y,false);assert.ok(p>y);
  p=pipFolgen(y,-1,p,A(y)).p;nah(p,y+A(y)); // folgt hinauf
  const fest=p;let wartete=false,folgte=false;
  for(;y<96;y+=.5){const e=pipFolgen(y,1,p,A(y));p=e.p;if(e.zustand==='wartet'){wartete=true;nah(p,fest)}else{folgte=true;nah(p,y-A(y))}}
  assert.ok(wartete&&folgte);
  // die Lage im Bild: Pip auf fester Höhe, kleiner als das Kind, seitlich versetzt; beim Folgen wie pipLageTiefe
  const l=pipLageAn(ZR,80,88,88+PIP_VERSATZ.tief*kindHoeheBei(ZR,88)),m=pipLageTiefe(ZR,80,88,1);
  nah(l.x,m.x);nah(l.y,m.y);nah(l.hoehe,m.hoehe);nah(l.kind,m.kind);
  const f=pipLageAn(ZR,80,88,92);nah(f.y,92);nah(f.hoehe,PROPORTION.PIP*kindHoeheBei(ZR,92));
});
test('pipAnfang und pipAbstand: waagrecht wie bisher links neben dem Kind (Abstand 10,95 im Grundmaß), im Tiefenraum unterhalb',()=>{
  const R=RAEUME.markt||Object.values(RAEUME).find(r=>!r.tiefe&&!r.nah),f=skala(90,1)/PROPORTION.HELD_BASIS;
  nah(pipAbstand({},90),PIP_ABSTAND*f);
  const links=pipAnfang({},80,90,false),rechts=pipAnfang({},80,90,true);
  assert.ok(links<80&&rechts<80,'Pip steht (im Weltbild) links vom Kind, auch beim Blick nach links');
  nah(80-links,PIP_ABSTAND*f,1e-6);
  assert.ok(pipAnfang(RAEUME.zuschauerraum,80,70,false)>70);
});
