/* Tests für das Notenspiel der Werkstatt (ansicht/notenspiel/rein.js, reine Rechenfunktionen) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../ansicht/notenspiel/rein.js'),{KATALOG:KNEU}=require('../raeume.js'),{KATALOG}=require('./katalog-alt.js');   // KATALOG: der eingefrorene Katalog 0.28 (alte Form: Noten ohne takte, Zeitmarken je Note); KNEU: der Katalog des Spiels (echte Taktarten, lange Fassungen)
const KM=KATALOG.melodien.marsch,KW=KATALOG.melodien.walzer;
const ZEITEN=JSON.parse(fs.readFileSync(__dirname+'/../audio/stuecke/zeiten.json','utf8')).dateien;
const MARSCH=ZEITEN['marsch/marsch-klavier-1-16.mp3'],WALZER=ZEITEN['walzer/walzer-klavier-34-60.mp3'];
const nah=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const perfekt=noten=>noten.map(n=>({knopf:n.knopf,druck:n.t,los:n.t+n.d}));

test('rundenNoten: Flöte bekommt die Katalognoten mit Einsatz aus zeiten.json und Notenwert aus dem Katalog',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:KM,kreuze:2});
  assert.equal(R.noten.length,KM.noten.length);assert.equal(R.noten.length,14);       // der Katalog trägt vier Takte
  assert.equal(R.takt1-R.takt0+1,4);assert.ok(R.noten[0].t<.05);
  R.noten.forEach((n,i)=>{nah(n.t,MARSCH.melodie[i].t-MARSCH.takte[0][1],1e-3);assert.equal(n.achtel,KM.noten[i][1]);assert.equal(n.ton,KM.noten[i][0])});
  const ach=(MARSCH.takte[1][1]-MARSCH.takte[0][1])/8;                              // ein Achtel in Sekunden
  nah(R.noten[0].d,2*ach,1e-3);nah(R.noten[6].d,4*ach,1e-3);                          // Viertel und Halbe, nicht die klingende Länge (0,2 s)
  assert.ok(R.noten.every((n,i,l)=>!i||l[i-1].t<n.t));assert.equal(R.pausen.length,0);
  assert.equal(R.noten[4].stufe,8);assert.equal(R.noten[0].stufe,6);                  // f#5 auf der obersten Linie, d5 im Zwischenraum darunter
  assert.equal(R.noten.filter(n=>n.vz).length,0);                                    // D-Dur: die Kreuze stehen am Schlüssel
  assert.equal(R.noten.filter(n=>n.kurz).length,0);
  nah(R.ende,MARSCH.takte[4][1]-MARSCH.takte[0][1],1e-3);
  assert.equal(R.vorTicks.length,8);assert.equal(R.vorTicks.filter(k=>k.los).length,1);assert.ok(R.vorTicks.every(k=>k.t<0));
  assert.equal(R.vorTicks[3].los,false);assert.equal(R.vorTicks[7].los,true);assert.equal(R.vorTicks[7].zahl,4);assert.equal(R.vorTicks[0].zahl,1);
  nah(R.vorTicks[0].t,-2*R.vor);nah(R.vorTicks[4].t,-R.vor);
  assert.ok(R.dtMin>=R.vor/4*.9);assert.deepEqual(R.taktlinien.slice(0,3).map(t=>Math.round(t*100)),[Math.round(-2*R.vor*100),Math.round(-R.vor*100),0]);
});
test('Walzer: dritteltakt-Vorlauf zählt 1 2 3, Notenwerte punktiert und Viertel, Lage nach dem Katalog statt nach der gespielten Zeit',()=>{
  const R=T.rundenNoten(WALZER,{instrument:'floete',takte:8,rate:1,katalog:KW});
  assert.equal(R.zaehler,3);assert.equal(R.vorTicks.length,6);assert.equal(R.noten.length,5);assert.deepEqual(R.noten.map(n=>n.achtel),[2,2,2,6,6]);
  assert.deepEqual(R.noten.map(n=>n.takt),[38,38,38,39,40]);assert.equal(R.takt1,40);
  assert.deepEqual(T.notenForm(6),{kopf:'offen',stiel:true,fahne:0,punkt:true});
});
test('Auftakt: die Runde beginnt am Taktanfang, davor stehen Pausen, der Vorlauf zählt volle Takte',()=>{
  const e=JSON.parse(JSON.stringify(MARSCH));e.melodie=e.melodie.slice(0,3).map((m,i)=>Object.assign(m,{takt:1,zz:3,i}));
  e.melodie[0].t=1.441;e.melodie[1].t=1.917;e.melodie[2].t=2.4;
  const R=T.rundenNoten(e,{instrument:'floete',takte:2,rate:1,katalog:{takt:'4/4',noten:[['d5',2],['d5',2],['e5',4]]}});
  assert.ok(R.noten[0].t>1.4&&R.noten[0].t<1.5);assert.deepEqual(R.pausen.map(p=>p.achtel),[4,2]);    // sechs Achtel Pause vor der Eins und der Vier: halbe und Viertel
  assert.equal(R.vorTicks.length,8);
});
test('Notenschrift: Stufen, Vorzeichen gegen die Tonart, Pausen',()=>{
  assert.equal(T.tonStufe('e4').stufe,0);assert.equal(T.tonStufe('f#5').stufe,8);assert.equal(T.tonStufe('c4').stufe,-2);assert.equal(T.tonStufe('bb4').zeichen,'b');
  assert.equal(T.vorzeichenFuer('f#5',2),'');assert.equal(T.vorzeichenFuer('g#5',2),'#');assert.equal(T.vorzeichenFuer('f5',2),'auf');assert.equal(T.vorzeichenFuer('d5',2),'');assert.equal(T.vorzeichenFuer('eb5',0),'b');
  assert.deepEqual(T.pausenZerlegen(6),[4,2]);assert.deepEqual(T.pausenZerlegen(11),[8,2,1]);assert.throws(()=>T.notenForm(5));assert.equal(T.notenForm(1).fahne,1);assert.equal(T.notenForm(8).stiel,false);
});
test('Tempo 60 Prozent streckt Einsatz, Dauer, Ende und Einzählen',()=>{
  const a=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:1,katalog:KM}),b=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:.6,katalog:KM});
  assert.equal(a.noten.length,b.noten.length);
  a.noten.forEach((n,i)=>{nah(b.noten[i].t,n.t/.6,2e-3);nah(b.noten[i].d,n.d/.6,2e-3)});
  nah(b.ende,a.ende/.6,2e-3);nah(b.vor,a.vor/.6,2e-3);
  const s=T.strecken(a.noten,.6);nah(s[5].t,a.noten[5].t/.6,2e-3);nah(s[5].d,a.noten[5].d/.6,2e-3);
});
test('Triangel bekommt nur die betonten Zählzeiten (Marsch: Eins und Drei), Tamburin alle, geteilt in rasseln und schlagen',()=>{
  const tr=T.rundenNoten(MARSCH,{instrument:'triangel',takte:4,rate:1,katalog:KM});
  assert.equal(tr.noten.length,8);assert.ok(tr.noten.every(n=>n.d===0&&(n.zz===1||n.zz===3)));
  assert.deepEqual(tr.noten.slice(0,2).map(n=>n.ton),['offen','gedaempft']);
  const ta=T.rundenNoten(MARSCH,{instrument:'tamburin',takte:4,rate:1,katalog:KM});
  assert.equal(ta.noten.length,16);assert.equal(ta.noten.filter(n=>n.knopf===1).length,8);assert.equal(ta.noten[0].ton,'schlag');assert.equal(ta.noten[1].ton,'schuettler');
});
test('Walzer beginnt in dem Takt, in dem die Melodiestimme einsetzt',()=>{
  const R=T.rundenNoten(WALZER,{instrument:'floete',takte:4,rate:1,katalog:KM});assert.equal(R.takt0,38);assert.ok(R.noten[0].t<.05);
});
test('Wertung einer Note: Einsatz linear, kurze Noten nur Einsatz, Halten zählt 30 Prozent',()=>{
  const lang={t:2,d:1},kurz={t:2,d:.1};
  assert.equal(T.wertungNote(lang,2,3),100);
  assert.equal(T.wertungNote(kurz,2,2.01),100);
  assert.equal(T.wertungNote(kurz,2.15,2.16),50);          // halbes Fenster daneben
  assert.equal(T.wertungNote(kurz,2.15,9),50);             // Halten egal
  assert.equal(T.wertungNote(lang,2,2.05),72);              // 70 vom Einsatz, kaum gehalten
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
    const R=T.rundenNoten(MARSCH,{instrument:inst,takte:8,rate:.6,katalog:KM});
    const e=T.rundeAuswerten(R.noten,perfekt(R.noten));
    assert.ok(e.durchschnitt>140,inst+' '+e.durchschnitt);assert.ok(e.geschafft);assert.equal(e.getroffen,e.gesamt);assert.equal(e.serie,e.gesamt);}
});
test('jede zweite Note verpasst bleibt unter 100 und ist nicht geschafft',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:KM});
  const e=T.rundeAuswerten(R.noten,perfekt(R.noten).filter((_,i)=>i%2===0));
  assert.ok(e.durchschnitt<=50.5&&e.durchschnitt>40,String(e.durchschnitt));assert.equal(e.geschafft,false);
  assert.ok(e.serie<=2);  // die Serie zählt in der Reihenfolge des Fertigwerdens, ein verpasster Ton wird erst nach dem Fenster gezählt
});
test('ohne jede Eingabe: 0 Punkte, nicht geschafft, keine Ausnahme',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:4,rate:1,katalog:KM}),e=T.rundeAuswerten(R.noten,[]);
  assert.equal(e.durchschnitt,0);assert.equal(e.geschafft,false);assert.equal(e.getroffen,0);assert.equal(e.fertig,true);
});
test('Schwelle wirkt',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'triangel',takte:4,rate:1,katalog:KM});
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
  assert.equal(R.zeit(2.1).length,0);const aus=R.zeit(2.5);assert.equal(aus.length,1);assert.ok(aus[0].punkte>=70);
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
test('Halten zählt gegen den Notenwert: ab 60 Prozent voll, Achtel nur Einsatz',()=>{
  const n={t:2,d:1,kurz:false};
  assert.equal(T.wertungNote(n,2,2.6),100);assert.equal(T.wertungNote(n,2,2.3),85);assert.ok(T.wertungNote(n,2,2.3)<T.wertungNote(n,2,2.6));
  assert.equal(T.wertungNote({t:2,d:.25,kurz:true},2,2),100);assert.equal(T.wertungNote({t:2,d:.9,kurz:true},2,2.01),100);
});
test('die ersten zwei Noten haben ein um die Hälfte größeres Fenster',()=>{
  const noten=[0,1,2,3].map(i=>({t:1+i,d:0,kurz:true,knopf:0}));
  const R=T.neueRunde(noten);                                  // Fenster 0,3
  assert.equal(R.druck(0,1.4,'a').i,0);assert.equal(R.druck(0,2.4,'b').i,1);assert.equal(R.druck(0,3.4,'c').i,-1);assert.equal(R.druck(0,4.29,'d').i,3);
  assert.equal(T.wertungNote(noten[0],1.2,1.2,{},.45),Math.round(100*(1-.2/.45)));
});

test('laengenBalken: Länge ist HALTEN_ANTEIL mal Notenwert, kurze Noten die feste Mindestlänge',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:KM,kreuze:2});
  const B=T.laengenBalken(R.noten,{knoepfe:1});assert.equal(B.length,R.noten.length);
  B.forEach((b,i)=>{const n=R.noten[i];assert.equal(b.i,i);nah(b.t,n.t);assert.equal(b.spur,0);assert.equal(b.knopf,0);assert.equal(b.kurz,false);nah(b.laenge,T.HALTEN_ANTEIL*n.d)});
  const k=T.laengenBalken([{t:1,d:.2,kurz:true,knopf:0},{t:2,d:0,kurz:true,knopf:0}],{knoepfe:1});
  k.forEach(b=>{assert.equal(b.kurz,true);nah(b.laenge,T.BALKEN_MIN)});
});
test('laengenBalken: bei der Wertung „voll gehalten“ heißt am Balkenende loslassen; Balken und haltenPunkte sagen dasselbe',()=>{
  const n={t:1,d:1,kurz:false,knopf:0},b=T.laengenBalken([n],{knoepfe:1})[0];
  nah(T.haltenPunkte(n,n.t,n.t+b.laenge,.3),100);assert.ok(T.haltenPunkte(n,n.t,n.t+b.laenge*.9,.3)<100);
});
test('laengenBalken: zwei Knöpfe ergeben zwei Spuren in der Reihenfolge der Knöpfe, ein Knopf nur eine',()=>{
  const N=[{t:0,d:0,kurz:true,knopf:0},{t:.5,d:0,kurz:true,knopf:1},{t:1,d:0,kurz:true,knopf:0}];
  assert.deepEqual(T.laengenBalken(N,{knoepfe:2}).map(b=>b.spur),[0,1,0]);assert.deepEqual(T.laengenBalken(N,{knoepfe:1}).map(b=>b.spur),[0,0,0]);
  assert.deepEqual(T.laengenBalken(N,{knoepfe:2}).map(b=>b.knopf),[0,1,0]);
});
test('laengenBalken: aufeinanderfolgende Balken derselben Spur überlappen nie und lassen eine Lücke, auch gestreckt und dicht',()=>{
  const luecke=(B)=>{for(const sp of[0,1]){const l=B.filter(b=>b.spur===sp);for(let i=1;i<l.length;i++)assert.ok(l[i].t-(l[i-1].t+l[i-1].laenge)>=T.BALKEN_LUECKE-1e-9,`Spur ${sp} Balken ${i}`)}};
  for(const rate of[1,.8,.6]){
    const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate,katalog:KM,kreuze:2});luecke(T.laengenBalken(R.noten,{knoepfe:1}));
    const S=T.rundenNoten(MARSCH,{instrument:'tamburin',takte:8,rate,katalog:KM});luecke(T.laengenBalken(S.noten,{knoepfe:2}))}
  const dicht=[0,.1,.2,.3].map(t=>({t,d:0,kurz:true,knopf:0}));luecke(T.laengenBalken(dicht,{knoepfe:1}));
  const lang=T.laengenBalken([{t:0,d:1,kurz:false,knopf:0},{t:1.01,d:1,kurz:false,knopf:0}],{knoepfe:1});luecke(lang);
});
test('laengenBalken: jeder Balken kennt die Köpfe der Nachbarn derselben Spur (vor, nach)',()=>{
  const N=[{t:0,d:.4,knopf:0},{t:.5,d:.2,knopf:1},{t:1,d:.4,knopf:0}];
  const B=T.laengenBalken(N,{knoepfe:2});assert.deepEqual(B.map(b=>[b.vor,b.nach]),[[null,1],[null,null],[0,null]]);
  const C=T.laengenBalken(N,{knoepfe:1});assert.deepEqual(C.map(b=>[b.vor,b.nach]),[[null,.5],[0,1],[.5,null]]);
});
test('balkenSpanne: kein Balken ragt in den nächsten oder über den Kopf der Nachbarnote, mit sichtbarer Lücke; auch bei dichten Noten, in allen Tempi und Spuren',()=>{
  const A=26,o={r:1.55*A,kopf:.82*A,luecke:.3*A};
  const pruefe=(noten,knoepfe,pps,name)=>{
    const B=T.laengenBalken(noten,{knoepfe}),S=B.map(b=>T.balkenSpanne(b.t*pps,(b.t+b.laenge)*pps,b.vor===null?null:b.vor*pps,b.nach===null?null:b.nach*pps,o));
    for(let i=0;i<B.length;i++){
      const kopfMitte=B[i].t*pps;assert.ok(S[i].x0<=kopfMitte-o.kopf*.6+1e-9&&S[i].x1>=kopfMitte+o.kopf*.6-1e-9,`${name} ${i}: Balken umfasst den eigenen Kopf`);
      for(let j=i+1;j<B.length;j++)if(B[j].spur===B[i].spur){
        assert.ok(S[i].x1<=B[j].t*pps-o.kopf-o.luecke+1e-9,`${name} ${i}: endet vor dem Kopf der nächsten Note`);
        assert.ok(S[j].x0>=B[i].t*pps+o.kopf+o.luecke-1e-9,`${name} ${j}: beginnt hinter dem Kopf der vorigen Note`);
        assert.ok(S[j].x0-S[i].x1>=o.luecke-1e-9,`${name} ${i}/${j}: Lücke zwischen den Balken`);break}}};
  for(const rate of[1,.8,.6]){
    const F=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate,katalog:KM,kreuze:2}),Tb=T.rundenNoten(MARSCH,{instrument:'tamburin',takte:8,rate,katalog:KM});
    pruefe(F.noten,1,Math.max(1.8*1.6*A/F.dtMin,160),'Flöte '+rate);pruefe(Tb.noten,2,Math.max(1.8*1.6*A/Tb.dtMin,160),'Tamburin '+rate)}
  const dicht=[0,.1,.2,.3,.45].map(t=>({t,d:0,kurz:true,knopf:0}));pruefe(dicht,1,2.9*A/.1,'dicht');
  const lang=[{t:0,d:1,kurz:false,knopf:0},{t:1.01,d:1,kurz:false,knopf:0},{t:1.2,d:.3,kurz:false,knopf:0}];pruefe(lang,1,2.9*A/.19,'lang');   // die Zeile hält den kleinsten Abstand zweier Noten bei mindestens 2,9 A (lage in kern.js)
  // ohne Nachbarn bleiben die runden Enden
  assert.deepEqual(T.balkenSpanne(100,200,null,null,o),{x0:100-o.r,x1:200+o.r});
});
test('laengenBalken: gestrecktes Tempo streckt die Balken',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:KM,kreuze:2});
  const a=T.laengenBalken(R.noten,{knoepfe:1}),b=T.laengenBalken(T.strecken(R.noten,.5),{knoepfe:1});
  a.forEach((x,i)=>{nah(b[i].laenge,x.laenge*2);nah(b[i].t,x.t*2)});
});
test('balkenFarbe: je Knopf eine Farbe, beide verschieden',()=>{
  assert.notEqual(T.BALKEN_FARBEN[0],T.BALKEN_FARBEN[1]);assert.equal(T.BALKEN_FARBEN.length,2);
});
test('balkenDeckkraft: 30 Prozent am Anfang, 100 bei erfülltem Halten, dazwischen gleichmäßig, begrenzt',()=>{
  nah(T.balkenDeckkraft(0,1),.3);nah(T.balkenDeckkraft(.5,1),.65);nah(T.balkenDeckkraft(1,1),1);
  nah(T.balkenDeckkraft(5,1),1);nah(T.balkenDeckkraft(-2,1),.3);nah(T.balkenDeckkraft(.3,0),1);
});
test('balkenRest: das rechte Ende läuft im Tempo der Musik auf den Kreis zu und bleibt bei 0',()=>{
  nah(T.balkenRest(.6,2,1.5),.6);nah(T.balkenRest(.6,2,2),.6);nah(T.balkenRest(.6,2,2.25),.35);nah(T.balkenRest(.6,2,2.6),0);nah(T.balkenRest(.6,2,9),0);
});
test('knopfLage: ein Knopf auf der Mittellinie, zwei Knöpfe über und unter der Linie (erster Knopf oben), kleinere Kreise',()=>{
  const a=T.knopfLage(1,0),o=T.knopfLage(2,0),u=T.knopfLage(2,1);
  assert.equal(a.dy,0);assert.ok(o.dy<0&&u.dy>0);nah(o.dy,-u.dy);
  assert.ok(o.r<a.r);assert.ok(u.dy-o.dy>=o.r*2,'die Kreise überdecken sich nicht');
});
test('abgangArt: ab 90 kräftig spritzen, ab 50 klein spritzen, darunter herunterfallen',()=>{
  assert.deepEqual(T.abgangArt(100),{art:'spritzen',staerke:'kraeftig'});assert.deepEqual(T.abgangArt(90),{art:'spritzen',staerke:'kraeftig'});
  assert.deepEqual(T.abgangArt(89.9),{art:'spritzen',staerke:'klein'});assert.deepEqual(T.abgangArt(50),{art:'spritzen',staerke:'klein'});
  assert.deepEqual(T.abgangArt(49.9),{art:'fallen',staerke:null});assert.deepEqual(T.abgangArt(0),{art:'fallen',staerke:null});
});

/* ---------- eine Uhr (Schritt 1) ---------- */
test('Kontextzeit und Spielzeit rechnen sich ineinander um',()=>{
  nah(T.kontextSpiel(12.5,10),2.5);nah(T.kontextSpiel(9,10),-1);
  nah(T.spielKontext(2.5,10),12.5);
  for(const t of[-3.2,0,1.234,40])nah(T.kontextSpiel(T.spielKontext(t,7.77),7.77),t);
});
test('zeitgeberArt: Aufnahme im Originaltempo über den Puffer, in langsamen Tempi und bei Fehlern über das Audio-Element',()=>{
  const ok={kontextLaeuft:true,aufnahme:true,rate:1,puffer:true};
  assert.equal(T.zeitgeberArt(ok),'kontext');
  assert.equal(T.zeitgeberArt({...ok,rate:.8}),'element');                    // Puffer würde die Tonhöhe senken
  assert.equal(T.zeitgeberArt({...ok,puffer:false}),'element');               // Laden oder Dekodieren schlug fehl
  assert.equal(T.zeitgeberArt({...ok,kontextLaeuft:false}),'element');        // Kontext nicht aktiv (keine Geste)
  assert.equal(T.zeitgeberArt({...ok,aufnahme:false,rate:.6,puffer:false}),'kontext');   // selbst spielen: nichts wird gestreckt
  assert.equal(T.zeitgeberArt({...ok,aufnahme:false,kontextLaeuft:false}),'uhr');        // ohne Kontext nur die Uhr des Browsers
});
test('latenzStart: Ausgabeverzögerung des Geräts in ganzen Millisekunden, begrenzt',()=>{
  assert.equal(T.latenzStart(.0234,.01),23);assert.equal(T.latenzStart(undefined,.0104),10);
  assert.equal(T.latenzStart(0,0),0);assert.equal(T.latenzStart(undefined,undefined),0);
  assert.equal(T.latenzStart(.9,0),250);assert.equal(T.latenzStart(NaN,.02),20);
});

/* ---------- selbst spielen im Kreis (Schritt 2) ---------- */
const katalogRunde=(e,kat,o)=>T.rundenNoten(T.eAusKatalog(e,kat),Object.assign({takte:99,katalog:kat,kreuze:2},o));
test('tonMidi: Ton wie im Katalog in Halbtonzahl',()=>{
  assert.equal(T.tonMidi('c4'),60);assert.equal(T.tonMidi('f#5'),78);assert.equal(T.tonMidi('bb4'),70);assert.equal(T.tonMidi('a4'),69);assert.throws(()=>T.tonMidi('x'));
});
test('Grundtempo aus den Zeitmarken: ein Takt in Sekunden',()=>{nah(T.grundTakt(MARSCH),1.905,1e-3);nah(T.grundTakt(WALZER),1.125,1e-3)});
test('Noten aus dem Katalog ohne zeiten.json: Zeiten aus Takt, Achtelwerten und Grundtempo, so schnell wie die Aufnahme',()=>{
  for(const[e,kat,inst]of[[MARSCH,KM,'floete'],[WALZER,KW,'floete'],[MARSCH,KM,'triangel'],[MARSCH,KM,'tamburin'],[WALZER,KW,'tamburin']]){
    const B=katalogRunde(e,kat,{instrument:inst,rate:1}),A=T.rundenNoten(e,{instrument:inst,takte:B.takt1-B.takt0+1,rate:1,katalog:kat,kreuze:2});
    assert.equal(B.noten.length,A.noten.length,inst+' '+kat.takt);
    B.noten.forEach((n,i)=>{assert.ok(Math.abs(n.t-A.noten[i].t)<.12,`${inst} ${i}: ${n.t} gegen ${A.noten[i].t}`);assert.equal(n.knopf,A.noten[i].knopf);if(n.achtel)assert.equal(n.achtel,A.noten[i].achtel)});
    assert.ok(Math.abs(B.ende-A.ende)<.1,`${inst}: Ende ${B.ende} gegen ${A.ende}`)}
  const F=katalogRunde(MARSCH,KM,{instrument:'floete',rate:.6});
  nah(F.ende,4*1.905/.6,.01);assert.equal(F.noten.length,14);assert.equal(F.noten[3].midi,76);
  const W=katalogRunde(WALZER,KW,{instrument:'floete',rate:1});assert.equal(W.takt1-W.takt0+1,3);assert.equal(W.noten.length,5);
});
test('Durchgänge hängen ohne Lücke aneinander, auch bei Tempowechsel an der Naht',()=>{
  const P1=katalogRunde(MARSCH,KM,{instrument:'floete',rate:1}),P2=katalogRunde(MARSCH,KM,{instrument:'floete',rate:1.1});
  const G=T.gesamtRunde(P1),n1=G.noten.length;
  assert.equal(G.durchgaenge.length,1);assert.ok(G.noten.every(n=>n.dg===0));
  const neu=T.durchgangAnhaengen(G,P1);                    // gleiches Tempo
  assert.equal(neu.length,n1);assert.equal(G.noten.length,2*n1);assert.equal(G.durchgaenge.length,2);
  nah(G.noten[n1].t-G.noten[0].t,P1.ende);                 // die erste Note des nächsten Durchgangs liegt genau einen Durchgang später
  nah(G.ende,2*P1.ende);assert.ok(G.noten.every((n,i,l)=>!i||l[i-1].t<n.t));assert.equal(G.noten[n1].dg,1);assert.equal(G.noten[n1].i,n1);
  const alt=G.ende;T.durchgangAnhaengen(G,P2);               // schnellerer dritter Durchgang
  nah(G.noten[2*n1].t-G.noten[n1].t,P1.ende);nah(G.noten[2*n1].t,alt+P2.noten[0].t);nah(G.ende,alt+P2.ende);
  assert.deepEqual(G.durchgaenge.map(d=>[d.dg,Math.round(d.start*1000)/1000]),[[0,0],[1,Math.round(P1.ende*1000)/1000],[2,Math.round(alt*1000)/1000]]);
  assert.equal(G.taktlinien.filter(t=>t>=0).length,new Set(G.taktlinien.map(t=>Math.round(t*1000))).size-G.taktlinien.filter(t=>t<0).length);   // Taktstrich an der Naht nur einmal
  assert.equal(G.ticks.length,P1.ticks.length*2+P2.ticks.length);assert.ok(G.ticks.every((k,i,l)=>!i||l[i-1].t<k.t));
  assert.equal(G.vorTicks.length,P1.vorTicks.length);
});
test('Wertung je Durchgang, die Serie läuft über die Naht weiter',()=>{
  const P=katalogRunde(MARSCH,KM,{instrument:'floete',rate:1}),G=T.gesamtRunde(P),R=T.neueRunde(G.noten,{});
  T.durchgangAnhaengen(G,P);R.anhaengen();assert.equal(R.zustand.length,2*P.noten.length);
  G.noten.forEach((n,i)=>{R.druck(0,n.t,'t'+i);R.los('t'+i,n.t+n.d)});R.zeit(Infinity);
  const w0=T.wertungDurchgang(G.noten,R.zustand,0),w1=T.wertungDurchgang(G.noten,R.zustand,1);
  assert.equal(w0.gesamt,14);assert.equal(w1.gesamt,14);assert.equal(w0.getroffen,14);assert.equal(w1.getroffen,14);
  assert.equal(w0.wert,Math.round(w0.durchschnitt));assert.ok(w0.geschafft);assert.equal(w1.serie,14);
  assert.ok(R.zustand[14].faktor>R.zustand[13].faktor-1e-9);                  // der Faktor wächst über die Naht weiter
  assert.equal(R.ergebnis().gesamt,28);
  const R2=T.neueRunde(G.noten.slice(0,14),{});R2.zeit(Infinity);                    // gar nicht gespielt: keine Punkte
  assert.equal(T.wertungDurchgang(G.noten.slice(0,14),R2.zustand,0).wert,0);
});
test('Tempo: feinere Stufen, eine Stufe schneller nur nach einem guten Durchgang und wenn nicht „Tempo halten“',()=>{
  assert.deepEqual(T.SELBST_RATEN.slice(0,6),[.6,.7,.8,.9,1,1.1]);
  assert.equal(T.stufeSchneller(.6),.7);assert.equal(T.stufeSchneller(.8),.9);assert.equal(T.stufeSchneller(1),1.1);assert.equal(T.stufeSchneller(1.3),1.3);
  assert.equal(T.tempoName(.6),'schnecke');assert.equal(T.tempoName(1),'marsch');assert.equal(T.tempoName(.9),'t90');
  const gut={gesamt:14,fertig:12,durchschnitt:110*12/14,wert:94,summe:110*12,mittelFertig:110};
  assert.equal(T.schnellerWerden(gut,{schwelle:100}),true);
  assert.equal(T.schnellerWerden(gut,{schwelle:100,halten:true}),false);
  assert.equal(T.schnellerWerden({...gut,mittelFertig:80},{schwelle:100}),false);
  assert.equal(T.schnellerWerden({...gut,fertig:5},{schwelle:100}),false);           // zu wenig beurteilt
});
test('Entscheidungszeit: mindestens 60 Prozent des Durchgangs sind gespielt, und die Noten des nächsten erscheinen erst nach der Entscheidung im Bild',()=>{
  nah(T.entscheidungsZeit(7.62,6.2),.6*7.62);          // kurzer Durchgang: erst nach 60 Prozent
  nah(T.entscheidungsZeit(30,6.2),30-6.2);             // langer Durchgang: so spät, dass die neuen Noten gerade ins Bild kommen
  nah(T.entscheidungsZeit(3,6.2),1.8);
});
test('leerer Durchgang: ohne Eingabe über einen ganzen Durchgang endet das Spielen von selbst',()=>{
  assert.equal(T.leerlauf([3,0]),true);assert.equal(T.leerlauf([0]),true);assert.equal(T.leerlauf([0,2]),false);assert.equal(T.leerlauf([]),false);
});


/* ---------- Einmessen durch Mitzählen (Schritt 3) ---------- */
const SOLL=[0,.5,1,1.5],spaet=(ms,l)=>l.map(t=>t+ms/1000);
test('Versatz aus Tippern: Median der Abweichungen zur Zählzeit',()=>{
  assert.equal(T.versatzAusTippern(spaet(80,SOLL),SOLL).versatz,80);
  assert.equal(T.versatzAusTippern(spaet(-60,SOLL),SOLL).versatz,-60);
  assert.equal(T.versatzAusTippern([.07,.59,1.09,1.58],SOLL).versatz,85);            // Abweichungen 70, 90, 90, 80: Median 85
  assert.equal(T.versatzAusTippern(spaet(80,[0,.5,1,1.5,2,2.5]),[0,.5,1,1.5,2,2.5]).versatz,80);
});
test('Versatz: nur mit mindestens drei Tippern, die gleichmäßig liegen; Ausreißer zählen nicht',()=>{
  const z=T.versatzAusTippern(spaet(80,SOLL).slice(0,2),SOLL);assert.equal(z.versatz,null);assert.equal(z.grund,'zu wenige');
  assert.equal(T.versatzAusTippern([],SOLL).versatz,null);
  const u=T.versatzAusTippern([-.05,.63,1.0,1.61],SOLL);assert.equal(u.versatz,null);assert.equal(u.grund,'ungleichmäßig');   // -50, 130, 0, 110
  assert.equal(T.versatzAusTippern([.08,.58,1.08,1.9],SOLL).versatz,80);            // ein Ausreißer (400 ms) fällt heraus, drei bleiben
  assert.equal(T.versatzAusTippern([.08,.58,1.9,2.4],[0,.5,1,1.5]).versatz,null);   // zwei Ausreißer: nur noch zwei übrig
  assert.equal(T.versatzAusTippern([.08,.58,1.08,1.58,.31],SOLL).versatz,80);        // ein Tipper zwischen den Zählzeiten stört nicht
  assert.equal(T.versatzAusTippern([.08,.08,.08,.58],SOLL).versatz,null);            // dreifaches Tippen auf eine Zählzeit zählt einmal
});
test('Versatz: auf ±250 ms begrenzt, gleitend nachgeführt (neuer Wert zu einem Drittel)',()=>{
  const lang=[0,1,2,3];assert.equal(T.versatzAusTippern(spaet(320,lang),lang).versatz,250);assert.equal(T.versatzAusTippern(spaet(-320,lang),lang).versatz,-250);
  assert.equal(T.begrenzen(300),250);assert.equal(T.begrenzen(-300),-250);assert.equal(T.begrenzen(12.4),12);
  assert.equal(T.versatzNachfuehren(undefined,80),80);assert.equal(T.versatzNachfuehren(null,80),80);   // noch nichts gespeichert: der erste Wert gilt ganz
  assert.equal(T.versatzNachfuehren(60,90),70);assert.equal(T.versatzNachfuehren(100,-200),0);assert.equal(T.versatzNachfuehren(240,300),260>250?250:260);
  let v=20;for(let k=0;k<3;k++)v=T.versatzNachfuehren(v,200);assert.ok(v>130&&v<=200);   // Wechsel auf Bluetooth stellt sich nach ein, zwei Runden ein
  assert.equal(T.versatzNachfuehren(70,null),70);                                      // keine Messung: alter Wert bleibt
});
test('Mitzähl-Fenster liegt im zweiten Vorlauftakt',()=>{
  const R=katalogRunde(MARSCH,KM,{instrument:'floete',rate:1}),F=T.mitzaehlFenster(R);
  assert.equal(F.soll.length,4);nah(F.soll[0],-R.vor,.002);nah(F.soll[3],-R.vor/4,.002);nah(F.von,-R.vor-R.vor/8,.002);nah(F.bis,-R.vor/4+R.vor/8,.002);
  const W=katalogRunde(WALZER,KW,{instrument:'tamburin',rate:.6}),G=T.mitzaehlFenster(W);assert.equal(G.soll.length,3);nah(G.bis,-W.vor/3/2,.002);
});

/* ---------- Starttempo je Instrument (Schritt 4) ---------- */
test('Einsätze je Sekunde: Zahl der Noten durch die Länge der Runde, bei jedem Tempo',()=>{
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:KM,kreuze:2}),L=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:.6,katalog:KM,kreuze:2});
  nah(T.einsaetzeJeSekunde(R),14/7.62,.02);nah(T.einsaetzeJeSekunde(L),T.einsaetzeJeSekunde(R)*.6,1e-3);
});
test('empfohlenesTempo: etwa ein Einsatz je Sekunde, wenig Einsätze bleiben im Originaltempo',()=>{
  assert.equal(T.empfohlenesTempo(.9),'marsch');assert.equal(T.empfohlenesTempo(1.05),'marsch');
  assert.equal(T.empfohlenesTempo(1.85),'schnecke');assert.equal(T.empfohlenesTempo(4),'schnecke');assert.equal(T.empfohlenesTempo(.3),'marsch');
  assert.equal(T.empfohlenesTempo(1.35),'spaziergang');                          // 1,35 x 0,8 = 1,08
  assert.equal(T.empfohlenesTempo(1.85,2),'marsch');                             // anderes Ziel
});
test('startTempo je Instrument und Stück: Triangel im Originaltempo, Flöte und Tamburin langsamer',()=>{
  const s=(e,kat,inst)=>T.startTempo(e,kat,inst,2);
  assert.equal(s(MARSCH,KM,'triangel'),'marsch');assert.equal(s(MARSCH,KM,'floete'),'schnecke');assert.equal(s(MARSCH,KM,'tamburin'),'schnecke');
  assert.equal(s(WALZER,KW,'triangel'),'marsch');assert.equal(s(WALZER,KW,'floete'),'schnecke');assert.equal(s(WALZER,KW,'tamburin'),'schnecke');
});

/* ---------- Töne mit Tonhöhen (Stufen der Flöte) ---------- */
const MELODIEN=Object.keys(KATALOG.melodien);
const anfangVon=id=>{const k=Object.keys(ZEITEN).find(k=>k.startsWith(id+'/')&&ZEITEN[k].melodie&&ZEITEN[k].melodie.length);return k?Math.round(ZEITEN[k].melodie[0].zz*2):0};
const verschiedene=(noten,v,b)=>new Set(noten.slice(v,b+1).map(([t])=>T.tonMidi(t))).size;
const lagen=(noten,anfang)=>{let p=anfang;return noten.map(([,a])=>{const x=p;p+=a;return{von:x,bis:p}})};
test('Flöte, Harfe und Klavier: nur die Tabelle der Instrumente sagt, wer Tonhöhen-Stufen hat; Melodieinstrumente richten sich nach der Flöte',()=>{
  for(const i of['floete','harfe','klavier'])assert.equal(T.INSTRUMENTE[i].tonhoehen,true,i);
  for(const i of['harfe','klavier','glockenspiel','celesta','kontrabass']){assert.equal(T.grundInstrument(i),'floete',i)}
  for(const i of['glockenspiel','celesta','kontrabass'])assert.ok(!T.INSTRUMENTE[i].tonhoehen,i);
  for(const i of['floete','harfe','klavier'])assert.equal(T.hatTonhoehen(i),true,i);
  assert.equal(T.hatTonhoehen('glockenspiel'),false);assert.equal(T.hatTonhoehen('tamburin'),false);
  assert.equal(T.melodisch('harfe'),true);assert.equal(T.melodisch('triangel'),false);assert.equal(T.melodisch('drehorgel'),false);
});
test('Harfe und Klavier: jeder Ton jeder Melodie des Katalogs hat einen Einzelton im Umfang des Instruments (keine Oktavverschiebung nötig), die Knöpfe sind dieselben wie bei der Flöte',()=>{
  const idx=require('../audio/spiel/index.json').instrumente;
  for(const ins of['harfe','klavier']){const toene=idx[ins].toene,midis=new Set(Object.values(toene).map(t=>t.midi));
    for(const[id,m]of Object.entries(KNEU.melodien))for(const noten of[m.noten,...(m.profi?[m.profi.noten]:[])])for(const[ton]of noten){
      if(ton==='r')continue;
      const t=T.tonWaehlen(toene,T.tonMidi(ton));assert.ok(t,`${ins}: ${id} ${ton}`);
      assert.equal(Math.abs((t.midi-T.tonMidi(ton))%12),0,`${ins}: ${id} ${ton}: höchstens eine Oktave versetzt, nicht ein anderer Ton`);
      if(!m.ausserUmfang){assert.ok(midis.has(T.tonMidi(ton)),`${ins}: ${id} ${ton}`);assert.equal(t.midi,T.tonMidi(ton))}}}   // ausserUmfang (Katalog): einzelne Töne außerhalb mancher Umfänge, sie klingen eine Oktave versetzt
  assert.deepEqual(T.tonKnoepfe(['d5','e5','f#5']).map(k=>k.farbe),T.TON_FARBEN.slice(0,3).map(k=>k.farbe));
});
test('ausschnittFuenf: für alle Melodien höchstens fünf Tonhöhen, an Taktgrenzen, zusammenhängend und von keinem längeren übertroffen',()=>{
  for(const id of MELODIEN){
    const m=KATALOG.melodien[id],anf=anfangVon(id),a=T.ausschnittFuenf(m.noten,m.takt,anf),{achtel:barE}=T.taktAchtel(m.takt),L=lagen(m.noten,anf);
    assert.ok(a.von<=a.bis&&a.von>=0&&a.bis<m.noten.length,id);
    assert.ok(verschiedene(m.noten,a.von,a.bis)<=5,id+': höchstens fünf Tonhöhen');
    assert.deepEqual(a.toene.length,verschiedene(m.noten,a.von,a.bis),id);
    assert.equal(a.gesamt,verschiedene(m.noten,0,m.noten.length-1),id);
    if(a.gesamt<=5){assert.equal(a.von,0);assert.equal(a.bis,m.noten.length-1);continue}   // die ganze Melodie
    assert.equal(L[a.von].von%barE,0,id+': beginnt am Taktanfang');
    const ende=a.bis===m.noten.length-1||L[a.bis].bis%barE===0;
    const laenge=L[a.bis].bis-L[a.von].von;
    /* kein Abschnitt von Taktanfang bis Taktende mit höchstens fünf Tönen ist länger */
    let bester=0;
    for(let i=0;i<m.noten.length;i++){if(L[i].von%barE)continue;for(let j=i;j<m.noten.length;j++){if(verschiedene(m.noten,i,j)>5)break;if(j===m.noten.length-1||L[j].bis%barE===0)bester=Math.max(bester,L[j].bis-L[i].von)}}
    if(bester>=2*barE){assert.ok(ende,id+': endet am Taktende');assert.equal(laenge,bester,id+': der längste')}else assert.ok(laenge>=bester,id+': ohne Zweitaktabschnitt der längste ab einem Taktanfang');
  }
});
test('ausschnittFuenf: Zahlen (Marsch 3 Töne ganz, Rohrflöten 10 Töne gekürzt)',()=>{
  const K=KATALOG.melodien,a=T.ausschnittFuenf(K.marsch.noten,K.marsch.takt,0);assert.equal(a.gesamt,3);assert.equal(a.bis-a.von+1,K.marsch.noten.length);
  const r=T.ausschnittFuenf(K.rohrfloeten.noten,K.rohrfloeten.takt,0);assert.equal(r.gesamt,10);assert.ok(r.toene.length<=5);assert.ok(r.bis-r.von+1<K.rohrfloeten.noten.length);
  assert.deepEqual(T.ausschnittFuenf([['c5',4],['d5',4],['e5',4],['f5',4],['g5',4],['a5',4],['h5',4]].map(([t,a])=>[t==='h5'?'b5':t,a]),'4/4',0,3).toene.length<=3,true);
});
test('tonName: deutsche Notennamen (c d e f g a h, cis, es, b)',()=>{
  const n={'c5':'c','d5':'d','e4':'e','f5':'f','g5':'g','a4':'a','b4':'h','f#5':'fis','c#5':'cis','bb4':'b','eb5':'es','ab4':'as','db5':'des','g#4':'gis','a#4':'ais'};
  for(const[ton,name]of Object.entries(n))assert.equal(T.tonName(ton),name,ton);
});
test('tonKnoepfe: von tief nach hoch, eine Farbe und Taste je Knopf, die Oktave nur bei gleichem Namen',()=>{
  const K=T.tonKnoepfe(['g5','d5','f#5','e5','d5']);
  assert.deepEqual(K.map(k=>k.name),['d','e','fis','g']);assert.deepEqual(K.map(k=>k.ton),['d5','e5','f#5','g5']);
  assert.equal(new Set(K.map(k=>k.farbe)).size,K.length);assert.equal(new Set(K.map(k=>k.taste)).size,K.length);
  const D=T.tonKnoepfe(['d4','e4','d5','f#4']);assert.deepEqual(D.map(k=>k.name),['d','e','fis','d′']);assert.deepEqual(D.map(k=>k.ton),['d4','e4','f#4','d5']);
  assert.equal(T.tonKnoepfe(['c5','d5','e5','f5','g5']).length,5);assert.throws(()=>T.tonKnoepfe(['c5','d5','e5','f5','g5','a5']));
  const t=n=>T.tonKnoepfe(['c5','d5','e5','f5','g5'].slice(0,n)).map(k=>k.taste);
  assert.deepEqual(t(5),['KeyD','KeyF','KeyG','KeyH','KeyJ']);assert.deepEqual(t(3),['KeyF','KeyG','KeyH']);assert.deepEqual(t(1),['KeyG']);
  assert.deepEqual(T.tonKnoepfe(['c5','d5','e5']).map(k=>k.kappe),['F','G','H']);
});
test('Stufen: was angezeigt wird',()=>{
  assert.deepEqual(T.stufeAnzeige(1),{toene:false,namenNoten:false,farbigeBalken:false,namenKnoepfe:false});
  assert.deepEqual(T.stufeAnzeige(2),{toene:true,namenNoten:true,farbigeBalken:true,namenKnoepfe:true});
  assert.deepEqual(T.stufeAnzeige(3),{toene:true,namenNoten:false,farbigeBalken:true,namenKnoepfe:true});
  assert.deepEqual(T.stufeAnzeige(4),{toene:true,namenNoten:false,farbigeBalken:false,namenKnoepfe:true});
  assert.deepEqual(T.STUFEN.map(s=>s.name),['Rhythmus','Töne mit Namen','Töne ohne Namen','Vom Blatt']);
  assert.equal(T.naechsteStufe(1),2);assert.equal(T.naechsteStufe(3),4);assert.equal(T.naechsteStufe(4),null);
  assert.equal(T.stufeWahl(7),1);assert.equal(T.stufeWahl(undefined),1);assert.equal(T.stufeWahl(3),3);
});
test('Bestwert-Schlüssel mit Stufe: Stufe 1 bleibt wie bisher',()=>{
  assert.equal(T.bestKey('floete','marsch'),'floete|marsch');assert.equal(T.bestKey('floete','marsch',1),'floete|marsch');
  assert.equal(T.bestKey('floete','marsch',3),'floete|marsch|s3');
});
test('Wertung mit Tonhöhen: der richtige Knopf zählt voll, ein anderer zur richtigen Zeit 40 Prozent, Serie wird zurückgesetzt, Wort sagt zu hoch oder zu tief',()=>{
  const noten=[{t:1,d:.5,kurz:false,knopf:1},{t:2,d:.5,kurz:false,knopf:0},{t:3,d:.5,kurz:false,knopf:2}];
  const R=T.neueRunde(noten,{tonhoehe:true});
  let r=R.druck(1,1,'a');assert.equal(r.i,0);assert.ok(!r.falsch);const e1=R.los('a',1.5).ereignis;assert.equal(e1.punkte,100);assert.equal(e1.falsch,undefined);
  r=R.druck(1,2,'b');assert.equal(r.i,1,'ein falscher Knopf zur richtigen Zeit zählt als Treffer dieser Note');assert.equal(r.falsch,'hoch');
  const e2=R.los('b',2.5).ereignis;assert.equal(e2.punkte,40);assert.equal(e2.serie,0,'die Serie beginnt von vorn');assert.equal(e2.falsch,'hoch');
  r=R.druck(0,3,'c');assert.equal(r.falsch,'tief');assert.equal(R.los('c',3.5).ereignis.punkte,40);
  const erg=R.ergebnis();assert.equal(erg.gesamt,3);assert.equal(erg.getroffen,1);
  assert.equal(T.tonhoehenWort('hoch'),'Zu hoch');assert.equal(T.tonhoehenWort('tief'),'Zu tief');
  /* ohne Tonhöhen-Modus bleibt ein anderer Knopf ohne Wirkung */
  const S=T.neueRunde([{t:1,d:.5,kurz:false,knopf:1}],{});assert.equal(S.druck(0,1,'x').i,-1);
  /* ein richtiger Knopf geht vor, auch wenn eine andere Note näher liegt */
  const N=T.neueRunde([{t:1,d:.5,kurz:false,knopf:0},{t:1.2,d:.5,kurz:false,knopf:1}],{tonhoehe:true});assert.equal(N.druck(1,1.05,'y').i,1);
  /* zu spät und ohne Druck: verpasst wie sonst */
  const V=T.neueRunde([{t:1,d:.5,kurz:false,knopf:1}],{tonhoehe:true});assert.equal(V.zeit(5)[0].verpasst,true);
});
test('rundenNoten mit Tonhöhen: jede Note kennt ihren Knopf (Index der Tonhöhe von tief nach hoch)',()=>{
  const kat={takt:KM.takt,noten:KM.noten};const K=T.tonKnoepfe(KM.noten.map(n=>n[0]));
  const R=T.rundenNoten(MARSCH,{instrument:'floete',takte:8,rate:1,katalog:kat,kreuze:2,knoepfe:K});
  R.noten.forEach((n,i)=>assert.equal(K[n.knopf].ton,KM.noten[i][0]));
  assert.ok(new Set(R.noten.map(n=>n.knopf)).size>1);
});
test('Ausschnitt mit Aufnahme: die Zeitmarken der Noten passen zum Ausschnitt (erste Note bei 0)',()=>{
  const m=KATALOG.melodien.rohrfloeten,e=Object.values(ZEITEN).find((x,i)=>Object.keys(ZEITEN)[i]==='rohrfloeten/rohrfloeten-floeten-3-18.mp3');
  const a=T.ausschnittFuenf(m.noten,m.takt,Math.round(e.melodie[0].zz*2));
  const kat={takt:m.takt,noten:m.noten.slice(a.von,a.bis+1)},e2=Object.assign({},e,{melodie:e.melodie.slice(a.von,a.bis+1)});
  const R=T.rundenNoten(e2,{instrument:'floete',takte:99,rate:1,katalog:kat});
  assert.equal(R.noten.length,kat.noten.length);assert.ok(R.noten[0].t<.05);assert.equal(R.noten[0].takt,e.melodie[a.von].takt);
});

/* ---------- Einstimmen und Kennenlernen (rein) ---------- */
test('einstimmReihe: Tonknöpfe von tief nach hoch je einmal, ein Knopf viermal, Tamburin Rassel und Schlag je zweimal, Mindestzahl wiederholt die Reihe',()=>{
  assert.deepEqual(T.einstimmReihe('harfe',3),[0,1,2]);
  assert.deepEqual(T.einstimmReihe('floete',5,0),[0,1,2,3,4]);
  assert.deepEqual(T.einstimmReihe('floete',1),[0,0,0,0]);
  for(const i of['triangel','becken','kleinetrommel','drehorgel'])assert.deepEqual(T.einstimmReihe(i,1),[0,0,0,0],i);
  assert.deepEqual(T.einstimmReihe('tamburin',2),[0,0,1,1]);
  assert.deepEqual(T.einstimmReihe('harfe',3,7),[0,1,2,0,1,2,0]);
  assert.equal(T.einstimmReihe('tamburin',2,6).length,6)});

test('Einstimmen: ein Platz dauert zwei Schläge, der Knopf blinkt auf dem ersten, gedrückt wird auf dem zweiten',()=>{
  const z=T.einstimmenNeu([0,1],{schlag:1});
  assert.deepEqual(T.einstimmenAnzeige(z,-2.5),{vor:3,knopf:-1,blinkt:false,jetzt:false,schlag:-3});
  assert.equal(T.einstimmenAnzeige(z,-.5).vor,1);
  const a=T.einstimmenAnzeige(z,.2);assert.deepEqual([a.knopf,a.blinkt,a.jetzt],[0,true,false]);
  const b=T.einstimmenAnzeige(z,1.2);assert.deepEqual([b.knopf,b.blinkt,b.jetzt],[0,false,true]);
  assert.equal(T.einstimmenDruckZeit(z),1)});

test('Einstimmen: richtiger Knopf im Fenster zählt mit seiner Abweichung, davor und danach ist „frei“, der Platz rückt um zwei Schläge',()=>{
  let z=T.einstimmenNeu([0,1],{schlag:1});
  assert.equal(T.einstimmenDruck(z,0,.5).art,'frei');                      // zu früh
  assert.equal(T.einstimmenDruck(z,0,1.6).art,'frei');                     // zu spät
  let r=T.einstimmenDruck(z,0,1.12);assert.equal(r.art,'ok');assert.equal(r.abw,120);z=r.z;
  assert.deepEqual([z.pos,z.b0,z.fertig],[1,2,false]);
  r=T.einstimmenDruck(z,1,3-.1);assert.equal(r.abw,-100);assert.ok(r.z.fertig);
  assert.equal(T.einstimmenDruck(r.z,1,3).art,'frei')});

test('Einstimmen: falscher Knopf oder verpasster Schlag: ein Takt Pause, derselbe Ton noch einmal, nichts wird gezählt',()=>{
  let z=T.einstimmenNeu([0,1],{schlag:1});
  const f=T.einstimmenDruck(z,1,1);assert.equal(f.art,'falsch');assert.deepEqual([f.z.pos,f.z.b0,f.z.verpasst,f.z.abw.length],[0,4,1,0]);
  assert.equal(T.einstimmenZeit(z,1.4).art,null);
  const v=T.einstimmenZeit(z,1.51);assert.equal(v.art,'verpasst');assert.deepEqual([v.z.pos,v.z.b0],[0,4]);
  const ok=T.einstimmenDruck(v.z,0,5.02);assert.equal(ok.art,'ok');assert.equal(ok.z.pos,1);
  assert.equal(T.einstimmenAnzeige(v.z,1.7).knopf,-1,'in der Pause leuchtet nichts')});

test('Verzögerung aus dem Einstimmen: gleichmäßige Drücke ersetzen den alten Wert, unruhige oder zu wenige lassen ihn',()=>{
  const ok=T.einstimmenErgebnis([118,125,110,131,120],40);assert.equal(ok.uebernommen,true);assert.equal(ok.wert,120);
  const erst=T.einstimmenErgebnis([62,58,70],null);assert.equal(erst.wert,62);
  const unruhig=T.einstimmenErgebnis([-200,200,-100,100,0],55);assert.deepEqual([unruhig.uebernommen,unruhig.wert,unruhig.grund],[false,55,'ungleichmäßig']);
  const zerstreut=T.einstimmenErgebnis([-190,200,-150,190,-170,160],55);assert.deepEqual([zerstreut.uebernommen,zerstreut.wert],[false,55]);
  const wenig=T.einstimmenErgebnis([100,110],55);assert.deepEqual([wenig.uebernommen,wenig.wert,wenig.grund],[false,55,'zu wenige']);
  assert.equal(T.einstimmenErgebnis([100,110],null).wert,null,'ohne alten Wert bleibt es offen');
  assert.equal(T.einstimmenErgebnis([100,110,105],null,{mindest:4}).uebernommen,false,'die Zahl der nötigen Drücke ist einstellbar');
  assert.equal(T.einstimmenErgebnis([400,410,405],0).wert,250,'auf ±250 ms begrenzt')});

test('Mitzählen und Einstimmen teilen eine Regel: versatzAusTippern liefert dasselbe wie versatzAusAbweichungen',()=>{
  const soll=[0,1,2,3,4],tipper=soll.map((t,i)=>t+[.08,.09,.07,.1,.085][i]);
  const a=T.versatzAusTippern(tipper,soll),b=T.versatzAusAbweichungen([80,90,70,100,85]);
  assert.deepEqual(a,b);assert.equal(a.versatz,85)});

test('Genauigkeit des Einstimmens (Simulation, feste Zufallsfolge): bei 40 ms Streuung und fünf Drücken im Mittel unter 25 ms daneben, bei acht unter 20',()=>{
  let s=12345;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296,g=()=>Math.sqrt(-2*Math.log(r()||1e-9))*Math.cos(2*Math.PI*r());
  const fehler=(L,N,sd)=>{let sum=0,k=0;for(let i=0;i<2000;i++){const e=T.einstimmenErgebnis(Array.from({length:N},()=>L+sd*g()),null);if(e.uebernommen){sum+=Math.abs(e.wert-L);k++}}return{mittel:sum/k,anteil:k/2000}};
  for(const L of[0,60,120,200]){const f5=fehler(L,5,40),f8=fehler(L,8,40);assert.ok(f5.mittel<25&&f5.anteil>.95,`L ${L} N 5: ${JSON.stringify(f5)}`);assert.ok(f8.mittel<20,`L ${L} N 8: ${JSON.stringify(f8)}`)}});

test('kennenBeutel: jeder Ton einmal je Beutel, nie derselbe Ton zweimal hintereinander, auch über die Beutelgrenze',()=>{
  let s=7;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  for(const n of[1,2,3,5]){let letzter=-1;const alle=[];
    for(let k=0;k<20;k++){const b=T.kennenBeutel(n,r,letzter);assert.deepEqual([...b].sort(),Array.from({length:n},(_,i)=>i));if(n>1)assert.notEqual(b[0],letzter);letzter=b[n-1];alle.push(...b)}
    if(n>1)for(let i=1;i<alle.length;i++)assert.notEqual(alle[i],alle[i-1])}});

test('haltenPasst: kurz bis 0,4 s, lang ab 1 s',()=>{
  assert.equal(T.haltenPasst('kurz',.2),true);assert.equal(T.haltenPasst('kurz',.9),false);
  assert.equal(T.haltenPasst('lang',.5),false);assert.equal(T.haltenPasst('lang',1),true)});

test('Ablauf: erstes Mal Angebot, sonst Einstimmen; Kennenlernen führt zum Einstimmen, danach „Bereit“; nur „Los“ in „Bereit“ startet das Stück',()=>{
  let z=T.ablaufStart(false);assert.equal(z.phase,'angebot');
  assert.equal(T.ablaufStart(true).phase,'einstimmen');
  assert.equal(T.ablaufSchritt(z,'gleich').phase,'einstimmen');
  z=T.ablaufSchritt(z,'kennenlernen');assert.equal(z.phase,'kennen');
  z=T.ablaufSchritt(z,'los');assert.equal(z.phase,'einstimmen');
  assert.equal(T.ablaufSchritt(z,'los').phase,'einstimmen','im Einstimmen startet „Los“ nichts');
  z=T.ablaufSchritt(z,'fertig');assert.equal(z.phase,'bereit');
  assert.equal(T.ablaufSchritt(z,'kennenlernen').phase,'bereit');
  const ue=T.ablaufSchritt(z,'ueben');assert.equal(ue.phase,'kennen');
  assert.equal(T.ablaufSchritt(ue,'los').phase,'bereit','schon eingestimmt: nicht noch einmal');
  assert.equal(T.ablaufSchritt(z,'los').phase,'spiel');
  for(const p of['angebot','kennen','einstimmen'])assert.notEqual(T.ablaufSchritt({phase:p,eingestimmt:false},'los').phase,'spiel',p)});

test('Frage nach einer Minute: einmal nach der Zeit, nach „Noch üben“ noch einmal nach der Zeit, nie öfter, nie solange sie offen ist',()=>{
  let f=T.frageNeu(100,60);
  assert.equal(T.frageFaellig(f,159),false);assert.equal(T.frageFaellig(f,160),true);
  f=T.frageStellen(f);assert.equal(T.frageFaellig(f,400),false,'offen');
  f=T.frageBeantwortet(f,170);assert.equal(T.frageFaellig(f,229),false);assert.equal(T.frageFaellig(f,230),true);
  f=T.frageBeantwortet(T.frageStellen(f),240);assert.equal(f.gefragt,2);assert.equal(T.frageFaellig(f,9999),false);
  assert.equal(T.frageNeu(0,0).dauer,60)});

test('Merkzeichen je Instrument und Stufe, Zähler des Einstimmens, „Alles vergessen“',()=>{
  const sp={};assert.equal(T.kennenAngeboten(sp,'harfe',2),false);
  T.kennenMerken(sp,'harfe',2);assert.equal(T.kennenAngeboten(sp,'harfe',2),true);assert.equal(T.kennenAngeboten(sp,'harfe',3),false);assert.equal(T.kennenAngeboten(sp,'floete',2),false);
  assert.equal(T.kennenSchluessel('flöte',1),T.kennenSchluessel('flöte',0));
  assert.equal(T.einstimmenAnzahl(sp,'harfe'),0);T.einstimmenZaehlen(sp,'harfe');T.einstimmenZaehlen(sp,'harfe');assert.equal(T.einstimmenAnzahl(sp,'harfe'),2);
  Object.assign(sp,{versatz:40,oboe:true,balken:false});T.alleVergessen(sp);assert.deepEqual(sp,{balken:false})});

test('Sätze von Pip: kurz, ohne Fehlerwort, Schlagwerk „einspielen“, Namen hoher Töne gesprochen',()=>{
  assert.equal(T.PIP.angebot('harfe'),'Möchtest du die Harfe erst kennenlernen?');
  assert.equal(T.PIP.angebot('kontrabass'),'Möchtest du den Kontrabass erst kennenlernen?');
  assert.equal(T.PIP.zielTon('g'),'Spiel mir das g.');assert.equal(T.PIP.zielTon('d′'),'Spiel mir das hohe d.');
  assert.equal(T.einstimmWort('tamburin'),'Einspielen');assert.equal(T.einstimmWort('klavier'),'Einstimmen');
  assert.match(T.PIP.rahmen('floete'),/Oboe gibt den Ton a an/);assert.doesNotMatch(T.PIP.rahmen('triangel'),/Oboe/);
  const alle=[T.PIP.angebot('harfe'),T.PIP.frei('harfe'),T.PIP.frei('floete'),T.PIP.frei('tamburin'),T.PIP.zielTon('g'),T.PIP.zielKnopf('floete',0,'kurz'),T.PIP.zielKnopf('floete',0,'lang'),T.PIP.zielKnopf('tamburin',1),T.PIP.fein,T.PIP.minute,T.PIP.rahmen('harfe'),T.PIP.rahmen('triangel'),T.PIP.rahmenKurz('harfe'),T.PIP.fertig('harfe'),T.PIP.fertig('becken'),T.PIP.bereit,T.PIP.vorzaehlen];
  for(const t of alle){assert.ok(t.length<=160,t);assert.doesNotMatch(t,/falsch|Fehler|leider|schlecht|noch nicht|nochmal/i,t)}
  for(const i of Object.keys(T.INSTRUMENTE))assert.ok(T.AKKUSATIV[i],'Artikel für '+i)});

/* ---------- Kurbeln im Takt (Drehorgel) ---------- */
const MARSCH_DO=ZEITEN['marsch/marsch-drehorgel-1-16.mp3'],TREPAK_DO=ZEITEN['trepak/trepak-drehorgel-1-48.mp3'];
const btMarsch=MARSCH_DO.zaehlzeiten.map(z=>z[2]),btTrepak=TREPAK_DO.zaehlzeiten.map(z=>z[2]);
const abst=l=>(l[l.length-1]-l[0])/(l.length-1);
const P4=T.kurbelPlan('4/4'),P2=T.kurbelPlan('2/4'),P2z=T.kurbelPlan('2/4','zwei');

test('Kurbel: Taktart von Marsch und Trepak laut Daten (Aufnahme und Katalog), Zählzeiten je Takt',()=>{
  assert.equal(MARSCH_DO.takt,'4/4');assert.equal(MARSCH_DO.zaehlzeiten.length,16*4);
  assert.equal(TREPAK_DO.takt,'2/4');assert.equal(TREPAK_DO.zaehlzeiten.length,48*2);
  /* die Notenwerte des Katalogs (in Achteln) füllen jeden Takt genau: Marsch 8 Achtel (4/4), Trepak 4 Achtel (2/4, seit K43 auch im Katalog); beide Stücke haben 16 Takte */
  const rand=(k,achtel)=>{let s=0;const r=[];for(const[,w]of k.noten){s+=w;if(s%achtel===0)r.push(s/achtel)}return{r,summe:s}};   // Takte, die genau am Notenende enden
  assert.equal(rand(KNEU.melodien.marsch,8).r.length,16);assert.equal(rand(KNEU.melodien.marsch,8).summe,128);       // 16 volle Viervierteltakte
  assert.equal(rand(KNEU.melodien.trepak,4).r.length,16);assert.equal(rand(KNEU.melodien.trepak,4).summe,64);       // 16 volle Zweivierteltakte (4 Achtel je Takt)
  assert.equal(KNEU.melodien.trepak.takt,'2/4','der Katalog nennt den Trepak wie die Partitur und die Aufnahme 2/4');
  assert.equal(T.STUECKE['marsch-drehorgel'].datei,'marsch/marsch-drehorgel-1-16.mp3');assert.equal(T.STUECKE['trepak-drehorgel'].katalog,'trepak');
  assert.ok(MARSCH_DO&&TREPAK_DO&&btMarsch[1]>btMarsch[0]);
  nah(60/abst(btMarsch),126,1);nah(60/abst(btTrepak),152,1)});

test('Kurbel: welcher Knopf zu welchem Schlag; eine Umdrehung ist ein Takt, die Eins liegt oben',()=>{
  assert.deepEqual([0,1,2,3,4,5,6,7].map(k=>T.kurbelKnopf(k,P4,'gegen')),[0,1,2,3,0,1,2,3]);   // oben, links, unten, rechts (die Reihenfolge des Auftraggebers)
  assert.deepEqual([0,1,2,3,4].map(k=>T.kurbelKnopf(k,P4,'mit')),[0,3,2,1,0]);                    // andersherum
  assert.deepEqual([0,1,2,3].map(k=>T.kurbelZahl(k,P4)),[1,2,3,4]);assert.deepEqual([4,5,-1].map(k=>T.kurbelZahl(k,P4)),[1,2,4]);
  assert.deepEqual(T.KURBEL_POS,['oben','links','unten','rechts']);assert.equal(T.KURBEL_WORT[0],'EINS');
  /* Vorzählen (negative Schläge) geht denselben Kreis rückwärts weiter: Schlag -4 ist wieder oben */
  assert.deepEqual([-4,-3,-2,-1].map(k=>T.kurbelKnopf(k,P4,'gegen')),[0,1,2,3]);
  /* Trepak (zwei Schläge je Takt): halbe Umdrehung je Schlag, die Eins immer oben; oder zwei Takte je Umdrehung */
  assert.equal(P2.proTakt,2);assert.deepEqual([0,1,2,3].map(k=>T.kurbelKnopf(k,P2,'gegen')),[0,2,0,2]);
  assert.deepEqual([0,1,2,3].map(k=>T.kurbelKnopf(k,P2z,'gegen')),[0,1,2,3]);assert.equal(P2z.takteJeUmdrehung,2);
  assert.equal(T.kurbelZahlVonKnopf(1,P2,'gegen'),0);assert.equal(T.kurbelZahlVonKnopf(2,P2,'gegen'),2);assert.equal(T.kurbelZahlVonKnopf(3,P4,'mit'),2);
  assert.equal(T.kurbelPlan('3/4').proTakt,4,'für andere Taktarten ist das Kurbeln nicht vorgesehen (nur 4/4 und 2/4), es fällt auf vier Schläge zurück')});

test('Kurbel: Drehung des Bildes folgt der Reihenfolge, auch bei einem Sprung',()=>{
  assert.equal(T.kurbelDrehung(-90,1,'gegen'),-90);assert.equal(T.kurbelDrehung(-90,1,'mit'),270);
  assert.equal(T.kurbelDrehung(-90,0,'gegen'),0);assert.equal(T.kurbelDrehung(-90,0,'mit'),0);assert.equal(T.kurbelDrehung(0,0,'gegen'),-90);
  /* vier Schritte der Reihe nach ergeben eine ganze Umdrehung (360 Grad) in der Richtung */
  let w=-90,summe=0;for(const k of[1,2,3,0]){const d=T.kurbelDrehung(((w%360)+360)%360,k,'gegen');summe+=d;w+=d}
  assert.equal(summe,-360)});

test('Kurbel: Druck gegen den erwarteten Schlag, richtiger Knopf, Wiedereinstieg auf der Eins, falscher Knopf',()=>{
  assert.deepEqual(T.kurbelDruckArt(1,1,P4,'gegen'),{art:'ok',k:1});
  assert.deepEqual(T.kurbelDruckArt(3,1,P4,'gegen'),{art:'falsch',k:1});                       // der Zähler bleibt
  assert.deepEqual(T.kurbelDruckArt(0,1,P4,'gegen'),{art:'eins',k:0});                         // die Eins: man findet hinein (nächste Eins, hier die dieses Takts)
  assert.deepEqual(T.kurbelDruckArt(0,3,P4,'gegen'),{art:'eins',k:4});
  assert.deepEqual(T.kurbelDruckArt(0,6,P4,'gegen'),{art:'eins',k:8});assert.equal(T.kurbelNaechsteEins(6,P4),8);assert.equal(T.kurbelNaechsteEins(5,P4),4);
  assert.deepEqual(T.kurbelDruckArt(0,4,P4,'gegen'),{art:'ok',k:4});
  /* Trepak mit zwei Takten je Umdrehung: die Eins liegt oben und unten; mit halber Umdrehung nur oben */
  assert.deepEqual(T.kurbelDruckArt(2,3,P2z,'gegen'),{art:'eins',k:2});assert.deepEqual(T.kurbelDruckArt(0,3,P2z,'gegen'),{art:'eins',k:4});assert.deepEqual(T.kurbelDruckArt(1,2,P2z,'gegen'),{art:'falsch',k:2});
  assert.deepEqual(T.kurbelDruckArt(0,1,P2,'gegen'),{art:'eins',k:2});assert.deepEqual(T.kurbelDruckArt(1,1,P2,'gegen'),{art:'falsch',k:1});
  assert.deepEqual([0,1,2,3].map(k=>T.kurbelZahlVonKnopf(k,P2z,'gegen')),[1,2,1,2])});

test('Kurbel, Art „folgt“: gleichmäßig im Tempo der Aufnahme ist Rate 1, schneller und langsamer ändern sie, Grenzen halten',()=>{
  const irec=abst(btMarsch),mk=(ziel,leiern)=>T.kurbelNeu({irec,ziel,leiern});let z=mk(irec,.5),t=10;
  assert.equal(T.kurbelRate(z,t),0,'vor dem ersten Druck steht die Musik');
  z=T.kurbelDruck(z,t);nah(T.kurbelRate(z,t),1,1e-3);                           // Beginn: Zieltempo
  for(let i=0;i<8;i++){t+=irec;z=T.kurbelDruck(z,t)}
  nah(T.kurbelRate(z,t),1,1e-3);nah(T.kurbelRate(z,t+irec*.9),1,1e-3);          // gleichmäßig: Rate 1, solange der nächste Druck nicht überfällig ist
  /* zu schnell: Abstand 0,85 der Aufnahme -> Rate nähert sich 1/0,85 = 1,18 (bei mittlerem Leiern liegt die Grenze bei 1,33) */
  let s=mk(irec,.5);t=0;s=T.kurbelDruck(s,t);for(let i=0;i<10;i++){t+=irec*.85;s=T.kurbelDruck(s,t)}
  nah(T.kurbelRate(s,t),1/.85,.02);
  /* zu langsam: Abstand 1,2 -> 0,83 */
  s=mk(irec,.5);t=0;s=T.kurbelDruck(s,t);for(let i=0;i<10;i++){t+=irec*1.2;s=T.kurbelDruck(s,t)}
  nah(T.kurbelRate(s,t),1/1.2,.02);
  /* Grenzen: sehr schnell oder langsam gekurbelt, die Rate bleibt in [min,max] (stark: 0,5 bis 1,5; sanft: 0,85 bis 1,15) */
  const g1=T.kurbelGrenzen(1),g0=T.kurbelGrenzen(0);nah(g1.min,.5);nah(g1.max,1.5);nah(g0.min,.85);nah(g0.max,1.15);
  s=mk(irec,1);t=0;s=T.kurbelDruck(s,t);for(let i=0;i<10;i++){t+=irec*.4;s=T.kurbelDruck(s,t)}
  assert.equal(T.kurbelRate(s,t),1.5);
  s=mk(irec,0);t=0;s=T.kurbelDruck(s,t);for(let i=0;i<10;i++){t+=irec*1.9;s=T.kurbelDruck(s,t)}
  assert.equal(T.kurbelRate(s,t),.85)});

test('Kurbel, Art „folgt“: ein einzelner Ausreißer leiert hörbar, aber nicht bis zum Anschlag; mehr „Leiern“ folgt dem Ausreißer stärker',()=>{
  const irec=abst(btMarsch),lauf=leiern=>{let z=T.kurbelNeu({irec,ziel:irec,leiern}),t=0;z=T.kurbelDruck(z,t);for(let i=0;i<8;i++){t+=irec;z=T.kurbelDruck(z,t)}
    t+=irec*1.5;z=T.kurbelDruck(z,t);const r=[T.kurbelRate(z,t)];for(let i=0;i<4;i++){t+=irec;z=T.kurbelDruck(z,t);r.push(T.kurbelRate(z,t))}return r};
  const sanft=lauf(0),stark=lauf(1);
  assert.ok(sanft[0]<1&&stark[0]<1,'ein später Druck macht die Musik langsamer');
  assert.ok(stark[0]<sanft[0],'starkes Leiern folgt dem Ausreißer weiter');assert.ok(stark[0]>=.5-1e-9&&sanft[0]>=.85-1e-9);
  for(const l of[sanft,stark]){assert.ok(l[4]>l[0]&&Math.abs(l[4]-1)<.12,'nach vier gleichmäßigen Drücken wieder fast bei 1')}
  /* ein zu früher Druck macht sie schneller */
  let z=T.kurbelNeu({irec,ziel:irec,leiern:.5}),t=0;z=T.kurbelDruck(z,t);for(let i=0;i<8;i++){t+=irec;z=T.kurbelDruck(z,t)}
  t+=irec*.6;z=T.kurbelDruck(z,t);assert.ok(T.kurbelRate(z,t)>1)});

test('Kurbel, Art „folgt“: Pause lässt die Musik innerhalb von etwa einem Schlag auslaufen, danach beginnt ein neuer Lauf',()=>{
  const irec=abst(btMarsch);let z=T.kurbelNeu({irec,ziel:irec,leiern:.5}),t=0;z=T.kurbelDruck(z,t);for(let i=0;i<6;i++){t+=irec;z=T.kurbelDruck(z,t)}
  const r=[];for(const f of[0,.5,1,1.25,1.5,1.75,2,2.2,3])r.push(T.kurbelRate(z,t+irec*f));
  assert.equal(r[0],r[1]);assert.equal(r[1],r[2]);                              // bis zum fälligen Schlag unverändert
  for(let i=3;i<r.length;i++)assert.ok(r[i]<=r[i-1]);                           // dann nur noch langsamer
  assert.equal(r[7],0);assert.equal(r[8],0);assert.ok(r[3]>0&&r[3]<r[2]);       // steht nach 2,2 Abständen, läuft davor aus (Tonhöhe sinkt mit)
  assert.ok(T.kurbelFaktor(z,t+irec*1.6)<.55);
  /* Weiterkurbeln nach der Pause: neuer Lauf, Beginn im Zieltempo, nicht im alten Tempo */
  const lauf0=z.lauf;t+=irec*5;z=T.kurbelDruck(z,t);assert.equal(z.lauf,lauf0+1);assert.equal(z.glatt,null);nah(T.kurbelRate(z,t),1,1e-3);
  t+=irec*.8;z=T.kurbelDruck(z,t);assert.equal(z.lauf,lauf0+1);assert.ok(z.glatt!==null)});

test('Kurbel, Art „folgt“: Rate und Stelle der Musik: Fortschritt wie setTargetAtTime, Schlagstellung rechnet hin und zurück, die Musik hängt an der Kurbel',()=>{
  /* Fortschritt: kleine Schritte und ein großer Schritt ergeben dieselbe Stelle; Rate nähert sich dem Ziel */
  let a={pos:5,r:1},b=a;const tau=.04;for(let i=0;i<100;i++)a=T.kurbelFortschritt(a.pos,a.r,1.4,.01,tau);b=T.kurbelFortschritt(b.pos,b.r,1.4,1,tau);
  nah(a.pos,b.pos,1e-9);nah(a.r,b.r,1e-9);nah(a.r,1.4,1e-9);
  assert.ok(T.kurbelFortschritt(0,1,1.4,.02,tau).pos>0.02&&T.kurbelFortschritt(0,1,1.4,.02,tau).pos<1.4*.02);   // zwischen alter und neuer Rate
  const d10=btMarsch[11]-btMarsch[10],st=T.kurbelSchlagPos(btMarsch,btMarsch[10]+.3*d10);nah(st,10.3,1e-9);nah(T.kurbelPosVonSchlag(btMarsch,10.3),btMarsch[10]+.3*d10,1e-9);
  nah(T.kurbelSchlagPos(btMarsch,btMarsch[0]-.1),-.1/(btMarsch[1]-btMarsch[0]),1e-9);nah(T.kurbelSchlagPos(btMarsch,btMarsch[63]),63,1e-9);
  /* Phase: Die Musik soll nach dem Druck auf Schlag k bei k + vergangene Zeit/Abstand stehen, nie weiter als bis k+1 */
  nah(T.kurbelPhasenFehler(3,.2,.4,3.2),.3);nah(T.kurbelPhasenFehler(3,5,.4,3.5),.5);nah(T.kurbelPhasenFehler(3,0,.4,3),0);
  assert.equal(T.kurbelNachgeregelt(1,0),1);assert.equal(T.kurbelNachgeregelt(1,.3),1.15);assert.equal(T.kurbelNachgeregelt(1,5),1.2);assert.equal(T.kurbelNachgeregelt(1,-5),.8);assert.equal(T.kurbelNachgeregelt(0,1),0);
  assert.ok(T.KURBEL_SPRUNG<1)});

test('Kurbel, Art „folgt“: saubere Takte, nur Gutes wird gezählt; ein Takt ist sauber, wenn alle Abstände nah am Zieltempo sind',()=>{
  const ziel=.5;let s=T.sauberNeu(P4,{ziel,toleranz:.25}),t=0,k=0,d=null,ev=[];
  const druck=(abstand)=>{const r=T.sauberDruck(s,k,k===0?null:abstand);s=r.s;if(r.takt)ev.push(r.takt);k++};
  for(let i=0;i<8;i++)druck(ziel);                                              // zwei saubere Takte
  assert.deepEqual(ev.map(e=>e.sauber),[true,true]);assert.equal(s.serie,2);assert.equal(s.sauber,2);
  /* ein zu später Abstand (1,6 mal) verdirbt genau diesen Takt: nichts wird gemeldet außer „nicht sauber“, die Reihe beginnt von vorn */
  druck(ziel);druck(ziel*1.6);druck(ziel);druck(ziel);
  assert.equal(ev[2].sauber,false);assert.equal(s.serie,0);assert.equal(s.beste,2);assert.equal(s.takte,3);
  for(let i=0;i<4;i++)druck(ziel);assert.equal(ev[3].sauber,true);assert.equal(s.serie,1);assert.equal(s.sauber,3);   // mit der nächsten Eins geht es weiter
  /* knapp an der Toleranz (±25 Prozent) zählt noch, darüber nicht */
  for(const[f,ok]of[[1.2,true],[.8,true],[1.3,false],[.7,false]]){let z=T.sauberNeu(P4,{ziel,toleranz:.25}),kk=0,e=null;for(let i=0;i<4;i++){const r=T.sauberDruck(z,kk,kk===0?null:(i===2?ziel*f:ziel));z=r.s;if(r.takt)e=r.takt;kk++}assert.equal(e.sauber,ok,String(f))}
  /* ein falscher Knopf mitten im Takt verdirbt ihn; ein Lauf, der mitten im Takt beginnt, zählt für diesen Takt nicht */
  let z=T.sauberNeu(P4,{ziel,toleranz:.25}),e=null;for(let i=0;i<4;i++){if(i===2)z=T.sauberVerdorben(z);const r=T.sauberDruck(z,i,i?ziel:null);z=r.s;if(r.takt)e=r.takt}assert.equal(e.sauber,false);
  z=T.sauberNeu(P4,{ziel,toleranz:.25});e=null;for(let i=2;i<4;i++){const r=T.sauberDruck(z,i,null);z=r.s;if(r.takt)e=r.takt}assert.equal(e.sauber,false);
  /* Trepak (zwei Schläge je Takt) */
  z=T.sauberNeu(P2,{ziel:.4,toleranz:.25});e=null;for(let i=0;i<2;i++){const r=T.sauberDruck(z,i,i?.4:null);z=r.s;if(r.takt)e=r.takt}assert.equal(e.sauber,true)});

test('Kurbel, Art „fest“: Drücke gegen die Schläge, ein ausgelassener Schlag oder ein falscher Knopf bricht nichts ab, mit der nächsten Eins geht es weiter',()=>{
  const I=.5,beats=Array.from({length:16},(_,k)=>10+k*I),mk=()=>T.festNeu(beats,P4,'gegen',I);
  nah(T.festFenster(I),.225);nah(T.festSauber(I),.175);nah(T.festFenster(.8),.3);nah(T.festSauber(.8),.2);
  const lauf=(aus,ver)=>{let z=mk(),ev=[];beats.forEach((b,k)=>{if(aus.includes(k))return;const kn=ver[k]!==undefined?ver[k]:T.kurbelKnopf(k,P4,'gegen');z=T.festDruck(z,kn,b+(k%2?.02:-.02)).z;const r=T.festZeit(z,b+.3);z=r.z;ev.push(...r.takte)});ev.push(...T.festZeit(z,999).takte);return{z:T.festZeit(z,999).z,ev:ev.filter((e,i,l)=>l.findIndex(x=>x.m===e.m)===i)}};
  let r=lauf([],{});assert.deepEqual(r.ev.map(e=>e.sauber),[true,true,true,true]);assert.equal(r.z.serie,4);assert.equal(r.z.beste,4);
  r=lauf([5],{});assert.deepEqual(r.ev.map(e=>e.sauber),[true,false,true,true]);assert.equal(r.z.serie,2);assert.equal(r.z.beste,2);assert.equal(r.z.saubere,3);   // der zweite Takt fehlt, ab der nächsten Eins ist es wieder sauber
  r=lauf([],{9:3});assert.deepEqual(r.ev.map(e=>e.sauber),[true,true,false,true]);assert.equal(r.z.serie,1);                                                       // falscher Knopf (Schlag 9 ist „links“)
  /* Abstand zum Schlag: im Fenster und sauber / im Fenster, aber nicht sauber / außerhalb */
  let z=mk();let q=T.festDruck(z,0,10.17);assert.equal(q.art,'treffer');nah(q.abw,.17);assert.ok(q.punkte>20&&q.punkte<60);
  q=T.festDruck(z,0,10.21);assert.equal(q.art,'treffer');q=T.festDruck(z,0,10.24);assert.equal(q.art,'frei');   // außerhalb des Fensters: zählt nicht, schadet nicht
  /* ein Druck nimmt den nächsten freien Schlag, ein zweiter dicht dahinter nimmt keinen mehr */
  z=T.festDruck(z,0,10.01).z;q=T.festDruck(z,0,10.03);assert.equal(q.art,'frei');
  q=T.festDruck(mk(),1,10.0);assert.equal(q.richtig,false);                          // der falsche Knopf ist ein Treffer in der Zeit, aber nicht richtig
  assert.equal(T.festZeit(mk(),9).takte.length,0);assert.equal(T.festZeit(mk(),10+3*I+.2).takte.length,0,'der Takt wird erst gewertet, wenn das Fenster des letzten Schlags vorbei ist');assert.equal(T.festZeit(mk(),10+3*I+.23).takte.length,1)});

test('Kurbel, Einkurbeln: acht Schläge im Takt messen die Verzögerung des Geräts, falsche Knöpfe und freie Drücke schaden nicht',()=>{
  let z=T.einkurbelnNeu(P4,'gegen');assert.equal(z.n,8);nah(z.schlag,.6);
  const P=z.schlag;for(let k=0;k<8;k++){const r=T.einkurbelnDruck(z,T.kurbelKnopf(k,P4,'gegen'),k*P+.06);assert.equal(r.art,'ok');z=r.z}
  assert.deepEqual(z.abw,Array(8).fill(60));assert.equal(T.versatzAusAbweichungen(z.abw,{mindest:3}).versatz,60);
  z=T.einkurbelnNeu(P4,'gegen');let r=T.einkurbelnDruck(z,2,0);assert.equal(r.art,'falsch');assert.equal(r.z.abw.length,0);   // der falsche Knopf zählt nicht, folgenlos
  assert.equal(T.einkurbelnDruck(z,0,-.5).art,'frei');assert.equal(T.einkurbelnDruck(z,0,.3).art,'ok');
  assert.equal(T.einkurbelnZeit(z,3).fertig,false);assert.equal(T.einkurbelnZeit(z,7*P+P/2+.01).fertig,true);
  const a=T.einkurbelnAnzeige(z,-1.5);assert.equal(a.k,0);assert.ok(a.vor>0);const b=T.einkurbelnAnzeige(z,2.5*P);assert.equal(b.vor,0);assert.equal(b.k,3);nah(b.anteil,.5,1e-9);
  assert.equal(T.einkurbelnAnzeige(z,100).k,7)});

test('Kurbel: Stufen und Sätze; nichts nennt einen Fehler',()=>{
  assert.equal(T.KURBEL_STUFEN.length,4);assert.deepEqual(T.KURBEL_STUFEN.map(s=>s.nr),[1,2,3,4]);assert.equal(T.kurbelStufeWahl(9),1);assert.equal(T.kurbelStufeWahl(3),3);
  assert.deepEqual(T.kurbelStufeAnzeige(1),{zahlen:true,licht:true,klick:'alle',eins:true,tempo:1});
  assert.deepEqual(T.kurbelStufeAnzeige(2),{zahlen:false,licht:false,klick:'eins',eins:true,tempo:1});
  assert.deepEqual(T.kurbelStufeAnzeige(3),{zahlen:false,licht:false,klick:'kein',eins:false,tempo:1});
  assert.equal(T.kurbelStufeAnzeige(4).tempo,1.25);assert.equal(T.kurbelStufeAnzeige(4).licht,false);
  for(const t of Object.values(T.PIP.kurbel)){assert.ok(t.length<=160,t);assert.doesNotMatch(t,/falsch|Fehler|leider|schlecht|verpasst|nochmal|zu früh|zu spät/i,t)}
  assert.equal(T.INSTRUMENTE.drehorgel.knoepfe.length,1,'im Spiel bleibt die Drehorgel unverändert')});

/* ---------- Sechzehntel, Triolen, punktierte Werte, Pausen, Läufe, Fassungen (Entscheidung vom 18.12.2026 „Fassungen der Stücke im Spiel“) ---------- */
const F=require('../werkstatt/fassungen/rein.js');
const AUFNAHME={marsch:'marsch/marsch-orchester-1-16.mp3',rohrfloeten:'rohrfloeten/rohrfloeten-orchester-1-18.mp3',trepak:'trepak/trepak-orchester-1-48.mp3',zuckerfee:'zuckerfee/zuckerfee-orchester-1-16.mp3',
  chinesisch:'chinesisch/chinesisch-orchester-1-16.mp3',arabisch:'arabisch/arabisch-orchester-5-32.mp3',walzer:'walzer/walzer-orchester-34-60.mp3',ouverture:'ouverture/ouverture-orchester-1-32.mp3'};
/* die Fassungen aller Stücke aus dem Katalog des Spiels: {takt,noten (einfach, lang),profi:{noten} (Original, lang),takte,tonart,anfang} und eine Aufnahme, die ihre Takte deckt */
const FASSUNGEN_ALLE=Object.fromEntries(F.STUECKE.map(def=>{const m=KNEU.melodien[def.katalog];return[def.id,{id:def.id,e:ZEITEN[AUFNAHME[def.id]],kat:m,tonart:m.tonart}]}));
const KREUZE=f=>Math.max(0,f.tonart);
/* eine Aufnahme aus Taktzeiten: n Takte à bar Sekunden ab Takt 1 */
const aufnahme=(takt,bar,n,extra)=>Object.assign({takt,dauer:bar*n,erster_takt:1,letzter_takt:n,takte:Array.from({length:n+1},(_,k)=>[1+k,Math.round(k*bar*1000)/1000]),
  zaehlzeiten:[],betont:{1:'stark'},melodie:[],stimme:[]},extra||{});

test('notenForm: alle Werte des Notenbilds (Zweiunddreißigstel, Sechzehntel, Achtel, punktierte Werte, Triolen) haben ein Zeichen, andere werfen',()=>{
  assert.deepEqual(T.notenForm(.5),{kopf:'voll',stiel:true,fahne:2,punkt:false});assert.deepEqual(T.notenForm(.25),{kopf:'voll',stiel:true,fahne:3,punkt:false});
  assert.deepEqual(T.notenForm(.75),{kopf:'voll',stiel:true,fahne:2,punkt:true});assert.deepEqual(T.notenForm(1.5),{kopf:'voll',stiel:true,fahne:1,punkt:true});
  assert.equal(T.notenForm(2/3).triole,true);assert.equal(T.notenForm(2/3).fahne,1);assert.equal(T.notenForm(1/3).fahne,2);assert.equal(T.notenForm(4/3).fahne,0);assert.equal(T.notenForm(1).triole,undefined);
  const NB=require('../tools/lade.js').lade(['DAUERN'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/notenbild.js']});
  for(const d of NB.DAUERN)assert.ok(T.notenwertGueltig(d),'der Kern zeichnet jeden Wert des Notenbilds: '+d);
  for(const d of[5,7,.3,0,-1])assert.throws(()=>T.notenForm(d),/Ungültiger Notenwert/)});
test('pausenStuecke: Pausen aus Werten, die das Notenbild zeichnet; ungewöhnliche Längen werden zerlegt',()=>{
  for(const w of[8,6,4,3,2,1.5,1,.75,.5,.25,2/3])assert.deepEqual(T.pausenStuecke(w),[w]);
  assert.deepEqual(T.pausenStuecke(5),[4,1]);assert.deepEqual(T.pausenStuecke(7),[6,1]);assert.deepEqual(T.pausenStuecke(2.25),[2,.25])});

test('zaehlPlan: gezählt wird nach der Taktart, die Eins zuerst (2/4 eins zwei, 3/4 drei, 4/4 vier, 3/8 in Achteln, 6/8 in punktierten Vierteln, 2/2 in Halben)',()=>{
  const z=t=>T.zaehlPlan(t);
  assert.equal(z('2/4').text,'eins, zwei');assert.equal(z('3/4').text,'eins, zwei, drei');assert.equal(z('4/4').text,'eins, zwei, drei, vier');assert.equal(z('3/8').text,'eins, zwei, drei');
  assert.equal(z('3/8').einheit,'achtel');assert.equal(z('3/8').dauer,1);assert.equal(z('4/4').dauer,2);assert.equal(z('2/2').einheit,'halbe');assert.equal(z('2/2').schlaege,2);assert.equal(z('2/2').dauer,4);
  assert.equal(z('6/8').schlaege,2);assert.equal(z('6/8').dauer,3);assert.equal(z('6/8').einheit,'punktierteViertel');assert.equal(z('12/8').schlaege,4);assert.equal(z('3/2').schlaege,3);
  for(const t of['2/4','3/4','4/4','3/8','6/8','2/2'])assert.equal(z(t).schlaege*z(t).dauer,T.taktAchtel(t).achtel,t+': die Zählzeiten füllen den Takt')});
test('Vorzählen: zwei Takte nach der Taktart gezählt, die Eins betont, die letzte Zahl des zweiten Takts löst „und los“ aus; Spielzeit vor dem Start negativ',()=>{
  for(const[takt,n]of[['2/4',2],['3/4',3],['4/4',4],['3/8',3]]){
    const e=aufnahme(takt,1.2,4),R=T.rundenNoten(e,{instrument:'floete',takte:2,rate:1,katalog:{takt,noten:takt==='4/4'?[['d5',8]]:takt==='3/8'?[['d5',3]]:[['d5',takt==='2/4'?4:6]],takte:[1,1]},kreuze:0});
    assert.equal(R.zaehler,n,takt);assert.equal(R.vorTicks.length,2*n,takt);
    assert.deepEqual(R.vorTicks.map(k=>k.zahl),[...Array(n).keys(),...Array(n).keys()].map(k=>k+1),takt);
    assert.deepEqual(R.vorTicks.map(k=>k.stark),R.vorTicks.map(k=>k.zahl===1),takt+': nur die Eins ist stark');
    assert.equal(R.vorTicks.filter(k=>k.los).length,1);assert.ok(R.vorTicks[2*n-1].los);assert.ok(R.vorTicks.every(k=>k.t<0));
    nah(R.vorTicks[1].t-R.vorTicks[0].t,1.2/n,1e-3);                       // gleichmäßig innerhalb des Takts
    nah(R.vorTicks[n].t-R.vorTicks[0].t,1.2,1e-3)}                         // ein Takt dauert so lang wie ein Takt der Aufnahme
  /* die Taktart der Aufnahme gilt, auch wenn der Katalog sie anders schreibt (alter Katalog: 2/2 statt 4/4) */
  const e=ZEITEN['chinesisch/chinesisch-klavier-1-16.mp3'],R=T.rundenNoten(e,{instrument:'floete',takte:8,rate:1,katalog:KATALOG.melodien.chinesisch,kreuze:0});
  assert.equal(R.zaehler,4)});

test('spielPlan: Pausen, gebundene Töne (ein Ton über beide Werte), Staccato; Lagen in Achteln',()=>{
  const P=T.spielPlan([['d5',1],['r',1],['e5',3,'b'],['e5',.5],['r',.5],['f#5',2/3,'s'],['f#5',2/3],['g5',2/3]]);
  assert.equal(P.toene.length,5);assert.equal(P.pausen.length,2);assert.deepEqual(P.pausen.map(p=>[p.pos,p.achtel]),[[1,1],[5.5,.5]]);
  assert.equal(P.toene[1].laenge,3.5);assert.equal(P.toene[1].koepfe.length,2);assert.equal(P.toene[1].achtel,3);assert.equal(P.toene[1].pos,2);
  assert.ok(P.toene[2].staccato&&!P.toene[3].staccato);nah(P.gesamt,1+1+3+.5+.5+2,1e-9);
  assert.equal(P.koepfe[3].fort,true);assert.equal(P.koepfe[3].ton,1);
  /* eine Bindung über eine Pause oder zu einer anderen Tonhöhe verbindet nicht */
  assert.equal(T.spielPlan([['d5',1,'b'],['e5',1]]).toene.length,2);assert.equal(T.spielPlan([['d5',1,'b'],['r',1],['d5',1]]).toene.length,2)});

test('rundenNoten, neue Form: Sechzehntel, punktierte Achtel und Pausen mit Zeiten aus den Taktzeiten; die Pause verlangt keinen Druck und zählt für den Takt',()=>{
  const e=aufnahme('2/4',1,4),kat={takt:'2/4',noten:[['d5',1.5],['e5',.5],['r',1],['f#5',.5],['g5',.5],['a5',.5],['b5',.5],['r',3]],takte:[1,2]};
  const R=T.rundenNoten(e,{instrument:'floete',takte:99,rate:.5,katalog:kat,kreuze:0});   // halbes Tempo: ein Achtel dauert 0,5 s, nichts ist schneller als 0,18 s
  assert.equal(R.noten.length,6);assert.equal(R.takt0,1);assert.equal(R.takt1,2);nah(R.ende,4);
  [0,.75,1.5,1.75,2,2.25].forEach((t,i)=>nah(R.noten[i].t,t,1e-9));          // Taktzeiten gleichmäßig geteilt: Achtel = 0,125 s Medienzeit
  assert.deepEqual(R.noten.map(n=>n.achtel),[1.5,.5,.5,.5,.5,.5]);assert.deepEqual(R.noten.map(n=>n.takt),[1,1,1,1,2,2]);
  assert.deepEqual(R.pausen.map(p=>[p.achtel,p.pos]),[[1,2],[3,5]]);nah(R.pausen[0].t,1,1e-9);nah(R.pausen[0].d,.5,1e-9);nah(R.pausen[1].t,2.5,1e-9);
  assert.ok(R.noten.every(n=>!n.nur)&&R.laeufe.length===0,'bei diesem Tempo drückt man jede Note');
  nah(R.noten[0].d,1.5*.5,1e-9);assert.equal(R.noten[0].kurz,false);assert.equal(R.noten[1].kurz,true);       // das punktierte Achtel wird gehalten, die Sechzehntel sind kurz
  /* Pausen verlangen keinen Druck und zählen für den Takt: eine Runde ohne Druck auf die Pausen ist ein perfektes Spiel */
  const g=T.rundeAuswerten(R.noten,R.noten.map(n=>({knopf:0,druck:n.t,los:n.t+n.d})));assert.equal(g.gesamt,6);assert.equal(g.getroffen,6);assert.equal(g.geschafft,true)});
test('rundenNoten, neue Form: Triolen (drei Töne im Platz von zweien) und gebundene Töne (ein Druck, der zweite Kopf zählt nicht)',()=>{
  const e=aufnahme('4/4',2,2),kat={takt:'4/4',noten:[['d5',2/3],['d5',2/3],['d5',2/3],['e5',1],['r',1],['f#5',3,'b'],['f#5',.5],['r',.5],['g5',8]],takte:[1,2]};
  const R=T.rundenNoten(e,{instrument:'floete',takte:99,rate:.5,katalog:kat,kreuze:0});   // ein Achtel dauert 0,25 s in der Aufnahme, 0,5 s im halben Tempo
  assert.equal(R.noten.length,7);assert.deepEqual(R.noten.map(n=>n.nur),[undefined,undefined,undefined,undefined,undefined,'bindung',undefined]);
  [0,1/3,2/3,1,2,3.5,4].forEach((t,i)=>nah(R.noten[i].t,t,1e-3));
  assert.equal(R.noten[5].von,4);assert.equal(R.noten[5].vorKopf,4);nah(R.noten[4].d,3.5*.5,1e-9);assert.equal(R.noten[4].kurz,false);assert.equal(R.noten[4].achtel,3);assert.equal(R.noten[5].achtel,.5);
  assert.ok(T.notenForm(R.noten[0].achtel).triole);assert.ok(!T.notenForm(R.noten[3].achtel).triole);
  const bg=T.balkenGruppen(R);assert.deepEqual(bg.tri,[{i:[0,1,2],gruppe:0}]);assert.deepEqual(bg.liste,[[0,1,2]],'die Triole bildet ihre Gruppe, das Achtel danach gehört nicht dazu');
  /* gebundene Töne: ein Druck genügt, die Wertung zählt sechs Töne, nicht sieben Köpfe */
  const g=T.rundeAuswerten(R.noten,R.noten.filter(n=>!n.nur).map(n=>({knopf:0,druck:n.t,los:n.t+n.d})));assert.equal(g.gesamt,6);assert.equal(g.getroffen,6);
  const B=T.laengenBalken(R.noten,{knoepfe:1});assert.equal(B.length,6);assert.ok(!B.some(b=>b.i===5),'der zweite Kopf trägt keinen Balken')});

test('balkenGruppen: Sechzehntel (zwei Balken), punktierte Achtel mit Sechzehntel, Zweiunddreißigstel; eine Pause und jede Zählzeit trennen; Köpfe ohne Tonhöhe nicht',()=>{
  const n=(pos,achtel,stufe=6)=>({pos,achtel,stufe}),G=(takt,...noten)=>T.balkenGruppen({takt,noten});
  assert.deepEqual(G('2/4',n(0,.5),n(.5,.5),n(1,.5),n(1.5,.5),n(2,.5),n(2.5,.5),n(3,.5),n(3.5,.5)).liste,[[0,1,2,3],[4,5,6,7]]);   // vier Sechzehntel je Viertel
  assert.deepEqual(G('2/4',n(0,1.5),n(1.5,.5),n(2,1),n(3,1)).liste,[[0,1],[2,3]]);                                                // punktiertes Achtel und Sechzehntel
  assert.deepEqual(G('2/4',n(0,.25),n(.25,.25),n(.5,.5),n(1,1)).liste,[[0,1,2,3]]);                                                // Zweiunddreißigstel, Sechzehntel und Achtel füllen eine Zählzeit
  assert.deepEqual(G('2/4',n(0,.5),n(1,.5),n(1.5,.5)).liste,[[1,2]]);                                                              // eine Pause dazwischen trennt
  assert.deepEqual(G('4/4',n(0,1),n(1,.5),n(1.5,.5)).liste,[[0,1,2]]);
  assert.deepEqual(G('4/4',n(1.5,.5),n(2,.5)).liste,[],'die Zählzeit wechselt');
  assert.deepEqual(G('3/8',n(0,.5),n(.5,.5),n(1,.5),n(1.5,.5),n(2,1)).liste,[[0,1,2,3,4]],'3/8: die ganze Takt ist eine Zählzeit');
  assert.deepEqual(G('4/4',{pos:0,achtel:.5},{pos:.5,achtel:.5}).liste,[],'Schlagzeug: keine Tonhöhe, keine Balken');
  /* Triolen aus drei Achtel-Triolen, aneinander gereiht; zwei Triolen hintereinander sind zwei Gruppen */
  const t=2/3,tri=G('4/4',n(0,t),n(t,t),n(2*t,t),n(2,t),n(2+t,t),n(2+2*t,t));
  assert.deepEqual(tri.tri.map(x=>x.i),[[0,1,2],[3,4,5]]);assert.deepEqual(tri.liste,[[0,1,2],[3,4,5]]);assert.deepEqual(tri.tri.map(x=>x.gruppe),[0,1])});

test('Läufe: Töne, die dichter als 0,18 s aufeinander folgen, spielen sich selbst (nur der erste verlangt einen Druck); die Regel hängt vom Tempo ab, nicht von der Fassung',()=>{
  const e=aufnahme('2/4',1,4),kat={takt:'2/4',noten:[['d5',1],['e5',.5],['f#5',.5],['g5',.5],['a5',.5],['r',.5],['b5',.5],['r',4]],takte:[1,2]};   // vier Sechzehntel, dann eine Sechzehntelpause und eine Note
  const lauf=r=>T.rundenNoten(e,{instrument:'floete',takte:99,rate:r,katalog:kat,kreuze:0});
  const schnell=lauf(1),langsam=lauf(.5);                                  // 0,125 s und 0,25 s zwischen den Sechzehnteln
  assert.deepEqual(schnell.noten.map(n=>n.nur),[undefined,undefined,'lauf','lauf','lauf',undefined].map((x,i)=>i===1?undefined:x));
  assert.equal(schnell.laeufe.length,1);assert.equal(schnell.laeufe[0],1);assert.deepEqual(schnell.noten[1].lauf,{bis:4,n:4});
  assert.deepEqual(schnell.noten.slice(2,5).map(n=>n.von),[1,1,1]);
  assert.equal(T.druckZahl(schnell),3);assert.equal(T.druckZahl(langsam),6);assert.equal(langsam.laeufe.length,0);assert.ok(langsam.noten.every(n=>!n.nur));
  /* der erste Ton des Laufs, nicht ein früherer, trägt die Gruppe; ein Lauf endet mit dem ersten Abstand von mindestens 0,18 s */
  assert.ok(schnell.noten[5].nur===undefined&&schnell.noten[5].t-schnell.noten[4].t>=T.LAUF_GRENZE);
  /* Wertung: Läufe zählen nicht, ein perfektes Spiel trifft alle Drücke; wer die Töne des Laufs „drückt“, ändert nichts (es gibt keine Note dafür) */
  const g=T.rundeAuswerten(schnell.noten,schnell.noten.filter(n=>!n.nur).map(n=>({knopf:0,druck:n.t,los:n.t+n.d})));assert.equal(g.gesamt,3);assert.equal(g.getroffen,3);
  const R=T.neueRunde(schnell.noten,{});assert.equal(R.ergebnis().gesamt,3);assert.ok(R.zustand.filter((z,i)=>schnell.noten[i].nur).every(z=>z.fertig&&z.druck===null),'Läufe sind von Anfang an fertig');
  R.zeit(Infinity);assert.equal(R.ergebnis().fertig,true);assert.equal(R.ergebnis().wert,0,'ohne Druck keine Punkte, aber auch kein Abzug durch die Läufe');
  /* Längenbalken nur für Drücke; die Balken enden vor den Köpfen des Laufs */
  const B=T.laengenBalken(schnell.noten,{knoepfe:1});assert.deepEqual(B.map(b=>b.i),[0,1,5]);assert.ok(B[1].laenge<=schnell.noten[2].t-schnell.noten[1].t,'der Balken ragt nicht über die Köpfe des Laufs');
  /* Durchgänge im Kreis: die Verweise wandern mit */
  const G=T.gesamtRunde(schnell);T.durchgangAnhaengen(G,lauf(1));
  assert.equal(G.noten[8].nur,'lauf');assert.equal(G.noten[8].von,7);assert.equal(G.noten[9].von,7);assert.deepEqual(G.noten[7].lauf,{bis:10,n:4});assert.deepEqual(G.laeufe,[1,7])});
test('Läufe: kein Druckabstand unter 0,18 s, in keiner Fassung, keinem Stück, keinem Tempo; was darüber liegt, bleibt eigene Note (Messung für alle Stücke)',()=>{
  const messung=[];
  for(const[id,f]of Object.entries(FASSUNGEN_ALLE))for(const art of['einfach','profi']){
    const kat=T.katalogFassung(f.kat,art);
    for(const rate of T.SELBST_RATEN){
      const R=T.rundenNoten(f.e,{instrument:'floete',takte:99,rate,katalog:kat,kreuze:KREUZE(f)}),druck=R.noten.filter(n=>!n.nur);
      let kuerzester=Infinity;for(let i=1;i<druck.length;i++)kuerzester=Math.min(kuerzester,druck[i].t-druck[i-1].t);
      assert.ok(kuerzester>=T.LAUF_GRENZE-1e-9,`${id} ${art} Tempo ${rate}: kürzester Druckabstand ${kuerzester}`);
      /* jeder Lauf-Ton folgt dichter als die Grenze auf den Kopf davor (ohne Köpfe von Haltebögen), und die Läufe verschlucken nicht mehr als die Hälfte der Noten, wo das Tempo nicht über 1 liegt */
      R.noten.forEach((n,i)=>{if(n.nur!=='lauf')return;let j=i-1;while(R.noten[j].nur==='bindung')j--;assert.ok(n.t-R.noten[j].t<T.LAUF_GRENZE,`${id} ${art} ${rate}: Lauf-Ton ${i}`)});
      if(rate<=1)assert.ok(druck.length>=.4*R.noten.filter(n=>n.nur!=='bindung').length,`${id} ${art} Tempo ${rate}: die Läufe verschlucken nicht fast alles`);
      messung.push({id,art,rate,kuerzester:Math.round(kuerzester*1000),laeufe:R.laeufe.length})}}
  /* die einfache Fassung hat im Marsch-Tempo und darunter nirgends Läufe, ausgenommen Walzer und Ouvertüre (dort ist die einfache Fassung das Original) und das Tempo 1,3 */
  for(const m of messung.filter(x=>x.art==='einfach'&&x.rate<=1&&!['trepak','walzer','ouverture'].includes(x.id)))assert.equal(m.laeufe,0,`${m.id} einfach Tempo ${m.rate}`);
  assert.ok(messung.some(x=>x.art==='profi'&&x.laeufe>0),'die Profi-Fassung hat Läufe');
  assert.ok(messung.filter(x=>x.art==='profi'&&x.rate===.6).every(x=>x.kuerzester>=180),'im Schneckentempo drückt man in jedem Stück mindestens 0,18 s auseinander')});
test('Tempo: die empfohlene Stufe zählt nur die Drücke (Läufe nicht) und gilt für die Fassung; Profi mit vielen schnellen Noten bekommt nie ein schnelleres Tempo als die Dichte erlaubt',()=>{
  for(const[id,f]of Object.entries(FASSUNGEN_ALLE))for(const art of['einfach','profi']){
    const kat=T.katalogFassung(f.kat,art),empf=T.startTempo(f.e,kat,'floete',KREUZE(f));
    assert.ok(empf in T.TEMPI,id+' '+art);
    const dichte=k=>T.einsaetzeJeSekunde(T.rundenNoten(f.e,{instrument:'floete',takte:99,rate:T.TEMPI[k].rate,katalog:kat,kreuze:KREUZE(f)}));
    const best=Math.min(...T.TEMPO_FOLGE.map(k=>Math.abs(Math.log(dichte(k)))));
    assert.ok(Math.abs(Math.log(dichte(empf)))<=best+1e-9,`${id} ${art}: ${empf} liegt der Dichte 1 je Sekunde am nächsten`)}
  const R=T.rundenNoten(FASSUNGEN_ALLE.trepak.e,{instrument:'floete',takte:99,rate:1,katalog:T.katalogFassung(FASSUNGEN_ALLE.trepak.kat,'profi'),kreuze:1});
  assert.ok(R.noten.length>T.druckZahl(R));nah(T.einsaetzeJeSekunde(R),T.druckZahl(R)/R.ende,1e-12)});

test('jede Kombination läuft: alle Stücke, Fassung einfach und Profi, Flöte, Klavier, Triangel (und die übrigen Instrumente), alle Tempi, Stufe 1 bis 4, Runde und Kreis, perfektes Spiel trifft alles',()=>{
  let n=0;
  for(const[id,f]of Object.entries(FASSUNGEN_ALLE))for(const art of['einfach','profi']){
    const kat=T.katalogFassung(f.kat,art),kreuze=KREUZE(f);
    for(const ins of['floete','klavier','harfe','glockenspiel','kontrabass','triangel','tamburin','kleinetrommel','becken','drehorgel'])for(const k of T.TEMPO_FOLGE){
      const rate=T.TEMPI[k].rate;
      /* Stufe 1 (alle Töne auf einem Knopf) und Schlagwerk: Mitspielen und Selbst spielen */
      const R=T.rundenNoten(f.e,{instrument:ins,takte:99,rate,katalog:kat,kreuze});
      assert.ok(R.noten.length>=2&&R.ende>0&&R.takt1>=R.takt0,`${id} ${art} ${ins}`);
      const ek=T.eAusKatalog(f.e,kat),S=T.rundenNoten(ek,{instrument:ins,takte:99,rate,katalog:kat,kreuze});
      assert.ok(S.noten.length>=2&&S.ende>0,`${id} ${art} ${ins} selbst`);
      assert.equal(S.takt1-S.takt0+1,kat.takte[1]-kat.takte[0]+1,`${id} ${art} ${ins}: die Runde endet am Ende der Fassung`);
      const P=[R,S];for(const Q of P){
        const druck=Q.noten.filter(x=>!x.nur).map(x=>({knopf:x.knopf,druck:x.t,los:x.t+x.d})),g=T.rundeAuswerten(Q.noten,druck);
        assert.equal(g.getroffen,g.gesamt,`${id} ${art} ${ins} ${k}: perfekt gespielt wird alles getroffen`);n++}
      const G=T.gesamtRunde(S);T.durchgangAnhaengen(G,T.rundenNoten(ek,{instrument:ins,takte:99,rate:T.stufeSchneller(rate),katalog:kat,kreuze}));
      assert.equal(G.durchgaenge.length,2)}
    /* Stufen 2 bis 4: ein Ausschnitt mit höchstens fünf Tonhöhen an Taktgrenzen; Läufe brauchen keinen Knopf */
    for(const ins of['floete','klavier','harfe'])for(const k of T.TEMPO_FOLGE){
      const rate=T.TEMPI[k].rate,P0=T.rundenNoten(f.e,{instrument:ins,takte:99,rate,katalog:kat,kreuze}),selbst=new Set(P0.noten.filter(x=>x.nur==='lauf').map(x=>x.nr));
      const a=T.ausschnittFuenf(kat.noten,kat.takt,0,5,nr=>!selbst.has(nr));
      assert.ok(a.toene.length>=1&&a.toene.length<=5,`${id} ${art} ${ins} ${k}: ${a.toene.length} Tonhöhen`);
      const w={takt:kat.takt,noten:T.ausschnittNoten(kat.noten,a),takte:[kat.takte[0]+a.takt0,kat.takte[0]+a.takt1]},kn=T.tonKnoepfe(a.toene);
      const Q=T.rundenNoten(f.e,{instrument:ins,takte:99,rate,katalog:w,kreuze,knoepfe:kn}),druck=Q.noten.filter(x=>!x.nur);
      assert.ok(druck.length>=1&&Q.takt0===w.takte[0]&&Q.takt1===w.takte[1],`${id} ${art} ${ins} ${k}: Ausschnitt`);
      for(const x of druck)assert.ok(kn.some(b=>b.ton===x.ton),`${id} ${art} ${ins} ${k}: zu jedem Druck gibt es einen Knopf (${x.ton})`);
      const g=T.rundeAuswerten(Q.noten,druck.map(x=>({knopf:x.knopf,druck:x.t,los:x.t+x.d})),{tonhoehe:true});assert.equal(g.getroffen,g.gesamt);n++}}
  assert.ok(n>=700,'geprüft: '+n)});

test('Kreis: ein schnelleres Tempo wird nur genommen, solange nicht fast alles zu Läufen verschmilzt (mindestens 60 Prozent der Drücke des ersten Durchgangs bleiben)',()=>{
  const f=FASSUNGEN_ALLE.trepak,kat=T.katalogFassung(f.kat,'profi'),r=rate=>T.rundenNoten(f.e,{instrument:'floete',takte:99,rate,katalog:kat,kreuze:1});
  const erster=r(.6);
  assert.equal(T.schnellerErlaubt(r(.7),erster),true);assert.equal(T.schnellerErlaubt(erster,erster),true);
  assert.equal(T.schnellerErlaubt(r(1.3),erster),false,'beim Trepak im Tempo 1,3 spielt sich fast alles selbst');
  assert.ok(T.druckZahl(r(1.3))<.6*T.druckZahl(erster));
  /* die einfache Fassung (keine Läufe bis Tempo 1) darf sich bis dahin steigern */
  const e2=T.rundenNoten(f.e,{instrument:'floete',takte:99,rate:.6,katalog:T.katalogFassung(f.kat,'einfach'),kreuze:1}),s2=T.rundenNoten(f.e,{instrument:'floete',takte:99,rate:.8,katalog:T.katalogFassung(f.kat,'einfach'),kreuze:1});
  assert.equal(T.schnellerErlaubt(s2,e2),true)});

test('Katalog in der neuen Form (takte, profi, tonart, anfang), jede Melodie in beiden Fassungen läuft in jedem Tempo mit Flöte, Klavier und Triangel',()=>{
  let n=0;
  for(const[id,m]of Object.entries(KNEU.melodien)){
    if(!m.takte||!m.profi||!m.klang)continue;   // ohne Klang (Schneeflockenwalzer) gibt es keine Taktzeiten
    const dateien=Object.keys(ZEITEN).filter(k=>k.startsWith(id+'/')&&T.deckt(ZEITEN[k],m.takte[0],m.takte[1]));
    assert.ok(dateien.length>0,id+': eine Aufnahme deckt die Takte '+m.takte);
    const e=ZEITEN[dateien[0]];
    for(const art of['einfach','profi'])for(const rate of T.SELBST_RATEN.filter(r=>r<=1)){
      const kat=T.katalogFassung(m,art),kr=Math.max(0,m.tonart);
      assert.equal(T.taktAchtel(kat.takt).achtel,T.taktAchtel(e.takt).achtel,id+': Taktart wie die Aufnahme');
      for(const ins of['floete','klavier','triangel']){
        const R=T.rundenNoten(e,{instrument:ins,takte:99,rate,katalog:kat,kreuze:kr});
        assert.equal(R.takt0,m.takte[0]);assert.equal(R.takt1,m.takte[1],id+' '+art+': die Runde endet am Ende der Fassung');
        assert.ok(R.ende<75,`${id} ${art} ${ins} ${rate}: ${R.ende} s`);
        const g=T.rundeAuswerten(R.noten,R.noten.filter(x=>!x.nur).map(x=>({knopf:x.knopf,druck:x.t,los:x.t+x.d})));assert.equal(g.getroffen,g.gesamt);n++}}
    if(m.anfang)assert.ok(m.anfang>=1&&m.anfang<=m.takte[1]-m.takte[0]+1,id+': anfang')}
  assert.ok(n>0)});
test('Kurbel: gezählt wird nach der Taktart wie im Notenspiel (Marsch vier, Trepak zwei)',()=>{
  assert.equal(T.kurbelPlan('4/4').proTakt,T.zaehlPlan('4/4').schlaege);assert.equal(T.kurbelPlan('2/4').proTakt,T.zaehlPlan('2/4').schlaege)});

test('Doppeltipp-Zoom gesperrt: die Seite setzt html{touch-action:manipulation} (wie index.html), und der Kern hebt es auf den Spielknöpfen nicht auf (dort höchstens none, nie auto)',()=>{
  const fs=require('node:fs'),path=require('node:path'),w=path.join(__dirname,'..');
  assert.match(fs.readFileSync(path.join(w,'werkstatt/takt/index.html'),'utf8'),/html\{touch-action:manipulation\}/);
  const kern=fs.readFileSync(path.join(w,'ansicht/notenspiel/kern.js'),'utf8');
  for(const m of kern.matchAll(/touch-action:([a-z-]+)/g))assert.ok(['manipulation','none'].includes(m[1]),'touch-action im Kern: '+m[1])});

test('Takt-Werkstatt: Regler „Platz je kürzester Note“ (0,8 bis 2 Kreisdurchmesser) und „Zählen anzeigen“ stehen in der Seite, beide Werte stehen in der Adresse (?platz=, ?zaehlen=)',()=>{
  const fs=require('node:fs'),path=require('node:path'),w=path.join(__dirname,'..'),html=fs.readFileSync(path.join(w,'werkstatt/takt/index.html'),'utf8'),js=fs.readFileSync(path.join(w,'werkstatt/takt/takt.js'),'utf8');
  assert.match(html,/id="e-platz" type="range" min="0\.8" max="2"/);assert.match(html,/Platz je kürzester Note in Kreisdurchmessern/);assert.match(html,/id="w-zaehlen"/);
  assert.match(js,/PARAM\.get\('platz'\)/);assert.match(js,/PARAM\.get\('zaehlen'\)/);assert.match(js,/q\.set\('platz'/);assert.match(js,/q\.set\('zaehlen'/);
  /* der Kern bekommt platz und zaehlen mit den übrigen Einstellungen (Object.assign({},einst,…)) und gibt platz an die Breite der Bahn weiter */
  const kern=fs.readFileSync(path.join(w,'ansicht/notenspiel/kern.js'),'utf8');
  assert.match(kern,/platz=einst\.platz>0\?einst\.platz:undefined/);assert.match(kern,/function zaehlenAn\(\)\{return typeof einst\.zaehlen==='boolean'\?einst\.zaehlen:einst\.fassung==='profi'\}/);
  /* platz in Kreisdurchmessern: zwei Drücke stehen platz·Durchmesser auseinander (ohne die Untergrenze des Spiels) */
  assert.equal(T.druckAbstandA(1,2),2*2*1.55);assert.equal(T.druckAbstandA(1,.8),.8*2*1.55);assert.equal(T.druckAbstandA(1),2*1.55+.4);assert.equal(T.druckAbstandA(2),Math.max(2*1.1+.4,2.88))});
