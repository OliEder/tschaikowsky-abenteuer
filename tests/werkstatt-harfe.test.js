const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../ansicht/harfe/rein.js');
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ungleich '+b);
const ordner=path.join(__dirname,'../werkstatt/harfe'),teile=path.join(__dirname,'../ansicht/harfe');   // die Seite liegt in der Werkstatt, Rechnen, Klang und Oberfläche seit dem Einbau (21.12.2026) in ansicht/harfe/

test('Frequenz folgt der Wurzel der Spannung, Länge bleibt gleich',()=>{
  near(H.frequenz(440,1),440);near(H.frequenz(440,4),440*Math.sqrt(H.S_MAX));                  // über der Grenze wird begrenzt
  near(H.frequenz(300,1.21),330);near(H.frequenz(300,.81),270);
  near(H.frequenz(300,2)/H.frequenz(300,.5),2,1e-12);                                // Faktor 4 in der Spannung = Oktave: (2/.5)^.5 = 2
  near(H.frequenz(261.6,1.44)/261.6,1.2);
});
test('Cent gegen den Sollton: s = 1 ist 0, doppelte Frequenz (s = 4) wären 1200 Cent',()=>{
  near(H.cent(1),0);near(H.cent(4),1200);near(H.cent(.25),-1200);
  near(H.cent(1.3),H.centVonFrequenz(H.frequenz(100,1.3),100),1e-9);
  near(H.spannungVonCent(H.cent(.77)),.77,1e-12);
});
test('Sollfrequenzen: a1 = 440 oder 435 Hz, Tonleiter gleichstufig',()=>{
  near(H.sollFrequenz(69),440);near(H.sollFrequenz(69,435),435);near(H.sollFrequenz(81),880);
  near(H.sollFrequenz(60),261.6256,1e-3);near(H.sollFrequenz(55),195.9977,1e-3);near(H.sollFrequenz(67),391.9954,1e-3);near(H.sollFrequenz(72),523.2511,1e-3);
});
test('Schwebung = Unterschied der Frequenzen (5, 2 und 0,5 Hz)',()=>{
  const f0=261.6256;
  for(const d of [5,2,.5]){near(H.schwebung(f0+d,f0),d,1e-12);near(H.schwebung(f0,f0+d),d,1e-12)}
  // 6 Cent bei c4 sind rund 0,9 Hz, bei c5 rund 1,8 Hz (die Toleranz in Cent ist je Saite eine andere Schwebung)
  near(H.schwebung(f0*Math.pow(2,6/1200),f0),.9,.05);near(H.schwebung(523.2511*Math.pow(2,6/1200),523.2511),1.8,.05);
});
test('gestimmt: innerhalb der Toleranz in Cent, an der Grenze noch drin',()=>{
  assert.ok(H.gestimmt(1,6));assert.ok(H.gestimmt(H.spannungVonCent(5.9),6));assert.ok(H.gestimmt(H.spannungVonCent(-5.9),6));
  assert.ok(!H.gestimmt(H.spannungVonCent(6.2),6));assert.ok(!H.gestimmt(H.spannungVonCent(-6.2),6));
  assert.ok(H.gestimmt(H.spannungVonCent(10),12)&&!H.gestimmt(H.spannungVonCent(10),8));
  assert.equal(H.richtung(.8,6),'straffer');assert.equal(H.richtung(1.2,6),'lockerer');assert.equal(H.richtung(1.001,6),null);
});
test('Halten ändert stetig: wächst mit der Zeit, anfangs langsam, später im vollen Tempo',()=>{
  const o={tempo:.15,fein:.004};
  let alt=0;for(let t=0;t<4;t+=.05){const x=H.weg(t,.15);assert.ok(x>=alt-1e-12);alt=x}
  near(H.weg(0,.15),0);
  assert.ok(H.weg(.4,.15)<.15*.4*.6);                                                  // Anlauf: unter dem halben vollen Tempo
  near(H.weg(3,.15)-H.weg(2,.15),.15,1e-9);                                            // nach dem Anlauf genau Tempo je Sekunde
  near(H.weg(1,.3),2*H.weg(1,.15),1e-12);
  // Stetigkeit: kleine Zeitschritte, kleine Änderung
  for(let t=0;t<3;t+=.01)assert.ok(H.weg(t+.01,.15)-H.weg(t,.15)<=.15*.01+1e-12);
  // über die Schwelle hinweg ändert sich die Spannung ohne Sprung
  const a=H.spannungNach(.7,1,H.HALTE_SCHWELLE,o,false),b=H.spannungNach(.7,1,H.HALTE_SCHWELLE+.01,o,false);
  near(a,.7);assert.ok(b>a&&b-a<.001);
});
test('Ein Tipp (unter der Schwelle) ändert um genau einen Feinschritt, beim Drücken noch nichts',()=>{
  const o={tempo:.15,fein:.004};
  near(H.spannungNach(1,1,.1,o,true),1.004);near(H.spannungNach(1,-1,.1,o,true),.996);
  near(H.spannungNach(1,1,.1,o,false),1);                                              // solange gedrückt und noch unter der Schwelle: nichts
  near(H.spannungNach(1,1,.249,o,true),1.004);
  const lang=H.spannungNach(1,1,1.25,o,true);assert.ok(lang>1.004+1e-6);                // über der Schwelle zählt das Halten, nicht der Tipp
  near(H.spannungNach(1,1,1.25,o,true),H.spannungNach(1,1,1.25,o,false));
  near(H.spannungNach(1,1,.1,{fein:.01},true),1.01);
});
test('Grenzen der Spannung: nichts reißt, der Wirbel hält an',()=>{
  const o={tempo:.5,fein:.02};
  assert.equal(H.spannungNach(1.95,1,10,o,true),H.S_MAX);assert.equal(H.spannungNach(.5,-1,10,o,true),H.S_MIN);
  assert.equal(H.spannungNach(H.S_MAX,1,.1,o,true),H.S_MAX);assert.equal(H.spannungNach(H.S_MIN,-1,.1,o,true),H.S_MIN);
  assert.ok(H.S_MIN>0&&H.S_MAX>H.S_ZU_STRAFF&&H.S_ZU_STRAFF>1&&H.S_LOCKER<1);
  near(H.frequenz(100,10),H.frequenz(100,H.S_MAX));near(H.frequenz(100,0),H.frequenz(100,H.S_MIN));
});
test('Zustände der Saite fürs Auge: locker hängt durch, gespannt ist gerade, zu straff zittert',()=>{
  assert.equal(H.zustand(.6),'locker');assert.equal(H.zustand(1),'gespannt');assert.equal(H.zustand(1.3),'gespannt');assert.equal(H.zustand(1.5),'zu_straff');assert.equal(H.zustand(2),'zu_straff');
  near(H.durchhang(1),0);near(H.durchhang(H.S_LOCKER),0);near(H.durchhang(H.S_MIN),1);
  assert.ok(H.durchhang(.6)>H.durchhang(.8)&&H.durchhang(.8)>0);
  near(H.zittern(1.49),0);near(H.zittern(H.S_MAX),1);assert.ok(H.zittern(1.8)>H.zittern(1.6)&&H.zittern(1.6)>0);
  // locker: weite, träge Schwingung; straff: enge, schnelle
  assert.ok(H.schwingAmplitude(.6)>H.schwingAmplitude(1)&&H.schwingAmplitude(1)>H.schwingAmplitude(1.6));
  assert.ok(H.schwingFrequenz(.6)<H.schwingFrequenz(1)&&H.schwingFrequenz(1)<H.schwingFrequenz(1.6));
  assert.ok(H.schwingFrequenz(H.S_MAX)<8);                                              // sichtbar langsam genug, kein Flimmern
  assert.ok(H.winkel(1.2)>H.winkel(1)&&H.winkel(.7)<H.winkel(1));near(H.winkel(1),0);
});
test('Anfangsspannungen: mit Startzahl wiederholbar, mal zu locker, mal zu straff, verschieden weit, nie schon zu straff',()=>{
  assert.deepEqual(H.startSpannungen(7,4),H.startSpannungen(7,4));
  assert.notDeepEqual(H.startSpannungen(7,4),H.startSpannungen(8,4));
  for(const n of [2,3,4])for(let seed=1;seed<=300;seed++){
    const c=H.startSpannungen(seed,n).map(H.cent);assert.equal(c.length,n);
    assert.ok(c.some(x=>x>0)&&c.some(x=>x<0),'beide Richtungen, Startzahl '+seed);
    for(const x of c)assert.ok(Math.abs(x)>=120&&x<=340&&x>=-420,'Abstand '+x);
    for(const s of H.startSpannungen(seed,n))assert.ok(s>=H.S_MIN&&s<H.S_ZU_STRAFF);
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)assert.ok(Math.abs(c[i]-c[j])>=30,'verschieden weit');
  }
});
test('Saiten je Zahl und ihre Töne (vier Saiten c, e, g, c′)',()=>{
  assert.deepEqual(H.saiten(4).map(s=>s.id),['c4','e4','g4','c5']);assert.deepEqual(H.saiten(3).map(s=>s.id),['c4','e4','g4']);assert.deepEqual(H.saiten(2).map(s=>s.id),['c4','g4']);
  assert.equal(H.saiten(9).length,4);assert.equal(H.saiten(0).length,4);
  near(H.saiten(4,435)[0].f0,H.sollFrequenz(60,435));
  const f=H.saiten(4).map(s=>s.f0);for(let i=1;i<f.length;i++)assert.ok(f[i]>f[i-1]);
});
test('Samples: nächster Halbton, Name der Datei, Abspielrate höchstens 3 Prozent',()=>{
  assert.equal(H.sampleName(60),'c4');assert.equal(H.sampleName(61),'cis4');assert.equal(H.sampleName(71),'h4');assert.equal(H.sampleName(55),'g3');assert.equal(H.sampleName(96),'c7');assert.equal(H.sampleName(58),'ais3');
  assert.equal(H.sampleMidi(261.6256),60);assert.equal(H.sampleMidi(100),55);assert.equal(H.sampleMidi(5000),96);
  for(let f=200;f<1500;f+=3.7){const m=H.sampleMidi(f),r=f/H.sollFrequenz(m);assert.ok(r>.971&&r<1.03,f+' '+r)}
  for(let m=55;m<=96;m++)assert.ok(fs.existsSync(path.join(__dirname,'../audio/spiel/harfe/'+H.sampleName(m)+'.mp3')),H.sampleName(m));   // alle Dateien liegen im Spiel
});
test('Einstellungen: Adresse lesen und schreiben, Grenzen, Voreinstellungen je Beginn entfallen',()=>{
  assert.deepEqual(H.werteLesen(''),H.VOR);assert.equal(H.VOR.modus,'licht');                // es beginnt mit dem Lichtzeichner
  const w=H.werteLesen('?modus=latte&n=3&tolHz=.2&tempo=.3&klang=sample&weg2=1&start=42&kammer=435&fein=.001&auto=1&max=250&zahlen=0&frei=1&driftMax=4&wartS=60&wechsel=8&falsch=3&schnellS=30&latteBest=1&wellen=1&nah=0');
  assert.deepEqual(w,{...H.GRUND('latte'),n:3,tolHz:.2,tempo:.3,fein:.001,klang:'sample',weg2:1,start:42,kammer:435,auto:1,max:250,zahlen:0,frei:1,driftMax:4,wartS:60,wechsel:8,falsch:3,schnellS:30,latteBest:1,wellen:1,nah:0});
  assert.deepEqual(H.werteLesen('?'+H.werteSchreiben(w)),w);assert.equal(H.werteSchreiben(H.VOR),'');
  for(const m of ['licht','latte','gehoer'])assert.equal(H.werteSchreiben(H.GRUND(m)),m==='licht'?'':'modus='+m);
  const g=H.werteLesen('?n=99&tolHz=0&tempo=9&fein=-1&start=0&klang=x&kammer=7&weg2=a&max=9&auto=7&modus=x&driftMax=99&wartS=1&wechsel=0&falsch=0&schnellS=1');
  assert.equal(g.modus,'licht');assert.equal(g.n,4);assert.equal(g.tolHz,.05);assert.equal(g.tempo,.5);assert.equal(g.fein,.0003);assert.equal(g.start,1);assert.equal(g.klang,'synth');assert.equal(g.kammer,440);
  assert.equal(g.weg2,0);assert.equal(g.max,40);assert.equal(g.auto,2);assert.equal(g.driftMax,6);assert.equal(g.wartS,10);assert.equal(g.wechsel,2);assert.equal(g.falsch,1);assert.equal(g.schnellS,5);
  assert.equal(H.werteLesen('?n=abc').n,4);
  const t=H.werteText(w);assert.match(t,/Lichtzeichner mit Messlatte/);assert.match(t,/Saiten: 3/);assert.match(t,/0\.2 Hz/);assert.match(t,/435 Hz/);assert.match(t,/Startzahl: 42/);assert.match(t,/Harfentöne/);assert.match(t,/mehr als 8 Richtungswechseln/);assert.match(t,/3 Bestätigungen/);
});
test('Werte des Ablaufs: Messlatte nach 40 s, 6 Richtungswechseln oder 2 falschen Bestätigungen; schnell unter 25 s je Saite; Probe 0,1 Hz; vier Saiten',()=>{
  const v=H.VOR;assert.deepEqual([v.wartS,v.wechsel,v.falsch,v.schnellS,v.tolHz,v.n,v.driftMax],[40,6,2,25,.1,4,2.5]);
  assert.equal(v.latteBest,0);assert.equal(H.GRUND('gehoer').auto,0);assert.equal(H.GRUND('licht').auto,2);assert.ok(H.GRUND('gehoer').max>H.GRUND('licht').max);
  // der Zielbereich der Probe in Cent je Saite (Drift 0,1 Hz): c 0,66, e 0,53, g 0,44, c′ 0,33
  const c=H.saiten(4).map(s=>H.tolCent(s.f0,.1));near(c[0],.66,.01);near(c[1],.53,.01);near(c[2],.44,.01);near(c[3],.33,.01);
  // der feinste Tipp ändert die Drift um höchstens das Doppelte der Toleranz: jede Saite lässt sich damit in den Bereich bringen
  for(const s of H.saiten(4)){const schritt=s.f0*(Math.sqrt(1+v.fein)-1);assert.ok(schritt<=2*.1,s.id+' '+schritt)}
});
test('Zeiger und Zielfeld der Messlatte: Mitte beim Soll, straffer oben, stark gestaucht, stetig',()=>{
  near(H.skalaPos(0),0);near(H.skalaPos(-123),-H.skalaPos(123),1e-12);assert.equal(H.skalaPos(1000),1);assert.equal(H.skalaPos(-1000),-1);
  let alt=-2;for(let c=-320;c<=320;c+=2){const p=H.skalaPos(c);assert.ok(p>=alt);alt=p}
  assert.ok(H.skalaPos(1.5)>.08,'Zielfeld ±1,5 Cent mindestens 8 Prozent der halben Skala: '+H.skalaPos(1.5));
  assert.ok(H.imZiel(1.4,1.5)&&H.imZiel(-1.5,1.5)&&!H.imZiel(1.6,1.5));
  assert.ok(H.skalaPos(H.cent(.8))<0&&H.skalaPos(H.cent(1.2))>0);
});
test('Richtungsworte der Messlatte je Abstand (nur dort; im Lichtzeichner gibt es keine Richtung in Worten)',()=>{
  const r=H.richtungsWort;
  assert.equal(r(0,1.5).art,'genau');assert.equal(r(1.5,1.5).art,'genau');assert.equal(r(0,1.5).text,'Genau so!');assert.equal(r(0,1.5).richtung,null);
  assert.equal(r(8,1.5).art,'fast');assert.equal(r(-12,1.5).art,'fast');assert.equal(r(-12,1.5).richtung,'straffer');assert.equal(r(12,1.5).richtung,'lockerer');
  assert.equal(r(-13,1.5).art,'straffer');assert.equal(r(-13,1.5).text,'Noch etwas straffer!');assert.equal(r(13,1.5).art,'lockerer');assert.equal(r(13,1.5).text,'Ein wenig lockerer!');
  for(const k of Object.keys(H.TEXTE.bauer))assert.ok(H.TEXTE.bauer[k].length<40);
  for(const t of [...H.TEXTE.einfuehrung,H.TEXTE.hinweis,H.TEXTE.probe.noch,H.TEXTE.probe.nochGehoer,H.TEXTE.probe.gestimmt,H.TEXTE.probe.start,H.TEXTE.reiterErstes])assert.ok(!/straffer|lockerer|höher|tiefer|zu hoch|zu tief/.test(t),'keine Richtung in Worten: '+t);
});
test('Feiner nahe am Ziel (nur mit Messlatte): langsamer, nie schneller als ohne',()=>{
  near(H.tempoFaktor(0,1.5),H.NAH_MIN);near(H.tempoFaktor(1.5,1.5),H.NAH_MIN);near(H.tempoFaktor(30,1.5),1);near(H.tempoFaktor(-300,1.5),1);
  let alt=0;for(let c=0;c<=40;c+=.5){const f=H.tempoFaktor(c,1.5);assert.ok(f>=alt-1e-12&&f<=1&&f>=H.NAH_MIN);alt=f}
  near(H.tempoFaktor(-12,1.5),H.tempoFaktor(12,1.5),1e-12);
  const o={tempo:.15,tol:1.5,nah:1}, on={...o,nah:0}, s0=H.spannungVonCent(-10);
  assert.ok(H.haltenSchritt(s0,1,2,.5,o)-s0<H.haltenSchritt(s0,1,2,.5,on)-s0);
  near(H.haltenSchritt(.7,1,0,2,on)-.7,H.weg(2,.15),1e-9);near(H.haltenSchritt(.7,1,0,.3,on)-.7,H.weg(.3,.15),1e-9);
  near(H.spannungNach(1,1,.1,{...o,fein:.0004},true),1.0004);
});
test('Anfangsverstimmung: bis 40 Cent im Lichtzeichner, mit Startzahl wiederholbar, beide Richtungen, verschieden weit',()=>{
  for(const n of [2,3,4])for(let seed=1;seed<=300;seed++){
    const c=H.startSpannungen(seed,n,40).map(H.cent);
    assert.ok(c.some(x=>x>0)&&c.some(x=>x<0));
    for(const x of c)assert.ok(Math.abs(x)<=40+1e-6&&Math.abs(x)>=10,'Abstand '+x);
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)assert.ok(Math.abs(c[i]-c[j])>=2,'verschieden weit');
  }
  assert.deepEqual(H.startSpannungen(5,4,40),H.startSpannungen(5,4,40));
});
test('Wellenbild: die Gabelwelle hat 7 Perioden, die Saitenwelle so viele, wie ihre Frequenz größer oder kleiner ist',()=>{
  near(H.wellenPerioden(1),H.WELLEN_N);assert.equal(H.WELLEN_N,7);
  assert.ok(H.wellenPerioden(.8)<H.WELLEN_N&&H.wellenPerioden(1.2)>H.WELLEN_N);
  near(H.wellenPerioden(1.21)/H.WELLEN_N,1.1,1e-12);
  // im Zielbereich (±15 Cent) weicht die Welle am Ende um weniger als 0,06 Perioden ab: sie deckt sich
  assert.ok(Math.abs(H.wellenPerioden(H.spannungVonCent(15))-7)<.07&&Math.abs(H.wellenPerioden(H.spannungVonCent(-15))-7)<.07);
  assert.ok(Math.abs(H.wellenPerioden(H.spannungVonCent(-150))-7)>.5);                    // 150 Cent daneben: deutlich auseinander
});
test('Notenname und Zahlen: Name wie im Notenspiel, Ziel und jetzt folgen Spannung und Kammerton',()=>{
  assert.deepEqual(H.notenNamen(['c4','e4','g4','c5']),{c4:'c',e4:'e',g4:'g',c5:'c\u2032'});assert.deepEqual(H.notenNamen(['g3','c4','g4','c5']),{g3:'g',c4:'c',g4:'g\u2032',c5:'c\u2032'});          // ′ je höherer Oktave bei gleichem Namen, wie tonKnoepfe im Notenspiel
  
  const n=H.notenNamen(['c4','e4','g4','c5']);
  const s440=H.saiten(4,440),s435=H.saiten(4,435);
  assert.deepEqual(s440.map(x=>H.anzeigeZahlen(x,1,n).ziel),[262,330,392,523]);assert.deepEqual(s435.map(x=>H.anzeigeZahlen(x,1,n).ziel),[259,326,388,517]);
  const c4=s440[0];
  assert.equal(H.anzeigeZahlen(c4,1,n).jetzt,262);assert.equal(H.anzeigeZahlen(c4,.81,n).jetzt,Math.round(261.6256*.9));   // Wurzel(0,81) = 0,9
  assert.equal(H.anzeigeZahlen(c4,1.44,n).jetzt,314);assert.equal(H.anzeigeZahlen(c4,1.44,n).note,'c');
  for(const s of [.5,.7,1,1.3,1.9])assert.ok(Number.isInteger(H.anzeigeZahlen(c4,s,n).jetzt));
  assert.ok(H.anzeigeZahlen(c4,1.2,n).jetzt>H.anzeigeZahlen(c4,1,n).jetzt&&H.anzeigeZahlen(c4,.8,n).jetzt<H.anzeigeZahlen(c4,1,n).jetzt);
  assert.match(H.WISSEN_HZ,/Hertz/);assert.match(H.WISSEN_HZ,/Sekunde/);assert.match(H.WISSEN_HZ,/straffer/);assert.ok(H.WISSEN_HZ.length<120);
});
test('Freischaltung „nach Gehör“: erst nach zügig und ohne Messlatte gestimmter Runde, bleibt, Zurücksetzen, frei=1',()=>{
  const w=H.VOR, leer=H.STAND_LEER;
  assert.ok(!H.gehoerFrei(leer,w));assert.ok(H.gehoerFrei(H.standGehoer(leer),w));assert.ok(H.gehoerFrei(leer,{...w,frei:1}));
  const st=H.standWahl(H.standGehoer(leer),'gehoer');assert.deepEqual(H.standLesen(JSON.stringify(st)),{gehoer:true,zuletzt:'gehoer'});
  assert.deepEqual(H.standLesen('{kaputt'),{gehoer:false,zuletzt:null});assert.deepEqual(H.standLesen(null),{gehoer:false,zuletzt:null});assert.deepEqual(H.standLesen('5'),{gehoer:false,zuletzt:null});
  assert.deepEqual(H.standLesen('{"gehoer":"ja","zuletzt":"x"}'),{gehoer:false,zuletzt:null});
  assert.ok(!H.gehoerFrei(H.standLesen(null),w));                                               // zurückgesetzt = leerer Speicher
  const o={schnellS:25};
  assert.ok(H.schnellGeschafft([10,20,24,18],false,o));assert.ok(!H.schnellGeschafft([10,20,24,18],true,o));assert.ok(!H.schnellGeschafft([30,40,20,30],false,o));assert.ok(!H.schnellGeschafft([],false,o));
  near(25,25);assert.ok(!H.schnellGeschafft([25,25],false,o));assert.ok(H.schnellGeschafft([25,24.9],false,o));
  assert.match(H.SPERRSATZ,/Lichtzeichner/);assert.match(H.SPERRSATZ,/nach Gehör/);
  assert.equal(H.FREISCHALT_SATZ,'Du hast ein feines Auge und ein feines Ohr. Willst du es einmal ganz ohne Lichtzeichner versuchen, nur mit der Stimmgabel?');
  for(const t of [H.SPERRSATZ,H.FREISCHALT_SATZ,H.TEXTE.angebot,H.TEXTE.angebotJa,H.TEXTE.angebotNein,H.TEXTE.probe.noch,H.TEXTE.probe.nochGehoer])assert.ok(!/leicht|schwer|einfach|schlecht|Fehler|falsch|Zeit|langsam/i.test(t),t);
});
test('Lichtfigur: Ruhelage bei gleichem Ton, Drehrichtung aus dem Frequenzabstand, Driftbegrenzung, Zerfließen',()=>{
  const f0=261.6256;
  assert.equal(H.drift(f0,f0),0);near(H.drift(f0+2,f0),2);near(H.drift(f0-3,f0),-3);
  assert.equal(H.drehrichtung(2),'rechts');assert.equal(H.drehrichtung(-2),'links');assert.equal(H.drehrichtung(0),null);     // zu hoch: rechts herum, zu tief: links herum
  // gleicher Ton: keine Drift, die Figur steht in ihrer festen Ruhelage (eine schräge Ellipse)
  let a=H.driftAnzeige(0,2.5);assert.equal(a.rate,0);assert.equal(a.zerfliesst,0);
  near(H.figurPhi(0),H.PHI_RUHE);assert.ok(H.PHI_RUHE>0&&H.PHI_RUHE<Math.PI/2);
  // Phasendrift: je Sekunde 2π mal Abstand, Vorzeichen = Richtung; die Figur ändert ihre Form mit φ = Ruhelage − θ
  a=H.driftAnzeige(1,2.5);near(a.rate,1);a=H.driftAnzeige(-1,2.5);near(a.rate,-1);
  for(const d of [.1,.5,1,2,2.5])near(H.driftAnzeige(d,2.5).rate,d);
  // Begrenzung: bei großem Abstand bleibt die sichtbare Drift bei 2,5 je Sekunde, die Figur zerfließt stufenlos
  near(H.driftAnzeige(10,2.5).rate,2.5);near(H.driftAnzeige(-10,2.5).rate,-2.5);
  assert.equal(H.driftAnzeige(2.5,2.5).zerfliesst,0);assert.ok(H.driftAnzeige(4,2.5).zerfliesst>0&&H.driftAnzeige(4,2.5).zerfliesst<1);assert.equal(H.driftAnzeige(6,2.5).zerfliesst,1);
  let alt=-1;for(let d=0;d<10;d+=.1){const z=H.driftAnzeige(d,2.5).zerfliesst;assert.ok(z>=alt);alt=z}
  assert.equal(H.figurZustand(.05,.1,2.5),'steht');assert.equal(H.figurZustand(1,.1,2.5),'nah');assert.equal(H.figurZustand(5,.1,2.5),'weit');assert.equal(H.figurZustand(-.05,.1,2.5),'steht');
  // die Figur ist x = sin t, y = sin(t + φ): bei φ = 0 eine Linie, bei φ = π/2 ein Kreis, immer geschlossen
  const p0=H.lissajousPunkte(0,64);for(const [x,y] of p0)near(x,y,1e-12);
  const p1=H.lissajousPunkte(Math.PI/2,64);for(const [x,y] of p1)near(x*x+y*y,1,1e-12);
  near(H.lissajousPunkte(1.1,64)[0][0],H.lissajousPunkte(1.1,64)[64][0],1e-9);
  // Physik: aus den Tönen selbst, x = sin(2π f_S t), y = sin(2π f_G t): die Phase wandert mit dem Abstand, ein ganzer Umlauf dauert 1/Abstand Sekunden
  const fS=f0+.5,fG=f0, phase=t=>2*Math.PI*(fG-fS)*t;near(Math.abs(phase(2)),2*Math.PI);                  // 0,5 Hz: eine Umdrehung in 2 s
  // Zielbereich der Probe und Zustand hängen an derselben Drift
  assert.equal(H.figurZustand(H.drift(f0*Math.pow(2,H.tolCent(f0,.1)*.9/1200),f0),.1,2.5),'steht');
});
test('Angebot der Messlatte: nach 40 s, mehr als 6 Richtungswechseln oder 2 falschen Bestätigungen, einmal je Saite, nie bei gestimmter Saite oder stehender Messlatte',()=>{
  const o={wartS:40,wechsel:6,falsch:2}, t=s=>s*1000;
  let st=H.angebotNeu();assert.ok(!H.angebotFaellig(st,t(100),o,false,false));                      // ohne Bedienung kein Angebot
  H.angebotAktion(st,1,t(0));assert.ok(!H.angebotFaellig(st,t(39.9),o,false,false));assert.ok(H.angebotFaellig(st,t(40),o,false,false));
  assert.ok(!H.angebotFaellig(st,t(41),o,true,false));assert.ok(!H.angebotFaellig(st,t(41),o,false,true));    // gestimmt oder Messlatte steht: nicht anbieten
  // Richtungswechsel: sechs Wechsel reichen nicht, der siebte löst aus (mehr als sechs)
  st=H.angebotNeu();let r=1;H.angebotAktion(st,r,t(0));for(let k=0;k<6;k++){r=-r;H.angebotAktion(st,r,t(1+k))}
  assert.equal(st.wechsel,6);assert.ok(!H.angebotFaellig(st,t(8),o,false,false));r=-r;H.angebotAktion(st,r,t(8));assert.equal(st.wechsel,7);assert.ok(H.angebotFaellig(st,t(9),o,false,false));
  // gleiche Richtung wiederholt zählt nicht
  st=H.angebotNeu();for(let k=0;k<20;k++)H.angebotAktion(st,1,t(k));assert.equal(st.wechsel,0);assert.ok(!H.angebotFaellig(st,t(21),o,false,false));
  // falsche Bestätigungen: nach der zweiten
  st=H.angebotNeu();H.angebotAktion(st,1,t(0));H.angebotFalsch(st,t(1));assert.ok(!H.angebotFaellig(st,t(5),o,false,false));H.angebotFalsch(st,t(2));assert.ok(H.angebotFaellig(st,t(6),o,false,false));
  st=H.angebotNeu();H.angebotFalsch(st,t(0));H.angebotFalsch(st,t(1));assert.ok(H.angebotFaellig(st,t(2),o,false,false),'auch ohne vorheriges Drehen');
  // höchstens einmal je Saite; nach „Ich probiere noch“ frühestens nach weiteren 40 s und nur, wenn es wieder einen Grund gibt
  H.angebotGemacht(st);assert.ok(!H.angebotFaellig(st,t(7),o,false,false));
  H.angebotAbgelehnt(st,t(10),o);assert.ok(!H.angebotFaellig(st,t(11),o,false,false));assert.ok(!H.angebotFaellig(st,t(49),o,false,false));
  assert.ok(H.angebotFaellig(st,t(50),o,false,false));                                        // 40 s nach der Ablehnung: die 40 s der Saite zählen neu
  H.angebotGemacht(st);assert.ok(!H.angebotFaellig(st,t(51),o,false,false));
  // angenommen: nie wieder
  st=H.angebotNeu();H.angebotAktion(st,1,t(0));st.angenommen=true;assert.ok(!H.angebotFaellig(st,t(100),o,false,false));
  // einstellbar
  st=H.angebotNeu();H.angebotAktion(st,1,t(0));assert.ok(H.angebotFaellig(st,t(10),{wartS:10,wechsel:6,falsch:2},false,false));assert.ok(!H.angebotFaellig(st,t(10),{wartS:11,wechsel:6,falsch:2},false,false));
});
test('Papier-Reiter: zittert nahe am Ton, hüpft in 0,5 s Zittern und 0,55 s Fall nach unten und bleibt dort',()=>{
  near(H.reiterZittern(0,.5),1);near(H.reiterZittern(.5,.5),1);assert.ok(H.reiterZittern(1.5,.5)<1&&H.reiterZittern(1.5,.5)>0);near(H.reiterZittern(2.6,.5),0);near(H.reiterZittern(-50,.5),0);
  let h=H.reiterHupf(0,100);assert.deepEqual([h.dx,h.dy,h.rot,h.fertig],[0,0,0,false]);
  h=H.reiterHupf(.2,100);assert.ok(h.dy<=0&&!h.fertig);                                       // erst Zittern (kleine Sprünge nach oben)
  h=H.reiterHupf(H.REITER_T_ZITTER+H.REITER_T_FALL/2,100);assert.ok(h.dy>0&&h.dy<100&&!h.fertig);
  h=H.reiterHupf(H.REITER_T_ZITTER+H.REITER_T_FALL,100);assert.equal(h.dy,100);assert.ok(h.fertig);assert.ok(h.dx>0);
  h=H.reiterHupf(5,100);assert.equal(h.dy,100);assert.ok(h.fertig);
  let alt=-1e9;for(let t=H.REITER_T_ZITTER;t<=H.REITER_T_ZITTER+H.REITER_T_FALL;t+=.01){const d=H.reiterHupf(t,100).dy;assert.ok(d>=alt-1e-9);alt=d}
});
test('Dialog des Instrumentenbauers: kurz, ungesprochen, das Kind siezt, er duzt, nichts ist Pflicht, alle Wege führen heraus',()=>{
  const D=H.DIALOG;assert.ok(D.start);
  for(const [k,n] of Object.entries(D)){
    const sätze=n.text.split(/(?<=[.!?])\s+/);assert.ok(sätze.length<=3&&n.text.length<=230,k+': höchstens zwei, drei kurze Sätze');
    assert.ok(n.optionen.length>=2&&n.optionen.length<=4);
    assert.ok(n.optionen.some(o=>o.ende),k+': das Kind kann gleich loslegen');
    for(const o of n.optionen){assert.ok(o.ende||D[o.weiter],k+' → '+o.weiter);assert.ok(o.text.length<60);assert.ok(!/\bdu\b|\bdir\b|\bdich\b/.test(o.text),'das Kind siezt: '+o.text)}
    assert.ok(!/\bSie\b|\bIhnen\b|\bIhr\b/.test(n.text),'er duzt: '+n.text);
    assert.ok(!/leicht|schwer|einfach|Zeit|Fehler/i.test(n.text));
  }
  // die vier Fragen aus dem Auftrag sind erreichbar
  const alle=Object.values(D).flatMap(n=>n.optionen.map(o=>o.text)).join('|');
  assert.match(alle,/Warum klingt eine Saite höher, wenn man sie spannt\?/);assert.match(alle,/Was ist das für ein Lichtzeichner\?/);assert.match(alle,/Papierreiter/);assert.match(alle,/Und wie stimmen Sie, wenn das Licht aus ist\?/);assert.match(alle,/Zeigen Sie es mir!/);
  assert.match(D.licht.text,/Lissajous/);assert.match(D.licht.text,/Paris/);assert.match(D.gehoer.text,/Wummern/);
  // vom Anfang aus erreicht man jeden Knoten
  const gesehen=new Set(['start']);let neu=true;while(neu){neu=false;for(const k of [...gesehen])for(const o of D[k].optionen)if(o.weiter&&!gesehen.has(o.weiter)){gesehen.add(o.weiter);neu=true}}
  assert.deepEqual([...gesehen].sort(),Object.keys(D).sort());
  assert.match(H.TEXTE.einfuehrung[0],/Lichtzeichner aus Paris/);assert.match(H.TEXTE.einfuehrung[1],/stillsteht/);
});
test('Notizbuch: drei Einträge mit je ein bis zwei Sätzen',()=>{
  assert.deepEqual(Object.keys(H.NOTIZBUCH).sort(),['lichtzeichner','reiter','spannung']);
  for(const e of Object.values(H.NOTIZBUCH)){assert.ok(e.titel.length>3);assert.ok(e.text.split(/(?<=[.!?])\s+/).length<=2)}
  assert.equal(H.NOTIZBUCH.spannung.titel,'Spannung und Tonhöhe');assert.equal(H.NOTIZBUCH.lichtzeichner.titel,'Der Lichtzeichner');assert.equal(H.NOTIZBUCH.reiter.titel,'Der Papierreiter');
});
test('Ansagen für Bildschirmleser nennen den Stand der Saite, nie eine Richtung',()=>{
  assert.equal(H.ansage(2,4,false),'Saite 2 von 4, noch nicht gestimmt');assert.equal(H.ansage(2,4,true),'Saite 2 von 4, gestimmt');
});
test('Texte: kurz, für Neunjährige, Warnung, Schluss, Probe und Gehör vorhanden',()=>{
  assert.equal(H.TEXTE.einfuehrung.length,2);for(const t of H.TEXTE.einfuehrung)assert.ok(t.length<200);
  assert.match(H.TEXTE.einfuehrung.join(' '),/Lichtzeichner/);assert.match(H.TEXTE.einfuehrung.join(' '),/Wirbel/);assert.match(H.TEXTE.einfuehrung.join(' '),/stillsteht/);
  assert.match(H.TEXTE.gehoer,/Wummern/);assert.equal(H.TEXTE.bestaetigen,'Die Saite stimmt!');assert.equal(H.TEXTE.probe.noch,'Der Reiter bleibt sitzen. Die Figur wandert noch ein wenig: Schau genau hin.');assert.equal(H.TEXTE.probe.nochGehoer,'Hör noch einmal auf das Wummern.');
  assert.equal(H.TEXTE.warnung,'Vorsicht, nicht zu straff!');assert.ok(H.TEXTE.schluss.length>10);
  assert.equal(H.TEXTE.angebot,'Soll ich dir meine Messlatte danebenstellen?');assert.equal(H.TEXTE.angebotJa,'Ja, gern');assert.equal(H.TEXTE.angebotNein,'Ich probiere noch');
  assert.match(H.WISSEN_LISSAJOUS,/Lissajous/);assert.match(H.WISSEN_RESONANZ,/Resonanz/);
});
test('Seite: Kopfzeilen, touch-action, kein Markieren, kein innerHTML, keine fremden Anfragen',()=>{
  const html=fs.readFileSync(path.join(ordner,'index.html'),'utf8');
  assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(html,/<meta name="viewport"[^>]*width=device-width/);
  assert.match(html,/html\{touch-action:manipulation\}/);assert.match(html,/body\{[^}]*touch-action:manipulation/);
  assert.match(html,/user-select:none/);assert.match(html,/-webkit-touch-callout:none/);
  assert.match(html,/prefers-reduced-motion/);
  assert.ok(!/https?:\/\//.test(html.replace(/xmlns="[^"]*"/g,'')),'keine fremden Adressen');
  for(const d of ['seite.js','ton.js','rein.js','../raetsel/harfe.js']){
    const q=fs.readFileSync(path.join(teile,d),'utf8');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/.test(q),d+' ohne HTML-Einschleusung');
    assert.ok(!/fetch\(\s*['"`]https?:/.test(q),d+' ohne fremde Anfragen');
  }
});
test('Seite: Bedienelemente groß und beschriftet, Tastatur und Bildschirmleser',()=>{
  const html=fs.readFileSync(path.join(ordner,'index.html'),'utf8'),js=fs.readFileSync(path.join(teile,'seite.js'),'utf8');
  assert.match(html,/id="stufen"/);assert.match(html,/id="skala"/);assert.match(html,/id="zahlen"/);assert.match(html,/id="bildrahmen"/);
  assert.match(html,/id="straffer"[^>]*aria-label=/);assert.match(html,/id="lockerer"[^>]*aria-label=/);
  assert.match(html,/\.halt\{min-width:0;min-height:44px/);                                  // große Knöpfe im dunklen Bereich rechts im Bild (mindestens 44 Pixel)
  assert.match(html,/font-size:max\(16px/);                                                     // Beschriftungen mindestens 16 Pixel
  assert.match(html,/role="radiogroup"/);assert.match(html,/aria-live="polite"/);
  for(const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',"' '",'Enter'])assert.ok(js.includes(k),k);
  assert.ok(js.includes("role:'radio'")&&js.includes('tabindex:0'));
});
test('Bild: die Harfe ist das Bild img/szenen/harfe-nah.jpg, vier Saiten zwischen den gemessenen Punkten, Stimmschlüssel und Stimmgabel als Bilder',()=>{
  const js=fs.readFileSync(path.join(teile,'seite.js'),'utf8'),html=fs.readFileSync(path.join(ordner,'index.html'),'utf8');
  for(const f of ['img/szenen/harfe-nah.jpg','img/gegenstaende/stimmschluessel.webp','img/gegenstaende/stimmgabel.webp'])assert.ok(fs.existsSync(path.join(__dirname,'..',f)),f);
  const m=/const PUNKTE=\[(.*?)\];/.exec(js)[1], pts=[...m.matchAll(/\{x1:(\d+),y1:(\d+),x2:(\d+),y2:(\d+),kx:(\d+),ky:(\d+)\}/g)].map(a=>a.slice(1).map(Number));
  assert.deepEqual(pts,[[372,392,375,638,372,347],[572,355,575,638,572,312],[786,355,785,638,786,312],[990,380,993,638,990,335]]);   // Maße aus dem Auftrag, in Bildpunkten
  for(const [x1,y1,x2,y2,kx,ky] of pts){assert.ok(x1>=330&&x2<=1040&&y1>=300&&y2<=640&&ky<y1)}
  assert.equal(pts.length,H.saiten(4).length);
  assert.match(js,/harfe-nah\.jpg/);assert.match(js,/stimmschluessel\.webp/);assert.match(js,/stimmgabel\.webp/);
  assert.match(html,/viewBox="0 0 1280 714"/);                                     // Seitenverhältnis des Bildes bleibt
  assert.match(js,/Drehpunkt 39,2 \/ 136,7/);
});
test('Stimmschlüssel: Ruhelage schräg nach oben rechts, straffer dreht im Uhrzeigersinn, weich begrenzt',()=>{
  near(H.schluesselWinkel(1),-35);
  assert.ok(H.schluesselWinkel(1.3)>H.schluesselWinkel(1)&&H.schluesselWinkel(.7)<H.schluesselWinkel(1));
  let alt=-1e9;for(let s=H.S_MIN;s<=H.S_MAX;s+=.01){const a=H.schluesselWinkel(s);assert.ok(a>=alt-1e-9);alt=a}
  assert.ok(H.schluesselWinkel(H.S_MIN)>-126&&H.schluesselWinkel(H.S_MAX)<56);
  assert.ok(H.schluesselWinkel(H.spannungVonCent(15))-H.schluesselWinkel(1)>.5);                    // schon im Zielbereich sichtbar
});
test('Seite: Tablet und Rechner: Schublade für die Einstellungen, Bühne nimmt den Platz, Beschriftungen mindestens 16 Pixel',()=>{
  const html=fs.readFileSync(path.join(ordner,'index.html'),'utf8');
  assert.match(html,/#rechts\{position:fixed/);assert.match(html,/id="einsttaste"/);assert.match(html,/aria-expanded="false"/);
  assert.match(html,/#aktion button\{min-height:50px/);assert.match(html,/#stufen \.chip.*min-height|\.chip,\.knopf\{min-height:44px/);
});
