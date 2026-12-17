/* Tests für das Notenspiel der Werkstatt (werkstatt/takt/takt.js, reine Rechenfunktionen) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../werkstatt/takt/takt.js');
const ZEITEN=JSON.parse(fs.readFileSync(__dirname+'/../audio/stuecke/zeiten.json','utf8')).dateien;
const MARSCH=ZEITEN['marsch/marsch-klavier-1-16.mp3'],WALZER=ZEITEN['walzer/walzer-klavier-34-60.mp3'];
const nah=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const perfekt=noten=>noten.map(n=>({knopf:n.knopf,druck:n.t,los:n.t+n.d}));

test('rundenNoten: Flöte bekommt alle Töne der Stimme in den gewählten Takten, nach Zeit sortiert, ab 0',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:1});
  const soll=MARSCH.stimme.filter(n=>n.takt<=4).length;
  assert.equal(R.noten.length,soll);assert.ok(R.noten[0].t>=0&&R.noten[0].t<.05);
  assert.ok(R.noten.every((n,i,l)=>!i||l[i-1].t<=n.t));
  nah(R.ende,MARSCH.takte[4][1]-MARSCH.takte[0][1],1e-3);
  nah(R.vor,MARSCH.takte[1][1]-MARSCH.takte[0][1],1e-3);assert.equal(R.vorTicks.length,4);assert.ok(R.vorTicks.every(k=>k.t<0));
});
test('Tempo 60 Prozent streckt Einsatz, Dauer, Ende und Einzählen',()=>{
  const a=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:1}),b=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:.6});
  assert.equal(a.noten.length,b.noten.length);
  a.noten.forEach((n,i)=>{nah(b.noten[i].t,n.t/.6,2e-3);nah(b.noten[i].d,n.d/.6,2e-3)});
  nah(b.ende,a.ende/.6,2e-3);nah(b.vor,a.vor/.6,2e-3);
  const s=T.strecken(a.noten,.6);nah(s[5].t,a.noten[5].t/.6,2e-3);nah(s[5].d,a.noten[5].d/.6,2e-3);
});
test('Triangel bekommt nur die betonten Zählzeiten (Marsch: Eins und Drei), Tamburin alle, geteilt in rasseln und schlagen',()=>{
  const tr=T.rundenNoten(MARSCH,{instrument:'triangel',takte:4,rate:1});
  assert.equal(tr.noten.length,8);assert.ok(tr.noten.every(n=>n.d===0&&(n.zz===1||n.zz===3)));
  assert.deepEqual(tr.noten.slice(0,2).map(n=>n.ton),['offen','gedaempft']);
  const ta=T.rundenNoten(MARSCH,{instrument:'tamburin',takte:4,rate:1});
  assert.equal(ta.noten.length,16);assert.equal(ta.noten.filter(n=>n.knopf===1).length,8);assert.equal(ta.noten[0].ton,'schlag');assert.equal(ta.noten[1].ton,'schuettler');
});
test('Walzer beginnt in dem Takt, in dem die Melodiestimme einsetzt',()=>{
  const R=T.rundenNoten(WALZER,{instrument:'floete',takte:4,rate:1});assert.equal(R.takt0,38);assert.ok(R.noten[0].t<.05);
});
test('Wertung einer Note: Einsatz linear, kurze Noten nur Einsatz, Halten zählt 30 Prozent',()=>{
  const lang={t:2,d:1},kurz={t:2,d:.1};
  assert.equal(T.wertungNote(lang,2,3),100);
  assert.equal(T.wertungNote(kurz,2,2.01),100);
  assert.equal(T.wertungNote(kurz,2.15,2.16),50);          // halbes Fenster daneben
  assert.equal(T.wertungNote(kurz,2.15,9),50);             // Halten egal
  assert.equal(T.wertungNote(lang,2,2.05),71);              // 70 vom Einsatz, kaum gehalten
  assert.ok(T.wertungNote(lang,2,3)>T.wertungNote(lang,2,2.3));   // länger halten ist besser
  assert.equal(T.wertungNote(lang,null,null),0);
  assert.equal(T.wertungNote(kurz,2.4,2.4),0);             // außerhalb des Fensters
});
test('Fenster wirkt: dieselbe Abweichung zählt im größeren Fenster mehr',()=>{
  const n={t:1,d:0};assert.equal(T.wertungNote(n,1.1,1.1,{fenster:.15}),33);assert.equal(T.wertungNote(n,1.1,1.1,{fenster:.45}),78);
});
test('Kombo: Faktor steigt je Note um den Schritt bis 2,0, eine Note unter 50 setzt zurück',()=>{
  let k={serie:0,beste:0},f=[];
  for(let i=0;i<14;i++){const r=T.komboSchritt(k,100);k=r;f.push(r.faktor)}
  assert.deepEqual(f.slice(0,3),[1,1.1,1.2]);assert.equal(f[10],2);assert.equal(f[13],2);assert.equal(k.beste,14);
  const r=T.komboSchritt(k,49);assert.equal(r.faktor,1);assert.equal(r.serie,0);assert.equal(r.gewertet,49);assert.equal(r.beste,14);
  assert.equal(T.komboSchritt({serie:5,beste:5},50,{schritt:.2}).faktor,2);
});
test('perfekter Durchlauf liegt mit Kombo deutlich über 100, auch bei allen Instrumenten',()=>{
  for(const inst of['floete','triangel','tamburin']){
    const R=T.rundenNoten(MARSCH,{instrument:inst,takte:8,rate:.6});
    const e=T.rundeAuswerten(R.noten,perfekt(R.noten));
    assert.ok(e.durchschnitt>140,inst+' '+e.durchschnitt);assert.ok(e.geschafft);assert.equal(e.getroffen,e.gesamt);assert.equal(e.serie,e.gesamt);}
});
test('jede zweite Note verpasst bleibt unter 100 und ist nicht geschafft',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1});
  const e=T.rundeAuswerten(R.noten,perfekt(R.noten).filter((_,i)=>i%2===0));
  assert.ok(e.durchschnitt<=50.5&&e.durchschnitt>40,String(e.durchschnitt));assert.equal(e.geschafft,false);
  assert.ok(e.serie<=2);  // die Serie zählt in der Reihenfolge des Fertigwerdens, ein verpasster Ton wird erst nach dem Fenster gezählt
});
test('ohne jede Eingabe: 0 Punkte, nicht geschafft, keine Ausnahme',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:1}),e=T.rundeAuswerten(R.noten,[]);
  assert.equal(e.durchschnitt,0);assert.equal(e.geschafft,false);assert.equal(e.getroffen,0);assert.equal(e.fertig,true);
});
test('Schwelle wirkt',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'triangel',takte:4,rate:1});
  const mitte=perfekt(R.noten).filter((_,i)=>i%2===0);
  assert.equal(T.rundeAuswerten(R.noten,mitte,{schwelle:140}).geschafft,false);
  assert.equal(T.rundeAuswerten(R.noten,perfekt(R.noten),{schwelle:60}).geschafft,true);
  assert.equal(T.rundeAuswerten(R.noten,mitte,{schwelle:60}).geschafft,false);
  assert.equal(T.geschafft(100,100),true);assert.equal(T.geschafft(99.9,100),false);
});
test('Zuordnung: die nächste offene Note derselben Taste im Fenster; zu spät oder falsche Taste trifft nicht',()=>{
  const noten=[{t:1,d:0,knopf:0},{t:1.2,d:0,knopf:1},{t:1.4,d:0,knopf:0}];
  const R=T.neueRunde(noten);
  assert.equal(R.druck(1,1.1,'a').i,1);assert.equal(R.druck(0,1.35,'b').i,2);assert.equal(R.druck(0,1.0,'c').i,0);
  assert.equal(T.neueRunde(noten).druck(0,3,'x').i,-1);
});
test('lange Note: Loslassen wertet; zu langes Halten wird nach dem Fenster beendet',()=>{
  const R=T.neueRunde([{t:1,d:1,knopf:0}]);R.druck(0,1,'a');
  assert.equal(R.zeit(2.1).length,0);const aus=R.zeit(2.4);assert.equal(aus.length,1);assert.ok(aus[0].punkte>=70&&aus[0].punkte<100);
});
test('Wort, Satz, Herausforderung, Bestwert, Tonwahl',()=>{
  assert.equal(T.wortFuer(95),'Genau!');assert.equal(T.wortFuer(60),'Weiter so!');assert.equal(T.wortFuer(5),'');
  assert.equal(T.ergebnisSatz(14,18,9),'Du hast 14 von 18 Noten getroffen, längste Serie 9.');
  assert.match(T.herausforderung('mitspielen','schnecke'),/Spaziergang-Tempo/);assert.match(T.herausforderung('mitspielen','marsch'),/selbst spielst/);
  const sp={};assert.deepEqual(T.bestAktualisieren(sp,'a',50),{best:50,neu:false});assert.deepEqual(T.bestAktualisieren(sp,'a',70),{best:70,neu:true});assert.equal(T.bestAktualisieren(sp,'a',60).best,70);
  const toene={a:{midi:67,datei:'a'},b:{midi:79,datei:'b'},c:{midi:72,datei:'c'}};
  assert.equal(T.tonWaehlen(toene,62).datei,'c');   // eine Oktave hoch: 74 -> 72 liegt am nächsten
  assert.equal(T.tonWaehlen(toene,84).datei,'c');assert.equal(T.tonWaehlen(toene,67).datei,'a');
});
