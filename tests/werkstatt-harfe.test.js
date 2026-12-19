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
test('Saiten je Zahl und ihre Töne (c4, g4, c5, dazu g3)',()=>{
  assert.deepEqual(H.saiten(4).map(s=>s.id),['g3','c4','g4','c5']);assert.deepEqual(H.saiten(3).map(s=>s.id),['c4','g4','c5']);assert.deepEqual(H.saiten(2).map(s=>s.id),['c4','g4']);
  assert.equal(H.saiten(9).length,4);assert.equal(H.saiten(0).length,4);
  near(H.saiten(4,435)[1].f0,H.sollFrequenz(60,435));
  const f=H.saiten(4).map(s=>s.f0);for(let i=1;i<f.length;i++)assert.ok(f[i]>f[i-1]);
});
test('Samples: nächster Halbton, Name der Datei, Abspielrate höchstens 3 Prozent',()=>{
  assert.equal(H.sampleName(60),'c4');assert.equal(H.sampleName(61),'cis4');assert.equal(H.sampleName(71),'h4');assert.equal(H.sampleName(55),'g3');assert.equal(H.sampleName(96),'c7');assert.equal(H.sampleName(58),'ais3');
  assert.equal(H.sampleMidi(261.6256),60);assert.equal(H.sampleMidi(100),55);assert.equal(H.sampleMidi(5000),96);
  for(let f=200;f<1500;f+=3.7){const m=H.sampleMidi(f),r=f/H.sollFrequenz(m);assert.ok(r>.971&&r<1.03,f+' '+r)}
  for(let m=55;m<=96;m++)assert.ok(fs.existsSync(path.join(__dirname,'../audio/spiel/harfe/'+H.sampleName(m)+'.mp3')),H.sampleName(m));   // alle Dateien liegen im Spiel
});
test('Einstellungen: Adresse lesen und schreiben, Grenzen, Standardwerte entfallen',()=>{
  assert.deepEqual(H.werteLesen(''),H.VOR);
  const w=H.werteLesen('?n=3&tol=10&tempo=.3&klang=sample&hilfe=1&weg2=1&start=42&kammer=435&fein=.01');
  assert.deepEqual(w,{n:3,tol:10,tempo:.3,fein:.01,klang:'sample',hilfe:1,weg2:1,start:42,kammer:435});
  assert.deepEqual(H.werteLesen('?'+H.werteSchreiben(w)),w);assert.equal(H.werteSchreiben(H.VOR),'');
  const g=H.werteLesen('?n=99&tol=0&tempo=9&fein=-1&start=0&klang=x&kammer=7&hilfe=2&weg2=a');
  assert.equal(g.n,4);assert.equal(g.tol,2);assert.equal(g.tempo,.5);assert.equal(g.fein,.001);assert.equal(g.start,1);assert.equal(g.klang,'synth');assert.equal(g.kammer,440);assert.equal(g.hilfe,0);assert.equal(g.weg2,0);
  assert.equal(H.werteLesen('?n=abc').n,4);
  const t=H.werteText(w);assert.match(t,/Saiten: 3/);assert.match(t,/±10 Cent/);assert.match(t,/435 Hz/);assert.match(t,/Startzahl: 42/);assert.match(t,/Harfentöne/);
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
  assert.match(html,/id="straffer"[^>]*aria-label=/);assert.match(html,/id="lockerer"[^>]*aria-label=/);
  assert.match(html,/min-width:78px;min-height:84px/);                                   // große Knöpfe am Rand
  assert.match(html,/role="radiogroup"/);assert.match(html,/aria-live="polite"/);
  for(const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',"' '",'Enter'])assert.ok(js.includes(k),k);
  assert.ok(js.includes("role:'radio'")&&js.includes('tabindex:0'));
});
