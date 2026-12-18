/* Tests der reinen Teile des Laufens (ansicht/figuren.js, ansicht/rein.js: Gang in die Tiefe), ohne Browser. Auftrag A: Laufen. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=require('../tools/lade.js');
const{laufAnsicht,laufBildNr,laufStreifen,standBild,standAnsicht,LAUF_STREIFEN,STAND_BILD,massBei,kindHoeheBei,pipLageTiefe,PIP_VERSATZ,skala,PROPORTION,RAEUME,WELT}=
  L.lade(['laufAnsicht','laufBildNr','laufStreifen','standBild','standAnsicht','LAUF_STREIFEN','STAND_BILD','massBei','kindHoeheBei','pipLageTiefe','PIP_VERSATZ','skala','PROPORTION','RAEUME','WELT']);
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
