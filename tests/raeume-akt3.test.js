/* Raum-Tests: Akt 3 (K31, Entwurf docs/superpowers/specs/2026-12-16-akt3-ablauf.md). Der Hauptlauf hält am Ende von Akt 2; Akt 3 hat einen eigenen Suchlauf ab einem Stand am Ende von Akt 2. */
const{test,assert,PRUEFUNG,WELT,RAEUME,KOMBI,KATALOG,KARTE,LEER,AKTE,extra,hauptAlle,irgendwo,da,alleOrte,AKT1,AKT2,AKT3,AKT3_ALT,akt3Ort,ort,zeilen,knoten,MASSSTAB}=require('./raeume-hilfen.js');
const{nieZugleich,AKT3_MELODIEN,fs,path}=require("./raeume-hilfen.js");
const{ZIEL_AKT3}=require('../raeume.js');

/* Stand am Ende von Akt 2 aus dem Hauptlauf; Suchlauf von Akt 3 ab diesem Stand */
const endeAkt2=()=>WELT.klon(hauptAlle().find(z=>z.flaggen.akt2_ende));
const L3=new Map();
const akt3Lauf=(ziel=z=>!!z.flaggen.auftrag3,R=RAEUME,name='auftrag3')=>{if(R!==RAEUME)return PRUEFUNG.loesbar(R,KOMBI,endeAkt2(),ziel,{karte:KARTE,max:50000,alle:true});
  if(!L3.has(name))L3.set(name,PRUEFUNG.loesbar(RAEUME,KOMBI,endeAkt2(),ziel,{karte:KARTE,max:50000,alle:true}));return L3.get(name)};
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
  assert.equal(AKTE[2].akt,3);assert.equal(AKTE[2].freigegeben,false,'Akt 3 ist nicht freigegeben (Freigabe-Schnitt wie bei Akt 2)');assert.equal(AKTE[2].ziel,ZIEL_AKT3);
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
  for(const[m,f]of[['arabisch','klarinette'],['spanisch','hafen'],['trepak','drehorgel']]){assert.equal(KATALOG.melodien[m].vorlaeufig,undefined,m);assert.equal(KATALOG.melodien[m].gehoertAls,f,m)}
  assert.equal(KATALOG.melodien.chinesisch.vorlaeufig,true,'bis die Solofassung floete (nur die Flöte) im Projekt liegt');assert.equal(KATALOG.melodien.chinesisch.gehoertAls,undefined)
  assert.equal(KATALOG.melodien.spanisch.ohneBlatt,true,'der Spanische Tanz bekommt kein Blatt');
  assert.deepEqual(ort('markt','drehorgel_trepak').zeige,{wenn:['auftrag3']});assert.deepEqual(ort('markt','drehorgel').zeige,{nicht:['auftrag3']},'die Drehorgel hat eine neue Walze');
});
test('Neue Sprecher von Akt 3: jede Figur spricht mit ihrem eigenen Zeichen',()=>{
  const sp={'ballettsaal.iwanow_auftakt':'I','ballettsaal.iwanow':'I','kaffeehaus.wirt':'R','teestube.teedame':'L','hafen.hafenarbeiter':'F','instrumentenbauer.instrumentenbauer':'C'};
  for(const[k,c]of Object.entries(sp)){const[rid,id]=k.split('.');for(const n of Object.values(ort(rid,id).knoten))for(const l of[...n.lines,...(n.verweis||[])])assert.ok(l.startsWith(c+'|'),k+': '+l)}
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
  assert.equal(AKT3_ORTE().length,47,"sechs Räume mit 37 Orten (mit der Teekarte und den drei Kindern) und zehn neue Orte in alten Räumen (mit Kolja auf der Bank und den drei Ersatzkindern)");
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
  assert.deepEqual([a.nussknacker.je[3].vorhanden,a.instrumente.je[3].vorhanden],[6,1],'sechs Nussknacker, die Becken');
  assert.deepEqual(Object.keys(WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE).neben.stuecke.je),['1','2'],'ohne Freigabe taucht Akt 3 nicht auf');
});

/* ---- Freigabe-Schnitt: solange Akt 3 nicht freigegeben ist, ist nichts von ihm zu sehen, auch nicht in alten Räumen und nicht für Stände mit akt2_ende ---- */
test('Freigabe-Schnitt: WELT.freigabe merkt im Stand den letzten freigegebenen Akt; ohne Freigabe von Akt 3 gibt es keinen Auftakt, keine neue Walze, keinen Weg in einen Raum von Akt 3',()=>{
  const z=endeAkt2();assert.equal(WELT.freigabe(z,AKTE),z);assert.equal(z.frei,2);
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
  const A=AKTE.map(a=>({...a,freigegeben:true}));WELT.freigabe(z,A);assert.equal(z.frei,3);assert.equal(WELT.eintritt(z,RAEUME),'korrepetitor');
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
  const z=endeAkt2();WELT.freigabe(z,AKTE);z.flaggen.auftrag3=true;
  assert.equal(WELT.sichtbar(z,ort('ballettsaal','tafel'),'ballettsaal'),false);assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult5'),'arbeitszimmer'),false);
  assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult4'),'arbeitszimmer'),false,'mit auftrag3 weicht es; auftrag3 setzt nur Iwanow, und den gibt es ohne Freigabe nicht');
  const y=endeAkt2();WELT.freigabe(y,AKTE);assert.equal(WELT.sichtbar(y,ort('arbeitszimmer','notenpult4'),'arbeitszimmer'),true);
});
test('Blatt 5: der Chinesische Tanz hat Noten (sieben Töne, vier Takte in doppelten Notenwerten als 2/2); Stück A fragt mit der Flötenfassung, Stück B ordnet vier Tänze vier Ländern zu; keine Hörfrage mit Takt-Mittippen vorerst',()=>{
  const m=KATALOG.melodien.chinesisch;assert.equal(m.takt,'2/2');assert.equal(m.noten.length,7,'wie melodie in zeiten.json');assert.equal(m.noten.reduce((a,n)=>a+n[1],0),32);assert.equal(m.vorlaeufig,true,'bis die Solofassung floete geliefert ist');
  assert.deepEqual(ort('teestube','teekarte').raetsel.klaenge,[{melodie:'chinesisch',fassung:'floete'}]);
  const q=ort('ballettsaal','tafel').raetsel;assert.equal(q.paare.length,4);assert.deepEqual(q.paare.map(p=>p.passt).sort(),q.antworten.map(a=>a.id).sort());
  assert.deepEqual(ort('ballettsaal','tafel').braucht.sort(),['kennt:arabisch','kennt:chinesisch','kennt:spanisch','kennt:trepak'],'nur, was das Kind gehört und benannt bekam');
  const k=KOMBI.find(x=>x.id==='b5');assert.equal(k.melodie,'chinesisch');assert.deepEqual(k.stuecke.map(s=>s.takte),[[1,1],[2,3],[4,4]]);
});

/* ---- Klangdateien der Klangwerkstatt für Akt 3 (Abgabe vom 16.12.2026, auf strang/medien) ---- */
test('Katalog Akt 3: klang nennt die gelieferten Dateien (Fassung und Takte im Namen), alle liegen im Projekt; Ausschnitt ist die gehörte Fassung, summen die Summen-Fassung; jeder Hören-Ort spielt eine Fassung aus klang',()=>{
  const d=(m,f,t)=>'audio/stuecke/'+m+'/'+m+'-'+f+'-'+t+'.mp3',K=KATALOG.melodien;
  assert.deepEqual(K.chinesisch.klang,{'floete-pizzicato':d('chinesisch','floete-pizzicato','1-16'),klavier:d('chinesisch','klavier','1-16'),orchester:d('chinesisch','orchester','1-16'),summen:d('chinesisch','summen','2-16')});
  assert.deepEqual(K.trepak.klang,{drehorgel:d('trepak','drehorgel','1-48'),klavier:d('trepak','klavier','1-48'),orchester:d('trepak','orchester','1-48'),summen:d('trepak','summen','1-48')});
  assert.deepEqual(K.arabisch.klang,{klavier:d('arabisch','klavier','5-32'),orchester:d('arabisch','orchester','5-32'),summen:d('arabisch','summen','5-32'),klarinette:d('arabisch','klarinette','5-32')});
  assert.deepEqual(K.spanisch.klang,{hafen:d('spanisch','hafen','1-28'),klavier:d('spanisch','klavier','1-28')});
  for(const m of AKT3_MELODIEN){for(const f of Object.values(K[m].klang))da(f);if(K[m].vorlaeufig)continue;assert.equal('audio/'+K[m].ausschnitt+'.mp3',K[m].klang[K[m].gehoertAls],m);
    if(m!=='spanisch')assert.equal('audio/'+K[m].summen+'.mp3',K[m].klang.summen,m);else assert.equal(K[m].summen,undefined,'kein Summen')}
  for(const[rid,id]of[['kaffeehaus','musiker'],['hafen','matrose'],['markt','drehorgel_trepak'],['ballettsaal','korrepetitor']]){const o=ort(rid,id);assert.ok(K[o.melodie].klang[o.fassung],rid+'.'+id+': '+o.fassung)}
  assert.equal(ort('teestube','spieluhr').fassung,'floete','die Teestube spielt die Solofassung, die Datei kommt noch (chinesisch ist bis dahin vorläufig)');
  assert.equal(KATALOG.melodien.spanisch.ohneBlatt,true);
});
test('Katalog Akt 3: Note i der Melodie gehört zum Eintrag melodie[i] in zeiten.json jeder Klangdatei (mitlaufende Marke, Mittippen); die Töne stimmen mit der Tonhöhe der Fassung überein (bis auf Oktaven)',()=>{
  const Z=JSON.parse(fs.readFileSync(path.join(__dirname,'../audio/stuecke/zeiten.json'),'utf8')).dateien,K=KATALOG.melodien;
  const midi=t=>{const[,n,v,o]=t.match(/^([a-g])([#b]?)(\d)$/),b={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[n];return(+o+1)*12+b+(v==='#'?1:v==='b'?-1:0)};
  for(const m of AKT3_MELODIEN)for(const[f,pfad]of Object.entries(K[m].klang)){const e=Z[pfad.slice('audio/stuecke/'.length)];assert.ok(e,pfad+' fehlt in zeiten.json');
    if(f==='summen'||!e.melodie)continue;
    assert.ok(e.melodie.length>=K[m].noten.length,pfad+': melodie hat '+e.melodie.length+' Einträge, die Noten '+K[m].noten.length);
    K[m].noten.forEach((n,i)=>assert.equal(Math.abs(midi(n[0])-e.melodie[i].midi)%12,0,pfad+': Note '+(i+1)+' '+n[0]+' gegen midi '+e.melodie[i].midi))}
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
      const weg=durch(z,KINDER[id],id);assert.deepEqual(weg,i<2?['frage','fehl']:['treffer','trifft'],reihe+' '+id);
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
