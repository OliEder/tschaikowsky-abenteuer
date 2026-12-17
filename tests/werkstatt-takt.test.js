/* Tests für das Notenspiel der Werkstatt (werkstatt/takt/takt.js, reine Rechenfunktionen) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../werkstatt/takt/takt.js'),{KATALOG}=require('../raeume.js');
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
