/* Tests der Lauf-Geometrie und des Notenbilds in ansicht.js (rein, ohne Browser). */
const test=require('node:test'),assert=require('node:assert/strict');
const{naechster,pfad,laenge,punktBei,tonStufe,notenbild,SPIELER,gueltigerSpieler,karteGeometrie,reiterWeiter,mischen,passtOptionen,klickDurchgeklickt,zeigtAnhoeren}=require('../ansicht.js');
const weg=[[0,0],[10,0],[10,10]];
const nah=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b);

test('naechster: Punkt neben der Linie wird auf die Linie gelegt',()=>{
  const n=naechster(weg,[4,3]);assert.equal(n.i,0);nah(n.x,4);nah(n.y,0);nah(n.d,3);
});

test('pfad: vorwärts entlang der Laufbahn über die Ecke',()=>{
  assert.deepEqual(pfad(weg,[1,0],[10,8]),[[1,0],[10,0],[10,8]]);
});

test('pfad: rückwärts entlang der Laufbahn',()=>{
  assert.deepEqual(pfad(weg,[10,8],[1,0]),[[10,8],[10,0],[1,0]]);
});

test('pfad: Ziel abseits der Linie endet an der nächsten Stelle der Linie',()=>{
  const p=pfad(weg,[1,0],[5,-20]);
  assert.deepEqual(p[p.length-1],[5,0]);
});

test('laenge und punktBei: Mitte der Strecke, Blickrichtung',()=>{
  const p=pfad(weg,[0,0],[10,10]);nah(laenge(p),20);
  const[x,y,links]=punktBei(p,15);nah(x,10);nah(y,5);assert.equal(links,null);
  assert.equal(punktBei(p,5)[2],false);
  assert.equal(punktBei(pfad(weg,[10,10],[0,0]),5)[2],null);
  assert.equal(punktBei(pfad(weg,[10,10],[0,0]),15)[2],true);
});

test('naechster: Ziel hinter dem Ende bleibt am Ende der Laufbahn',()=>{
  const e=naechster(weg,[15,0]);nah(e.x,10);nah(e.y,0);
});

test('naechster: schräges Teilstück und doppelte Punkte',()=>{
  const n=naechster([[0,10],[10,0]],[0,0]);nah(n.x,5);nah(n.y,5);nah(n.t,.5);
  nah(naechster([[0,0],[0,0],[10,0]],[5,1]).x,5);
});

test('punktBei: Strecke vor dem Anfang und hinter dem Ende wird geklammert',()=>{
  const p=pfad(weg,[0,0],[10,10]);
  assert.deepEqual(punktBei(p,-3).slice(0,2),[0,0]);
  assert.deepEqual(punktBei(p,99).slice(0,2),[10,10]);
  assert.equal(punktBei(p,99)[2],null);
});

test('notenbild: fünf Linien, Köpfe, Hilfslinien, Stiele und Taktzahlen',()=>{
  const s=notenbild([['e4',2],['c4',2],['g5',4],['a5',8]],'4/4');
  assert.equal((s.match(/class="ls"/g)||[]).length,5);
  assert.equal((s.match(/class="n"/g)||[]).length,2);
  assert.equal((s.match(/class="n offen"/g)||[]).length,2);
  assert.equal((s.match(/class="hl"/g)||[]).length,2);   // c4 darunter, a5 darüber
  assert.equal((s.match(/class="st"/g)||[]).length,3);   // die ganze Note hat keinen Stiel
  assert.ok(s.startsWith('<svg')&&s.includes('>4<'));
});
test('notenbild: Vorzeichen, Punkt und Fähnchen',()=>{
  const s=notenbild([['f#4',1],['bb4',3],['d5',2],['e5',2]],'3/4');
  assert.ok(s.includes('data-vz="kreuz"')&&s.includes('data-vz="be"')); // gezeichnet (B9)
  assert.equal((s.match(/class="pk"/g)||[]).length,1);
  assert.equal((s.match(/class="fl"/g)||[]).length,1);
});
test('notenbild: ein ungültiger Ton wirft',()=>{
  assert.throws(()=>notenbild([['h5',2]],'4/4'),/Ungültiger Ton/);
});

/* Hilfen für das Notenbild: Tags und Zahlen aus dem SVG-Text lesen (kein DOM in Node). */
const tags=(svg,klasse)=>svg.match(new RegExp('<[a-z]+ class="'+klasse+'"[^>]*>','g'))||[];
const wert=(tag,name)=>+tag.match(new RegExp('\\s'+name+'="(-?[\\d.]+)"'))[1];
const textInhalte=(svg,klasse)=>(svg.match(new RegExp('<text class="'+klasse+'"[^>]*>[^<]*</text>','g'))||[]).map(t=>t.replace(/<[^>]*>/g,''));
const TOENE=['c4','d4','e4','f4','g4','a4','b4','c5','d5','e5','f5','g5','a5','b5','c6'];

test('tonStufe: e4 ist 0, c4 bis c6 laufen von -2 bis 12, Vorzeichen werden mitgegeben',()=>{
  assert.deepEqual(tonStufe('e4'),{stufe:0,vorzeichen:''});
  const soll={c4:-2,d4:-1,e4:0,f4:1,g4:2,a4:3,b4:4,c5:5,d5:6,e5:7,f5:8,g5:9,a5:10,b5:11,c6:12};
  for(const[ton,stufe]of Object.entries(soll))assert.equal(tonStufe(ton).stufe,stufe,ton);
  assert.deepEqual(tonStufe('bb4'),{stufe:4,vorzeichen:'b'});
  assert.deepEqual(tonStufe('f#4'),{stufe:1,vorzeichen:'#'});
});
test('tonStufe: Töne außerhalb von c4 bis c6 und Unsinn werfen mit klarer Meldung',()=>{
  for(const ton of['c3','b3','d6','c7'])assert.throws(()=>tonStufe(ton),{message:'Ton außerhalb von c4 bis c6: '+ton});
  for(const ton of['h5','c5\n','C4','c','c10',' c4','cx4','c##4','bbb4','c#b4','',undefined,null,45])assert.throws(()=>tonStufe(ton),{message:'Ungültiger Ton: '+ton});
});

test('notenbild: Dauertabelle (Kopf, offener Kopf, Stiel, Fähnchen, Punkt)',()=>{
  //   Dauer: [zu, offen, Stiel, Fähnchen, Punkt]
  const soll={1:[1,0,1,1,0],2:[1,0,1,0,0],3:[1,0,1,0,1],4:[0,1,1,0,0],6:[0,1,1,0,1],8:[0,1,0,0,0]};
  for(const[d,[zu,offen,stiel,faehnchen,punkt]]of Object.entries(soll)){
    const s=notenbild([['c5',+d]],'4/4');
    assert.deepEqual([tags(s,'n').length,tags(s,'n offen').length,tags(s,'st').length,tags(s,'fl').length,tags(s,'pk').length],[zu,offen,stiel,faehnchen,punkt],'Dauer '+d);
  }
});
test('notenbild: Lage der Köpfe, jede Stufe ist einen halben Linienabstand höher',()=>{
  const cy=ton=>wert(tags(notenbild([[ton,2]],'4/4'),'n')[0],'cy');
  assert.equal(cy('e4'),26);assert.equal(cy('g4'),23);assert.equal(cy('f5'),14);
  assert.equal(cy('c4'),29);assert.equal(cy('c6'),8);
});
test('notenbild: Köpfe liegen nebeneinander, mindestens 12 Einheiten auseinander',()=>{
  const s=notenbild(TOENE.map(t=>[t,2]),'4/4'),xs=tags(s,'n').map(t=>wert(t,'cx'));
  assert.equal(xs.length,TOENE.length);
  for(let i=1;i<xs.length;i++)assert.ok(xs[i]-xs[i-1]>=12,'Abstand bei '+i);
});
test('notenbild: Stielrichtung – unterhalb der mittleren Linie nach oben rechts, ab ihr nach unten links',()=>{
  for(const[ton,runter]of[['a4',false],['b4',true],['c4',false],['c6',true]]){
    const s=notenbild([[ton,2]],'4/4'),cx=wert(tags(s,'n')[0],'cx'),cy=wert(tags(s,'n')[0],'cy'),st=tags(s,'st')[0];
    const x1=wert(st,'x1'),x2=wert(st,'x2'),y1=wert(st,'y1'),y2=wert(st,'y2');
    assert.equal(x1,x2,ton+' senkrecht');assert.equal(y1,cy,ton+' beginnt am Kopf');
    if(runter){assert.ok(x1<cx,ton+' links');assert.ok(y2>y1,ton+' nach unten')}
    else{assert.ok(x1>cx,ton+' rechts');assert.ok(y2<y1,ton+' nach oben')}
  }
});
test('notenbild: Stiel ist mindestens 9 lang und reicht bei weiten Noten bis zur mittleren Linie',()=>{
  //   Ton: [Anfang, Ende] des Stiels; die mittlere Linie liegt bei y=20
  const soll={a4:[21.5,12.5],b4:[20,29],c5:[18.5,27.5],a5:[11,20],b5:[9.5,20],c6:[8,20],c4:[29,20],d4:[27.5,18.5]};
  for(const[ton,[y1,y2]]of Object.entries(soll)){
    const st=tags(notenbild([[ton,2]],'4/4'),'st')[0];
    assert.equal(wert(st,'y1'),y1,ton+' Anfang');assert.equal(wert(st,'y2'),y2,ton+' Ende');
  }
  for(const ton of TOENE){
    const st=tags(notenbild([[ton,2]],'4/4'),'st')[0],y1=wert(st,'y1'),y2=wert(st,'y2');
    assert.ok(Math.abs(y2-y1)>=9,ton+' mindestens 9');
    assert.ok(y1<=20?y2>=20:y2<=20,ton+' erreicht die mittlere Linie');
  }
});
test('notenbild: Fähnchen sitzt am Stielende und zeigt nach rechts zum Kopf hin',()=>{
  for(const ton of['a4','c4','b4','c6','e5']){
    const s=notenbild([[ton,1]],'4/4'),st=tags(s,'st')[0],fl=tags(s,'fl')[0];
    assert.equal(wert(fl,'x1'),wert(st,'x2'),ton+' x am Stielende');assert.equal(wert(fl,'y1'),wert(st,'y2'),ton+' y am Stielende');
    assert.ok(wert(fl,'x2')>wert(fl,'x1'),ton+' nach rechts');
    const oben=wert(st,'y2')<wert(st,'y1');
    assert.ok(oben?wert(fl,'y2')>wert(fl,'y1'):wert(fl,'y2')<wert(fl,'y1'),ton+' zum Kopf hin');
  }
});
test('notenbild: Hilfslinien nur außerhalb des Systems, eine je zweite Stufe',()=>{
  const hl=ton=>tags(notenbild([[ton,2]],'4/4'),'hl').length;
  for(const[ton,n]of Object.entries({c4:1,d4:0,e4:0,b4:0,c5:0,g5:0,a5:1,b5:1,c6:2}))assert.equal(hl(ton),n,ton);
});
test('notenbild: Punkt sitzt bei Noten auf der Linie über der Mitte, im Zwischenraum auf Höhe des Kopfs',()=>{
  const dy=ton=>{const s=notenbild([[ton,3]],'4/4');return wert(tags(s,'pk')[0],'cy')-wert(tags(s,'n')[0],'cy')};
  assert.equal(dy('g4'),-1.5);assert.equal(dy('a4'),0);assert.equal(dy('e4'),-1.5);assert.equal(dy('c4'),-1.5);assert.equal(dy('d4'),0);assert.equal(dy('c6'),-1.5);
});
test('notenbild: Taktzahlen stehen in der richtigen Reihenfolge, das aria-label nennt den Takt',()=>{
  for(const[takt,z,n]of[['3/4','3','4'],['6/8','6','8'],['12/8','12','8'],['4/4','4','4']]){
    const s=notenbild([['e4',2],['g4',2]],takt);
    assert.deepEqual(textInhalte(s,'tk'),[z,n],takt);
    assert.ok(s.includes('Notenbild im '+takt+'-Takt, 2 Noten'),takt);
  }
  const oben=/<text class="tk" x="9" y="([\d.]+)"[^>]*>6<\/text><text class="tk" x="9" y="([\d.]+)"[^>]*>8</;
  const m=notenbild([['e4',2]],'6/8').match(oben);
  assert.ok(m&&+m[1]<+m[2],'Zähler liegt über dem Nenner');
});
test('notenbild: ♯ und ♭ stehen bei den richtigen Noten und nicht vertauscht',()=>{
  const vz=svg=>[...svg.matchAll(/data-vz="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(vz(notenbild([['f#4',2],['bb4',2]],'4/4')),['kreuz','be']);
  assert.deepEqual(vz(notenbild([['bb4',2],['e4',2],['f#4',2]],'4/4')),['be','kreuz']);
  assert.deepEqual(vz(notenbild([['e4',2],['g4',2]],'4/4')),[]);
});
test('notenbild: ungültiger Takt wirft',()=>{
  for(const takt of[undefined,null,4,'','4','4abc/4','-4/4','4/4/4','4/','/4','100/4','4/100','4/4\n',' 4/4','a/b',['4/4']])
    assert.throws(()=>notenbild([['c5',2]],takt),{message:'Ungültiger Takt: '+takt},String(takt));
});
test('notenbild: ungültige Dauer wirft',()=>{
  for(const d of[0,5,7,9,12,-1,'4',NaN,null,undefined])
    assert.throws(()=>notenbild([['c5',2],['d5',d]],'4/4'),{message:'Ungültige Dauer: '+d},String(d));
  assert.throws(()=>notenbild([['c5']],'4/4'),{message:'Ungültige Dauer: undefined'});
});
test('notenbild: Noten, die kein Array von Paaren sind, werfen',()=>{
  for(const noten of[undefined,null,'c4',{},42,[null],['c4'],[undefined],[['c4',2],7]])
    assert.throws(()=>notenbild(noten,'4/4'),{message:'Ungültige Noten'},String(noten));
});
test('notenbild: ein leeres Array gibt ein gültiges Bild ohne Noten',()=>{
  const s=notenbild([],'4/4');
  assert.equal(tags(s,'ls').length,5);
  assert.equal(tags(s,'n').length+tags(s,'n offen').length,0);
  assert.ok(s.startsWith('<svg')&&s.endsWith('</svg>'));
  assert.ok(s.includes('0 Noten'));
});
test('notenbild: alle Koordinaten liegen für jeden Ton von c4 bis c6 und jede Dauer in der viewBox',()=>{
  for(const ton of TOENE)for(const d of[1,2,3,4,6,8]){
    const s=notenbild([[ton[0]+'#'+ton[1],d],[ton,d]],'12/8'),[b,h]=s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
    const zahlen=[...s.matchAll(/\s(x|x1|x2|cx|y|y1|y2|cy)="(-?[\d.]+)"/g)];
    assert.ok(zahlen.length>10);
    for(const[,name,v]of zahlen){
      assert.ok(+v>=0&&+v<=(name[0]==='x'||name==='cx'?b:h),ton+' '+d+' '+name+'='+v+' außerhalb von '+b+'×'+h);
    }
  }
});

test('SPIELER: zwei Ausführungen mit Sprite und Porträt, die Dateien existieren',()=>{
  const fs=require('node:fs'),path=require('node:path');
  assert.deepEqual(Object.keys(SPIELER).sort(),['junge','maedchen']);
  for(const s of Object.values(SPIELER))for(const f of[s.bild,s.portrait])assert.ok(fs.existsSync(path.join(__dirname,'..',f)),'Datei fehlt: '+f);
});

test('gueltigerSpieler: nur maedchen oder junge gelten, alles andere ist keine Wahl',()=>{
  assert.equal(gueltigerSpieler('maedchen'),'maedchen');
  assert.equal(gueltigerSpieler('junge'),'junge');
  for(const x of[undefined,null,'',42,{},['junge'],'Junge','constructor','toString','__proto__'])assert.equal(gueltigerSpieler(x),undefined,String(x));
});

/* ---------- Karte: Wege und Pins (rein) ---------- */
const{KARTE}=require('../raeume.js');
const K2={stationen:{a:{name:'Alpha',x:80,y:50},b:{name:'Ein sehr langer Name am Rand',x:150,y:50},c:{name:'Oben',x:4,y:4}},wege:[['a','b',[[100,60],[120,60]]],['b','c',[]]]};

test('karteGeometrie: jeder Weg wird zur Punktliste von Start über die Wegpunkte bis zum Ziel',()=>{
  const g=karteGeometrie(K2,'a');
  assert.deepEqual(g.wege,['80,50 100,60 120,60 150,50','150,50 4,4']);
});

test('karteGeometrie: ein Pin je Station, nur die aktuelle ist hier',()=>{
  const g=karteGeometrie(K2,'b');
  assert.deepEqual(g.pins.map(p=>p.id),['a','b','c']);
  assert.deepEqual(g.pins.filter(p=>p.hier).map(p=>p.id),['b']);
  assert.equal(g.pins[0].name,'Alpha');assert.equal(g.pins[0].x,80);assert.equal(g.pins[0].y,50);
});

test('karteGeometrie: die Beschriftung bleibt im Bild (Rand rechts, Rand links, oben)',()=>{
  const p=Object.fromEntries(karteGeometrie(K2,'a').pins.map(x=>[x.id,x]));
  assert.equal(p.a.anker,'middle');assert.ok(p.a.ly<50,'Beschriftung über dem Pin');
  assert.equal(p.b.anker,'end','am rechten Rand endet der Text am Pin');
  assert.equal(p.c.anker,'start','am linken Rand beginnt der Text am Pin');
  assert.ok(p.c.ly>4,'ganz oben steht die Beschriftung unter dem Pin');
});

test('karteGeometrie: unbekannte aktuelle Station gibt es nicht',()=>{
  assert.throws(()=>karteGeometrie(K2,'zzz'),/Station/);
});

test('karteGeometrie: die echte Karte liegt im Bild, Beschriftungen überdecken sich nicht',()=>{
  const g=karteGeometrie(KARTE,'markt'),B=2.9; // geschätzte Breite eines Zeichens bei Schrift 5
  assert.equal(g.pins.length,Object.keys(KARTE.stationen).length);
  assert.equal(g.wege.length,KARTE.wege.length);
  const kasten=g.pins.map(p=>{const w=p.name.length*B,x0=p.anker==='start'?p.lx:p.anker==='end'?p.lx-w:p.lx-w/2;return{id:p.id,x0,x1:x0+w,y0:p.ly-5,y1:p.ly+1}});
  for(const k of kasten){assert.ok(k.x0>=0&&k.x1<=160&&k.y0>=0,k.id+' liegt im Bild')}
  for(let i=0;i<kasten.length;i++)for(let j=i+1;j<kasten.length;j++){
    const a=kasten[i],b=kasten[j];
    assert.ok(a.x1<=b.x0||b.x1<=a.x0||a.y1<=b.y0||b.y1<=a.y0,`${a.id} und ${b.id} überdecken sich`)}
  for(const pt of g.wege.flatMap(w=>w.split(' ').map(q=>q.split(',').map(Number))))assert.ok(pt[0]>=0&&pt[0]<=160&&pt[1]>=0&&pt[1]<=100);
});

test('karteGeometrie: jede Beschriftung hat einen Ankerpunkt lx, bei einfachen Fällen am Pin',()=>{
  const p=Object.fromEntries(karteGeometrie(K2,'a').pins.map(x=>[x.id,x]));
  for(const q of Object.values(p))assert.ok(Number.isFinite(q.lx),q.id);
  assert.equal(p.a.lx,80);
});

test('karteGeometrie: keine Beschriftung der echten Karte liegt auf einem Weg oder auf einem Pin',()=>{
  const g=karteGeometrie(KARTE,'markt'),B=2.9;
  const punkte=[];
  for(const w of g.wege){const q=w.split(' ').map(t=>t.split(',').map(Number));
    for(let i=1;i<q.length;i++){const n=Math.ceil(Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])/.5);
      for(let k=0;k<=n;k++)punkte.push([q[i-1][0]+(q[i][0]-q[i-1][0])*k/n,q[i-1][1]+(q[i][1]-q[i-1][1])*k/n])}}
  for(const p of g.pins){
    const w=p.name.length*B,x0=p.anker==='start'?p.lx:p.anker==='end'?p.lx-w:p.lx-w/2,x1=x0+w,y0=p.ly-4.5,y1=p.ly+1.2;
    assert.ok(Number.isFinite(x0),p.id+' ohne lx');
    const treffer=punkte.filter(([x,y])=>x>x0&&x<x1&&y>y0&&y<y1);
    assert.equal(treffer.length,0,p.id+' liegt auf einem Weg bei '+JSON.stringify(treffer[0]));
    for(const q of g.pins)assert.ok(!(q.x>x0-2&&q.x<x1+2&&q.y>y0-2&&q.y<y1+2),p.id+' überdeckt den Pin '+q.id)}
});

test('reiterWeiter: Pfeiltasten laufen im Kreis, Home und End springen, andere Tasten und unbekannte Reiter ergeben null',()=>{
  const ids=['melodien','gelernt','fragen'];
  assert.equal(reiterWeiter(ids,'melodien','ArrowRight'),'gelernt');
  assert.equal(reiterWeiter(ids,'fragen','ArrowRight'),'melodien');
  assert.equal(reiterWeiter(ids,'melodien','ArrowLeft'),'fragen');
  assert.equal(reiterWeiter(ids,'gelernt','ArrowLeft'),'melodien');
  assert.equal(reiterWeiter(ids,'gelernt','Home'),'melodien');
  assert.equal(reiterWeiter(ids,'gelernt','End'),'fragen');
  assert.equal(reiterWeiter(ids,'gelernt','a'),null);
  assert.equal(reiterWeiter(ids,'gelernt','ArrowDown'),null);
  assert.equal(reiterWeiter(ids,'nix','ArrowRight'),null);
  assert.equal(reiterWeiter([],'x','ArrowRight'),null);
});

/* ---------- Rätsel „Welches Stück passt?“: Auswahl und Reihenfolge der Klänge ---------- */
const{KATALOG:KAT,RAEUME:RAE}=require('../raeume.js');
const MEL={a:{aehnlich:['b']},b:{aehnlich:['a']},c:{aehnlich:[]},d:{aehnlich:[]},e:{aehnlich:[]},f:{aehnlich:[]}};
/* fester „Zufall“: eine Folge von Zahlen, die der Reihe nach kommt */
const folge=(...z)=>{let i=0;return()=>z[i++%z.length]};
const LCG=s=>()=>(s=(s*1103515245+12345)%2147483648)/2147483648;

test('mischen: gleiche Menge, Eingabe bleibt unverändert, fester Zufall gibt feste Reihenfolge',()=>{
  const a=[1,2,3,4];
  assert.deepEqual([...mischen(a,folge(0,0,0))].sort(),[1,2,3,4]);
  assert.deepEqual(a,[1,2,3,4]);
  assert.deepEqual(mischen(a,folge(0.99,0.99,0.99)),[1,2,3,4]); // jedes Mal der letzte Platz: nichts bewegt sich
  assert.deepEqual(mischen(a,folge(0,0,0)),[2,3,4,1]);         // jedes Mal der erste Platz: Ring nach links
  assert.deepEqual(mischen([],folge(0)),[]);
});

test('passtOptionen: die richtige ist genau einmal dabei, nur bekannte Melodien, ohne Doppelte',()=>{
  const r=passtOptionen({passt:'a',optionen:['c','a','b','b','zz','constructor',7,null]},MEL,LCG(1));
  assert.equal(r.filter(x=>x==='a').length,1);
  assert.ok(r.every(x=>Object.keys(MEL).includes(x)),JSON.stringify(r));
  assert.equal(new Set(r).size,r.length);
});

test('passtOptionen: fehlt die richtige in den Optionen, kommt sie dazu; mindestens drei, höchstens vier Klänge',()=>{
  assert.ok(passtOptionen({passt:'a',optionen:['b','c']},MEL,LCG(2)).includes('a'));
  for(const opt of[['b','c','d','e','f'],['b'],[],undefined,'b']){
    const r=passtOptionen({passt:'a',optionen:opt},MEL,LCG(3));
    assert.ok(r.length>=3&&r.length<=4,JSON.stringify(opt)+' → '+JSON.stringify(r));
    assert.ok(r.includes('a'))}
});

test('passtOptionen: ähnliche Stücke werden bevorzugt, wenn gekürzt wird',()=>{
  for(let s=1;s<20;s++){
    const r=passtOptionen({passt:'a',optionen:['c','d','e','f','b']},MEL,LCG(s));
    assert.ok(r.includes('b'),'ähnliches Stück fehlt: '+JSON.stringify(r));
    assert.equal(r.length,4)}
  // mit zu wenig Optionen wird aus dem Katalog aufgefüllt, ähnliche zuerst
  const r=passtOptionen({passt:'a',optionen:['a']},MEL,LCG(4));
  assert.equal(r.length,3);assert.ok(r.includes('b'));
});

test('passtOptionen: gleicher Zufall gibt dieselbe Reihenfolge, anderer Zufall kann eine andere geben, alle sechs Reihenfolgen kommen vor',()=>{
  const q={passt:'a',optionen:['a','b','c']};
  assert.deepEqual(passtOptionen(q,MEL,folge(.1,.5)),passtOptionen(q,MEL,folge(.1,.5)));
  const orders=new Set();
  for(let s=1;s<200;s++)orders.add(passtOptionen(q,MEL,LCG(s)).join());
  assert.equal(orders.size,6);
  // die richtige steht nicht immer an derselben Stelle
  const stellen=new Set();
  for(let s=1;s<200;s++)stellen.add(passtOptionen(q,MEL,LCG(s)).indexOf('a'));
  assert.equal(stellen.size,3);
});

test('passtOptionen: ändert die Eingaben nicht, unbekannte oder fehlende Melodie und zu wenige Stücke werfen',()=>{
  const q={passt:'a',optionen:['c','b']},m=JSON.stringify(MEL),qs=JSON.stringify(q);
  passtOptionen(q,MEL,LCG(5));
  assert.equal(JSON.stringify(MEL),m);assert.equal(JSON.stringify(q),qs);
  assert.throws(()=>passtOptionen({passt:'zz',optionen:['a','b']},MEL),/Unbekannte Melodie/);
  assert.throws(()=>passtOptionen({passt:'constructor',optionen:['a','b']},MEL),/Unbekannte Melodie/);
  assert.throws(()=>passtOptionen({optionen:['a']},MEL),/Unbekannte Melodie/);
  assert.throws(()=>passtOptionen(null,MEL),/Unbekannte Melodie/);
  assert.throws(()=>passtOptionen({passt:'a',optionen:['a']},{a:{}}),/zu wenige/i);
});

test('passtOptionen: aufgefüllt wird nur mit gehörten Stücken (gehoert), die eigenen Optionen und die richtige Melodie bleiben',()=>{
  const gehoert=id=>id!=='b'&&id!=='c';
  for(let s=1;s<30;s++){
    const r=passtOptionen({passt:'a',optionen:['a']},MEL,LCG(s),gehoert);
    assert.equal(r.length,3,JSON.stringify(r));
    assert.ok(r.includes('a'));
    assert.ok(r.every(id=>id==='a'||gehoert(id)),'nie gehörte Stücke: '+JSON.stringify(r))}
  // die richtige Melodie wird nicht gefiltert, auch wenn sie als „nicht gehört“ gilt
  assert.ok(passtOptionen({passt:'a',optionen:['d','e']},MEL,LCG(1),id=>id!=='a').includes('a'));
  // zu wenig Gehörtes: das Rätsel wirft, statt Ungehörtes anzubieten
  assert.throws(()=>passtOptionen({passt:'a',optionen:['a']},MEL,LCG(1),()=>false),/zu wenige/i);
  // ohne gehoert gilt der ganze Katalog (wie bisher)
  assert.ok(passtOptionen({passt:'a',optionen:['a']},MEL,LCG(4)).includes('b'));
});

test('passtOptionen: mit den Melodien des echten Katalogs drei bis vier Klänge, der gesuchte dabei (seit K20 hat das Klavier kein solches Rätsel mehr; die Art bleibt erlaubt)',()=>{
  const q={passt:'walzer',optionen:Object.keys(KAT.melodien)};
  const r=passtOptionen(q,KAT.melodien,LCG(6));
  // seit K29 kennt der Katalog auch die Melodien von Akt 2: drei Klänge aus dem Katalog, der gesuchte ist dabei
  assert.ok(r.length>=3&&r.length<=4,String(r.length));assert.equal(new Set(r).size,r.length); // PASST_MIN bis PASST_MAX
  for(const m of r)assert.ok(KAT.melodien[m],m);
  assert.ok(r.includes(q.passt));
});

/* ---------- Doppelklick-Schutz ---------- */
test('klickDurchgeklickt: verworfen wird nur ein Klick kurz danach, nahebei, wenn das Ziel davor weg ist und nicht in der Szene lag',()=>{
  const v={t:1000,x:100,y:100,inSzene:false,verbunden:false},j={t:1100,x:103,y:98};
  assert.equal(klickDurchgeklickt(v,j),true);
  assert.equal(klickDurchgeklickt(null,j),false);
  assert.equal(klickDurchgeklickt(v,{...j,t:1400}),false,'400 ms und mehr: durchlassen');
  assert.equal(klickDurchgeklickt(v,{...j,t:1399}),true);
  assert.equal(klickDurchgeklickt(v,{...j,t:900}),false,'Zeit läuft nie rückwärts');
  assert.equal(klickDurchgeklickt(v,{...j,x:130}),false,'weit weg');
  assert.equal(klickDurchgeklickt(v,{...j,x:100,y:123.9}),true);
  assert.equal(klickDurchgeklickt(v,{...j,x:100,y:124}),false);
  assert.equal(klickDurchgeklickt({...v,verbunden:true},j),false,'Ziel noch da: kein Fenster wurde geschlossen');
  assert.equal(klickDurchgeklickt({...v,inSzene:true},j),false,'Klick in der Szene: Ort-Klicks bleiben unberührt');
});

test('klickDurchgeklickt: ist das Ziel davor noch im Dokument, aber gesperrt (inert), gilt es wie weg',()=>{
  const v={t:1000,x:100,y:100,inSzene:false,verbunden:true,inert:true},j={t:1100,x:103,y:98};
  assert.equal(klickDurchgeklickt(v,j),true,'Ziel unter einem Fenster: der zweite Klick des Doppelklicks fällt weg');
  assert.equal(klickDurchgeklickt({...v,inert:false},j),false,'Ziel noch bedienbar');
  assert.equal(klickDurchgeklickt({...v,verbunden:false,inert:false},j),true);
  assert.equal(klickDurchgeklickt({...v,inSzene:true},j),false);
  assert.equal(klickDurchgeklickt({...v},{...j,t:1400}),false);
});

test('zeigtAnhoeren: im offenen Rätsel kein Anhören-Knopf, sonst nur mit Ausschnitt',()=>{
  const m={ausschnitt:'nk/marsch'};
  assert.equal(zeigtAnhoeren(m,false),true);
  assert.equal(zeigtAnhoeren(m,true),false,'im Rätsel nicht');
  assert.equal(zeigtAnhoeren({},false),false,'ohne Ausschnitt nie');
  assert.equal(zeigtAnhoeren({ausschnitt:''},false),false);
  assert.equal(zeigtAnhoeren(null,false),false);
  assert.equal(zeigtAnhoeren(m,undefined),true);
});

test('notenbild: der Name kommt in die Beschriftung, wenn er da ist, und kann kein Markup einschleusen',()=>{
  assert.ok(notenbild([['e4',2]],'4/4').includes('aria-label="Notenbild im 4/4-Takt, 1 Noten"'));
  assert.ok(notenbild([['e4',2]],'4/4','Marsch').includes('aria-label="Notenbild Marsch im 4/4-Takt, 1 Noten"'));
  assert.ok(notenbild([['e4',2]],'4/4',null).includes('aria-label="Notenbild im 4/4-Takt, 1 Noten"'));
  const s=notenbild([['e4',2]],'4/4','a"><script>x</script>');
  assert.ok(!s.includes('<script>'));
  const label=s.match(/aria-label="([^"]*)"/)[1];
  assert.ok(!/[<>]/.test(label)&&label.startsWith('Notenbild a'),label);
  assert.equal((s.match(/aria-label=/g)||[]).length,1); // der Name hat kein weiteres Attribut aufgemacht
});

/* ---------- Tiefenskalierung (A13b) ---------- */
{
  const{skala,figurHoehe,PROPORTION}=require('../ansicht.js');
  const{RAEUME}=require('../raeume.js');
  const P=PROPORTION;
  test('skala: vorn HELD_VORN, hinten HELD_HINTEN, dazwischen linear, außerhalb geklammert',()=>{
    nah(skala(P.Y_VORN),P.HELD_VORN);nah(skala(P.Y_HINTEN),P.HELD_HINTEN);
    nah(skala((P.Y_VORN+P.Y_HINTEN)/2),(P.HELD_VORN+P.HELD_HINTEN)/2);
    nah(skala(P.Y_VORN+30),P.HELD_VORN);nah(skala(P.Y_HINTEN-50),P.HELD_HINTEN);
  });
  test('skala: je weiter oben im Bild, desto kleiner (streng monoton zwischen hinten und vorn)',()=>{
    for(let y=P.Y_HINTEN;y<P.Y_VORN;y+=.5)assert.ok(skala(y)<skala(y+.5),'y='+y);
  });
  test('skala: deutlich größer als die alte Figur (20 Einheiten), vorn höchstens 38, hinten nicht unter 20; kaputte Eingaben geben die vordere Höhe',()=>{
    assert.ok(P.HELD_VORN>=28&&P.HELD_VORN<=38,String(P.HELD_VORN));
    assert.ok(P.HELD_HINTEN>=20&&P.HELD_HINTEN<P.HELD_VORN,String(P.HELD_HINTEN));
    for(const y of[NaN,undefined,null,'90',Infinity])nah(skala(y),P.HELD_VORN);
  });
  test('Proportionen: Erwachsene sind größer als das Kind am selben Fußpunkt, Pip kleiner',()=>{
    assert.ok(P.ERWACHSEN>1.1&&P.ERWACHSEN<1.5,String(P.ERWACHSEN));
    assert.ok(P.PIP<.7&&P.PIP>.3,String(P.PIP));
    for(const y of[60,75,86,92])assert.ok(figurHoehe({y})>skala(y)*1.1,'y='+y);
  });
  test('figurHoehe: eine eigene Höhe aus den Daten gilt, sonst die Tiefenskalierung',()=>{
    assert.equal(figurHoehe({y:86,hoehe:20}),20);
    nah(figurHoehe({y:86}),skala(86)*P.ERWACHSEN);
    for(const h of[0,-3,NaN,'30',null])nah(figurHoehe({y:86,hoehe:h}),skala(86)*P.ERWACHSEN);
  });
  test('alle Räume: das Kind ist auf dem ganzen Weg so groß wie vorgesehen (mal Maßstab des Raums), jede Figur der Daten größer als das Kind an ihrem Fußpunkt und passt ins Bild',()=>{
    for(const[id,r]of Object.entries(RAEUME)){
      const m=r.massstab===undefined?1:r.massstab;
      for(const[,y]of r.weg){const h=skala(y,m);assert.ok(h>=P.HELD_HINTEN*m-1e-9&&h<=P.HELD_VORN*m+1e-9,id);assert.ok(y-h>=0,id+': Kopf im Bild')}
      for(const o of r.orte.filter(o=>o.figur)){const h=figurHoehe(o,m);assert.ok(h>skala(o.y,m),id+'.'+o.id);assert.ok(o.y-h>=0,id+'.'+o.id+': Kopf im Bild')}
    }
  });
  test('Maßstab je Raum: skala und figurHoehe wachsen mit dem Maßstab, ohne oder mit Unbrauchbarem gilt 1, begrenzt auf 0,6 bis 2,2',()=>{
    const{massstab}=require('../ansicht.js');
    for(const y of[64,80,92])nah(skala(y,1.5),skala(y)*1.5);
    nah(figurHoehe({y:86},1.7),skala(86)*1.7*P.ERWACHSEN);
    assert.equal(figurHoehe({y:86,hoehe:20},1.7),20); // eine eigene Höhe ist schon in Einheiten der Szene
    for(const m of[undefined,null,NaN,'1.5',0,-2,Infinity])nah(massstab(m),1);
    nah(massstab(.3),.6);nah(massstab(5),2.2);nah(massstab(1.25),1.25);
    nah(skala(NaN,2),P.HELD_VORN*2);
    for(const[id,r]of Object.entries(RAEUME))if(r.massstab!==undefined)nah(massstab(r.massstab),r.massstab,id); // die Daten liegen im erlaubten Bereich
  });
}

/* ---------- Smartphone (A15) ---------- */
{
  const{tippMass,capAnker}=require('../ansicht.js');
  test('tippMass: mindestens 18 Einheiten, und mindestens 44 px bei der gezeichneten Größe (viewBox 160×100, meet)',()=>{
    nah(tippMass(1100,640),18);                 // groß: 18 Einheiten sind über 44 px
    nah(tippMass(320,400),22);                  // iPhone SE hoch: 2 px je Einheit, also 22 Einheiten
    nah(tippMass(568,200),22);                  // niedrig: die Höhe begrenzt (2 px je Einheit)
    for(const[w,h]of[[320,568],[390,300],[750,300],[430,270],[200,120]])assert.ok(tippMass(w,h)*Math.min(w/160,h/100)>=44-1e-9,w+'×'+h);
    for(const[w,h]of[[0,0],[NaN,100],[-5,10]])nah(tippMass(w,h),18); // ausgeblendet oder kaputt: das Grundmaß
  });
  test('capAnker: Beschriftungen am Rand rücken zur Mitte (höchstens 12 Einheiten, seit A19), in der Mitte bleiben sie zentriert',()=>{
    assert.deepEqual(capAnker(80,'Garderobe'),['middle',0]);
    const[a,dx]=capAnker(21,'Hinaus auf die Straße');assert.equal(a,'middle');assert.ok(dx>0&&21+dx-21*1.15>=1-1e-9,'beginnt im Bild: '+dx);
    const[,ex]=capAnker(142,'Zurück in die Stadt');assert.ok(ex<0&&142+ex+19*1.15<=159+1e-9,'endet im Bild: '+ex);
    for(const x of[0,3,8,152,157,160]){const[an,d]=capAnker(x,'Ein sehr langer Name für einen Ort');assert.equal(an,'middle');assert.ok(Math.abs(d)<=12,x+': '+d)}
  });
}

/* ---------- Flächen der Orte (A16) ---------- */
{
  const{flaechen,inFlaeche}=require('../ansicht.js');
  test('flaechen: Rechtecke [x1,y1,x2,y2] werden zu {x,y,w,h}, vertauschte Ecken geordnet, auf das Bild beschnitten',()=>{
    assert.deepEqual(flaechen({flaeche:[[10,60,40,100]]}),[{x:10,y:60,w:30,h:40}]);
    assert.deepEqual(flaechen({flaeche:[[40,100,10,60]]}),[{x:10,y:60,w:30,h:40}]);
    assert.deepEqual(flaechen({flaeche:[[-5,90,200,120]]}),[{x:0,y:90,w:160,h:10}]);
    assert.equal(flaechen({flaeche:[[0,0,160,100],[100,80,160,100]]}).length,2);
  });
  test('flaechen: ohne Fläche oder mit Unbrauchbarem kommt nichts (auch keine leeren Rechtecke)',()=>{
    for(const o of[{},null,{flaeche:null},{flaeche:'x'},{flaeche:[[1,2,3]]},{flaeche:[[1,2,'3',4]]},{flaeche:[[5,5,5,9]]},{flaeche:[[1,2,NaN,4]]},{flaeche:[[170,0,180,10]]}])assert.deepEqual(flaechen(o),[],JSON.stringify(o));
    assert.deepEqual(flaechen({flaeche:[[1,2,3],[0,0,10,10]]}),[{x:0,y:0,w:10,h:10}]); // das Brauchbare bleibt
  });
  test('inFlaeche: innen und auf dem Rand ja, daneben nein, in jedem von mehreren Rechtecken',()=>{
    const o={flaeche:[[0,60,40,100],[120,85,160,100]]};
    for(const p of[[20,80],[0,60],[40,100],[0,100],[130,90],[160,85]])assert.equal(inFlaeche(o,p),true,String(p));
    for(const p of[[41,80],[20,59.9],[80,90],[119.9,90],[130,84]])assert.equal(inFlaeche(o,p),false,String(p));
    assert.equal(inFlaeche({},[10,10]),false);
  });
}

/* ---------- Pip im Bild (A16c) ---------- */
{
  const{pipLinks,pipX,skala,PROPORTION}=require('../ansicht.js');
  const{RAEUME}=require('../raeume.js');
  test('pipLinks: Pip steht links, außer er ragte dort aus dem Bild; pipX berücksichtigt die Spiegelung beim Gehen',()=>{
    assert.equal(pipLinks(80,90,1),true);
    assert.equal(pipLinks(13,90,.95),false); // vor dem Theater am linken Rand
    assert.equal(pipLinks(20,92,1.7),false); // großer Maßstab
    assert.equal(pipLinks(30,92,1.7),false);assert.equal(pipLinks(30,92,1),true); // erst der Maßstab schiebt Pip aus dem Bild
    assert.equal(pipLinks(155,92,1),true);
    assert.equal(pipX(true,false),-14);assert.equal(pipX(false,false),7.9);
    assert.equal(pipX(true,true),7.9);assert.equal(pipX(false,true),-14); // gespiegelt: das Bild wird mitgespiegelt
  });
  test('alle Eingänge: Pip liegt ganz im Bild (links oder rechts vom Kind)',()=>{
    for(const[id,r]of Object.entries(RAEUME))for(const[e,[x,y]]of Object.entries(r.eingaenge)){
      const f=skala(y,r.massstab)/PROPORTION.HELD_BASIS,links=pipLinks(x,y,r.massstab);
      const von=links?x-14*f:x+7.9*f,bis=von+6.1*f;
      assert.ok(von>=0&&bis<=160,id+'.'+e+': '+von.toFixed(1)+' bis '+bis.toFixed(1))}
  });
}

/* ---------- Klänge mit Rückfall (A17a) ---------- */
{
  const{klangQuellen}=require('../ansicht.js');
  const{KATALOG}=require('../raeume.js');
  test('klangQuellen: erst die Fassung der Klangwerkstatt, dann die bisherigen Klänge (beim Summen die Summen-Datei, dann der Ausschnitt)',()=>{
    const m={ausschnitt:'nk/walzer',summen:'mel/walzer-summen',klang:{summen:'audio/stuecke/walzer/walzer-summen-38-60.mp3',klavier:'audio/stuecke/walzer/walzer-klavier-34-60.mp3'}};
    assert.deepEqual(klangQuellen(m,'summen'),['audio/stuecke/walzer/walzer-summen-38-60.mp3','audio/mel/walzer-summen.mp3','audio/nk/walzer.mp3']);
    assert.deepEqual(klangQuellen(m,'klavier'),['audio/stuecke/walzer/walzer-klavier-34-60.mp3','audio/nk/walzer.mp3']);
    assert.deepEqual(klangQuellen({...m,klang:null},'klavier'),['audio/nk/walzer.mp3']);
    assert.deepEqual(klangQuellen({ausschnitt:'nk/x'},'spieluhr'),['audio/nk/x.mp3']);
    assert.deepEqual(klangQuellen(null,'summen'),[]);
    assert.deepEqual(klangQuellen({klang:{klavier:'audio/a.mp3'},ausschnitt:'a'},'klavier'),['audio/a.mp3']); // keine doppelten Quellen
  });
  test('klangQuellen: jede Melodie des Katalogs mit Blatt hat für summen und klavier mindestens einen Klang, der im Projekt liegt',()=>{
    const fs=require('node:fs'),path=require('node:path');
    const mitBlatt=Object.entries(KATALOG.melodien).filter(([,m])=>m.ohneBlatt!==true); // ohneBlatt (K30, etwa schneeflocken): nur als Vorspiel mit Einzeltönen
    assert.ok(mitBlatt.length>=4);
    for(const[id,m]of mitBlatt)for(const f of['summen','klavier']){
      const q=klangQuellen(m,f);assert.ok(q.length,id);
      assert.ok(q.some(x=>fs.existsSync(path.join(__dirname,'..',x))),id+' '+f+': keine Quelle vorhanden')}
  });
}

/* ---------- Notenbild mit Schlüssel, Taktstrichen, Schlussstrich und Risskanten (A17b) ---------- */
test('notenbild: ohne opt wie bisher; mit opt Schlüssel, ohne Taktangabe, Taktstriche, Schlussstrich und Risskanten; die Beschriftung nennt sie',()=>{
  const n=[['a4',2],['d5',2],['f#5',2],['g5',6],['f#5',6]];
  const alt=notenbild(n,'3/4');
  assert.equal(alt,notenbild(n,'3/4',null,{}));
  assert.ok(!alt.includes('class="sl"')&&!alt.includes('class="tl"')&&!alt.includes('class="riss"'));
  const s=notenbild(n,'3/4',null,{schluessel:true,taktstriche:true,schluss:true,riss:{links:false,rechts:true}});
  assert.equal((s.match(/class="sl"/g)||[]).length,1);
  assert.equal((s.match(/class="tk"/g)||[]).length,2);
  assert.equal((s.match(/class="tl"/g)||[]).length,2+1); // zwei Taktstriche (nach Takt 1 und 2) und der dünne Strich des Schlusses
  assert.equal((s.match(/class="ss"/g)||[]).length,1);
  assert.equal((s.match(/class="riss"/g)||[]).length,1);
  assert.match(s,/mit Schlüssel, mit Schlussstrich, rechts abgerissen/);
  const t=notenbild([['f#5',6]],'3/4',null,{taktangabe:false,riss:{links:true,rechts:false}});
  assert.equal((t.match(/class="tk"/g)||[]).length,0);
  assert.match(t,/links abgerissen/);
  // die Noten rücken hinter Schlüssel und Taktangabe; ohne beides weiter vorn
  const x=svg=>+svg.match(/<ellipse class="n[^"]*" cx="([\d.]+)"/)[1];
  assert.ok(x(s)>x(alt)&&x(t)<x(alt));
});
test('notenbild: alle Teile liegen in der viewBox',()=>{
  const s=notenbild([['c4',1],['c6',8]],'4/4',null,{schluessel:true,taktstriche:true,schluss:true,riss:{links:true,rechts:true}});
  const b=+s.match(/viewBox="0 0 ([\d.]+) 40"/)[1];
  for(const m of s.matchAll(/(?:x|x1|x2|cx)="(-?[\d.]+)"/g))assert.ok(+m[1]>=0&&+m[1]<=b,m[0]);
  for(const m of s.matchAll(/points="([^"]+)"/g))for(const p of m[1].split(' ')){const[x,y]=p.split(',').map(Number);assert.ok(x>=0&&x<=b&&y>=0&&y<=40,p)}
});

/* A18: das Kind hält neben einer Figur, nicht in ihr */
test('nebenFigur: von links kommend links neben der Figur, im Abstand, auf der Laufbahn',()=>{
  const{nebenFigur}=require('../ansicht.js'),bahn=[[5,90],[155,90]];
  const n=nebenFigur(bahn,20,[80,86],10);
  nah(n.x,70);nah(n.y,90);assert.equal(n.figurLinks,false);
  const m=nebenFigur(bahn,140,[80,86],10);
  nah(m.x,90);assert.equal(m.figurLinks,true);
});
test('nebenFigur: passt die Seite nicht ins Bild, die andere; nie außerhalb der Laufbahn',()=>{
  const{nebenFigur}=require('../ansicht.js'),bahn=[[5,90],[158,90]];
  const n=nebenFigur(bahn,154,[148,86],10); // von rechts: 158 liegt hinter dem Rand (154)
  nah(n.x,138);assert.equal(n.figurLinks,false);
  const m=nebenFigur(bahn,6,[8,86],10); // von links: -2 liegt vor dem Rand
  nah(m.x,18);assert.equal(m.figurLinks,true);
  const k=nebenFigur([[40,90],[60,90]],10,[50,86],30); // beide Seiten zu weit: an den Rand der Laufbahn
  assert.ok(k.x>=40&&k.x<=60);
});

test('beschriftung: Türen und Ausgänge nennen, wohin sie führen; sonst cap',()=>{
  const{beschriftung}=require('../ansicht.js');
  assert.equal(beschriftung({cap:'Rundbogentür',fuehrt:'Probensaal'}),'Tür zum Probensaal');
  assert.equal(beschriftung({cap:'Schmale Tür',fuehrt:'Bühne'}),'Tür zur Bühne');
  assert.equal(beschriftung({cap:'Wegweiser',darstellung:'karte',fuehrt:'Stadt'}),'Weg zur Stadt');
  assert.equal(beschriftung({cap:'Zurück',darstellung:'platz',fuehrt:'Büro'}),'Weg zum Büro');
  assert.equal(beschriftung({cap:'Kalender'}),'Kalender');
  assert.equal(beschriftung({cap:'X',fuehrt:'  '}),'X');
});

test('capZeilen: Türen zweizeilig, lange Ziele umbrochen, andere Orte einzeilig',()=>{
  const{capZeilen}=require('../ansicht.js');
  assert.deepEqual(capZeilen({cap:'Rundbogentür',fuehrt:'Probensaal'}),['Tür zum','Probensaal']);
  assert.deepEqual(capZeilen({cap:'Eingangstür',fuehrt:'Platz vor dem Theater'}),['Tür zum','Platz vor dem','Theater']);
  assert.deepEqual(capZeilen({cap:'Kalender'}),['Kalender']);
  for(const l of capZeilen({fuehrt:'Ein sehr langer Name für einen Ort'}).slice(1))assert.ok(l.length<=13||!l.includes(' '),l);
});

test('markeBei: vor der ersten Note am Anfang, in einer Note mit Anteil, nach der letzten am Ende; ohne Daten null',()=>{
  const{markeBei,zeitenSchluessel}=require('../ansicht.js'),m=[{t:1,d:.5},{t:2,d:.5},{t:3,d:1}];
  assert.deepEqual(markeBei(m,0),{phase:'vor',i:0,anteil:0});
  assert.equal(markeBei(m,1.5).i,0);nah(markeBei(m,1.5).anteil,.5);
  assert.equal(markeBei(m,2.2).i,1);
  assert.equal(markeBei(m,3.9).phase,'in');assert.equal(markeBei(m,3.9).i,2);
  assert.deepEqual(markeBei(m,4.1),{phase:'nach',i:2,anteil:1});
  assert.equal(markeBei([],1),null);assert.equal(markeBei(m,NaN),null);
  assert.equal(zeitenSchluessel('http://x/audio/stuecke/walzer/walzer-summen-38-60.mp3?v=2'),'walzer/walzer-summen-38-60.mp3');
  assert.equal(zeitenSchluessel('audio/nk/marsch.mp3'),null);
});

test('naechsterOrt: nur in Reichweite (waagrecht), in Laufrichtung bevorzugt, sonst der nächste',()=>{
  const{naechsterOrt}=require('../ansicht.js'),O=[{id:'a',x:40},{id:'b',x:58},{id:'c',x:70}];
  assert.equal(naechsterOrt(O,62,1,18),'c');
  assert.equal(naechsterOrt(O,62,-1,18),'b');
  assert.equal(naechsterOrt(O,100,1,18),null);
  assert.equal(naechsterOrt(O,75,1,18),'c'); // nichts voraus: der nächste
});

test('noteMidi, tonFuer, zielSchlaege, taktBewertung (A23)',()=>{
  const A=require('../ansicht.js');
  assert.equal(A.noteMidi('c4'),60);assert.equal(A.noteMidi('f#5'),78);assert.equal(A.noteMidi('bb4'),70);assert.equal(A.noteMidi('x'),null);
  const I={toene:{a:{datei:'f/c6.mp3',midi:84},b:{datei:'f/d6.mp3',midi:86}}};
  assert.equal(A.tonFuer(I,'c5',1).datei,'f/c6.mp3');assert.equal(A.tonFuer(I,'c5',0),null);
  assert.deepEqual(A.zielSchlaege([[1,0],[2,2]],'4/4',4),[0,1,2,3]);
  assert.deepEqual(A.zielSchlaege([[1,0],[2,1.5]],'3/4',3),[0,1.5]);
  assert.equal(A.taktBewertung(1.05,[0,1,2]).art,'genau');assert.equal(A.taktBewertung(1.2,[0,1,2]).art,'fast');assert.equal(A.taktBewertung(1.5,[0,1,2]).art,'nichts');
});

test('sichtbareKarte: nur die gemeldeten Stationen und die aktuelle, nur Wege zwischen ihnen; karteGeometrie läuft darauf (K29)',()=>{
  const{sichtbareKarte}=require('../ansicht.js');
  const ids=Object.keys(KARTE.stationen),[a,b]=KARTE.wege[0];
  const k=sichtbareKarte(KARTE,[{id:b}],a);
  assert.deepEqual(Object.keys(k.stationen).sort(),[a,b].sort());
  assert.ok(k.wege.length>=1&&k.wege.every(([x,y])=>[a,b].includes(x)&&[a,b].includes(y)));
  assert.equal(Object.keys(sichtbareKarte(KARTE,ids.map(id=>({id})),a).stationen).length,ids.length);
  assert.equal(karteGeometrie(k,a).pins.length,2);
  assert.equal(KARTE.stationen[a]===k.stationen[a],true); // die Daten bleiben unverändert
});

test('Violinschlüssel und Vorzeichen sind gezeichnet (B9): der Schlüssel ist ein Pfad, kein Text, seine Schnecke liegt um die g-Linie',()=>{
  const svg=notenbild([['g4',2],['f#4',2],['bb4',2]],'3/4',null,{schluessel:true});
  assert.ok(!/<text[^>]*class="sl"/.test(svg)&&!/𝄞|♯|♭/.test(svg));
  const m=/<path class="sl" d="([^"]+)" transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)"/.exec(svg);assert.ok(m,'Pfad mit Lage');
  const A=+m[4],y0=+m[3];
  // die g-Linie ist die zweite Linie von unten: Linien liegen bei y(0..8), die g-Linie bei y(2) = unterste Linie minus ein Abstand
  const linien=[...svg.matchAll(/<line class="ls"[^>]*y1="([-\d.]+)"/g)].map(x=>+x[1]).sort((a,b)=>b-a);
  assert.equal(linien.length,5);assert.equal(y0,linien[1]);
  // Schnecke: die ersten Punkte des Pfads umschließen y=0 (die g-Linie)
  const z=m[1].match(/-?\d*\.?\d+/g).map(Number),ys=z.filter((_,i)=>i%2===1).slice(0,7);
  assert.ok(Math.min(...ys)<0&&Math.max(...ys)>0,'Schnecke um die g-Linie');
  // Ausdehnung: knapp unter der untersten (1) bis knapp über die oberste Linie (−3)
  const alleY=z.filter((_,i)=>i%2===1);assert.ok(Math.max(...alleY)>1&&Math.max(...alleY)<2);assert.ok(Math.min(...alleY)<-3&&Math.min(...alleY)>-4);
  assert.ok(A>0);
  assert.equal((svg.match(/<path class="vz"/g)||[]).length,2);
});

test('spielInstrument: unter der id oder in einer Spielart, die gewünschte zuerst',()=>{
  const{spielInstrument}=require('../ansicht.js');
  const I={instrumente:{floete:{a:1},'kontrabass-gestrichen':{b:1},'kontrabass-gezupft':{c:1}}};
  assert.deepEqual(spielInstrument(I,'floete','gezupft'),{a:1});
  assert.deepEqual(spielInstrument(I,'kontrabass','gezupft'),{c:1});
  assert.deepEqual(spielInstrument(I,'kontrabass','gestrichen'),{b:1});
  assert.ok(spielInstrument(I,'kontrabass',null));
  assert.equal(spielInstrument(I,'tuba','gezupft'),null);assert.equal(spielInstrument(null,'floete'),null);
});

/* ---------- Mittippen mit Zielkreis (B18) ---------- */
test('taktPlan: Zählzeiten, Gewicht, Takt und Ende aus zeiten.json; ohne Zählzeiten null',()=>{
  const{taktPlan}=require('../ansicht.js'),Z=require('../audio/stuecke/zeiten.json').dateien;
  assert.equal(taktPlan(null),null);assert.equal(taktPlan({}),null);assert.equal(taktPlan({zaehlzeiten:[[1,1,0]]}),null);
  const e=Z['marsch/marsch-summen-1-16.mp3'],p=taktPlan(e,'4/4');
  assert.equal(p.z,4);assert.equal(p.beats.length,16); // vier Takte zu vier Zählzeiten
  assert.deepEqual(p.beats.slice(0,4).map(b=>b.gewicht),['stark','leicht','mittel','leicht']);
  assert.ok(Math.abs(p.p-60/e.tempo.wert)<.02,'Zählzeit im Tempo des Stücks: '+p.p);
  assert.equal(p.t0,e.zaehlzeiten[0][2]);assert.ok(p.tEnde>p.beats[15].t);
  // Walzer: drei Zählzeiten, nur die Eins betont; Zweivierteltakt: acht Takte
  const w=taktPlan(Z['walzer/walzer-summen-38-60.mp3'],'3/4');assert.equal(w.z,3);assert.equal(w.beats.length,12);assert.equal(w.beats.filter(b=>b.gewicht==='stark').length,4);
  const o=taktPlan(Z['ouverture/ouverture-summen-1-32.mp3'],'2/4');assert.equal(o.z,2);assert.equal(o.beats.length,16);
  // Teilstück, das nicht bei Takt 1 beginnt
  assert.equal(taktPlan(Z['rohrfloeten/rohrfloeten-summen-3-18.mp3'],'2/4').beats[0].takt,3);
});

test('taktPlan: jede Klangdatei mit Zeiten ergibt einen Plan (sonst bietet die Ansicht das Mittippen nicht an)',()=>{
  const{taktPlan}=require('../ansicht.js'),Z=require('../audio/stuecke/zeiten.json').dateien;
  for(const[k,e]of Object.entries(Z)){const p=taktPlan(e);assert.ok(p,k);assert.ok(p.p>.3&&p.p<2,k+' p='+p.p);assert.equal(p.beats.filter(b=>b.gewicht==='stark').length,p.beats.filter(b=>b.zz===1).length,k)}
});

test('tippZiel: nächste Zählzeit, einmal getroffen zählt nicht noch einmal, „nur die Eins“ ignoriert die anderen',()=>{
  const{tippZiel}=require('../ansicht.js'),b=[{t:0,gewicht:'stark'},{t:.5,gewicht:'leicht'},{t:1,gewicht:'mittel'},{t:1.5,gewicht:'leicht'}];
  assert.deepEqual([tippZiel(.04,b,new Set(),'alle').art,tippZiel(.04,b,new Set(),'alle').i],['genau',0]);
  assert.equal(tippZiel(.65,b,new Set(),'alle').art,'fast');assert.equal(tippZiel(.65,b,new Set(),'alle').i,1);
  assert.equal(tippZiel(.5,b,new Set(),'eins').art,'nichts'); // die Zwei zählt in „nur die Eins“ nicht
  assert.equal(tippZiel(.04,b,new Set([0]),'eins').art,'nichts'); // die Eins ist schon getroffen
  assert.equal(tippZiel(.04,[],new Set(),'alle').art,'nichts');
});

test('taktFazit: freundlich, ohne Note, nennt die Zahlen',()=>{
  const{taktFazit}=require('../ansicht.js');
  assert.match(taktFazit(3,1,4),/Alle 4 getroffen, 3 davon ganz genau/);assert.match(taktFazit(1,1,4),/2 von 4/);assert.match(taktFazit(0,0,4),/0 von 4/);assert.match(taktFazit(0,0,0),/mit/);
});

/* ---------- Plakat: Bildfolge, Einrollen, Fetzen (werkstatt/plakat/plakat.js, rein) ---------- */
const PL=require('../werkstatt/plakat/plakat.js');
const ECKE={bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200};
const ROLLE={px:[440,146,400,510],fetzen:[645,408]};

test('szeneAbbildung: slice füllt die Szene 160×100 mit dem Raumbild 1280×714, mittig beschnitten',()=>{
  const a=PL.szeneAbbildung();nah(a.s,100/714);nah(a.oy,0);nah(a.ox,(160-1280*100/714)/2);
  const r=PL.pxZuSzene([0,0,1280,714]);nah(r.h,100);nah(r.w,1280*100/714);
  const m=PL.pxZuSzene([640,357,0.001,0.001]);nah(m.x,80);nah(m.y,50); // die Bildmitte liegt in der Szenenmitte
  const hoch=PL.szeneAbbildung(1000,1000);nah(hoch.s,.16);nah(hoch.ox,0);nah(hoch.oy,(100-160)/2);
});

test('bildfolgeDaten: prüft, ergänzt folge und Dauerschleife, lehnt Unbrauchbares ab',()=>{
  assert.deepEqual(PL.bildfolgeDaten(ECKE),{...ECKE});
  const pip=PL.bildfolgeDaten({bild:'img/anim/pip-fetzen.webp',bilder:8,takt:125,px:[545,714,170,302]});
  assert.deepEqual(pip.folge,[0,1,2,3,4,5,6,7]);assert.equal(pip.pause,0);
  assert.equal(PL.bildfolgeDaten({bild:'img/anim/a.webp',bilder:2}).px,null); // ohne px: füllt das Element
  for(const schlecht of[null,{},{...ECKE,bild:'http://fremd.example/x.webp'},{...ECKE,bild:'../x.webp'},{...ECKE,bilder:0},{...ECKE,folge:[0,8]},{...ECKE,folge:[0.5]},{...ECKE,px:[1,2,3]},{...ECKE,px:[1,2,0,5]}])
    assert.equal(PL.bildfolgeDaten(schlecht),null,JSON.stringify(schlecht));
  assert.equal(PL.bildfolgeDaten({...ECKE,takt:-5}).takt,125);
  assert.equal(PL.bildfolgeDaten({...ECKE,pause:-1}).pause,0);
});

test('bildfolgeBild: Folge 0,1,0,1,0 mit Pause, danach von vorn; Dauerschleife ohne Pause',()=>{
  const d=PL.bildfolgeDaten(ECKE);
  assert.deepEqual([0,159,160,319,320,480,640,799].map(t=>PL.bildfolgeBild(d,t)),[0,0,1,1,0,1,0,0]);
  assert.equal(PL.bildfolgeBild(d,800),0);assert.equal(PL.bildfolgeBild(d,800+2199),0); // Pause: Ruhe auf dem ersten Bild
  assert.equal(PL.bildfolgeBild(d,3000+160),1);assert.equal(PL.bildfolgeBild(d,-1),0); // neuer Durchlauf; Zeit vor dem Start bricht nicht
  const pip=PL.bildfolgeDaten({bild:'img/anim/pip-fetzen.webp',bilder:8,takt:125});
  assert.deepEqual([0,125,875,1000,1125].map(t=>PL.bildfolgeBild(pip,t)),[0,1,7,0,1]);
});

test('einrollenFortschritt: sanft von 0 bis knapp unter 1, nie rückwärts, nie außerhalb',()=>{
  assert.equal(PL.einrollenFortschritt(-50),0);assert.equal(PL.einrollenFortschritt(0),0);
  nah(PL.einrollenFortschritt(PL.EINROLLEN_MS),.93);nah(PL.einrollenFortschritt(99999),.93);
  let v=-1;for(let ms=0;ms<=2000;ms+=50){const t=PL.einrollenFortschritt(ms);assert.ok(t>=v);v=t}
  assert.ok(PL.einrollenFortschritt(PL.EINROLLEN_MS/2)>.4&&PL.einrollenFortschritt(PL.EINROLLEN_MS/2)<.5);
});

test('einrollenLage: die Kante wandert von unten nach oben, die Rolle wird dicker und bleibt im Plakat',()=>{
  const l0=PL.einrollenLage(0,ROLLE);nah(l0.kante,656);assert.equal(l0.sichtbar,false);
  const l1=PL.einrollenLage(1,ROLLE);nah(l1.kante,146);nah(l1.dick,36);
  let vorher=PL.einrollenLage(0,ROLLE);
  for(let t=.05;t<=1;t+=.05){const l=PL.einrollenLage(t,ROLLE);
    assert.ok(l.kante<vorher.kante,'Kante steigt');assert.ok(l.dick>vorher.dick,'Rolle wird dicker');
    assert.ok(l.rolleOben>=146-1e-9,'nie über dem Plakat');vorher=l}
  assert.equal(PL.einrollenLage(2,ROLLE).kante,146);assert.equal(PL.einrollenLage(-1,ROLLE).kante,656); // außerhalb abgeschnitten
});

test('fetzenFrei: erst wenn die Rolle den Notenfetzen (Oberkante 408) erreicht',()=>{
  assert.equal(PL.fetzenFrei(0,ROLLE),false);
  assert.equal(PL.fetzenFrei(.3,ROLLE),false); // Kante 503
  assert.equal(PL.fetzenFrei(.5,ROLLE),true); // Kante 401 < 418
  assert.equal(PL.fetzenFrei(.93,ROLLE),true);
  // monoton: einmal frei, bleibt frei
  let frei=false;for(let t=0;t<=1;t+=.01){const f=PL.fetzenFrei(t,ROLLE);assert.ok(!frei||f);frei=f}
});

test('fetzenFall und pipAuftritt: Schlüsselbilder wachsen mit dem Maßstab und enden unter dem Bild',()=>{
  const f=PL.fetzenFall(1),g=PL.fetzenFall(.14);
  assert.equal(f.length,4);assert.equal(f[0].offset,0);assert.equal(f[3].offset,1);
  assert.match(f[3].transform,/translate\(-4\.000px,400\.000px\)/);assert.match(g[3].transform,/translate\(-0\.560px,56\.000px\)/);
  // vom Fetzen (Szenenhöhe 408*0.14=57) bis 57+56 > 100: er verlässt die Szene
  assert.ok(408*100/714+400*100/714>100);
  const p=PL.pipAuftritt(.14);assert.equal(p[0].transform,'translateY(0px)');assert.match(p[1].transform,/-29\.680px/);
});

/* ---------- Plakatstrecke im Spiel (B11): ansicht.js trägt dieselben Bausteine wie die Werkstatt ---------- */
test('Plakat in ansicht.js: die rechnenden Funktionen sind dieselben wie in werkstatt/plakat/plakat.js',()=>{
  const{Plakat}=require('../ansicht.js');
  for(const n of['szeneAbbildung','pxZuSzene','bildfolgeDaten','bildfolgeBild','einrollenFortschritt','einrollenLage','fetzenFrei','fetzenFall','pipAuftritt'])
    assert.equal(Plakat[n].toString(),PL[n].toString(),n+' weicht von der Werkstatt ab');
  assert.equal(Plakat.EINROLLEN_MS,PL.EINROLLEN_MS);
});
test('ortFolgePx: Pip mit dem Fetzen steht mittig über dem Ort, 42 Einheiten hoch; die Strecke setzt ihn 200 Pixel tiefer an',()=>{
  const{ortFolgePx,PIP_FOLGE,Plakat}=require('../ansicht.js'),ab=Plakat.szeneAbbildung(),o={x:80,y:86};
  const p=ortFolgePx(o),r=Plakat.pxZuSzene(p,ab);
  assert.ok(Math.abs(r.x+r.w/2-80)<1e-9,'mittig');assert.ok(Math.abs(r.y-72)<1e-9,'Oberkante 14 über dem Ort … unter ihm');assert.ok(Math.abs(r.h-PIP_FOLGE.h)<1e-9);
  assert.ok(Math.abs(p[2]/p[3]-360/640)<0.01,'Seitenverhältnis eines Bildes der Folge (360×640)');
});
test('Daten der Plakatstrecke: Fläche, Fetzen und Bildfolgen von kern sind für die Bausteine gültig',()=>{
  const{RAEUME,GEGENSTAENDE}=require('../raeume.js'),{Plakat,ortFolgePx}=require('../ansicht.js'),fs=require('node:fs'),path=require('node:path');
  const nah=RAEUME.plakatwand,pl=nah.orte.find(o=>o.id==='plakat'),pip=nah.orte.find(o=>o.id==='fetzen');
  assert.ok(Plakat.plakatStrecke&&pl.einrollen&&pl.folgt==='fetzen');
  const ecke=RAEUME.theater_aussen.bilder.find(b=>b.bildfolge).bildfolge;
  assert.ok(Plakat.bildfolgeDaten(ecke),'Ecke am Raumbild');assert.ok(Plakat.bildfolgeDaten({...pip.bildfolge,px:ortFolgePx(pip)}),'Pip am Ort');
  for(const f of[ecke.bild,pip.bildfolge.bild,nah.bild,'img/szenen/plakatwand-leer.jpg',GEGENSTAENDE.plakat.schau.bild])assert.ok(fs.existsSync(path.join(__dirname,'..',f)),f);
  assert.deepEqual(Object.keys(GEGENSTAENDE.plakat.schau),['bild'],'der Plakattext steht im Bild, nicht in der Ansicht');
});

/* Loge (Akt 4): Bühnenfeld je Stück und Programmzettel (rein) */
test('Bühnenfeld: Dateiname aus der Melodie des Orts, Lage im Raumbild; jede der acht Dateien liegt vor, jede Melodie hat ein Feld',()=>{
  const{RAEUME}=require('../raeume.js'),{buehnenDatei,zettelOrt,buehnenLage,BUEHNE}=require('../ansicht.js'),fs=require('node:fs'),path=require('node:path');
  const prog=RAEUME.loge.orte.filter(zettelOrt);assert.equal(prog.length,8);
  assert.deepEqual(prog.map(o=>o.melodie),['ouverture','marsch','arabisch','chinesisch','trepak','rohrfloeten','walzer','zuckerfee']);
  for(const o of prog)assert.ok(fs.existsSync(path.join(__dirname,'..',buehnenDatei(o.melodie))),o.melodie);
  assert.equal(buehnenDatei('walzer'),'img/szenen/loge-buehne/walzer.webp');assert.equal(buehnenDatei('../x'),null);assert.equal(buehnenDatei(null),null);
  assert.deepEqual(BUEHNE.px,[770,290,445,285]);
  const L=buehnenLage();assert.ok(L.x>0&&L.x+L.w<=161&&L.y>0&&L.y+L.h<=100,'die Bühne liegt im Bild');assert.ok(Math.abs(L.w/L.h-445/285)<1e-9,'Seitenverhältnis des Felds bleibt');
});
test('Programmzettel: Zeilen in Reihenfolge der Daten, Titel ohne Zahl, gehört nach dem Merkzeichen; Seiten je Bildschirmgröße; Wischen',()=>{
  const{RAEUME}=require('../raeume.js'),{zettelZeilen,zettelProBlatt,zettelBlaetter,zettelTeil,zettelWisch,zettelOrt}=require('../ansicht.js');
  const zl=zettelZeilen(RAEUME.loge.orte,()=>true,{'prog_gehoert:walzer':true,'gehoert:ouverture':true});
  assert.equal(zl.length,8);assert.deepEqual(zl.map(x=>x.nr),[1,2,3,4,5,6,7,8]);assert.equal(zl[0].titel,'Ouvertüre');assert.equal(zl[7].titel,'Tanz der Zuckerfee');
  assert.deepEqual(zl.filter(x=>x.gehoert).map(x=>x.melodie),['walzer']);assert.ok(zl.every(x=>zettelOrt({art:'hoeren',id:x.id})));
  assert.equal(zettelZeilen(RAEUME.loge.orte,()=>true,{'gehoert:walzer':true,'gehoert:marsch':true}).filter(x=>x.gehoert).length,0,'das frühere Merkzeichen zählt nicht');
  assert.equal(zettelZeilen(RAEUME.loge.orte,o=>o.id!=='prog3',{}).length,7,'nicht sichtbare Stücke fehlen');
  assert.equal(zettelProBlatt(1440,900),8);assert.equal(zettelProBlatt(1180,820),8);assert.equal(zettelProBlatt(390,844),3);assert.equal(zettelProBlatt(750,342),2);
  assert.equal(zettelBlaetter(8,8),1);assert.equal(zettelBlaetter(8,3),3);assert.equal(zettelBlaetter(8,2),4);assert.equal(zettelBlaetter(0,3),1);
  assert.deepEqual(zettelTeil(zl,2,3).map(x=>x.nr),[7,8]);assert.deepEqual(zettelTeil(zl,0,3).map(x=>x.nr),[1,2,3]);
  assert.equal(zettelWisch(-80,5),1);assert.equal(zettelWisch(80,5),-1);assert.equal(zettelWisch(20,0),0);assert.equal(zettelWisch(-60,60),0,'ein schräger Zug ist kein Wischen');
});

test('Tafel „Ende“: mit Bild ein <image> ohne Text, in jedem Format im Rahmen und über dem Knopf „Weiter“; ohne Bild der Text als Rückfall',()=>{
  const{tafelSvg,tafelBildLage}=require('../ansicht.js');
  for(const[b,h]of[[1440,900],[390,844],[844,390],[1180,820],[750,342]]){
    const L=tafelBildLage(b,h),c=Math.max(.42,Math.min(1.25,Math.min(b,h)/860)),r3=56*c;
    assert.ok(L.x>=r3&&L.x+L.w<=b-r3&&L.y>=r3&&L.y+L.h<=h-120,`im Rahmen und über dem Knopf (${b}×${h}): ${JSON.stringify(L)}`);
    assert.ok(Math.abs(L.w/L.h-862/507)<.02,'Seitenverhältnis bleibt');
    const s=tafelSvg(b,h,'img/ui/ende-schriftzug.webp');assert.ok(s.includes('<image')&&!s.includes('<text'),'mit Bild kein Text');assert.ok(!s.includes('Ende</text>'));
    assert.ok(tafelSvg(b,h).includes('Ende</text>')&&!tafelSvg(b,h).includes('<image'),'ohne Bild der Text')}
  const q=tafelBildLage(1440,900),hoch=tafelBildLage(390,844);
  assert.ok(q.w/1440>.4&&q.w/1440<=.52,'Querformat etwa die halbe Breite: '+q.w/1440);assert.ok(hoch.w/390>.7&&hoch.w/390<=.8,'Hochformat etwa drei Viertel: '+hoch.w/390);
});

/* ---------- Bilder der Gegenstände, Raster der Tasche, Seiten des Notizbuchs ---------- */
const{gegenstandBild,taschenRaster,seitenAufteilen,seitenAusgleichen,teilWorte}=require('../ansicht.js');
const{GEGENSTAENDE:GG,KATALOG:KK}=require('../raeume.js');

test('gegenstandBild: Instrument zeigt das Bild aus dem Katalog, Name als Alternativtext',()=>{
  const b=gegenstandBild(GG,KK,'kleinetrommel');
  assert.equal(b.src,KK.instrumente.kleinetrommel.bild);assert.equal(b.alt,'Kleine Trommel');
  assert.match(b.src,/kleine-trommel\.webp$/);
});

test('gegenstandBild: jedes Instrument-Bild des Katalogs, auf das ein Gegenstand zeigt, gibt es als Datei',()=>{
  const fs=require('node:fs'),path=require('node:path');let n=0;
  for(const[id,g]of Object.entries(GG))if(g.instrument){const b=gegenstandBild(GG,KK,id);assert.ok(b,id+' ohne Bild');assert.ok(fs.existsSync(path.join(__dirname,'..',b.src)),b.src);n++}
  assert.ok(n>=6);
});

test('gegenstandBild: eigenes Feld bild gilt vor dem Instrument; ohne Bild null',()=>{
  const G={a:{name:'A',instrument:'x',bild:'img/a.webp'},b:{name:'B',e:'📄'},c:{name:'C',instrument:'fehlt'}};
  const K={instrumente:{x:{bild:'img/x.webp'}}};
  assert.equal(gegenstandBild(G,K,'a').src,'img/a.webp');
  assert.equal(gegenstandBild(G,K,'b'),null);
  assert.equal(gegenstandBild(G,K,'c'),null);
  assert.equal(gegenstandBild(G,K,'unbekannt'),null);
  assert.equal(gegenstandBild(G,K,'__proto__'),null);
});

test('taschenRaster: wenige Gegenstände liegen groß, ohne zu rollen',()=>{
  const r=taschenRaster(3,1000,500);assert.deepEqual([r.spalten,r.zeilen,r.zelle,r.scrollt],[3,1,150,false]);
});

test('taschenRaster: zehn Gegenstände füllen die Fläche, Zellen bleiben bei mindestens 92',()=>{
  const r=taschenRaster(10,1000,420);assert.ok(r.spalten*r.zeilen>=10);assert.ok(r.zelle>=92);assert.equal(r.scrollt,false);
});

test('taschenRaster: sehr viele Gegenstände auf kleiner Fläche rollen statt zu schrumpfen',()=>{
  const r=taschenRaster(30,330,190);assert.equal(r.scrollt,true);assert.ok(r.zelle>=92);assert.equal(r.spalten,3);assert.equal(r.zeilen,10);
});

test('taschenRaster: leer und ungültige Fläche',()=>{
  assert.equal(taschenRaster(0,500,500).zeilen,0);assert.equal(taschenRaster(5,0,500).zeilen,0);
});

test('seitenAufteilen: füllt Seiten bis passt „nein“ sagt, die erste Seite wird gemeldet',()=>{
  const erste=[];
  const s=seitenAufteilen([1,2,3,4,5],(t,e)=>{erste.push(e);return t.length<=2});
  assert.deepEqual(s,[[1,2],[3,4],[5]]);assert.equal(erste[0],true);assert.equal(erste[erste.length-1],false);
});

test('seitenAufteilen: ein zu großer Eintrag bekommt eine eigene Seite, leer ergibt eine leere Seite',()=>{
  assert.deepEqual(seitenAufteilen([1,2],()=>false),[[1],[2]]);
  assert.deepEqual(seitenAufteilen([],()=>true),[[]]);
});

test('gegenstandBild: jeder Gegenstand hat ein Bild, und die Datei liegt im Projekt',()=>{
  const fs=require('node:fs'),path=require('node:path');
  for(const id of Object.keys(GG)){const b=gegenstandBild(GG,KK,id);assert.ok(b,id+' ohne Bild');assert.ok(fs.existsSync(path.join(__dirname,'..',b.src)),id+': '+b.src);assert.ok(b.alt)}
});

test('seitenAusgleichen: die letzte Doppelseite wird je zur Hälfte links und rechts gefüllt',()=>{
  assert.deepEqual(seitenAusgleichen([[1,2,3,4]],null),[[1,2],[3,4]],'eine volle linke Seite, rechts nichts: halbieren');
  assert.deepEqual(seitenAusgleichen([[1,2,3]],null),[[1,2],[3]]);
  assert.deepEqual(seitenAusgleichen([[1,2,3,4,5,6,7],[8]],null),[[1,2,3,4],[5,6,7,8]],'links sieben, rechts einer: 4 und 4');
  assert.deepEqual(seitenAusgleichen([[1,2],[3,4],[5,6]],null),[[1,2],[3,4],[5],[6]],'nur die letzte Ansicht wird angefasst');
  assert.deepEqual(seitenAusgleichen([[1]],null),[[1]],'ein einzelner Eintrag bleibt');
  assert.deepEqual(seitenAusgleichen([[]],null),[[]]);
  assert.deepEqual(seitenAusgleichen([[1,2,3,4]],null,1),[[1,2,3,4]],'bei einer Seite (hochkant) ändert sich nichts');
});
test('seitenAusgleichen: passt eine Hälfte nicht, bleibt alles',()=>{
  const S=[[1,2,3],[4]];
  assert.deepEqual(seitenAusgleichen(S,(t,i)=>false),S);
  const ok=seitenAusgleichen([[1,2,3,4]],(t,i)=>t.length<=2&&(i===0||i===1));
  assert.deepEqual(ok,[[1,2],[3,4]]);
});
test('teilWorte: größte Zahl Wörter, die noch passt (0, wenn keines passt)',()=>{
  assert.equal(teilWorte(10,n=>n<=4),4);
  assert.equal(teilWorte(10,n=>true),10);
  assert.equal(teilWorte(10,n=>false),0);
  assert.equal(teilWorte(0,n=>true),0);
});
