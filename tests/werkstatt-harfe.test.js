const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../werkstatt/harfe/rein.js');
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ungleich '+b);
const ordner=path.join(__dirname,'../werkstatt/harfe');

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
test('Schein: ruhig, wenn der Ton stimmt; pulsiert im Takt der Schwebung bis 3 je Sekunde; darüber unruhig ohne Takt',()=>{
  const f0=261.6256;
  assert.equal(H.scheinArt(f0,f0,6),'ruhig');assert.equal(H.scheinArt(f0*Math.pow(2,5/1200),f0,6),'ruhig');
  assert.equal(H.scheinArt(f0+1,f0,6),'puls');assert.equal(H.scheinArt(f0+2.9,f0,6),'puls');assert.equal(H.scheinArt(f0-2,f0,6),'puls');
  assert.equal(H.scheinArt(f0+3.5,f0,6),'unruhig');assert.equal(H.scheinArt(f0+30,f0,6),'unruhig');
  assert.ok(H.PULS_MAX<=3);                                                              // höchstens drei Lichtwechsel je Sekunde
  for(let p=0;p<20;p+=.1){const v=H.scheinWert(p);assert.ok(v>=0&&v<=1)}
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
test('Einstellungen: Adresse lesen und schreiben, Grenzen, Standardwerte der Stufe entfallen',()=>{
  assert.deepEqual(H.werteLesen(''),H.VOR);assert.equal(H.VOR.stufe,1);                     // Voreinstellung ist Stufe 1
  const w=H.werteLesen('?stufe=2&n=3&tol=10&tempo=.3&klang=sample&hilfe=1&weg2=1&start=42&kammer=435&fein=.01&skala=1&auto=2&max=250&zahlen=1&sperre2=1&frei=1');
  assert.deepEqual(w,{...H.GRUND(2),n:3,tol:10,tempo:.3,fein:.01,klang:'sample',hilfe:1,weg2:1,start:42,kammer:435,skala:1,auto:2,max:250,zahlen:1,sperre2:1,frei:1});
  assert.deepEqual(H.werteLesen('?'+H.werteSchreiben(w)),w);assert.equal(H.werteSchreiben(H.VOR),'');
  for(const st of [1,2,3])assert.equal(H.werteSchreiben(H.GRUND(st)),st===1?'':'stufe='+st);   // die Voreinstellung jeder Stufe steht nicht in der Adresse
  const g=H.werteLesen('?n=99&tol=0&tempo=9&fein=-1&start=0&klang=x&kammer=7&hilfe=2&weg2=a&max=9&auto=7&stufe=9');
  assert.equal(g.stufe,1);assert.equal(g.n,4);assert.equal(g.tol,2);assert.equal(g.tempo,.5);assert.equal(g.fein,.001);assert.equal(g.start,1);assert.equal(g.klang,'synth');assert.equal(g.kammer,440);
  assert.equal(g.hilfe,0);assert.equal(g.weg2,0);assert.equal(g.max,100);assert.equal(g.auto,2);
  assert.equal(H.werteLesen('?n=abc').n,4);
  const t=H.werteText(w);assert.match(t,/Stufe 2/);assert.match(t,/Saiten: 3/);assert.match(t,/±10 Cent/);assert.match(t,/435 Hz/);assert.match(t,/Startzahl: 42/);assert.match(t,/Harfentöne/);assert.match(t,/Skala an/);assert.match(t,/Saite und Stimmgabel/);
});
test('Stufen: Stufe 1 ist die Anfängerstufe mit allen Hilfen, Stufe 2 die erste Probe, Stufe 3 ohne Schein',()=>{
  const a=H.GRUND(1),b=H.GRUND(2),c=H.GRUND(3);
  assert.deepEqual([a.n,a.tol,a.max],[4,15,200]);assert.deepEqual([a.skala,a.bauer,a.wellen,a.nah,a.auto,a.zahlen,a.schein],[1,1,1,1,1,1,1]);
  assert.deepEqual([b.n,b.tol,b.max],[4,6,400]);assert.deepEqual([b.skala,b.bauer,b.wellen,b.nah,b.auto,b.zahlen,b.hilfe],[0,0,0,0,0,0,0]);assert.equal(b.schein,1);
  assert.deepEqual([c.n,c.tol],[4,6]);assert.equal(c.schein,0);assert.equal(c.skala+c.bauer+c.wellen+c.nah+c.auto+c.zahlen,0);
  assert.equal(H.STUFEN[1].name,'mit Hilfe');assert.equal(H.STUFEN[2].name,'mit Lichtschein');assert.equal(H.STUFEN[3].name,'nach Gehör');
  for(const st of [1,2,3])assert.ok(!/leicht|schwer|einfach/i.test(H.STUFEN[st].name));
  assert.deepEqual(H.werteLesen('?stufe=3'),H.GRUND(3));
  assert.equal(H.werteLesen('?stufe=2&skala=1').skala,1);assert.equal(H.werteLesen('?skala=0').skala,0);assert.equal(H.werteLesen('?skala=0').bauer,1);   // einzelne Hilfen schalten
});
test('Zeiger und Zielbereich der Skala: Mitte beim Soll, straffer oben, Zielbereich groß genug, gestaucht und stetig',()=>{
  near(H.skalaPos(0),0);near(H.skalaPos(-123),-H.skalaPos(123),1e-12);assert.equal(H.skalaPos(1000),1);assert.equal(H.skalaPos(-1000),-1);
  let alt=-2;for(let c=-320;c<=320;c+=2){const p=H.skalaPos(c);assert.ok(p>=alt);alt=p}
  const z=H.skalaPos(15);assert.ok(z>.12&&z<.25,'Zielbereich ±15 Cent ist 12 bis 25 Prozent der halben Skala: '+z);   // ohne Stauchung wären es 5 Prozent
  assert.ok(H.skalaPos(100)>z*2.5);
  assert.ok(H.imZiel(14.9,15)&&H.imZiel(-15,15)&&!H.imZiel(15.1,15)&&!H.imZiel(-40,15));
  assert.ok(H.skalaPos(H.cent(.8))<0&&H.skalaPos(H.cent(1.2))>0);                         // lockere Saite: Zeiger unten
  assert.ok(Math.abs(H.skalaPos(H.cent(1)))<1e-12);
});
test('Richtungsworte des Instrumentenbauers je Abstand',()=>{
  const r=H.richtungsWort;
  assert.deepEqual([r(0,15).art,r(15,15).art,r(-15,15).art],['genau','genau','genau']);assert.equal(r(0,15).text,'Genau so!');assert.equal(r(0,15).richtung,null);
  assert.equal(r(16,15).art,'fast');assert.equal(r(-45,15).art,'fast');assert.equal(r(-45,15).richtung,'straffer');assert.equal(r(45,15).richtung,'lockerer');assert.equal(r(-45,15).text,'Fast! Nur noch ein kleines Stück.');
  assert.equal(r(-46,15).art,'straffer');assert.equal(r(-46,15).text,'Noch etwas straffer!');assert.equal(r(46,15).art,'lockerer');assert.equal(r(46,15).text,'Ein wenig lockerer!');
  assert.equal(r(-200,15).richtung,'straffer');assert.equal(r(200,15).richtung,'lockerer');
  for(const k of Object.keys(H.TEXTE.bauer))assert.ok(H.TEXTE.bauer[k].length<40);
  assert.equal(H.richtung(.8,15),r(H.cent(.8),15).richtung);                              // dieselbe Richtung wie die Hilfe am Knopf
});
test('Feiner nahe am Ziel: das Halten wird von selbst langsamer, springt nicht über den Zielbereich',()=>{
  near(H.tempoFaktor(0,15),H.NAH_MIN);near(H.tempoFaktor(15,15),H.NAH_MIN);near(H.tempoFaktor(60,15),1);near(H.tempoFaktor(-300,15),1);
  let alt=0;for(let c=0;c<=80;c+=1){const f=H.tempoFaktor(c,15);assert.ok(f>=alt-1e-12&&f<=1&&f>=H.NAH_MIN);alt=f}
  near(H.tempoFaktor(-30,15),H.tempoFaktor(30,15),1e-12);
  const o={tempo:.15,tol:15,nah:1}, on={...o,nah:0};
  // gleiche Zeit, gleicher Start: mit der Hilfe weniger Weg, wenn man schon nah ist
  const s0=H.spannungVonCent(-40);
  assert.ok(H.haltenSchritt(s0,1,2,.5,o)-s0<H.haltenSchritt(s0,1,2,.5,on)-s0);
  // ohne die Hilfe stimmt das Schrittverfahren mit der geschlossenen Formel überein
  near(H.haltenSchritt(.7,1,0,2,on)-.7,H.weg(2,.15),1e-9);near(H.haltenSchritt(.7,1,0,.3,on)-.7,H.weg(.3,.15),1e-9);
  // Durchfahren des Zielbereichs (30 Cent) bei vollem Tempo dauert mit der Hilfe mindestens 0,6 s (ein Mensch kann loslassen), ohne rund 0,25 s
  function dauer(opt){let s=H.spannungVonCent(-15),t=0;const dt=1/120;while(H.cent(s)<15&&t<10){s=H.haltenSchritt(s,1,5,dt,opt);t+=dt}return t}
  assert.ok(dauer(o)>=.6,'mit Hilfe '+dauer(o));assert.ok(dauer(on)<.35,'ohne '+dauer(on));
  // spannungNach nutzt dasselbe: Tipp ist unverändert, Halten mit Hilfe langsamer
  near(H.spannungNach(1,1,.1,{...o,fein:.004},true),1.004);
  assert.ok(H.spannungNach(H.spannungVonCent(-30),1,1.5,o,true)<H.spannungNach(H.spannungVonCent(-30),1,1.5,on,true));
});
test('Anfangsverstimmung der Stufe 1: höchstens rund ein Ganzton, erste Saite zu locker, beide Richtungen',()=>{
  for(const n of [2,3,4])for(let seed=1;seed<=300;seed++){
    const c=H.startSpannungen(seed,n,200,true).map(H.cent);
    assert.ok(c[0]<0,'Saite 1 zu locker');assert.ok(c.some(x=>x>0));
    for(const x of c)assert.ok(Math.abs(x)<=200+1e-6&&Math.abs(x)>=60,'Abstand '+x);
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)assert.ok(Math.abs(c[i]-c[j])>=15,'verschieden weit');
  }
  assert.deepEqual(H.startSpannungen(5,3,200,true),H.startSpannungen(5,3,200,true));
  for(let seed=1;seed<=100;seed++){const c=H.startSpannungen(seed,3,200).map(H.cent);assert.ok(c.every(x=>Math.abs(x)>=60&&Math.abs(x)<=200))}   // auch ohne erste Saite locker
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
  assert.equal(H.GRUND(1).zahlen,1);assert.equal(H.GRUND(2).zahlen,0);assert.equal(H.GRUND(3).zahlen,0);                // nur in Stufe 1 an
});
test('Freischaltung: Stufe 3 erst nach ganz gestimmter Stufe 2, Stufe 2 frei (oder nach Stufe 1), Zurücksetzen, frei=1',()=>{
  const w=H.VOR, leer=H.STAND_LEER;
  assert.ok(H.stufeFrei(1,leer,w));assert.ok(H.stufeFrei(2,leer,w));assert.ok(!H.stufeFrei(3,leer,w));
  let st=H.standFertig(leer,1);assert.ok(!H.stufeFrei(3,st,w));                           // Stufe 1 allein schaltet Stufe 3 nicht frei
  st=H.standFertig(st,2);assert.ok(H.stufeFrei(3,st,w));assert.deepEqual(st.fertig,{1:true,2:true});
  assert.ok(!H.stufeFrei(3,H.standFertig(leer,3),w)&&!H.stufeFrei(3,{fertig:{2:false}},w));
  // Schalter: Stufe 2 erst nach Stufe 1
  const w2={...w,sperre2:1};assert.ok(!H.stufeFrei(2,leer,w2));assert.ok(H.stufeFrei(2,H.standFertig(leer,1),w2));assert.ok(!H.stufeFrei(3,H.standFertig(leer,1),w2));
  // Adressparameter frei=1
  const wf={...w,frei:1};assert.ok(H.stufeFrei(2,leer,{...wf,sperre2:1})&&H.stufeFrei(3,leer,wf));
  // Speicher lesen: kaputt, leer, fremde Werte; Zurücksetzen = leerer Stand
  assert.deepEqual(H.standLesen('{kaputt'),{fertig:{},zuletzt:null});assert.deepEqual(H.standLesen(null),{fertig:{},zuletzt:null});assert.deepEqual(H.standLesen('5'),{fertig:{},zuletzt:null});
  assert.deepEqual(H.standLesen('{"fertig":{"1":true,"2":false,"7":true},"zuletzt":3}'),{fertig:{1:true},zuletzt:3});
  assert.equal(H.standLesen('{"zuletzt":9}').zuletzt,null);
  const roundtrip=H.standLesen(JSON.stringify(H.standWahl(H.standFertig(leer,2),3)));assert.deepEqual(roundtrip,{fertig:{2:true},zuletzt:3});
  assert.ok(!H.stufeFrei(3,H.standLesen(null),w));
  // Texte
  assert.match(H.SPERRSATZ[3],/Lichtschein.*nach Gehör/);assert.match(H.SPERRSATZ[2],/Hilfe/);assert.equal(H.FREISCHALT_SATZ,'Du hast ein feines Ohr. Willst du es einmal ganz ohne Hilfe versuchen?');
  for(const t of [H.SPERRSATZ[2],H.SPERRSATZ[3],H.FREISCHALT_SATZ])assert.ok(!/leicht|schwer|einfach|schlecht/i.test(t));
});
test('Ansagen für Bildschirmleser verraten die Richtung nur mit der Hilfe',()=>{
  assert.equal(H.ansage(2,4,false,{hilfe:0},.7),'Saite 2 von 4, noch nicht gestimmt');
  assert.equal(H.ansage(2,4,true,{hilfe:0},1),'Saite 2 von 4, gestimmt');
  assert.ok(!/locker|straff|hoch|tief/.test(H.ansage(3,4,false,{hilfe:0},1.4)));
  assert.match(H.ansage(2,4,false,{hilfe:1},.7),/zu locker/);assert.match(H.ansage(2,4,false,{hilfe:1},1.3),/zu straff/);
});
test('Texte: kurz, für Neunjährige, Warnung und Schluss vorhanden',()=>{
  assert.ok(H.TEXTE.einfuehrung.length>=2&&H.TEXTE.einfuehrung.length<=3);
  for(const t of H.TEXTE.einfuehrung)assert.ok(t.length<200);
  assert.match(H.TEXTE.einfuehrung.join(' '),/straffer/);assert.match(H.TEXTE.einfuehrung.join(' '),/Wummern/);assert.match(H.TEXTE.einfuehrung.join(' '),/Stimmgabel/);
  assert.equal(H.TEXTE.warnung,'Vorsicht, nicht zu straff!');assert.ok(H.TEXTE.schluss.length>10);
});
test('Seite: Kopfzeilen, touch-action, kein Markieren, kein innerHTML, keine fremden Anfragen',()=>{
  const html=fs.readFileSync(path.join(ordner,'index.html'),'utf8');
  assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(html,/<meta name="viewport"[^>]*width=device-width/);
  assert.match(html,/html\{touch-action:manipulation\}/);assert.match(html,/body\{[^}]*touch-action:manipulation/);
  assert.match(html,/user-select:none/);assert.match(html,/-webkit-touch-callout:none/);
  assert.match(html,/prefers-reduced-motion/);
  assert.ok(!/https?:\/\//.test(html.replace(/xmlns="[^"]*"/g,'')),'keine fremden Adressen');
  for(const d of ['harfe.js','ton.js','rein.js']){
    const q=fs.readFileSync(path.join(ordner,d),'utf8');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/.test(q),d+' ohne HTML-Einschleusung');
    assert.ok(!/fetch\(\s*['"`]https?:/.test(q),d+' ohne fremde Anfragen');
  }
});
test('Seite: Bedienelemente groß und beschriftet, Tastatur und Bildschirmleser',()=>{
  const html=fs.readFileSync(path.join(ordner,'index.html'),'utf8'),js=fs.readFileSync(path.join(ordner,'harfe.js'),'utf8');
  assert.match(html,/id="stufen"/);assert.match(html,/id="skala"/);assert.match(html,/id="zahlen"/);assert.match(html,/id="bildrahmen"/);
  assert.match(html,/id="straffer"[^>]*aria-label=/);assert.match(html,/id="lockerer"[^>]*aria-label=/);
  assert.match(html,/\.halt\{min-width:0;min-height:44px/);                                  // große Knöpfe im dunklen Bereich rechts im Bild (mindestens 44 Pixel)
  assert.match(html,/font-size:max\(16px/);                                                     // Beschriftungen mindestens 16 Pixel
  assert.match(html,/role="radiogroup"/);assert.match(html,/aria-live="polite"/);
  for(const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',"' '",'Enter'])assert.ok(js.includes(k),k);
  assert.ok(js.includes("role:'radio'")&&js.includes('tabindex:0'));
});
test('Bild: die Harfe ist das Bild img/szenen/harfe-nah.jpg, vier Saiten zwischen den gemessenen Punkten, Stimmschlüssel und Stimmgabel als Bilder',()=>{
  const js=fs.readFileSync(path.join(ordner,'harfe.js'),'utf8'),html=fs.readFileSync(path.join(ordner,'index.html'),'utf8');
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
