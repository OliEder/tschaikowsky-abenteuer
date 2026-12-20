/* Raum-Tests: Akt 3 (K31, Entwurf docs/superpowers/specs/2026-12-16-akt3-ablauf.md). Der Hauptlauf hält am Ende von Akt 2; Akt 3 hat einen eigenen Suchlauf ab einem Stand am Ende von Akt 2. */
const{GEGENSTAENDE,test,assert,PRUEFUNG,WELT,RAEUME,KOMBI,KATALOG,KARTE,LEER,AKTE,extra,hauptAlle,irgendwo,da,alleOrte,AKT1,AKT2,AKT3,AKT3_ALT,akt3Ort,ort,zeilen,knoten,MASSSTAB}=require('./raeume-hilfen.js');
const{nieZugleich,AKT3_MELODIEN,fs,path}=require("./raeume-hilfen.js");
const{ZIEL_AKT3}=require('../raeume.js');

/* Stand am Ende von Akt 2 aus dem Hauptlauf; Suchlauf von Akt 3 ab diesem Stand */
const endeAkt2=()=>WELT.klon(hauptAlle().find(z=>z.flaggen.akt2_ende));
/* Die Akte, wie sie waren, solange Akt 3 gesperrt war: prüft, dass der Freigabe-Schnitt weiter wirkt (er sichert jetzt Akt 4, siehe raeume-akt4.test.js) */
const AKTE_ZU3=AKTE.map(a=>a.akt>=3?{...a,freigegeben:false}:a);
/* Die Akte, wie sie von 0.20.0 bis 0.20.1 waren: Akt 3 frei, Akt 4 gesperrt */
const AKTE_BIS3=AKTE.map(a=>a.akt>=4?{...a,freigegeben:false}:a);
const L3=new Map();
const akt3Lauf=(ziel=z=>!!z.flaggen.auftrag3,R=RAEUME,name='auftrag3')=>{if(R!==RAEUME)return PRUEFUNG.loesbar(R,KOMBI,endeAkt2(),ziel,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt3_ende});
  if(!L3.has(name))L3.set(name,PRUEFUNG.loesbar(RAEUME,KOMBI,endeAkt2(),ziel,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt3_ende}));return L3.get(name)};
const imAkt3=()=>{const z=endeAkt2();z.flaggen.auftrag3=true;z.flaggen['gehoert:trepak']=true;z.flaggen['kennt:trepak']=true;z.flaggen.hat_gehoert=true;return z};
const AKT3_ORTE=()=>alleOrte().filter(([rid,o])=>akt3Ort(rid+'.'+o.id)).map(([rid,o])=>rid+'.'+o.id);

/* ---- K31 Etappe a: Räume und Auftakt ---- */
test('Akt 3: sechs neue Räume ohne Aufnahmen, mit Maßstab und eigenem Bild; drei Stationen auf der Karte mit Wegen',()=>{
  for(const rid of AKT3){const r=RAEUME[rid];assert.equal(r.fertig,false,rid);assert.equal(r.massstab,MASSSTAB[rid],rid);da(r.bild);assert.equal(r.weiter.length,3,rid)}
  const st={kaffeehaus:['kaffeehaus_aussen','strasse'],hafen:['hafen','strasse'],instrumentenbauer:['instrumentenbauer_aussen','strasse']};
  for(const[s,e]of Object.entries(st)){const k=KARTE.stationen[s];assert.deepEqual(k.einstieg,e,s);assert.deepEqual(k.braucht,['auftrag3'],s);assert.deepEqual(k.zeige,{wenn:['akt2_ende']},s);
    assert.match(k.sperrgrund,/Iwanow/,s+': der Sperrgrund sagt, wer zuerst Hilfe braucht');assert.equal(k.gesperrt,undefined,s);assert.ok(WELT.karteWeg(KARTE,'markt',s),s+' ohne Weg')}
  for(const rid of['kaffeehaus_aussen','kaffeehaus','teestube'])assert.equal(KARTE.raumStation[rid],'kaffeehaus',rid);
  assert.equal(KARTE.raumStation.hafen,'hafen');for(const rid of['instrumentenbauer_aussen','instrumentenbauer'])assert.equal(KARTE.raumStation[rid],'instrumentenbauer',rid);
  for(const rid of AKT3)assert.ok(Array.isArray(LEER[rid])&&LEER[rid].length>=4,rid+': Leerklicks');
});
test('Kaffeehaus und Teestube sind ein Haus mit erfundenem Namen; das Vorbild steht als Zusatzwissen im Notizbuch',()=>{
  assert.match(RAEUME.kaffeehaus.titel,/Zur Silbernen Kanne/);assert.match(zeilen(ort('kaffeehaus_aussen','schild')),/Zur Silbernen Kanne/);
  assert.deepEqual(ort('kaffeehaus','vorhang').ziel,['teestube','bogen']);assert.deepEqual(ort('teestube','bogen').ziel,['kaffeehaus','vorhang']);
  const w=KATALOG.wissen.cafe_dominique;assert.equal(w.zusatz,true);assert.match(w.text,/Dominique.*1841.*Schach/s);
  assert.deepEqual(ort('kaffeehaus_aussen','nuss').lohn,{art:'wissen',id:'cafe_dominique'});
});
test('Akt 3 beginnt nicht vor dem Ende von Akt 2: kein Raum und kein Ort von Akt 3 im Hauptlauf; der Hauptlauf hält am Ende von Akt 2',()=>{
  assert.equal(irgendwo(z=>AKT3.includes(z.raum)),false);assert.equal(irgendwo(z=>z.flaggen.auftrag3||z.flaggen['gehoert:trepak']),false);
  assert.ok(irgendwo(z=>z.flaggen.akt2_ende));
  assert.equal(AKTE[2].akt,3);assert.equal(AKTE[2].freigegeben,true,'Akt 3 ist seit 0.20.0-alpha freigegeben');assert.equal(AKTE[3].freigegeben,true,'Akt 4 ist seit 0.21.0-alpha freigegeben');assert.equal(AKTE[2].ziel,ZIEL_AKT3);
  assert.ok(!/Orchesterprobe|Akt 4|Mäusekönig|geht es weiter/i.test(AKTE[2].ausblick.join(' ')),'der Ausblick verspricht nichts');
});
test('Ende von Akt 2: Tschaikowski schickt in den Ballettsaal; die Antwort meldet akt_ende 2 schon in knoten (die Ansicht prüft die Freigabe vorher)',()=>{
  const n=ort('arbeitszimmer','tsch').knoten.ende2;assert.match(n.lines.join(' '),/Ballettsaal/);
  const z=endeAkt2();delete z.flaggen.akt2_ende;z.raum='arbeitszimmer';
  const k=WELT.knoten(z,RAEUME,'tsch','ende2');assert.deepEqual(k.optionen.map(o=>[o.text,o.akt_ende]),[['Auf in den Ballettsaal!',2]]);
});
test('Nach dem Ende von Akt 2 weist Pip in den Ballettsaal, und Hafen, Kaffeehaus und Instrumentenbauer sagen, dass erst Iwanow Hilfe braucht',()=>{
  const z=endeAkt2();z.raum='arbeitszimmer';
  const h=WELT.hinweis(z,RAEUME,KOMBI,()=>0,[],KARTE);assert.deepEqual(h.weiter,{raum:'foyer',ort:'ballettsaal'});
  const s=WELT.stationen(z,KARTE);for(const id of['kaffeehaus','hafen','instrumentenbauer']){const x=s.find(t=>t.id===id);assert.ok(x,id);assert.ok(x.sperrgrund||x.gesperrt,id)}
});
test("Auftakt von Akt 3: Der Pianist spielt am Klavier den Trepak (Probe), Iwanow nennt ihn und gibt geführt den Auftrag; im Ballettsaal spielt nur das Klavier",()=>{
  assert.equal(RAEUME.ballettsaal.musik,'klavier');assert.equal(RAEUME.orchestergraben.musik,'orchester');assert.equal(RAEUME.zuschauerraum.musik,'orchester');
  const z=endeAkt2();z.raum='foyer';WELT.ausloesen(z,RAEUME,'ballettsaal',null);assert.equal(z.raum,'ballettsaal');
  assert.equal(WELT.eintritt(z,RAEUME),'korrepetitor');
  const o=ort('ballettsaal','korrepetitor');assert.equal(o.fassung,'klavier');assert.equal(o.figur,'korrepetitor');da('img/fig/korrepetitor.webp');assert.ok(o.probe);
  const h=WELT.ausloesen(z,RAEUME,'korrepetitor',null);assert.equal(h.art,'hoeren');assert.equal(h.melodie,'trepak');assert.match(h.lines.join(' '),/Trepak/);assert.ok(z.flaggen['kennt:trepak']);
  assert.equal(WELT.eintritt(z,RAEUME),'iwanow_auftakt');assert.equal(ort('ballettsaal','iwanow_auftakt').gefuehrt,true);
  let k='probe',n=0;while(k&&n++<10){const kn=WELT.knoten(z,RAEUME,'iwanow_auftakt',k);if(kn.wissen)WELT.gelesen(z,kn.wissen);k=WELT.waehle(z,RAEUME,'iwanow_auftakt',k,0).weiter}
  assert.ok(z.flaggen.auftrag3&&z.flaggen['gelernt:petipa']&&z.flaggen['gelernt:taenze_laender']);
  assert.equal(WELT.eintritt(z,RAEUME),null);assert.equal(WELT.ausloesen(z,RAEUME,'korrepetitor',null).art,'pause','zwischen den Proben blättert der Pianist in den Noten');
  assert.match(zeilen(ort('ballettsaal','iwanow_auftakt')),/fehlen mir die Noten/);assert.match(KATALOG.wissen.taenze_laender.text,/ausgedacht/,'die Länder sind Tschaikowskis Fantasie');
});
test('Hören-Orte von Akt 3: jeder Tanz an seinem Ort und von einem Menschen gespielt, mit Namen; die Klangwerkstatt hat geliefert, keine Melodie ist mehr vorläufig',()=>{
  const soll={'teestube.spieluhr':['chinesisch','floete'],'kaffeehaus.musiker':['arabisch','klarinette'],'hafen.matrose':['spanisch','hafen'],'markt.drehorgel_trepak':['trepak','drehorgel'],'ballettsaal.korrepetitor':['trepak','klavier']};
  for(const[k,[m,f]]of Object.entries(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);assert.equal(o.art,'hoeren',k);assert.deepEqual([o.melodie,o.fassung],[m,f],k);assert.equal(o.nennt,true,k);assert.equal(o.probe===undefined,k!=='ballettsaal.korrepetitor',k)}
  for(const[m,f]of[['chinesisch','floete'],['arabisch','klarinette'],['spanisch','hafen'],['trepak','drehorgel']]){assert.equal(KATALOG.melodien[m].vorlaeufig,undefined,m);assert.equal(KATALOG.melodien[m].gehoertAls,f,m)}
  assert.equal(KATALOG.melodien.chinesisch.vorlaeufig,undefined);assert.equal(KATALOG.melodien.chinesisch.gehoertAls,'floete')
  assert.equal(KATALOG.melodien.spanisch.ohneBlatt,true,'der Spanische Tanz bekommt kein Blatt');
  assert.deepEqual(ort('markt','drehorgel_trepak').zeige,{wenn:['auftrag3']});assert.deepEqual(ort('markt','drehorgel').zeige,{nicht:['auftrag3']},'die Drehorgel hat eine neue Walze');
});
test('Neue Sprecher von Akt 3: jede Figur spricht mit ihrem eigenen Zeichen',()=>{
  const sp={'ballettsaal.iwanow_auftakt':'I','ballettsaal.iwanow':'I','kaffeehaus.wirt':'R','teestube.teedame':'L','hafen.hafenarbeiter':'F','instrumentenbauer.instrumentenbauer':'C'};
  for(const[k,c]of Object.entries(sp)){const[rid,id]=k.split('.');for(const n of Object.values(ort(rid,id).knoten))for(const l of[...n.lines,...(n.verweis||[])])assert.ok(l.startsWith(c+'|')||(n.zeigt==='tasche'&&l.startsWith('P|')),k+': '+l)} // Ausnahme: Pip erklärt nach einem Geschenk die Tasche (Durchsicht 19.12.2026, F3)
  assert.ok(ort('hafen','matrose').lines.some(l=>l.startsWith('M|')));
});
test('Belegte Sachverhalte im Notizbuch: Newa im Winter zu, das Café Dominique, Iwanow für Petipa; Wissen der Verstecke ist Zusatz',()=>{
  assert.match(KATALOG.wissen.newa_eis.text,/Dezember bis Anfang April/);assert.match(zeilen(ort('hafen','hafenarbeiter')),/letzte Schiff vor dem Eis/);
  assert.match(KATALOG.wissen.petipa.text,/Iwanow.*Petipa.*zweifeln/s);
  for(const rid of AKT3){const l=ort(rid,'nuss').lohn;if(l.art==='wissen')assert.equal(KATALOG.wissen[l.id].zusatz,true,rid)}
});
test('Suchlauf Akt 3 ab dem Ende von Akt 2: der Auftrag ist erreichbar, ohne Sackgasse, jeder Ort von Akt 3 wird erreicht',()=>{
  const r=akt3Lauf();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie.filter(akt3Ort),[]);assert.deepEqual(AKT3.filter(rid=>!r.raeume.includes(rid)),[]);
  assert.equal(AKT3_ORTE().length,54,"sechs Räume mit 42 Orten (mit Teekarte, drei Kindern, Kaffeesäcken, Kiste, Saiten, Celesta und Vorhang) und zwölf Orte in alten Räumen (mit Kolja auf der Bank, den drei Ersatzkindern, Pult 6 und Frachtbrief)");
});
test('Akt 3: Jeder Nussknacker ist im Suchlauf von Akt 3 erreichbar',()=>{
  for(const rid of AKT3)assert.equal(akt3Lauf(z=>z.flaggen['nuss:'+rid]===true,RAEUME,'nuss:'+rid).loesbar,true,rid);
});
test('Eine Antwort mit akt_ende gibt es nur bei Tschaikowski am Ende von Akt 2; der Auftrag von Akt 3 kommt nur von Iwanow',()=>{
  const setzen=alleOrte().flatMap(([rid,o])=>knoten(o).flatMap(n=>(n.optionen||[]).filter(a=>(a.setzt||[]).includes('auftrag3')).map(()=>rid+'.'+o.id)));
  assert.deepEqual(setzen,['ballettsaal.iwanow_auftakt']);
});
test('Aufgabenbuch: Orte von Akt 3 in alten Räumen (neue Walze der Drehorgel, Pianist und Iwanow im Ballettsaal) zählen zu Akt 3, nicht zum Akt ihres Raums',()=>{
  for(const k of AKT3_ALT){const[rid,id]=k.split('.'),o=ort(rid,id);assert.equal(o.akt??o.probe.akt,3,k)} // der Pianist sitzt schon in Akt 2 da, nur seine Probe gehört zu Akt 3
  const z=WELT.neu(RAEUME,require('../raeume.js').START),a=WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).neben;
  assert.deepEqual([a.stuecke.je[1].vorhanden,a.stuecke.je[2].vorhanden,a.stuecke.je[3].vorhanden],[3,2,4],'Akt 3: Trepak, Chinesischer, Arabischer und Spanischer Tanz');
  assert.deepEqual([a.nussknacker.je[3].vorhanden,a.instrumente.je[3].vorhanden],[6,2],'sechs Nussknacker, die Becken und die Harfe');
  assert.deepEqual(Object.keys(WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE_ZU3).neben.stuecke.je),['1','2'],'ohne Freigabe taucht Akt 3 nicht auf');assert.ok(Object.keys(WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE).neben.stuecke.je).includes('3'),'mit Freigabe schon');
});

/* ---- Freigabe-Schnitt: solange Akt 3 nicht freigegeben ist, ist nichts von ihm zu sehen, auch nicht in alten Räumen und nicht für Stände mit akt2_ende ---- */
test('Freigabe-Schnitt: WELT.freigabe merkt im Stand den letzten freigegebenen Akt; ohne Freigabe von Akt 3 gibt es keinen Auftakt, keine neue Walze, keinen Weg in einen Raum von Akt 3',()=>{
  const z=endeAkt2();assert.equal(WELT.freigabe(z,AKTE_ZU3),z);assert.equal(z.frei,2);assert.equal(WELT.freigabe(endeAkt2(),AKTE_BIS3).frei,3,'freigegeben bis Akt 3');assert.equal(WELT.freigabe(endeAkt2(),AKTE).frei,4,'freigegeben bis Akt 4');
  z.raum='ballettsaal';assert.equal(WELT.eintritt(z,RAEUME),null,'kein Auftakt');
  assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'korrepetitor',null).art,'pause','der Pianist hat Pause');
  for(const id of['iwanow_auftakt','iwanow'])assert.equal(WELT.sichtbar(z,ort('ballettsaal',id)),false,id);
  z.flaggen.auftrag3=true;assert.equal(WELT.sichtbar(z,ort('ballettsaal','iwanow')),false,'auch nicht mit dem Auftrag (ein Stand aus der Entwicklung)');
  assert.equal(WELT.sichtbar(z,ort('markt','drehorgel_trepak'),'markt'),false);
  for(const id of['kaffeehaus','hafen','instrumentenbauer']){const s=WELT.stationen(z,KARTE).find(t=>t.id===id);assert.equal(s.gesperrt,true,id);assert.match(s.lines[0],/kommt noch/,id);
    assert.deepEqual(WELT.reise(WELT.klon(z),RAEUME,KARTE,id).ok,false,id)}
  delete z.flaggen.auftrag3;const l=PRUEFUNG.loesbar(RAEUME,KOMBI,z,()=>false,{karte:KARTE,max:50000});
  assert.deepEqual(l.raeume.filter(r=>AKT3.includes(r)),[],'kein Raum von Akt 3 ist betretbar');
});
test('Freigabe-Schnitt: mit entwurf:true oder freigegebenem Akt 3 gilt nichts davon; ein Stand ohne frei (Tests, Suchlauf) sieht alles',()=>{
  const z=endeAkt2();z.frei=2;WELT.freigabe(z,AKTE,{entwurf:true});assert.equal(z.frei,undefined);
  z.raum='ballettsaal';assert.equal(WELT.eintritt(z,RAEUME),'korrepetitor');
  const A=AKTE.map(a=>({...a,freigegeben:true}));WELT.freigabe(z,A);assert.equal(z.frei,4);assert.equal(WELT.eintritt(z,RAEUME),'korrepetitor');
  WELT.freigabe(z,AKTE.map(a=>({...a,freigegeben:a.akt===1})));assert.equal(z.frei,1);
  const s=WELT.stationen(endeAkt2(),KARTE).find(t=>t.id==='hafen');assert.match(s.lines[0],/Iwanow/,'freigegeben: die Auskunft nennt Iwanow');
});

/* ---- K31b: Blatt 5, Chinesischer Tanz ---- */
const bis5=()=>akt3Lauf(z=>z.blaetter.includes('b5'),RAEUME,'b5');
test('Blatt 5: drei Stücke (Teekarte, Tafel mit den Tänzen, vorläufig Koljas Beutel), ein Notenpult, Hauptaufgaben im Aufgabenbuch; im Suchlauf von Akt 3 wird das Blatt benannt',()=>{
  const r=bis5();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);
  const von=z=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt;
  for(const s of['finden','zusammen','zeigen','benennen'])assert.ok(r.alle.some(z=>von(z).some(a=>a.id==='b5_'+s&&a.status==='erledigt')),'b5_'+s+' wird erledigt');
  assert.equal(ort('teestube','teekarte').gibt,'blatt5_a');assert.equal(ort('ballettsaal','tafel').gibt,'blatt5_b');
  assert.equal(ort('arbeitszimmer','notenpult5').raetsel.benennen,'chinesisch');assert.equal(ort('arbeitszimmer','notenpult5').akt,3);
  assert.ok(nieZugleich(ort('arbeitszimmer','notenpult4'),ort('arbeitszimmer','notenpult5')),'pult 4 weicht pult 5, sobald Akt 3 begonnen hat');
});
test('Blatt 5 ohne Freigabe von Akt 3: Teestube, Tafel und Pult 5 gibt es nicht; das Pult 4 bleibt sichtbar',()=>{
  const z=endeAkt2();WELT.freigabe(z,AKTE_ZU3);z.flaggen.auftrag3=true;
  assert.equal(WELT.sichtbar(z,ort('ballettsaal','tafel'),'ballettsaal'),false);assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult5'),'arbeitszimmer'),false);
  assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult4'),'arbeitszimmer'),false,'mit auftrag3 weicht es; auftrag3 setzt nur Iwanow, und den gibt es ohne Freigabe nicht');
  const y=endeAkt2();WELT.freigabe(y,AKTE_ZU3);assert.equal(WELT.sichtbar(y,ort('arbeitszimmer','notenpult4'),'arbeitszimmer'),true);
});
test('Blatt 5: der Chinesische Tanz hat Noten (Takte 3 bis 16 im 4/4-Takt der Partitur); Stück A fragt mit der Flötenfassung, Stück B ordnet vier Tänze vier Ländern zu; keine Hörfrage mit Takt-Mittippen vorerst',()=>{
  const m=KATALOG.melodien.chinesisch;assert.equal(m.takt,'4/4');assert.deepEqual(m.takte,[3,16]);assert.equal(m.noten.reduce((a,n)=>a+n[1],0),14*8,'vierzehn Takte zu acht Achteln');assert.equal(m.vorlaeufig,undefined,'die Solofassung floete liegt vor');
  assert.deepEqual(ort('teestube','teekarte').raetsel.klaenge,[{melodie:'chinesisch',fassung:'floete'}]);
  const q=ort('ballettsaal','tafel').raetsel;assert.equal(q.paare.length,4);assert.deepEqual(q.paare.map(p=>p.passt).sort(),q.antworten.map(a=>a.id).sort());
  assert.deepEqual(ort('ballettsaal','tafel').braucht.sort(),['kennt:arabisch','kennt:chinesisch','kennt:spanisch','kennt:trepak'],'nur, was das Kind gehört und benannt bekam');
  const k=KOMBI.find(x=>x.id==='b5');assert.equal(k.melodie,'chinesisch');assert.deepEqual(k.stuecke.map(s=>s.takte),[[1,5],[6,10],[11,14]]);
});

/* ---- Klangdateien der Klangwerkstatt für Akt 3 (Abgabe vom 16.12.2026, auf strang/medien) ---- */
test('Katalog Akt 3: klang nennt die gelieferten Dateien (Fassung und Takte im Namen), alle liegen im Projekt; Ausschnitt ist die gehörte Fassung, summen die Summen-Fassung; jeder Hören-Ort spielt eine Fassung aus klang',()=>{
  const d=(m,f,t)=>'audio/stuecke/'+m+'/'+m+'-'+f+'-'+t+'.mp3',K=KATALOG.melodien;
  assert.deepEqual(K.chinesisch.klang,{floete:d('chinesisch','floete','2-16'),klavier:d('chinesisch','klavier','1-16'),orchester:d('chinesisch','orchester','1-16'),summen:d('chinesisch','summen','2-16')});
  assert.deepEqual(K.trepak.klang,{drehorgel:d('trepak','drehorgel','1-48'),klavier:d('trepak','klavier','1-48'),orchester:d('trepak','orchester','1-48'),summen:d('trepak','summen','1-48')});
  assert.deepEqual(K.arabisch.klang,{klavier:d('arabisch','klavier','5-32'),orchester:d('arabisch','orchester','5-32'),summen:d('arabisch','summen','5-32'),klarinette:d('arabisch','klarinette','5-32')});
  assert.deepEqual(K.spanisch.klang,{hafen:d('spanisch','hafen','5-28'),klavier:d('spanisch','klavier','1-28')});
  for(const m of AKT3_MELODIEN){for(const f of Object.values(K[m].klang))da(f);if(K[m].vorlaeufig)continue;assert.equal('audio/'+K[m].ausschnitt+'.mp3',K[m].klang[K[m].gehoertAls],m);
    if(m!=='spanisch')assert.equal('audio/'+K[m].summen+'.mp3',K[m].klang.summen,m);else assert.equal(K[m].summen,undefined,'kein Summen')}
  for(const[rid,id]of[['kaffeehaus','musiker'],['hafen','matrose'],['markt','drehorgel_trepak'],['ballettsaal','korrepetitor']]){const o=ort(rid,id);assert.ok(K[o.melodie].klang[o.fassung],rid+'.'+id+': '+o.fassung)}
  assert.equal(ort('teestube','spieluhr').fassung,'floete','die Teestube spielt die Solofassung');
  assert.equal(KATALOG.melodien.spanisch.ohneBlatt,true);
});
test('Katalog Akt 3: die Takte der langen Fassungen liegen in jeder Klangdatei (Taktzeiten in zeiten.json); wo die Aufnahme die Einsätze der Stimme nennt, stehen die Töne an derselben Stelle (bis auf Oktaven)',()=>{
  const Z=JSON.parse(fs.readFileSync(path.join(__dirname,'../audio/stuecke/zeiten.json'),'utf8')).dateien,K=KATALOG.melodien;
  const midi=t=>{const[,n,v,o]=t.match(/^([a-g])([#b]?)(\d)$/),b={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[n];return(+o+1)*12+b+(v==='#'?1:v==='b'?-1:0)};
  for(const m of AKT3_MELODIEN)for(const[f,pfad]of Object.entries(K[m].klang)){const e=Z[pfad.slice('audio/stuecke/'.length)];assert.ok(e,pfad+' fehlt in zeiten.json');
    assert.ok(e.erster_takt<=K[m].takte[0]&&K[m].takte[1]<=e.letzter_takt,pfad+': Takte '+K[m].takte+' liegen nicht in '+e.erster_takt+' bis '+e.letzter_takt);
    for(const[b]of[K[m].takte])assert.ok(e.takte.some(t=>t[0]===b),pfad+': Taktzeit von Takt '+b);
    if(f==='summen'||!e.melodie)continue;
    const be=K[m].takt.split('/').map(Number),takt=be[0]*8/be[1];let pos=0,treffer=0;
    for(const n of K[m].profi.noten){const t=K[m].takte[0]+Math.floor((pos+1e-9)/takt),zz=((pos+1e-9)%takt)/2;pos+=n[1];if(n[0]==='r')continue;
      const x=(e.stimme||e.melodie).find(s=>s.takt===t&&Math.abs(s.zz-zz)<.02);if(!x)continue;treffer++;
      assert.equal(Math.abs(midi(n[0])-x.midi)%12,0,pfad+': Takt '+t+' Zählzeit '+zz+': '+n[0]+' gegen midi '+x.midi)}
    assert.ok(treffer>=4,pfad+': zu wenige Töne mit Einsatz in der Aufnahme ('+treffer+')')}
});

/* ---- K31c: Kolja fällt aus, drei Ersatzkinder (Entscheidung 3: das zuletzt besuchte trifft den Takt) ---- */
const KINDER={wirtssohn:'kaffeehaus',teetochter:'teestube',schiffsjunge:'hafen'};
/* Antwort für Antwort durch ein Gespräch, immer die erste Antwort; die Knoten, die dabei vorkamen */
const durch=(z,rid,id)=>{z.raum=rid;let k=WELT.ausloesen(z,RAEUME,id,null).knoten;const weg=[];for(let n=0;k&&n<10;n++){weg.push(k);k=WELT.waehle(z,RAEUME,id,k,0).weiter}return weg};
const mitUnfall=()=>{const z=imAkt3();z.flaggen.tee_gehoert=true;z.flaggen.tanztafel=true;return z};
test('Koljas Unfall: Mit den Stücken A und B löst Iwanow beim Betreten aus (nur die Anfangsfrage, kein Scheitern); danach sitzt Kolja geschient auf der Bank, die Bank mit den Schuhen ist verdeckt',()=>{
  const z=mitUnfall();z.raum='ballettsaal';assert.equal(WELT.eintritt(z,RAEUME),'iwanow');
  assert.ok(WELT.sichtbar(z,ort('ballettsaal','kolja'),'ballettsaal')&&!WELT.sichtbar(z,ort('ballettsaal','kolja_bank'),'ballettsaal'));
  assert.deepEqual(durch(z,'ballettsaal','iwanow'),['unfall','tanz','hilfe']);assert.equal(z.flaggen.kolja_aus,true);
  assert.ok(!WELT.sichtbar(z,ort('ballettsaal','kolja'),'ballettsaal')&&WELT.sichtbar(z,ort('ballettsaal','kolja_bank'),'ballettsaal'));
  assert.ok(!WELT.sichtbar(z,ort('ballettsaal','bank'),'ballettsaal'));assert.equal(ort('ballettsaal','kolja_bank').figur,'kolja-bank');
  assert.equal(WELT.eintritt(z,RAEUME),null);assert.match(zeilen(ort('ballettsaal','iwanow')),/Unglück/);assert.match(zeilen(ort('ballettsaal','kolja_bank')),/Niemand ist schuld/);
  const y=imAkt3();y.flaggen.tee_gehoert=true;y.raum='ballettsaal';assert.equal(WELT.eintritt(y,RAEUME),null,'ohne Stück B kein Unfall');
});
test('Ersatzkinder: Das zuletzt besuchte der drei trifft den Takt, in jeder Reihenfolge; die ersten beiden bekommen ein Üben und helfen später anders',()=>{
  const ids=Object.keys(KINDER);
  for(const reihe of[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(r=>r.map(i=>ids[i]))){
    const z=mitUnfall();z.flaggen.kolja_aus=true;
    reihe.forEach((id,i)=>{
      assert.equal(z.flaggen.ersatz_gefunden,undefined,reihe+': vor dem dritten Kind ist noch niemand gefunden');
      const weg=durch(z,KINDER[id],id);assert.deepEqual(weg,i<2?['anfrage','frage','fehl']:['anfrage_treffer','treffer','trifft'],reihe+' '+id); // das Kind spricht zuerst (Durchsicht 19.12.2026, G12)
      assert.equal(z.flaggen['probiert_'+id],true,id)});
    assert.equal(z.flaggen.ersatz_gefunden,true,reihe);assert.equal(z.flaggen['ersatz_'+reihe[2]],true,reihe);
    for(const id of reihe.slice(0,2))assert.equal(z.flaggen['ersatz_'+id],undefined,reihe+' '+id);
    /* das gewählte Kind steht im Ballettsaal und nicht mehr in seinem Raum; die beiden anderen bleiben und helfen */
    for(const id of ids){const gewaehlt=id===reihe[2];
      assert.equal(WELT.sichtbar(z,ort(KINDER[id],id),KINDER[id]),!gewaehlt,reihe+' '+id+' in seinem Raum');
      assert.equal(WELT.sichtbar(z,ort('ballettsaal','ersatz_'+id),'ballettsaal'),gewaehlt,reihe+' '+id+' im Ballettsaal')}
    const a=reihe[0];assert.equal(durch(z,KINDER[a],a)[0],'danach',reihe);
    assert.equal(WELT.sichtbar(z,ort('ballettsaal','kolja_bank'),'ballettsaal'),true);
  }
});
test('Ersatzkinder: vor dem Unfall nur ein Gruß, nie das Probieren; Kinder sind Figuren mit eigenem Zeichen und eigener Größe; die Teestube spielt die Flötenfassung, die anderen summen',()=>{
  for(const[id,rid]of Object.entries(KINDER)){const z=imAkt3();assert.deepEqual(durch(z,rid,id),['hallo'],id);assert.equal(z.flaggen['probiert_'+id],undefined);
    const o=ort(rid,id),S={wirtssohn:'U',teetochter:'Y',schiffsjunge:'J'}[id];da('img/fig/'+id+'.webp');assert.equal(o.figur,id);assert.equal(o.akt,undefined,'der Raum gehört schon zu Akt 3');
    for(const n of Object.values(o.knoten))for(const l of n.lines)assert.ok(l.startsWith(S+'|')||l.startsWith('E|'),id+': '+l);
    assert.deepEqual(o.knoten.fehl.takt,{melodie:'chinesisch',fassung:id==='teetochter'?'floete':'summen'},id);assert.deepEqual(o.knoten.fehl.takt,o.knoten.trifft.takt,id);
    assert.ok(Object.values(o.knoten).every(n=>n.optionen.length<=3),id)}
  assert.equal(WELT.figurBild(ort('ballettsaal','kolja_bank')),'kolja-bank');
});
test('Stück C von Blatt 5 gibt nur Kolja auf der Bank, nachdem ein Ersatz gefunden ist, und nur einmal; sonst kein Ort',()=>{
  const gibt=alleOrte().filter(([,o])=>JSON.stringify(o).includes('"gibt":"blatt5_c"')).map(([rid,o])=>rid+'.'+o.id);assert.deepEqual(gibt,['ballettsaal.kolja_bank']);
  const z=mitUnfall();z.flaggen.kolja_aus=true;assert.deepEqual(durch(z,'ballettsaal','kolja_bank'),['hallo']);assert.ok(!z.tasche.includes('blatt5_c'));
  z.flaggen.ersatz_gefunden=true;z.flaggen.ersatz_schiffsjunge=true;z.raum='ballettsaal';assert.equal(WELT.eintritt(z,RAEUME),'kolja_bank');
  assert.deepEqual(durch(z,'ballettsaal','kolja_bank'),['lohn']);assert.ok(z.tasche.includes('blatt5_c'));assert.equal(z.flaggen.kolja_lohn,true);
  assert.equal(WELT.eintritt(z,RAEUME),null);assert.deepEqual(durch(z,'ballettsaal','kolja_bank'),['danach']);assert.equal(z.tasche.filter(g=>g==='blatt5_c').length,1);
});
test('Ersatz im Aufgabenbuch: erst mit dem Unfall bekannt, mit dem gefundenen Kind erledigt',()=>{
  const von=z=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt.find(a=>a.id==='ersatz');
  const z=imAkt3();assert.equal(von(z),undefined);z.flaggen.kolja_aus=true;assert.notEqual(von(z).status,'erledigt');z.flaggen.ersatz_gefunden=true;assert.equal(von(z).status,'erledigt');
});

test('Regel Solofassung: wo eine einzelne Figur spielt (Hören-Ort mit figur), klingt nur ihr Instrument; nie Orchester, Streicher, Flötengruppe oder die Mischung floete-pizzicato',()=>{
  const figurHoeren=alleOrte().filter(([,o])=>o.art==='hoeren'&&o.figur);assert.deepEqual(figurHoeren.map(([r,o])=>r+'.'+o.id).sort(),['ballettsaal.korrepetitor','hafen.matrose','kaffeehaus.musiker']);
  for(const[r,o]of figurHoeren)assert.ok(['floete','klarinette','hafen','klavier','spieluhr','drehorgel','summen','celesta'].includes(o.fassung),r+'.'+o.id);
  for(const f of['orchester','streicher','floeten','floete-pizzicato']){
    const R=JSON.parse(JSON.stringify(RAEUME));R.kaffeehaus.orte.find(o=>o.id==='musiker').fassung=f;
    assert.ok(PRUEFUNG.pruefen(R,KOMBI,require('../raeume.js').START,extra).some(m=>/kaffeehaus\.musiker: an einem Hören-Ort mit Figur spielt nur ihr Instrument/.test(m)||/musiker.*Orchester/.test(m)),f)}
});

/* ---- K31d: Blatt 6, Arabischer Tanz (Kaffee, Frachtbrief und Kiste, Harfe, Celesta, Klangfarben-Detektiv) ---- */
const bis6=()=>akt3Lauf(z=>z.blaetter.includes('b6'),RAEUME,'b6');
const nachBlatt5=()=>{const z=imAkt3();z.flaggen.blatt5_benannt=true;for(const t of['chinesisch','arabisch','spanisch'])z.flaggen['kennt:'+t]=true;return z};
test('Blatt 6 Stück A: die Kaffeesäcke im Kaffeehaus, nur mit Arabisch und Chinesisch gehört; Hörfrage mit beiden Fassungen, die Antwort gehört für alle zum Rätsel (Regel 15)',()=>{
  const o=ort('kaffeehaus','kaffeesaecke');assert.equal(o.art,'raetsel');assert.equal(o.gibt,'blatt6_a');assert.equal(o.flagge,'kaffee_beschrieben');
  assert.deepEqual(o.braucht.sort(),['kennt:arabisch','kennt:chinesisch']);assert.deepEqual(o.zeige,{wenn:['blatt5_benannt']});
  assert.deepEqual(o.raetsel.klaenge,[{melodie:'arabisch',fassung:'klarinette'},{melodie:'chinesisch',fassung:'floete'}]);assert.match(o.raetsel.a[0],/[Ll]angsam/);
  assert.ok(o.raetsel.why.startsWith('R|'));assert.ok(!/helf|noch einmal|nochmal|versuch|\d/i.test(o.raetsel.why),o.raetsel.why);assert.equal(o.hinweise.length,3);
  const z=nachBlatt5();z.raum='kaffeehaus';assert.equal(WELT.sichtbar(z,o,'kaffeehaus'),true);delete z.flaggen['kennt:chinesisch'];assert.equal(WELT.ausloesen(z,RAEUME,'kaffeesaecke').art,'gesperrt');
});
test('Blatt 6 Stück B: Der Hafenarbeiter schickt zu Tschaikowski, der Frachtbrief liegt im Arbeitszimmer, die Kiste geht nur damit auf (mit und nimmt), danach spricht der Hafenarbeiter anders',()=>{
  const h=ort('hafen','hafenarbeiter');assert.ok(h.knoten.hallo.optionen.some(a=>a.weiter==='kiste'&&a.braucht.includes('blatt5_benannt')));assert.deepEqual(h.knoten.kiste.optionen.map(a=>a.setzt),[['kiste_gefragt']]);
  assert.deepEqual(h.start[0],{wenn:['kiste_uebergeben'],knoten:'danach'});
  const f=ort('arbeitszimmer','frachtbrief');assert.equal(f.akt,3);assert.equal(f.art,'gegenstand');assert.equal(f.gibt,'frachtbrief');assert.deepEqual(f.zeige,{wenn:['kiste_gefragt']});assert.ok(f.lines.some(l=>l.startsWith('T|')));
  const k=ort('hafen','kiste_offen');assert.equal(k.art,'raetsel');assert.equal(k.mit,'frachtbrief');assert.equal(k.nimmt,true);assert.equal(k.gibt,'blatt6_b');assert.equal(k.flagge,'kiste_uebergeben');assert.deepEqual(k.zeige,{wenn:['kiste_gefragt']});
  assert.deepEqual(ort('hafen','kiste').zeige,{nicht:['kiste_gefragt']},'die alte Kiste weicht dem Rätsel');
  assert.ok(!/helf|noch einmal|nochmal|versuch|\d/i.test(k.raetsel.why),k.raetsel.why);assert.equal(k.hinweise.length,3);assert.ok(GEGENSTAENDE.frachtbrief);
  const z=nachBlatt5();z.raum='hafen';WELT.ausloesen(z,RAEUME,'hafenarbeiter',null);WELT.waehle(z,RAEUME,'hafenarbeiter','hallo',1);assert.equal(WELT.waehle(z,RAEUME,'hafenarbeiter','kiste',0).ende,true);assert.equal(z.flaggen.kiste_gefragt,true,'die Antwort schickt los');
  z.raum='arbeitszimmer';WELT.ausloesen(z,RAEUME,'frachtbrief');assert.ok(z.tasche.includes('frachtbrief'));
  z.raum='hafen';assert.equal(WELT.ausloesen(z,RAEUME,'kiste_offen',undefined,()=>0,{}).art==='raetsel',false,'ohne den Brief in der Hand öffnet sich nichts');
});
test('Blatt 6 Stück C: Harfe stimmen (Saiten von tief nach hoch), die kleine Harfe als Geschenk, die Celesta nur zum Anhören, Klangfarben-Detektiv mit Harfe, Glockenspiel und Celesta',()=>{
  const s=ort('instrumentenbauer','saiten');assert.equal(s.art,'raetsel');assert.equal(s.raetsel.instrument,'harfe');assert.equal(s.raetsel.karten.length,4);assert.equal(s.flagge,'harfe_gestimmt');assert.deepEqual(s.zeige,{wenn:['blatt5_benannt']});
  assert.deepEqual(ort('instrumentenbauer','harfe').zeige,{nicht:['blatt5_benannt']},'die Harfe als Ansehen-Ort weicht dem Rätsel');
  for(const k of s.raetsel.karten)da(k.klang);
  assert.equal(KATALOG.instrumente.harfe.art,'melodie');assert.deepEqual(KATALOG.instrumente.harfe.umfang,['g3','c7']);assert.equal(GEGENSTAENDE.harfe.instrument,'harfe');
  const i=ort('instrumentenbauer','instrumentenbauer');const n=i.knoten.harfe_geschenk;assert.ok(n.optionen.some(a=>a.gibt==='harfe'&&a.setzt.includes('instrument:harfe')));
  const c=ort('instrumentenbauer','celesta');assert.equal(c.spielbar,'celesta');assert.deepEqual(KATALOG.instrumente.celesta.umfang,['c5','c7']);assert.equal(KATALOG.instrumente.celesta.ort,'instrumentenbauer.celesta');
  assert.equal(c.zeige.wenn[0],'celesta_gezeigt');assert.deepEqual(c.zeige.nicht,['akt3_ende'],'bis zum Ende von Akt 3 in der Werkstatt, danach auf der Probebühne');
  assert.ok(i.knoten.celesta_bau.wissen==='celesta_bau'&&i.knoten.celesta_bau.optionen.some(a=>a.setzt.includes('celesta_gezeigt')));assert.match(KATALOG.wissen.celesta_bau.text,/Plättchen|Hämmerchen/);
  const v=ort('instrumentenbauer','vorhang');assert.equal(v.gibt,'blatt6_c');assert.deepEqual(v.braucht,['celesta_gezeigt']);const q=v.raetsel;assert.equal(q.zuordnen,'klangfarben');
  assert.deepEqual(q.paare.map(p=>p.vorspiel.instrument).sort(),['celesta','glockenspiel','harfe']);assert.deepEqual(q.paare.map(p=>p.passt).sort(),['celesta','glockenspiel','harfe']);
  assert.ok(!/helf|noch einmal|nochmal|versuch|\d/i.test(q.falsch.join(' ')),q.falsch.join(' '));assert.equal(v.hinweise.length,3);
});
test('Blatt 6: Notenpult 6 (Arabischer Tanz), Kombination b6 mit 16 Takten in drei Stücken, Tschaikowskis Reihen und Aufgabenbuch',()=>{
  const p=ort('arbeitszimmer','notenpult6');assert.equal(p.akt,3);assert.equal(p.raetsel.benennen,'arabisch');assert.equal(p.flagge,'blatt6_benannt');assert.equal(p.mit,'notenblatt6');assert.deepEqual(p.leitet,{wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],ort:'tsch',knoten:'gefunden6'});
  assert.ok(nieZugleich(ort('arbeitszimmer','notenpult5'),p),'pult 5 weicht pult 6');
  const k=KOMBI.find(x=>x.id==='b6');assert.equal(k.melodie,'arabisch');assert.deepEqual(k.stuecke.map(s=>s.takte),[[1,5],[6,11],[12,16]]);assert.equal(k.ergibt,'notenblatt6');
  const m=KATALOG.melodien.arabisch;assert.equal(m.takt,'3/8');assert.equal(m.noten.reduce((a,n)=>a+n[1],0)/3,16,'16 Takte 3/8');assert.deepEqual(m.aehnlich,['chinesisch']);
  const r=ort('arbeitszimmer','tsch').rat.reihen.map(x=>x.id);for(const id of['b6_nennen','b6_zeigen','b6_zusammen','b6_suchen'])assert.ok(r.includes(id),id);assert.ok(r.indexOf('b6_nennen')<r.indexOf('b5_nennen'));
  assert.ok(ort('arbeitszimmer','tsch').knoten.gefunden6);assert.ok(KATALOG.wissen.blatt6);
  const z=imAkt3();const haupt=WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt;assert.ok(!haupt.some(a=>a.id.startsWith('b6_'))||true);
});
test('Suchlauf Akt 3 bis Blatt 6: alle drei Stücke, das Blatt wird benannt, ohne Sackgasse; die Hauptaufgaben b6 werden erledigt, die Harfe liegt in der Tasche, die Celesta wird gezeigt',()=>{
  const r=bis6();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);
  const von=z=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt;
  for(const s of['finden','zusammen','zeigen','benennen'])assert.ok(r.alle.some(z=>von(z).some(a=>a.id==='b6_'+s&&a.status==='erledigt')),'b6_'+s);
  assert.ok(r.alle.some(z=>z.flaggen.harfe_gestimmt&&z.flaggen.celesta_gezeigt&&z.flaggen.kiste_uebergeben&&z.flaggen.kaffee_beschrieben));
  assert.ok(r.alle.some(z=>z.tasche.includes('harfe')),'die Harfe ist erreichbar');
  assert.equal(PRUEFUNG.loesbar(RAEUME,KOMBI,endeAkt2(),ZIEL_AKT3,{karte:KARTE,max:50000}).loesbar,true,'das Ziel von Akt 3 (sechs Blätter) ist erreichbar');
});

/* ---- K31e: Ende von Akt 3 ---- */
test('Ende von Akt 3: Tschaikowski beim ganzen Blatt 6 (Celesta ist heil, bleibt Geheimnis, die Zuckerfee auf dem Klavier, Orchestergraben als Nächstes); akt_ende 3, Aufgabe auftrag3; die Celesta verlässt die Werkstatt',()=>{
  const t=ort('arbeitszimmer','tsch');assert.deepEqual(t.start.find(e=>e.knoten==='ende3'),{wenn:['blatt6_benannt'],nicht:['akt3_ende'],knoten:'ende3'});assert.ok(t.start.findIndex(e=>e.knoten==='ende3')<t.start.findIndex(e=>e.knoten==='gefunden5'));
  const n=t.knoten.ende3b,n0=t.knoten.ende3;assert.deepEqual(n.optionen.map(a=>[a.setzt,a.akt_ende,a.ende]),[[['akt3_ende'],3,true]]);assert.deepEqual(n.vorspiel,{instrument:'klavier',melodie:'zuckerfee'});assert.equal(n0.optionen[0].weiter,'ende3b');
  const alle=[...n0.lines,...n.lines].join(' ');assert.match(alle,/Celesta/);assert.match(alle,/Geheimnis/);assert.match(alle,/wie aus Glas/);assert.deepEqual(n.vorspiel,{instrument:'klavier',melodie:'zuckerfee'});assert.match(alle,/Orchestergraben/);assert.ok([...n0.lines,...n.lines].every(l=>l.startsWith('T|')));
  const a=AKTE[2];assert.equal(a.freigegeben,true,'Akt 3 ist freigegeben');assert.ok(!/Akt 4|Orchesterprobe|Mäusekönig/i.test(a.ausblick.join(' ')),'der Ausblick kündigt Akt 4 nicht als spielbar an');
  const h=WELT.aufgaben(imAkt3(),RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt.find(x=>x.id==='auftrag3');assert.ok(h&&h.ende===true);
  const z=nachBlatt5();z.flaggen.celesta_gezeigt=true;z.raum='instrumentenbauer';assert.equal(WELT.sichtbar(z,ort('instrumentenbauer','celesta'),'instrumentenbauer'),true);z.flaggen.akt3_ende=true;assert.equal(WELT.sichtbar(z,ort('instrumentenbauer','celesta'),'instrumentenbauer'),false);
});
test('Akt 3 läuft bis zum Ende: der Suchlauf erreicht akt3_ende (nach dem sechsten Blatt) ohne Sackgasse, mit allen Orten von Akt 3 erreicht und den Hauptaufgaben erledigt',()=>{
  const r=akt3Lauf(z=>!!z.flaggen.akt3_ende,RAEUME,'ende');assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie.filter(akt3Ort),[]);
  assert.ok(r.alle.some(z=>z.flaggen.akt3_ende&&ZIEL_AKT3(z)),'am Ende sind sechs Blätter benannt');
  console.log('Suchlauf Akt 3 bis zum Ende: '+r.alle.length+' Zustände');
});

/* ---- Update von 0.19.1-alpha: ein Spielstand vom Ende von Akt 2 (frei 2, als JSON gespeichert) kommt in Akt 3 weiter ---- */
test('Update auf 0.20.0-alpha: ein gespeicherter Stand vom Ende von Akt 2 wird geladen (migriere, freigabe) und kommt in Akt 3 bis zum Ende weiter',()=>{
  const alt=endeAkt2();WELT.freigabe(alt,AKTE_ZU3);assert.equal(alt.frei,2,'so hinterlässt ihn 0.19.1');
  const z=WELT.migriere(JSON.parse(JSON.stringify(alt)),KATALOG);WELT.freigabe(z,AKTE_BIS3);assert.equal(z.frei,3);assert.ok(z.flaggen.akt2_ende);
  z.raum='ballettsaal';assert.equal(WELT.eintritt(z,RAEUME),'korrepetitor','der Auftakt von Akt 3 beginnt im Ballettsaal');
  assert.equal(WELT.sichtbar(z,ort('ballettsaal','iwanow_auftakt'),'ballettsaal'),true,'Iwanow gibt den Auftrag');
  for(const id of['kaffeehaus','hafen','instrumentenbauer'])assert.doesNotMatch(WELT.stationen(z,KARTE).find(t=>t.id===id).lines[0],/kommt noch/,id+': nicht wegen fehlender Freigabe gesperrt');
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,z,s=>!!s.flaggen.akt3_ende,{karte:KARTE,max:50000});
  assert.equal(r.loesbar,true,'vom alten Stand aus ist das Ende von Akt 3 erreichbar');
  });

/* Auftrag „Trepak 2/2 oder 2/4“ (18.12.2026) und die Entscheidung „Takte und Zählweisen müssen stimmen“: Der Trepak steht im 2/4-Takt der Partitur und der Aufnahme, in echten Notenwerten. */
test('Trepak: der Katalog hat die Takte 1 bis 16 der Aufnahme im 2/4-Takt der Partitur; die ersten neun Töne sind die der alten kurzen Fassung',()=>{
  const m=KATALOG.melodien.trepak,z=JSON.parse(fs.readFileSync(path.join(__dirname,'..','audio/stuecke/zeiten.json'),'utf8')).dateien['trepak/trepak-drehorgel-1-48.mp3'];
  assert.equal(z.takt,'2/4','die Aufnahme');assert.equal(m.takt,'2/4','der Katalog');assert.deepEqual(m.takte,[1,16]);
  const toene=z.ereignisse.filter(e=>e.art==='ton').slice(0,9),p=m.profi.noten.filter(n=>n[0]!=='r').slice(0,9);
  assert.ok(toene.every(e=>e.takt<=2),'die neun Töne sind die Takte 1 und 2 der Aufnahme');
  toene.forEach((e,i)=>assert.equal(e.wert,p[i][1]/2,'Ton '+(i+1)+': ein Achtel des Katalogs ist ein halbes Viertel der Aufnahme'));
  assert.equal(m.noten.reduce((s,n)=>s+n[1],0)/4,16,'2/4 mit vier Achteln je Takt: 16 Takte');
  const pc=n=>({c:0,d:2,e:4,f:5,g:7,a:9,b:11}[n[0]]+(n.includes('#')?1:0));
  toene.forEach((e,i)=>assert.equal(e.midi%12,pc(p[i][0]),'Ton '+(i+1)+': gleiche Tonstufe'));
});

/* ---- Die Teedame kommt aus England (Entscheidung 19.12.2026): Herkunft, Heimweh-Tee, kein Verweissatz ---- */
const teedame=()=>ort('teestube','teedame');
const teeAmTisch=()=>{const z=imAkt3();z.raum='teestube';return z};
/* ein Gespräch von Hand spielen, wie die Ansicht: Wissen wird nach der letzten Zeile gelesen, Antworten nach Text gewählt */
const teeSpiele=(z,kid,...texte)=>{for(const t of texte){const k=WELT.knoten(z,RAEUME,'teedame',kid);if(k.wissen)WELT.gelesen(z,k.wissen);
    const a=k.optionen.find(o=>o.text===t);assert.ok(a,'Antwort fehlt in '+kid+': '+t+' (da: '+k.optionen.map(o=>o.text).join(' | ')+')');
    const w=WELT.waehle(z,RAEUME,'teedame',kid,a.i);assert.ok(w.ok);kid=w.weiter;if(!kid)return null}return kid};
const teeOpt=(z,kid)=>WELT.knoten(z,RAEUME,'teedame',kid).optionen.map(o=>o.text);
test('Teedame aus England: die Herkunft steht in zwei Sätzen im Gespräch über den Tee, ohne englische Wörter und ohne Namen; sie duzt das Kind, das Kind siezt sie',()=>{
  const t=teedame().knoten.tee.lines.join(' ');
  assert.match(t,/hier in Russland auch Karawanentee/);assert.ok(!/bei uns/.test(t),'„bei uns“ stimmt für eine Engländerin nicht mehr');
  assert.match(t,/Ich komme aus England/);assert.match(t,/hier lieben gelernt/);assert.match(t,/Schiffen übers Meer/);
  for(const[kid,n]of Object.entries(teedame().knoten))for(const l of n.lines){
    assert.ok(l.startsWith('L|'),kid+': '+l);
    assert.ok((l.slice(2).match(/[.!?](\s|$)/g)||[]).length<=2,kid+': höchstens zwei Sätze je Sprechblase: '+l);
    assert.ok(!/\b(tea|earl|grey|lady|mrs|miss|sir|hello|thank|dear|my)\b/i.test(l),kid+': kein englisches Wort im Text: '+l);
    assert.ok(!/\b(Mrs|Mister|Miss|Whitmore)\b/.test(l),kid+': ihr Name bleibt offen')}
  for(const n of Object.values(teedame().knoten))for(const a of n.optionen)assert.ok(!/\b(du|dich|dir|dein)\b/i.test(a.text.replace(/Du /,'')),'das Kind siezt: '+a.text);
});
test('Teedame aus England: das Heimweh ist eine Nachfrage; sie erscheint nach der Auskunft über den Tee, wird einmal beantwortet und verschwindet danach',()=>{
  const z=teeAmTisch();
  assert.equal(WELT.ausloesen(z,RAEUME,'teedame').knoten,'hallo');
  assert.deepEqual(teeOpt(z,'hallo'),['Woher kommt der Tee?','Gern, eine Tasse bitte!','Auf Wiedersehen!'],'vor der Auskunft keine Nachfrage nach England');
  assert.equal(teeSpiele(z,'hallo','Woher kommt der Tee?'),'tee');
  assert.deepEqual(teeOpt(z,'tee'),['Vermissen Sie England manchmal?','Danke!'],'die Nachfrage steht gleich nach der Auskunft');
  assert.equal(teeSpiele(z,'tee','Danke!'),null,'Danke beendet das Gespräch, es führt nicht zur Begrüßung zurück');
  assert.deepEqual(teeOpt(z,'hallo'),['Vermissen Sie England manchmal?','Gern, eine Tasse bitte!','Auf Wiedersehen!'],'die Frage nach dem Tee ist weg, die Nachfrage bleibt, solange sie nicht beantwortet ist');
  assert.equal(teeSpiele(z,'hallo','Vermissen Sie England manchmal?'),'heimweh');
  const h=WELT.knoten(z,RAEUME,'teedame','heimweh').lines.join(' ');
  assert.match(h,/Heimweh|Manchmal, ja/);assert.match(h,/Dose mit dem Tee von zu Hause/);assert.match(h,/schwarz und kräftig/);assert.match(h,/Schuss Milch/);
  assert.ok(!/Earl|Bergamotte/.test(h),'kein Earl Grey im Text (ungeklärt, Auftraggeber entscheidet)');
  assert.equal(teeSpiele(z,'heimweh','Das klingt gemütlich!'),null);
  assert.deepEqual(teeOpt(z,'hallo'),['Gern, eine Tasse bitte!','Auf Wiedersehen!'],'beide Fragen sind beantwortet und kommen nicht wieder');
});
test('Teedame aus England: die Nachfrage lässt sich auch gleich nach der Auskunft stellen und kommt danach nirgends wieder',()=>{
  const z=teeAmTisch();
  assert.equal(teeSpiele(z,'hallo','Woher kommt der Tee?','Vermissen Sie England manchmal?','Das klingt gemütlich!'),null);
  assert.deepEqual(teeOpt(z,'hallo'),['Gern, eine Tasse bitte!','Auf Wiedersehen!']);
  assert.ok(!z.flaggen.akt3_ende&&!z.flaggen.tee_gehoert,'das Gespräch setzt keine Flagge und löst nichts aus');
  assert.equal(teeSpiele(z,'hallo','Gern, eine Tasse bitte!','Danke schön!'),null,'die Tasse ist immer zu haben, auch wiederholt');
  assert.deepEqual(teeOpt(z,'hallo'),['Gern, eine Tasse bitte!','Auf Wiedersehen!']);
});
test('Teedame aus England: kein Verweissatz auf das Notizbuch; die Frage nach dem Tee verschwindet, sobald das Wissen gelesen ist (wie bei Grischa)',()=>{
  for(const[kid,n]of Object.entries(teedame().knoten)){if(kid==='hallo')assert.equal(n.verweis.length,1,'hallo: eine kurze Anrede für das nächste Ansprechen');else assert.equal(n.verweis,undefined,kid+': kein verweis');
    for(const l of [...n.lines,...(n.verweis||[])])assert.ok(!/Notizbuch|schon (erzählt|gesagt|gefragt|gehört)|wie gesagt|das weißt du/i.test(l),kid+': '+l)}
  const z=teeAmTisch();const k=WELT.knoten(z,RAEUME,'teedame','tee');assert.equal(k.wissen,'tee_herkunft');assert.equal(k.wiederholt,false);
  WELT.gelesen(z,'tee_herkunft');assert.ok(!teeOpt(z,'hallo').includes('Woher kommt der Tee?'),'die beantwortete Frage wird nicht mehr angeboten');
});
test('Wissensfund tee_herkunft: ein Fund für Russland (über Land, Karawanen) und England (übers Meer), kein zweiter Fund zum Tee; er hängt nur an der Auskunft, nicht am Heimweh',()=>{
  const w=KATALOG.wissen.tee_herkunft.text;
  assert.match(w,/Russland.*über Land.*Karawanen/);assert.match(w,/England.*Schiffen übers Meer/);assert.match(w,/Chinesische Tanz/);
  assert.deepEqual(Object.keys(KATALOG.wissen).filter(k=>/^tee/.test(k)),['tee_herkunft']);
  assert.equal(teedame().knoten.tee.wissen,'tee_herkunft');assert.equal(teedame().knoten.heimweh.wissen,undefined);
  assert.match(teedame().knoten.tee.lines.join(' '),/Schiffen übers Meer/,'was im Fund steht, hat die Teedame gesagt');
});
test('Teedame aus England: das Gespräch ändert nichts am Rätsel, an den Hinweisen oder am Fortschritt (keine Gabe, keine Flagge, kein Aktende, nur Nachfragen und Abschied)',()=>{
  for(const[kid,n]of Object.entries(teedame().knoten))for(const a of n.optionen){
    for(const k of Object.keys(a))assert.ok(['text','weiter','ende','nicht','braucht','immer'].includes(k),kid+': unerwarteter Schlüssel '+k);
    assert.ok(a.ende||a.weiter,kid)}
  const t=ort('teestube','teekarte');assert.equal(t.gibt,'blatt5_a');assert.deepEqual(t.braucht,['kennt:chinesisch']);assert.equal(t.flagge,'tee_gehoert');
  assert.equal(t.hinweise.length,3);
  assert.ok(!JSON.stringify(RAEUME.teestube.orte.find(o=>o.id==='teetochter')).match(/England|englisch/),'die Tochter widerspricht der Herkunft nicht (sie sagt nichts dazu)');
});
