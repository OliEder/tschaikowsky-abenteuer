const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../werkstatt/atmen/rein.js');
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ungleich '+b);

test('Atemkurve: 0 beim Ausatmen, 1 voll eingeatmet, stetig und periodisch',()=>{
  near(A.kurve(0,'gleich'),0);near(A.kurve(.5,'gleich'),1);near(A.kurve(.999999,'gleich'),0,1e-6);
  near(A.kurve(0,'ein'),0);near(A.kurve(A.EIN_ANTEIL,'ein'),1);near(A.kurve(.999999,'ein'),0,1e-6);
  for(const v of A.VERLAEUFE)for(let p=0;p<1;p+=.01){const k=A.kurve(p,v);assert.ok(k>=0&&k<=1)}});
test('Verlauf ein: Einatmen schneller als Ausatmen (größere Steigung)',()=>{
  const s=(p,q)=>Math.abs(A.kurve(q,'ein')-A.kurve(p,'ein'))/(q-p);
  assert.ok(s(.1,.2)>s(.7,.8));
  // bei gleicher Zeit nach dem Beginn ist es beim schnellen Einatmen schon weiter
  assert.ok(A.kurve(.2,'ein')>A.kurve(.2,'gleich'))});
test('Dehnung: Stärke mal Kurve, Dauer und Versatz',()=>{
  const o={staerke:.005,dauer:4,verlauf:'gleich',versatz:0};
  near(A.dehnung(0,o),0);near(A.dehnung(2,o),.005);near(A.dehnung(4,o),0,1e-12);near(A.dehnung(1,o),.0025);
  near(A.dehnung(0,{...o,versatz:2}),.005);                                  // Versatz um den halben Atemzug
  near(A.dehnung(7.5,o),A.dehnung(3.5,o),1e-12);                             // periodisch
  near(A.dehnung(2,{...o,staerke:0}),0)});
test('Versatz je Figur: verschieden und im Bereich',()=>{
  const v=[0,1,2,3,4].map(A.versatzAnteil);
  assert.equal(new Set(v.map(x=>x.toFixed(4))).size,5);for(const x of v)assert.ok(x>=0&&x<1)});
test('Trennhöhen: Hals über Hüfte mit Mindestabstand, Grenzen',()=>{
  assert.deepEqual(A.trennung(.22,.55),{hals:.22,hueft:.55});
  const t=A.trennung(.6,.5);assert.ok(t.hueft-t.hals>=.05-1e-9);
  const u=A.trennung(NaN,undefined);near(u.hals,.22);near(u.hueft,.55)});

const g={H:600,hals:.22,hueft:.55,anker:.35,kipp:0};
test('Zeilenabbildung: Beine fest, stetig über die Trennlinien',()=>{
  for(const art of ['rumpf','brust']){
    const d=.02;
    assert.equal(A.zeile(400,art,d,g).src,400);                                   // unterhalb der Hüfte unverändert
    const h=g.hueft*g.H,n=g.hals*g.H,lift=d*(h-n);
    near(A.zeile(h-1e-9,art,d,g).src,A.zeile(h,art,d,g).src,1e-6);                // keine Naht an der Hüfte
    near(A.zeile(n-lift-1e-9,art,d,g).src,A.zeile(n-lift+1e-9,art,d,g).src,1e-6); // keine Naht am Hals
    for(let y=0;y<600;y+=.5)assert.ok(A.zeile(y+.5,art,d,g).src<=A.zeile(y+1,art,d,g).src+1e-9) } // monoton: keine Faltung
});
test('Zeilenabbildung: ganze Figur dehnt um den Fuß',()=>{
  const z=A.zeile(600,'ganz',.02,g);near(z.src,600);                              // Fußzeile bleibt
  assert.ok(A.zeile(300,'ganz',.02,g).src>300);                                  // Quelle weiter unten = Bild nach oben geschoben
  near(A.zeile(-600*.02,'ganz',.02,g).src,0,1e-9)});                              // Scheitel steigt um d mal H
test('Kopfhub in Pixeln',()=>{
  near(A.kopfHub('rumpf',.01,g),.01*(.55-.22)*600,1e-9);
  near(A.kopfHub('brust',.01,g),A.kopfHub('rumpf',.01,g),1e-12);
  near(A.kopfHub('ganz',.01,g),.01*(600-.22*600/2),1e-9);
  near(A.kopfHub('rumpf',0,g),0);
  assert.ok(A.kopfHub('ganz',.01,g)>A.kopfHub('rumpf',.01,g))});
test('Brust: waagrechte Dehnung höchstens 1 Prozent, an Hals und Hüfte null',()=>{
  let m=1;for(let y=0;y<600;y+=.5){const z=A.zeile(y,'brust',.02,g);if(z.sx>m)m=z.sx}
  assert.ok(m-1<=.01+1e-12&&m-1>.005);
  near(A.zeile(.55*600,'brust',.02,g).sx,1,1e-9);
  assert.equal(A.zeile(300,'rumpf',.02,g).sx,1)});
test('Neigung des Kopfs: nur oberhalb des Halses, stetig, klein',()=>{
  const k={...g,kipp:.3*Math.PI/180};
  assert.equal(A.zeile(400,'rumpf',0,k).shift,0);
  let max=0;for(let y=0;y<.22*600;y++)max=Math.max(max,Math.abs(A.zeile(y+.5,'rumpf',0,k).shift));
  assert.ok(max<.22*600*.0053&&max>0);
  for(let y=0;y<600;y+=.25)assert.ok(Math.abs(A.zeile(y,'rumpf',0,k).shift-A.zeile(y+.25,'rumpf',0,k).shift)<.05)});
test('Lidschlag: 120 ms, Höhepunkt in der Mitte; nächster Zeitpunkt 3 bis 7 s später',()=>{
  assert.equal(A.lidWert(-.01),0);near(A.lidWert(.06),1);assert.equal(A.lidWert(.121),0);near(A.lidWert(0),0);
  near(A.naechstesBlinzeln(10,0),13);near(A.naechstesBlinzeln(10,1),17);near(A.naechstesBlinzeln(10,.5),15);near(A.naechstesBlinzeln(10,5),17)});
test('Zufallsfolge ist wiederholbar und liegt in [0,1)',()=>{
  const a=A.zufall(5),b=A.zufall(5);for(let i=0;i<20;i++){const x=a();assert.equal(x,b());assert.ok(x>=0&&x<1)}});
test('Werte aus der Adresse: Voreinstellung, Prüfung, Hin und zurück',()=>{
  const v=A.werteLesen('');assert.equal(v.art,'rumpf');near(v.st,.5);near(v.da,3.5);assert.equal(v.vs,1);assert.equal(v.mass,1);
  const w=A.werteLesen('art=brust&st=9&da=1&ve=ein&lid=ii&mass=3&kopf=0.3&modus=ruhe&tr=pip:70:30&fm=tsch:neu;x:bla&szene=../x');
  assert.equal(w.art,'brust');near(w.st,2);near(w.da,2);assert.equal(w.ve,'ein');assert.equal(w.lid,'ii');assert.equal(w.mass,3);near(w.kopf,.3);
  assert.equal(w.modus,'ruhe');assert.deepEqual(w.tr,{pip:{hals:30,hueft:70}});assert.deepEqual(w.fm,{tsch:'neu'});assert.equal(w.szene,'foyer');
  assert.deepEqual(A.werteLesen(A.werteSchreiben(w)),w);
  assert.equal(A.werteSchreiben(A.werteLesen('')),'');
  assert.equal(A.werteLesen('art=quatsch&st=abc').art,'rumpf')});
test('Werttext nennt alles Gewählte',()=>{
  const t=A.werteText(A.werteLesen('art=brust&st=0.8&da=4&lid=i'));
  for(const s of['Oberkörper mit Brust','0,8 Prozent','4 s','Weg i','Spielgröße'])assert.ok(t.includes(s),s)});
