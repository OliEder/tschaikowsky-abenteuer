/* Raum-Tests: Akt 1 ab K19 (Karte, Maßstab, Lagen, Pult, Hand, Blatt 2, Instrumente) (aufgeteilt in K29, damit node --test die Dateien parallel ausführt; gemeinsame Hilfen in tests/raeume-hilfen.js) */
const{spaeterOrt,AKT4,RAUM_IDS,MELODIEN,MELODIEN_ALLE,test,assert,fs,path,PRUEFUNG,WELT,RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE,extra,laeufe,lauf,hauptlauf,hauptAlle,irgendwo,wurzel,da,alleOrte,AKT1,AKT2,akt1Orte,AKT1_MELODIEN,knoten,antworten,nieZugleich,ort,zeilen,kopie,HAUPTWEG_KNOTEN,ohneGespraeche,loesbarOhne,verstecke,SZENE,gespraech,abschluss,garantiert,SZENE_LEHRT,szeneSchluss,zeilenMitWissen,VORAUS,fehlerWissen,ZUSTAENDE,reihe,allesErkundet,knotenText,REGEL,skala,kind,MASSSTAB,HELD_BASIS,PIP_NAH,PIP_FERN,PIP_HOCH,TIPPKREIS,kastenKreis,figurenAm,pultSoll,imZimmer,TUEREN,nachBlatt1,alleFlaggen,amMarkt,nachAkt1,imAkt2,nachBlatt3,erreichbareRaeume,AKT3,AKT3_ALT,akt3Ort}=require('./raeume-hilfen.js');

/* ---- K19: Ausgänge zur Stadt mit großer Tippfläche ---- */
test('Die Ausgänge zur Stadt haben eine Fläche am Bildrand, ihr Ankerpunkt liegt darin, und kein anderer Ankerpunkt liegt darin',()=>{
  const k=alleOrte().filter(([,o])=>o.ziel==='karte');
  assert.equal(k.length,8);
  const drin=(f,x,y)=>f.some(([x1,y1,x2,y2])=>x>=x1&&x<=x2&&y>=y1&&y<=y2);
  for(const[rid,o]of k){
    assert.ok(Array.isArray(o.flaeche)&&o.flaeche.length>=1,rid);
    assert.ok(drin(o.flaeche,o.x,o.y),rid+': Ankerpunkt außerhalb');
    assert.ok(o.flaeche.some(([x1,,x2,y2])=>x1===0||x2===160||y2===100),rid+': keine Fläche reicht an den Bildrand');
    for(const a of RAEUME[rid].orte)if(a!==o)assert.ok(!drin(o.flaeche,a.x,a.y),rid+': '+a.id+' liegt in der Fläche');
    const groesse=o.flaeche.reduce((s,[x1,y1,x2,y2])=>s+(x2-x1)*(y2-y1),0);
    assert.ok(groesse>=300,rid+': Fläche zu klein ('+groesse+')');
  }
  const markt=ort('markt','wegweiser').flaeche;
  assert.ok(drin(markt,81,20),'am Markt deckt die Fläche den Wegweiser selbst');
  assert.ok(!akt1Orte().some(([rid,o])=>o.flaeche&&o.ziel!=='karte'&&!o.fuehrt&&!['arbeitszimmer.album','buchladen.buch','theater_aussen.plakat_lose','theater_aussen.tafel','markt.spieler','plakatwand.plakat','plakatwand.fetzen','plakatwand.zurueck'].includes(rid+'.'+o.id)),'Flächen haben in Akt 1 die Ausgänge zur Stadt, die Türen und die Fundorte von Blatt 2');
  for(const[rid,o]of alleOrte().filter(([rid])=>AKT2.includes(rid)))if(o.flaeche)assert.ok(drin(o.flaeche,o.x,o.y),rid+'.'+o.id+': Ankerpunkt außerhalb der eigenen Fläche');
});
test('Die Fläche ändert den Suchlauf nicht: gleiche Zustandszahl, gleiche wirksame Flaggen',()=>{
  const R=kopie(RAEUME);for(const r of Object.values(R))for(const o of r.orte)delete o.flaeche;
  assert.deepEqual([...PRUEFUNG.wirksameFlaggen(R)].sort(),[...PRUEFUNG.wirksameFlaggen(RAEUME)].sort());
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});

/* ---- K19: Stadtplan in der Leiste, drinnen eine Antwort ---- */
test('Stadtplan in der Leiste: draußen ist es der Ausgang zur Stadt des Raums, drinnen gibt es keinen',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.tasche=['karte'];
  const soll={markt:'wegweiser',theater_aussen:'strasse',buchladen_aussen:'strasse',suesswaren_aussen:'strasse',buehnenbau_aussen:'strasse',kaffeehaus_aussen:'strasse',hafen:'wegweiser',instrumentenbauer_aussen:'strasse'};
  for(const rid of Object.keys(RAEUME)){
    z.raum=rid;const o=WELT.karteHier(RAEUME,z);
    if(RAEUME[rid].nah){assert.equal(o.id,'zurueck',rid+': aus der Nahansicht führt der Stadtplan erst zurück');continue}
    if(!soll[rid]){assert.equal(o,null,rid);continue}
    assert.equal(o.id,soll[rid],rid);
    const a=WELT.klon(z),b=WELT.klon(z),ra=WELT.ausloesen(a,RAEUME,o.id),rb=WELT.ausloesen(b,RAEUME,soll[rid]);
    assert.deepEqual(ra,rb,rid);assert.deepEqual(a,b,rid+': derselbe Zustand wie beim Ausgang');assert.equal(ra.art,'karte');
  }
});
test('Stadtplan drinnen: drei bis vier kurze, freundliche Sätze, die nach draußen weisen, ohne etwas zu verraten',()=>{
  assert.ok(KARTE_DRINNEN.length>=3&&KARTE_DRINNEN.length<=4,KARTE_DRINNEN.length);
  assert.equal(new Set(KARTE_DRINNEN).size,KARTE_DRINNEN.length);
  assert.ok(KARTE_DRINNEN.some(t=>/^E\|/.test(t)),'die Erzählerin hat mindestens einen Satz');
  for(const t of KARTE_DRINNEN){
    assert.ok(/^[EP]\|/.test(t),t);assert.ok(t.length<=90,'zu lang: '+t);
    assert.ok(/draußen|hinaus|vor die Tür|raus/i.test(t),'weist nicht nach draußen: '+t);
    assert.ok(!/Notenblatt|Schlüssel|Kalender|Papierkorb|Markt|Buchladen|\d/.test(t),'verrät: '+t);
    assert.ok(!/dumm|falsch|Quatsch/i.test(t),'schimpft: '+t);
  }
  assert.ok(!WELT.zeilenLeer(LEER).some(t=>KARTE_DRINNEN.includes(t))&&!PIP_WARTE.some(t=>KARTE_DRINNEN.includes(t)),'eigene Sätze');
});
test('Stadtplan drinnen im Spiel: ändert weder Suchlauf noch Fortschritt, alte Stände nach migriere gehen',()=>{
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
  const z=WELT.migriere({raum:'buero',flaggen:{},tasche:['blatt_a'],erledigt:{'markt.stand':true}});
  assert.equal(WELT.karteHier(RAEUME,z),null);
  const r=WELT.karteDrinnen(z,KARTE_DRINNEN);assert.ok(KARTE_DRINNEN.includes(r.lines[0]));
  assert.equal(WELT.fortschritt(z),0);
});

/* ---- K19c: Maßstab je Raum ---- */
test('Jeder Raum hat seinen gemessenen Maßstab für die Figuren',()=>{
  assert.deepEqual(Object.keys(MASSSTAB).sort(),RAUM_IDS.slice().sort());for(const rid of Object.keys(RAEUME))if(RAEUME[rid].nah)assert.equal(RAEUME[rid].massstab,undefined,rid+': eine Nahansicht zeigt keine Figuren');
  for(const[rid,m]of Object.entries(MASSSTAB))assert.equal(RAEUME[rid].massstab,m,rid);
  assert.ok(RAEUME.buero.massstab>1.5&&RAEUME.arbeitszimmer.massstab>1.3,'Büro und Arbeitszimmer sind aus der Nähe gezeichnet');
});
test('Menschen haben keine eigene Höhe mehr: der Maßstab des Raums rechnet sie',()=>{
  for(const[rid,o]of alleOrte())if(o.figur)assert.equal(o.hoehe,undefined,rid+'.'+o.id);
});
test('Mit dem Maßstab ragt keine Figur oben aus dem Bild (Kind an jedem Eingang und Wegpunkt, Erwachsene 1,28 mal so groß)',()=>{
  for(const[rid,r]of Object.entries(RAEUME)){
    for(const[n,[,y]]of[...Object.entries(r.eingaenge),...r.weg.map((p,i)=>['weg'+i,p])])assert.ok(y-kind(rid,y)>=2,rid+'.'+n+': Kopf bei '+(y-kind(rid,y)).toFixed(1));
    for(const o of r.orte)if(o.figur)assert.ok(o.y-1.28*kind(rid,o.y)>=2,rid+'.'+o.id+': Kopf bei '+(o.y-1.28*kind(rid,o.y)).toFixed(1));
  }
});
test('Beim Ankommen verdecken weder Kind noch Pip den Tippkreis eines Orts mit Fund, Rätsel oder Ausgang',()=>{
  for(const[rid,r]of Object.entries(RAEUME))if(!r.nah)for(const[n,p]of Object.entries(r.eingaenge)){
    const F=figurenAm(rid,p);
    for(const o of r.orte)if(o.gibt||o.blatt||o.art==='raetsel'||o.art==='ausgang')
      for(const[wer,k]of Object.entries(F))assert.ok(!kastenKreis(k,o),rid+'.'+n+': '+wer+' verdeckt '+o.id);
  }
});

/* ---- K19d: Lagen im gezeigten Bildausschnitt (x = (Pixel − 640)/7,14 + 80) ---- */
test('Die Figur steht an jedem Wegpunkt und Eingang ganz im Bild (Breite 0,6 der Höhe, Maßstab des Raums)',()=>{
  for(const[rid,r]of Object.entries(RAEUME))for(const[n,[x,y]]of[...Object.entries(r.eingaenge),...r.weg.map((p,i)=>['weg'+i,p])]){
    const b=0.3*kind(rid,y);
    assert.ok(x-b>=0&&x+b<=160,rid+'.'+n+' ragt seitlich aus dem Bild: '+(x-b).toFixed(1)+' bis '+(x+b).toFixed(1));
  }
});
test('Stichproben: Orte liegen auf ihrem Gegenstand im gezeigten Ausschnitt (aus den Kontrollbildern K19d)',()=>{
  const bei=(rid,id,[x1,x2],[y1,y2])=>{const o=ort(rid,id);assert.ok(o.x>=x1&&o.x<=x2&&o.y>=y1&&o.y<=y2,rid+'.'+id+' bei '+o.x+','+o.y)};
  bei('markt','hebel',[131,138],[55,70]);bei('markt','stand',[95,110],[65,75]);bei('markt','drehorgel',[58,72],[58,72]);
  bei('theater_aussen','tuer',[115,127],[50,75]);bei('theater_aussen','plakat',[146,154],[53,60]); // Mitte des sichtbaren Teils des rechten Plakats
  bei('buero','papierkorb',[23,33],[72,85]);bei('buero','kalender',[100,125],[12,35]);bei('buero','tuer',[149,158],[40,65]);
  bei('arbeitszimmer','klavier',[125,145],[60,72]);bei('arbeitszimmer','notenpult',[98,110],[42,55]);bei('arbeitszimmer','treppe',[3,12],[70,88]);
  bei('foyer','eingangstuer',[3,16],[45,75]);bei('foyer','buehne',[133,140],[55,70]);
  bei('buchladen','musikdose',[146,156],[18,30]);bei('buchladen_aussen','tuer',[98,110],[50,75]);
  const st=KARTE.stationen;
  assert.ok(st.markt.x>=25&&st.markt.x<=31,'Station Markt am Weihnachtsbaum: '+st.markt.x);
  assert.ok(st.theater.x>=132&&st.theater.x<=142,'Station Theater auf dem Gebäude: '+st.theater.x);
});

/* ---- K20 Teil A: das Blatt bei Tschaikowski (vorspielen, wiedererkennen, benennen) ---- */
test('Notenpult: Rätsel benennen (Blumenwalzer), braucht nur den Besuch bei Tschaikowski, Sperrgrund sagt, was fehlt, Umleitung ins Gespräch',()=>{
  const p=pultSoll();
  assert.equal(p.art,'raetsel');assert.equal(p.raetsel.benennen,'walzer');assert.equal(p.raetsel.nachhoeren,true);
  assert.deepEqual(p.braucht,['tsch_blatt1']);assert.equal(p.mit,'notenblatt','seit K23: das Blatt wird mit der Hand aufs Pult gelegt');
  assert.equal(p.blatt,'b1');assert.equal(p.flagge,'blatt1_benannt');
  assert.match(p.sperrgrund,/ganzes Notenblatt/);
  assert.deepEqual(p.leitet,{wenn:['blatt_ganz'],nicht:['tsch_blatt1'],ort:'tsch',knoten:'gefunden'});
  const z=imZimmer();
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'notenpult'),{art:'gespraech',ort:'tsch',knoten:'gefunden',von:'notenpult'});
  const g=ort('arbeitszimmer','tsch').knoten.gefunden;
  assert.match(g.lines.join(' '),/Leg es auf das Notenpult, dann spiele ich es dir vor\./);
  assert.ok(!/Anfang meines Balletts/.test(g.lines.join(' ')),'auf Blatt 1 steht der Blumenwalzer, nicht der Anfang des Balletts');
  WELT.waehle(z,RAEUME,'tsch','gefunden',0);assert.equal(z.flaggen.tsch_blatt1,true);
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult','notenblatt').art,'raetsel','ohne Melodie gehört zu haben');
});
test('Am Pult: summen und vorspielen gehen immer, die Frage bietet nur bekannte Namen, falsch vergleicht, richtig legt Blatt 1 aufs Pult',()=>{
  const z=imZimmer({tsch_blatt1:true});WELT.ausloesen(z,RAEUME,'notenpult','notenblatt'); // ablegen (K23)
  let p=WELT.pult(z,RAEUME,'notenpult',KATALOG);
  assert.deepEqual(p.frage.optionen.map(o=>o.id),['nochmal','spaeter']);
  assert.ok(p.summen.lines.length&&p.vorspielen.lines.length&&p.frage.lines.length);
  for(const m of['marsch','walzer','zuckerfee'])z.flaggen['kennt:'+m]=true;
  p=WELT.pult(z,RAEUME,'notenpult',KATALOG);
  assert.deepEqual(p.frage.optionen.map(o=>o.text),['Marsch','Blumenwalzer','Tanz der Zuckerfee',pultSoll().raetsel.nochmal.text,pultSoll().raetsel.spaeter.text]);
  for(const m of['marsch','zuckerfee']){const r=WELT.benenne(z,RAEUME,'notenpult',KATALOG,m);assert.equal(r.art,'falsch');assert.ok(r.lines.length>=1);
    assert.ok(!/falsch|leider|nein/i.test(r.lines.join(' ')),'kein Tadel: '+r.lines)}
  assert.match(WELT.benenne(z,RAEUME,'notenpult',KATALOG,'spaeter').lines.join(' '),/Stadt/);
  const r=WELT.benenne(z,RAEUME,'notenpult',KATALOG,'walzer');
  assert.equal(r.art,'richtig');assert.match(r.lines.join(' '),/eins, zwei, drei/);assert.equal(r.wissen,'blatt1');
  assert.ok(z.blaetter.includes('b1'),'Blatt 1 liegt auf dem Pult');
  assert.ok(/Blumenwalzer/.test(KATALOG.wissen.blatt1.text)&&/eins, zwei, drei/.test(KATALOG.wissen.blatt1.text));
});
test('Die Namen erfährt das Kind an den Hören-Orten; Tschaikowskis Gespräch setzt kein kennt: und nimmt die Lösung nicht vorweg',()=>{
  const soll={'markt.drehorgel':['marsch',/Marsch/],'buero.spieluhr':['walzer',/Blumenwalzer/],'buchladen.musikdose':['zuckerfee',/Tanz der Zuckerfee/]};
  for(const[k,[m,muster]]of Object.entries(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.equal(o.art,'hoeren');assert.equal(o.melodie,m);assert.equal(o.nennt,true,k);assert.match(o.lines.join(' '),muster,k)}
  for(const[rid,o]of alleOrte())for(const a of antworten(o))assert.ok(!(a.setzt||[]).some(f=>f.startsWith('kennt:')),rid+'.'+o.id+': '+a.text);
  const t=ort('arbeitszimmer','tsch');
  assert.ok(!/eins, zwei, drei/.test(Object.values(t.knoten).map(n=>n.lines.join(' ')).join(' ')),'der Lernkern des Walzers kommt erst am Pult');
  for(const a of t.knoten.melodien.optionen)if(a.weiter)assert.ok((a.braucht||[]).some(f=>f.startsWith('kennt:')),a.text);
});
test('Das Klavier ist keine Sperre mehr: vorher verweist Tschaikowski aufs Pult, danach spielt er den Walzer noch einmal',()=>{
  const k=ort('arbeitszimmer','klavier');
  assert.equal(k.art,'ansehen');assert.equal(k.braucht,undefined);assert.equal(k.mit,undefined);
  const z=imZimmer();
  for(let i=0;i<3;i++){const r=WELT.ausloesen(z,RAEUME,'klavier',null,()=>0);assert.match(r.lines.join(' '),/Notenpult|Pult/);assert.equal(r.spielt,undefined)}
  z.flaggen.blatt1_benannt=true;z.flaggen['kennt:walzer']=true;
  for(let i=0;i<2;i++)assert.equal(WELT.ausloesen(z,RAEUME,'klavier',null,()=>0).spielt,'walzer');
});
test('Pips Hilfe am Pult: allgemein, dann Namen, zuletzt in der Welt verankert (Büro nebenan), ohne die Lösung zu nennen',()=>{
  const h=pultSoll().hinweise;
  assert.equal(h.length,3);assert.match(h[2],/Büro nebenan/);
  assert.ok(!/Blumenwalzer|Walzer|Spieluhr/.test(h.join(' ')),h.join(' | '));
});
test('Suchlauf: Vorspielen geht ohne einen einzigen Hören-Ort, die Lösung braucht genau die Spieluhr',()=>{
  const R=ohneGespraeche(kopie(RAEUME));for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='hoeren');
  const pultOffen=z=>z.flaggen.tsch_blatt1===true&&z.raum==='arbeitszimmer';
  assert.equal(lauf('k20:vorspielen',R,KOMBI,pultOffen).loesbar,true);
  const blatt1=z=>z.blaetter.includes('b1'),ohneB1=(f,n)=>{const R=ohneGespraeche(kopie(RAEUME)),K=kopie(KOMBI);f(R);return lauf(n,R,K,blatt1).loesbar}; // Blatt 1 allein (seit K24 braucht ZIEL auch Blatt 2)
  assert.equal(ohneB1(R=>{R.buero.orte=R.buero.orte.filter(o=>o.id!=='spieluhr')},'k20:ohneSpieluhr'),false,'ohne Spieluhr');
  assert.equal(ohneB1(R=>{R.markt.orte=R.markt.orte.filter(o=>o.id!=='drehorgel');R.buchladen.orte=R.buchladen.orte.filter(o=>o.id!=='musikdose')},'k20:nurSpieluhr'),true,'Drehorgel und Musikdose sind nicht nötig');
});
test('Katalog: jede Melodie hat Klangfassungen aus der Klangwerkstatt (summen, klavier, spieluhr)',()=>{
  for(const[id,m]of Object.entries(MELODIEN)){
    for(const f of['orchester','summen','klavier',...(AKT1_MELODIEN.includes(id)?['spieluhr']:[])])assert.match(m.klang[f],new RegExp('^audio/stuecke/'+id+'/'+id+'-'+f+'-\\d+-\\d+\\.mp3$'),id+'.'+f);
  }
  assert.deepEqual(KATALOG.fragen,[],'K33 (B16): die Fragen nach den Namen der Blätter sind Schritte im Aufgabenbuch (b<n>_benennen)');
});
test('Klangdateien der Klangwerkstatt liegen im Projekt',()=>{
  for(const m of Object.values(MELODIEN))for(const d of Object.values(m.klang))da(d);
});

/* ---- K20 Teil B: Gegenstände ansehen, Blatt 1 selbst zusammensetzen ---- */
test('Blatt 1 besteht aus zwei Stücken: links die Hälfte aus dem Büro (Schlüssel, Taktangabe, Takte 1 bis 7), rechts die vom Markt (Takte 8 bis 16, Schlussstrich)',()=>{
  const k=KOMBI.find(x=>x.id==='b1');
  assert.ok(k);assert.equal(k.ergibt,'notenblatt');assert.equal(k.flagge,'blatt_ganz');assert.equal(k.melodie,'walzer');assert.equal(k.ohneAufwand,true);
  assert.deepEqual(k.stuecke,[{gegenstand:'blatt_b',takte:[1,7],schluessel:true,taktangabe:true},{gegenstand:'blatt_a',takte:[8,16],schluss:true}]);
  assert.equal(k.a,undefined);assert.equal(k.b,undefined);
  const z=WELT.neu(RAEUME,START),b=WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'blatt_b').noten,a=WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'blatt_a').noten;
  const ganz=KATALOG.melodien.walzer.noten;
  assert.deepEqual(b.noten.map(n=>n[0]).slice(0,4),['a4','d5','f#5','g5']);assert.deepEqual(b.noten,ganz.slice(0,b.noten.length));assert.equal(b.noten.length+a.noten.length,ganz.length,'beide Hälften zusammen sind die ganze lange Fassung');
  assert.deepEqual([b.schluessel,b.taktangabe,b.schluss,b.riss],[true,true,false,{links:false,rechts:true}]);
  assert.deepEqual(a.noten,ganz.slice(b.noten.length));assert.deepEqual([a.schluessel,a.schluss,a.riss],[false,true,{links:true,rechts:false}]);
  for(let i=0;i<20;i++)assert.equal(WELT.lageRichtig(KOMBI,'b1',WELT.auslage(KOMBI,'b1',()=>(i*0.37)%1)),false);
  const z9=[0.9,0.1,0.1];let n=0;assert.equal(WELT.lageRichtig(KOMBI,'b1',WELT.auslage(KOMBI,'b1',()=>z9[n++%3])),false,'auch wenn der Zufall die Lösung würfelt');
});
test('Jeder Gegenstand außer dem Stadtplan lässt sich ansehen: ein bis zwei kurze Sätze, nichts verraten; das ganze Blatt summt erst nach dem Zeigen',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  for(const[id,g]of Object.entries(GEGENSTAENDE)){
    if(id==='karte'){assert.equal(g.ansehen,undefined);assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,id),null);continue}
    assert.ok(Array.isArray(g.ansehen)&&g.ansehen.length>=1&&g.ansehen.length<=2,id);
    for(const t of g.ansehen){assert.match(t,/^[EP]\|/);assert.ok(t.length<=120,'zu lang: '+t);assert.ok(!/Blumenwalzer|Walzer|links|rechts|1892/.test(t),'verrät: '+t)}
  }
  assert.deepEqual(GEGENSTAENDE.notenblatt.summen,{wenn:['tsch_blatt1']});
  assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'notenblatt').summen,null);
  z.flaggen.tsch_blatt1=true;assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'notenblatt').summen,'walzer');
  assert.match(GEGENSTAENDE.blatt_b.ansehen.join(' '),/geschwungen/,'die Hälfte mit dem Schlüssel passt zu Pips letzter Stufe');
  assert.ok(!/oben|unten/.test(GEGENSTAENDE.blatt_a.name+GEGENSTAENDE.blatt_b.name),'die Namen verraten die Lage nicht');
});

/* ---- K21: Nachbesserung nach der Prüfung von K18 ---- */
test('Pip an der Bürotür im Foyer: Stufe 1 und 2 deuten nur an, erst Stufe 3 nennt die Tür in der Mitte',()=>{
  const h=ort('foyer','buerotuer').hinweise;
  assert.ok(!/Mitte|Tür in der|Büro/.test(h[0]+' '+h[1]),h[0]+' | '+h[1]);
  assert.match(h[2],/Tür in der Mitte/);assert.match(h[2],/Christbaummarkt/);
});
test('Tschaikowski: kein Wissen über das zerrissene Blatt vorab; „Ich habe etwas gefunden!“ führt zu einem Zwischenknoten, der das ganze Blatt oder ein Stück annimmt',()=>{
  const t=ort('arbeitszimmer','tsch');
  assert.ok(!/zerrissen/.test(t.knoten.hallo.lines.join(' ')),'er weiß es nicht, bevor das Kind etwas zeigt');
  for(const kid of['hallo','wieder']){const a=t.knoten[kid].optionen.filter(a=>a.text==='Ich habe etwas gefunden!');
    assert.equal(a.length,1,kid);assert.equal(a[0].weiter,'fund');assert.deepEqual(a[0].nicht,['blatt2_benannt'],kid);assert.equal(a[0].braucht,undefined,kid)}
  const f=t.knoten.fund;
  const ganz=f.optionen.find(a=>a.weiter==='gefunden'),stueck=f.optionen.find(a=>a.weiter==='stueck');
  assert.deepEqual(ganz.braucht,['blatt_ganz']);assert.equal(stueck.nicht,undefined,'K24: das Stück gilt für jedes Blatt');assert.ok(f.optionen.some(a=>a.ende&&!a.braucht&&!a.nicht));
  const s=t.knoten.stueck.lines.join(' ');
  assert.match(s,/zusammen/);assert.ok(!/Markt|Büro|Papierkorb|Stand|Schublade/.test(s),'verrät nicht, wo: '+s);
  const z=imZimmer();z.tasche=['karte','schluessel','blatt_a'];delete z.flaggen.blatt_ganz;
  const start=WELT.ausloesen(z,RAEUME,'tsch').knoten,i=WELT.knoten(z,RAEUME,'tsch',start).optionen.find(o=>o.text==='Ich habe etwas gefunden!').i;
  const w=WELT.waehle(z,RAEUME,'tsch',start,i);assert.deepEqual(WELT.knoten(z,RAEUME,'tsch',w.weiter).optionen.map(o=>o.text).filter(x=>/Stück|Notenblatt/.test(x)),['Ein zerrissenes Stück Notenblatt.']);
});
test('Die Regel der Anlaufstelle sagt, wo Tschaikowski zu finden ist, ohne das Zehn-Uhr-Tor zu verraten',()=>{
  const k=ort('foyer','tsch_anfang').knoten.karte;
  assert.equal(k.lines.length,2);
  const r=k.lines[1];
  assert.match(r,/^T\|Komm zu mir, sobald du etwas Neues gefunden hast\./);assert.match(r,/Arbeitszimmer/);assert.match(r,/hinter dem Büro/);
  assert.ok(!/zehn|Uhr|zugesperrt/i.test(r),r);
});
test('Die Anfangsszene und die Auftakte von Akt 2 und 3 sind geführt (gefuehrt:true): die Ansicht bietet kein Beenden; nur sie',()=>{
  assert.equal(ort('foyer','tsch_anfang').gefuehrt,true);assert.equal(ort('orchestergraben','dirigent_auftakt').gefuehrt,true,'K28: der Auftakt von Akt 2 ebenso');
  assert.equal(ort('ballettsaal','iwanow_auftakt').gefuehrt,true,'K31: und der von Akt 3');
  for(const[rid,o]of alleOrte())if(!['foyer.tsch_anfang','orchestergraben.dirigent_auftakt','ballettsaal.iwanow_auftakt'].includes(rid+'.'+o.id))assert.equal(o.gefuehrt,undefined,rid+'.'+o.id);
});

/* ---- K22a: Hören-Orte spielen ihre Fassung ---- */
test('Hören-Orte: Spieluhr und Musikdose spielen die Spieluhr-Fassung, die Drehorgel das Orchester; jede Fassung gibt es im Katalog',()=>{
  const soll={'markt.drehorgel':'drehorgel','buero.spieluhr':'spieluhr','buchladen.musikdose':'spieluhr'}; // K23: eigene Drehorgel-Fassung des Marschs
  for(const[k,f]of Object.entries(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.equal(o.fassung||'orchester',f,k);assert.ok(KATALOG.melodien[o.melodie].klang[f],k+': keine Fassung '+f)}
});

/* ---- K22 Teil B1: Türen ganz antippbar, verschlossene Türen sagen wohin und wann ---- */
test('Jeder Ausgang sagt mit fuehrt, wohin er führt; jede Tür ist auf ihrem ganzen Türblatt antippbar',()=>{
  for(const[rid,o]of alleOrte())if(o.art==='ausgang')assert.ok(typeof o.fuehrt==='string'&&o.fuehrt.trim(),rid+'.'+o.id+' ohne fuehrt');
  for(const k of TUEREN){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.ok(o.fuehrt,k);assert.ok(Array.isArray(o.flaeche)&&o.flaeche.length,k+' ohne Fläche');
    const gr=o.flaeche.reduce((s,[x1,y1,x2,y2])=>s+(x2-x1)*(y2-y1),0);assert.ok(gr>=150,k+': Fläche zu klein ('+gr+')')}
  const tuerOhne=alleOrte().filter(([rid,o])=>o.art==='ausgang'&&o.darstellung==='tuer'&&!TUEREN.includes(rid+'.'+o.id));
  assert.deepEqual(tuerOhne.map(([rid,o])=>rid+'.'+o.id),[],'eine Tür fehlt in der Liste');
});
test('Verschlossene Türen sagen, wohin sie führen und wann oder ob man hindurch kann',()=>{
  for(const[rid,o]of alleOrte())if(o.sperrgrund&&o.fuehrt)assert.ok(o.sperrgrund.includes(o.fuehrt),rid+'.'+o.id+': '+o.sperrgrund);
  for(const id of['buehne']){const o=ort('foyer',id),erst=o.reaktionen[0].lines.join(' ');
    assert.ok(erst.includes(o.fuehrt),id);assert.match(erst,/später|Vorstellung|heute|abends|Gleich/,id+': wann? '+erst)}
  assert.match(ort('foyer','buerotuer').sperrgrund,/Büro/);assert.match(ort('foyer','buerotuer').sperrgrund,/zehn Uhr/);
  assert.match(ort('foyer','eingangstuer').sperrgrund,/hinaus|Platz/);
});

/* ---- K22 Teil B2 bis B6: Rückmeldungen aus der Beobachtung eines Kindes ---- */
test('Nussknacker drängen sich nicht vor: höchstens zwei Zeilen, Pip lenkt zurück; ein Instrument sagt, wo man es hört, und hat einen Klang',()=>{
  for(const[rid,[o]]of verstecke()){
    assert.ok(o.lines.length<=2,rid);assert.match(o.lines[o.lines.length-1],/^P\|.*weiter/i,rid+': Pip lenkt zurück');
    for(const t of o.lines)assert.ok(t.length<=150,rid+': zu lang: '+t);
    if(o.lohn.art==='instrument'){assert.match(o.lines.join(' '),/in deiner Tasche/,rid);assert.equal(GEGENSTAENDE[o.lohn.id].instrument,o.lohn.id,rid);const k=KATALOG.instrumente[o.lohn.id].klang;assert.equal(k,'audio/instr/'+o.lohn.id+'.mp3');da(k)}
  }
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  const r=WELT.ausloesen(z,RAEUME,'nuss');assert.equal(r.zeigt,'tasche','die Triangel im Foyer kommt in die Tasche (B1)');assert.ok(z.tasche.includes('triangel'));
});
test('Pip sagt in der Anfangsszene, dass man ihn antippen kann, und der Knoten lässt den Pip-Knopf aufleuchten',()=>{
  const n=ort('foyer','tsch_anfang').knoten.notiz;
  assert.match(n.lines.join(' '),/tipp mich einfach an/);assert.deepEqual(n.leuchtet,['pip']);assert.ok(n.lines.length<=2);
});
test('Tschaikowski gibt bei wiederholten Besuchen ohne Neues einen Rat, passend zum Stand und gestuft',()=>{
  const t=ort('arbeitszimmer','tsch');
  assert.equal(t.rat.ab,3);
  const besuche=(z,n)=>{let r;for(let i=0;i<n;i++)r=WELT.ausloesen(z,RAEUME,'tsch').rat;return r};
  const fall=(tasche,flaggen,reihe)=>{const z=imZimmer(flaggen);z.tasche=tasche;if(!tasche.includes('notenblatt'))delete z.flaggen.blatt_ganz;
    const r=besuche(z,3);assert.equal(r&&r.reihe,reihe,JSON.stringify([tasche,flaggen]));const r2=besuche(z,1);assert.equal(r2.stufe,1,reihe+': beim nächsten Mal genauer');return[r,r2]};
  fall(['karte','schluessel'],{},'kein');fall(['karte','schluessel','blatt_a'],{},'stueck_a');fall(['karte','schluessel','blatt_a','blatt_b'],{},'zusammen');
  fall(['karte','schluessel','notenblatt'],{},'zeigen');fall(['karte','schluessel','notenblatt'],{tsch_blatt1:true},'hoeren');
  const[n1,n2]=fall(['karte','schluessel','notenblatt'],{tsch_blatt1:true,'kennt:walzer':true},'nennen');
  for(const x of t.rat.reihen){assert.ok(x.hinweise.length>=2,x.id);assert.ok(!/Blumenwalzer|Walzer|Papierkorb|Spieluhr|1892/.test(x.hinweise[0]),x.id+': Stufe 1 verrät zu viel: '+x.hinweise[0])}
  const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true,blatt1_benannt:true});assert.equal(besuche(z,4),undefined,'nach dem Blatt kein Rat mehr');
  assert.ok(!PRUEFUNG.wirksameFlaggen(RAEUME).has('rat'),'der Rat ist kein Zug');assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});
test('Beim Fund des zweiten Stücks sagt Pip, dass die Stücke zusammengehören könnten, in jeder Reihenfolge',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  z.raum='buero';z.tasche=['karte'];assert.ok(!WELT.ausloesen(WELT.klon(z),RAEUME,'papierkorb').lines.some(l=>/zusammen/.test(l)),'als erstes Stück nicht');
  z.tasche=['karte','blatt_a'];const b=WELT.ausloesen(WELT.klon(z),RAEUME,'papierkorb').lines;assert.ok(b.some(l=>/^P\|.*zusammen/.test(l)),b.join(' | '));
  z.raum='markt';z.tasche=['karte','blatt_b'];const m=WELT.ausloesen(WELT.klon(z),RAEUME,'stand').lines;assert.ok(m.some(l=>/^P\|.*zusammen/.test(l)),m.join(' | '));
});
test('Der richtige Name: Tschaikowski stellt sich als Pjotr Iljitsch vor, das Notizbuch nennt die deutsche Form Peter',()=>{
  assert.match(knotenText('foyer','tsch_anfang','tsch'),/Ich bin Pjotr Iljitsch Tschaikowski, der Komponist\./);
  assert.match(KATALOG.wissen.anfang.text,/Pjotr Iljitsch Tschaikowski/);assert.match(KATALOG.wissen.anfang.text,/Im Deutschen sagt man oft Peter/);
  assert.ok(!/Peter Tschaikowski/.test(alleOrte().map(([,o])=>zeilen(o)).join('\n')),'gesprochen heißt er Pjotr');
  assert.match(KATALOG.wissen.lebenslauf.text,/Pjotr Iljitsch Tschaikowski/);
});


/* ---- K23: Tasche und Hand ---- */
test('Das Notenblatt verlässt die Tasche beim Ablegen auf dem Pult (vor dem Summen); ohne Blatt in der Hand weist ein Satz auf die Tasche',()=>{
  const p=pultSoll();assert.equal(p.mit,'notenblatt');assert.equal(p.nimmt,true);
  const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true});
  const g=WELT.ausloesen(z,RAEUME,'notenpult',undefined,()=>0,HAND_SAETZE);
  assert.equal(g.art,'gesperrt');assert.equal(g.hatGegenstand,true);assert.match(g.lines[0],/Tasche/);assert.ok(z.tasche.includes('notenblatt'),'nichts von selbst');
  WELT.nimm(z,'notenblatt');const r=WELT.ausloesen(z,RAEUME,'notenpult');
  assert.equal(r.art,'raetsel');assert.equal(r.abgelegt,'notenblatt');assert.ok(!z.tasche.includes('notenblatt'));assert.equal(z.hand,null);
  assert.ok(!ZIEL(z),'Blatt 1 gilt erst nach der richtigen Antwort');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult',KATALOG,'walzer').art,'richtig');assert.ok(z.blaetter.includes('b1'));
});
test('Der Schlüssel bleibt in der Tür zum Arbeitszimmer stecken; niemand braucht ihn danach',()=>{
  const t=ort('buero','tuer');assert.equal(t.nimmt,true);assert.equal(t.mit,'schluessel');
  const brauchen=alleOrte().filter(([,o])=>o.mit==='schluessel').map(([rid,o])=>rid+'.'+o.id);assert.deepEqual(brauchen,['buero.tuer']);
  const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'zehn_uhr'])z.flaggen[f]=true;z.raum='buero';z.tasche=['karte','schluessel'];
  WELT.nimm(z,'schluessel');const r=WELT.ausloesen(z,RAEUME,'tuer');assert.equal(r.raum,'arbeitszimmer');assert.deepEqual(z.tasche,['karte']);
  WELT.ausloesen(z,RAEUME,'treppe');assert.equal(WELT.ausloesen(z,RAEUME,'tuer').raum,'arbeitszimmer','die Tür bleibt offen');
  const h=t.hinweise;assert.ok(!/Hand/.test(h[0]+h[1]),'die Hand erst in Stufe 3');assert.match(h[2],/Hand/);assert.match(h[2],/Schublade/);
});
test('Hand-Sätze: freundlich, ohne Gegenstände zu nennen; die Erzählerin hat je einen Satz vor pip_da',()=>{
  assert.ok(HAND_SAETZE.passt.length>=3&&HAND_SAETZE.tasche.length>=2);
  for(const t of[...HAND_SAETZE.passt,...HAND_SAETZE.tasche]){assert.match(t,/^[EP]\|/);assert.ok(!/Schlüssel|Notenblatt|Stadtplan|dumm|falsch/.test(t),t)}
  for(const t of HAND_SAETZE.tasche)assert.match(t,/Tasche/);
  assert.equal(GEGENSTAENDE.karte.knopf,'karte','der Stadtplan hat einen eigenen Knopf');
});
test('Pip erklärt Tasche und Hand beim ersten Fund, einmal',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.raum='markt';z.tasche=['karte'];
  const a=WELT.ausloesen(z,RAEUME,'stand').lines;assert.ok(a.some(l=>/^P\|.*Tasche.*Hand|^P\|.*Hand.*Tasche/.test(l)),a.join(' | '));
  z.raum='buero';const b=WELT.ausloesen(z,RAEUME,'papierkorb').lines;assert.ok(!b.some(l=>/Hand/.test(l)),'beim zweiten Fund nicht noch einmal');
  const y=WELT.neu(RAEUME,START);for(const f of SZENE)y.flaggen[f]=true;y.raum='buero';y.tasche=['karte'];
  assert.ok(WELT.ausloesen(y,RAEUME,'papierkorb').lines.some(l=>/Hand/.test(l)),'auch wenn das Büro der erste Fund wäre');
});
test('Tasche und Notenblätter im Spiel: das abgelegte Blatt steht im Notizbuch beim Pult, mit Summen; der Stadtplan nicht in der Tasche',()=>{
  const z=imZimmer({tsch_blatt1:true});
  assert.deepEqual(WELT.taschenInhalt(z,GEGENSTAENDE,KOMBI,KATALOG).gegenstaende.map(g=>g.id),['schluessel','notenblatt']);
  assert.deepEqual(WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)[0].wo,{art:'tasche'});
  WELT.ausloesen(z,RAEUME,'notenpult','notenblatt');
  const b=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)[0];
  assert.deepEqual(b.wo,{art:'pult',raum:'arbeitszimmer',ort:'notenpult'});assert.equal(b.summen,'walzer');assert.equal(b.melodie,'walzer');
});

test('Der Marsch hat eine Drehorgel-Fassung, und die Drehorgel spielt sie',()=>{
  assert.equal(KATALOG.melodien.marsch.klang.drehorgel,'audio/stuecke/marsch/marsch-drehorgel-1-16.mp3');da(KATALOG.melodien.marsch.klang.drehorgel);
  assert.equal(ort('markt','drehorgel').fassung,'drehorgel');
});

/* ---- K24c: Blatt 2, der Marsch ---- */
test('Katalog: der Marsch hat 16 Takte (Takt 9 bis 12 wiederholen 1 bis 4), Blatt 2 hat drei Stücke mit Takten',()=>{
  const n=KATALOG.melodien.marsch.noten,takt=i=>{let p=0;return n.filter(x=>{const b=Math.floor((p+1e-9)/8);p+=x[1];return b>=i[0]&&b<=i[1]})};assert.deepEqual(takt([8,11]),takt([0,3]));
  const k=KOMBI.find(x=>x.id==='b2');
  assert.deepEqual(k.stuecke,[{gegenstand:'blatt2_a',takte:[1,4],schluessel:true,taktangabe:true},{gegenstand:'blatt2_b',takte:[5,12]},{gegenstand:'blatt2_c',takte:[13,16],schluss:true}]);
  assert.equal(k.ergibt,'notenblatt2');assert.equal(k.flagge,'blatt2_ganz');assert.equal(k.melodie,'marsch');
  const z=WELT.neu(RAEUME,START),noten=id=>WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,id).noten.noten.map(x=>x[0]);
  assert.deepEqual(noten('blatt2_a').slice(0,5),['d5','r','d5','e5','r']);assert.equal(noten('blatt2_a').length+noten('blatt2_b').length+noten('blatt2_c').length,n.length);assert.equal(noten('blatt2_c').at(-1),'r','der Schluss ist eine Pause');
});
test('Auslöser: nach Blatt 1 beginnt Tschaikowskis Gespräch mit der Richtung für Blatt 2 (auch beim Betreten); vorher sind die Fundorte von Blatt 2 verborgen',()=>{
  const z=nachBlatt1();
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['theater_aussen','plakat_lose']])assert.equal(WELT.sichtbar(z,ort(rid,id)),false,id);
  assert.equal(WELT.eintritt(z,RAEUME),'tsch');
  const r=WELT.ausloesen(z,RAEUME,'tsch');assert.equal(r.knoten,'blatt2');
  assert.match(ort('arbeitszimmer','tsch').knoten.blatt2.lines.join(' '),/Anfang der Geschichte/);
  WELT.waehle(z,RAEUME,'tsch','blatt2',0);assert.equal(z.flaggen.blatt2_suche,true);assert.equal(WELT.eintritt(z,RAEUME),null);
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['theater_aussen','plakat_lose']])assert.equal(WELT.sichtbar(z,ort(rid,id)),true,id);
  assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult2')),true);assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult')),false);
});
test('Stück A: der Buchhändler erzählt die Geschichte (Marie, Clara, Droßelmeier, Mitternacht); erst dann gibt das Buch das Lesezeichen für vier Bilder in der richtigen Reihenfolge',()=>{
  const b=ort('buchladen','buchhaendler'),g=b.knoten.geschichte1.lines.join(' ')+' '+b.knoten.geschichte2.lines.join(' ');
  for(const w of['Weihnachtsabend','Droßelmeier','Marie','Clara','Mitternacht','Mäusekönig','Prinz','verschneiten'])assert.ok(g.includes(w),w);
  assert.ok(b.knoten.hoffmann.optionen.some(a=>a.weiter==='geschichte1'&&(a.braucht||[]).includes('blatt2_suche')));
  const o=ort('buchladen','buch');assert.deepEqual(o.braucht,['gelernt:handlung1']);assert.equal(o.gibt,'blatt2_a');
  assert.deepEqual(o.raetsel.karten.map(k=>k.id),['g_bescherung','g_nussknacker','g_mitternacht','g_prinz']);
  const z=nachBlatt1({blatt2_suche:true});z.raum='buchladen';
  assert.equal(WELT.ausloesen(z,RAEUME,'buch').art,'gesperrt');WELT.gelesen(z,'handlung1');
  assert.equal(WELT.lege(z,RAEUME,'buch',['g_nussknacker','g_bescherung','g_mitternacht','g_prinz']).art,'falsch');
  z.tasche.push('blatt2_c');const r=WELT.lege(z,RAEUME,'buch',['g_bescherung','g_nussknacker','g_mitternacht','g_prinz']);
  assert.equal(r.art,'richtig');assert.ok(z.tasche.includes('blatt2_a'));assert.ok(r.lines.some(l=>/zusammengehören/.test(l)),'das zweite Stück');
  assert.match(KATALOG.wissen.handlung1.text,/Marie/);assert.match(KATALOG.wissen.handlung1.text,/Clara/);
});
test('Stück B: Tschaikowskis Fotoalbum auf dem Klavier, braucht seinen Lebenslauf; vier Bilder seines Lebens',()=>{
  const o=ort('arbeitszimmer','album');assert.deepEqual(o.braucht,['gelernt:lebenslauf']);assert.equal(o.gibt,'blatt2_b');
  assert.deepEqual(o.raetsel.karten.map(k=>k.id),['l_wotkinsk','l_rubinstein','l_ballette','l_auftrag']);
  assert.ok(o.flaeche.some(([x1,y1,x2,y2])=>o.x>=x1&&o.x<=x2&&o.y>=y1&&o.y<=y2));assert.match(o.sperrgrund,/Komponist geworden/);
  const z=nachBlatt1({blatt2_suche:true});assert.equal(WELT.ausloesen(z,RAEUME,'album').art,'gesperrt');
  WELT.gelesen(z,'lebenslauf');assert.equal(WELT.lege(z,RAEUME,'album',['l_wotkinsk','l_rubinstein','l_ballette','l_auftrag']).art,'richtig');assert.ok(z.tasche.includes('blatt2_b'));
});
test('Stück C: das große Plakat nennt Titel, zwei Akte und den Komponisten und sagt, was ein Ballett ist',()=>{
  const p=ort('theater_aussen','plakat').reaktionen[0].lines.join(' ');
  assert.match(p,/Der Nussknacker/);assert.match(p,/Ballett in zwei Akten/);assert.match(p,/Tschaikowski/);assert.match(p,/Geschichte, die getanzt wird/);
});

/* ---- K33d: das lose Plakat (B11) ---- */
const vorDemTheater=(f={})=>{const z=nachBlatt1({blatt2_suche:true,...f});z.raum='theater_aussen';return z};
const PLAKATBILDER=['img/szenen/aussen-theater-plakat-lose.jpg','img/szenen/aussen-theater-ohne-plakat.jpg','img/szenen/plakatwand.jpg','img/szenen/plakatwand-leer.jpg','img/gegenstaende/plakat.jpg','img/gegenstaende/plakat-rolle.webp'];
test('B11: Raumbild je Zustand vor dem Theater (lose Ecke ab blatt2_suche, leere Tafel nach dem Abnehmen) und in der Nahansicht; alle Bilder liegen vor',()=>{
  const z=nachBlatt1();z.raum='theater_aussen';assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/aussen-theater.jpg');
  z.flaggen.blatt2_suche=true;assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/aussen-theater-plakat-lose.jpg');assert.equal(WELT.raumBild(z,RAEUME,'plakatwand'),'img/szenen/plakatwand.jpg');
  z.flaggen.plakat_ab=true;assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/aussen-theater-ohne-plakat.jpg');assert.equal(WELT.raumBild(z,RAEUME,'plakatwand'),'img/szenen/plakatwand-leer.jpg');
  for(const b of PLAKATBILDER)da(b);
});
test('B11: Antippen öffnet die Nahansicht (eigener Raum, nah:true); mit leerer Hand rollt das Kind das Plakat ein, der Fetzen fällt heraus, Pip fragt und gibt ihn; danach ist die Tafel leer',()=>{
  const z=vorDemTheater();
  let r=WELT.ausloesen(z,RAEUME,'plakat_lose');assert.deepEqual([r.art,r.raum],['ausgang','plakatwand']);assert.equal(RAEUME.plakatwand.nah,true);
  assert.equal(WELT.sichtbar(z,ort('plakatwand','fetzen')),false,'der Fetzen steckt noch im Plakat');
  z.tasche.push('schluessel');WELT.nimm(z,'schluessel',GEGENSTAENDE);assert.equal(WELT.ausloesen(z,RAEUME,'plakat',undefined,()=>0,HAND_SAETZE).art,'passt_nicht','mit voller Hand geht es nicht');WELT.zurueck(z);
  r=WELT.ausloesen(z,RAEUME,'plakat',undefined,()=>0,HAND_SAETZE);assert.deepEqual([r.art,r.gibt,r.folgt],['gegenstand','plakat','fetzen']);assert.match(r.lines.join(' '),/rollst das Plakat/);
  assert.ok(z.tasche.includes('plakat')&&z.flaggen.plakat_ab&&!z.tasche.includes('blatt2_c'));assert.equal(WELT.sichtbar(z,ort('plakatwand','plakat')),false);
  assert.equal(WELT.ausloesen(z,RAEUME,'fetzen').art,'raetsel');const g=WELT.geloest(z,RAEUME,'fetzen');
  assert.deepEqual([g.gibt,g.wissen,g.folgt],['blatt2_c','delibes','zurueck']);assert.ok(z.tasche.includes('blatt2_c')&&z.flaggen.plakat_frage);assert.match(g.lines.join(' '),/Notenfetzen/);
  assert.equal(WELT.ausloesen(z,RAEUME,'zurueck').raum,'theater_aussen');assert.deepEqual(z.pos,RAEUME.theater_aussen.eingaenge.plakat);
  assert.equal(WELT.sichtbar(z,ort('theater_aussen','plakat_lose')),false);assert.equal(WELT.sichtbar(z,ort('theater_aussen','tafel')),true);
  assert.match(WELT.ausloesen(z,RAEUME,'tafel').lines.join(' '),/leer/);
});
test('B11: Wer die Nahansicht nach dem Einrollen verlässt, kommt wieder hinein (der Fetzen wartet bei Pip); der Stadtplan führt aus der Nahansicht zurück auf den Platz',()=>{
  const z=vorDemTheater();WELT.ausloesen(z,RAEUME,'plakat_lose');WELT.ausloesen(z,RAEUME,'plakat');WELT.ausloesen(z,RAEUME,'zurueck');
  assert.equal(WELT.sichtbar(z,ort('theater_aussen','plakat_lose')),true);assert.equal(WELT.sichtbar(z,ort('theater_aussen','tafel')),false);
  assert.equal(WELT.ausloesen(z,RAEUME,'plakat_lose').raum,'plakatwand');assert.equal(WELT.sichtbar(z,ort('plakatwand','fetzen')),true);
  assert.equal(WELT.karteHier(RAEUME,z).id,'zurueck');assert.equal(KARTE.raumStation.plakatwand,'theater');
  z.raum='buero';assert.equal(WELT.karteHier(RAEUME,z),null,'ein gewöhnlicher Innenraum bleibt ohne Karte');
});
const PLAKATTEXT='Der Nussknacker Ballett in zwei Akten Musik vom Komponisten von „Schwanensee“ und „Dornröschen“ Mariinski-Theater, Sankt Petersburg, 18. Dezember 1892';
test('B11: Pips Frage: welches Ballett war nicht von Tschaikowski (Coppélia von Delibes); die drei anderen nennt das Plakat; ohne Scheitern (Pip schaut noch einmal hin); drei Hinweisstufen',()=>{
  const o=ort('plakatwand','fetzen'),q=o.raetsel,text=PLAKATTEXT; // der Text steht im Bild img/gegenstaende/plakat.jpg, nicht mehr in den Daten
  assert.equal(q.a[0],'Coppélia');assert.deepEqual(q.a.slice(1).sort(),['Der Nussknacker','Dornröschen','Schwanensee']);
  for(const b of q.a.slice(1))assert.ok(text.includes(b),'das Plakat nennt '+b);assert.ok(!text.includes('Coppélia'));
  assert.match(q.why,/^P\|/);assert.match(q.why,/Schwanensee und Dornröschen/);assert.match(o.nach.join(' '),/Delibes/);assert.match(o.nach.join(' '),/Sankt Petersburg/);
  assert.deepEqual([KATALOG.wissen.delibes.zusatz,/Delibes/.test(KATALOG.wissen.delibes.text),/1884/.test(KATALOG.wissen.delibes.text)],[true,true,true]);
  assert.ok(!/Coppélia.*(gespielt|dirigiert)/.test(KATALOG.wissen.delibes.text),'keine Behauptung, Tschaikowski habe Coppélia gespielt');
  for(const id of['plakat','fetzen'])assert.equal(ort('plakatwand',id).hinweise.length,3,id);
  assert.ok(!/Coppélia|Delibes/.test(o.hinweise.join(' ')),'kein Hinweis verrät die Antwort');
});
test('B11: Das Plakat bleibt als Gegenstand ansehbar: als Rolle in der Tasche, flach, der Text steht im Bild',()=>{
  const z=vorDemTheater();z.tasche.push('plakat');const g=WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'plakat');
  assert.deepEqual(g.schau,{bild:'img/gegenstaende/plakat.jpg'},'der Text steht im Bild');
  assert.ok(g.lines.length>=1&&g.lines.length<=2);
  const t=WELT.taschenInhalt(z,GEGENSTAENDE,KOMBI,KATALOG).gegenstaende.find(x=>x.id==='plakat');assert.equal(t.bild,'img/gegenstaende/plakat-rolle.webp');
  assert.ok(t.aktionen.some(a=>a.art==='ansehen')&&t.aktionen.some(a=>a.art==='hand'));
  assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'schluessel').schau,undefined,'andere Gegenstände haben kein Schaubild');
});
test('B11, alte Stände: wer die alte Frage am Plakat schon beantwortet hat (mit oder ohne Stück C in der Tasche), verliert nichts und bekommt nichts doppelt',()=>{
  const alt=vorDemTheater();alt.erledigt['theater_aussen.plakat2']=true;alt.tasche.push('blatt2_c');
  const m=WELT.migriere(alt,KATALOG);
  assert.deepEqual([m.flaggen.plakat_ab,m.flaggen.plakat_frage,m.erledigt['plakatwand.plakat'],m.erledigt['plakatwand.fetzen'],m.erledigt['theater_aussen.plakat2']],[true,true,true,true,undefined]);
  assert.deepEqual(m.tasche.filter(g=>['plakat','blatt2_c'].includes(g)).sort(),['blatt2_c','plakat']);
  assert.equal(WELT.sichtbar(m,ort('theater_aussen','plakat_lose')),false);assert.equal(WELT.raumBild(m,RAEUME,'theater_aussen'),'img/szenen/aussen-theater-ohne-plakat.jpg');
  m.raum='plakatwand';assert.equal(WELT.ausloesen(m,RAEUME,'fetzen').art,'leer','kein zweites Stück C');assert.equal(m.tasche.filter(g=>g==='blatt2_c').length,1);
  assert.deepEqual(WELT.migriere(m,KATALOG).tasche,m.tasche,'zweimal laden ändert nichts');
  const spaet=nachAkt1();spaet.erledigt['theater_aussen.plakat2']=true; // Blatt 2 längst benannt: Stück C steckt im Blatt
  const n=WELT.migriere(spaet,KATALOG);assert.ok(n.tasche.includes('plakat')&&!n.tasche.includes('blatt2_c')&&n.flaggen.plakat_frage);assert.deepEqual(n.blaetter,spaet.blaetter);
  const neu=vorDemTheater();WELT.ausloesen(neu,RAEUME,'plakat_lose');const k=WELT.migriere(neu,KATALOG);
  assert.ok(!k.flaggen.plakat_ab&&!k.tasche.includes('plakat'),'ein Stand von heute bleibt, wie er ist');
  const offen=vorDemTheater();assert.ok(!WELT.migriere(offen,KATALOG).flaggen.plakat_ab,'wer die alte Frage nie beantwortet hat, spielt den neuen Ablauf');
});
test('Am Pult für Blatt 2: der Marsch, Vergleiche mit Walzer und Zuckerfee, Lernkern Schritte und Weihnachtsfeier',()=>{
  const p=ort('arbeitszimmer','notenpult2');
  assert.equal(p.raetsel.benennen,'marsch');assert.deepEqual(Object.keys(p.raetsel.vergleich).sort(),['walzer','zuckerfee']);
  assert.deepEqual([p.blatt,p.flagge,p.mit,p.nimmt],['b2','blatt2_benannt','notenblatt2',true]);assert.deepEqual(p.braucht,['tsch_blatt2']);
  assert.match(p.nach.join(' '),/eins, zwei, drei, vier/);assert.match(p.nach.join(' '),/Weihnachtsfeier/);
  const z=nachBlatt1({blatt2_suche:true,blatt2_ganz:true,'kennt:marsch':true});z.tasche=['karte','notenblatt2'];
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'notenpult2'),{art:'gespraech',ort:'tsch',knoten:'gefunden2',von:'notenpult2'});
  WELT.waehle(z,RAEUME,'tsch','gefunden2',0);assert.equal(z.flaggen.tsch_blatt2,true);
  WELT.nimm(z,'notenblatt2');assert.equal(WELT.ausloesen(z,RAEUME,'notenpult2').abgelegt,'notenblatt2');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult2',KATALOG,'walzer').art,'falsch');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult2',KATALOG,'marsch').art,'richtig');assert.ok(ZIEL_AKT1(z));
  const nb=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE);assert.deepEqual(nb.map(b=>[b.id,b.wo.art,b.benannt]),[['b1','pult',true],['b2','pult',true]],'beide Blätter liegen auf dem Pult');
});
test('Tschaikowski nimmt das zweite ganze Blatt im Zwischenknoten an; sein Rat kennt den Stand von Blatt 2',()=>{
  const f=ort('arbeitszimmer','tsch').knoten.fund;assert.equal(f.optionen.length,4);
  assert.ok(f.optionen.some(a=>a.weiter==='gefunden2'&&(a.braucht||[]).includes('blatt2_ganz')));
  const z=nachBlatt1({blatt2_suche:true});let r;for(let i=0;i<3;i++)r=WELT.ausloesen(z,RAEUME,'tsch').rat;
  assert.equal(r.reihe,'b2_suchen');
});
test('Suchläufe Blatt 2: jedes Stück ist nötig, die Reihenfolge der drei ist frei, Blatt 2 geht nicht vor Blatt 1',()=>{
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['plakatwand','fetzen']])
    assert.equal(loesbarOhne(R=>{delete R[rid].orte.find(o=>o.id===id).gibt},'k24:ohne:'+id),false,'ohne '+id);
  assert.equal(loesbarOhne(R=>{R.theater_aussen.orte=R.theater_aussen.orte.filter(o=>o.id!=='plakat_lose')},'k33d:ohne:nahansicht'),false,'ohne den Weg in die Nahansicht');
  assert.equal(loesbarOhne(R=>{delete R.plakatwand.orte.find(o=>o.id==='plakat').flagge},'k33d:ohne:einrollen'),false,'ohne das Einrollen fällt kein Fetzen heraus');
  const S=['blatt2_a','blatt2_b','blatt2_c'],R=ohneGespraeche(kopie(RAEUME));
  for(const s of S)assert.equal(lauf('k24:zuerst:'+s,R,KOMBI,z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))).loesbar,true,s+' als erstes Stück');
  assert.equal(lauf('k24:vorB1',R,KOMBI,z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.blatt1_benannt).loesbar,false,'kein Stück von Blatt 2 vor Blatt 1');
});
test('Jede in den Daten genannte Bildkarte liegt als WebP im Projekt',()=>{
  const bilder=[];
  for(const[,o]of alleOrte())if(o.raetsel&&o.raetsel.karten)for(const k of o.raetsel.karten)if(k.bild)bilder.push(k.bild); // Klangstäbe haben kein Bild
  assert.equal(bilder.length,16,'acht Bildkarten zu Blatt 2, vier Kulissen in Akt 2, vier Karten der Geschichte beim Mäusekönig (Akt 4, dieselben Bilder)');
  for(const b of bilder){
    da(b);
    const kopf=fs.readFileSync(path.join(wurzel,b)).subarray(0,12);
    assert.equal(kopf.toString('latin1',0,4)+kopf.toString('latin1',8,12),'RIFFWEBP','keine WebP-Datei: '+b);
  }
});
test('Bildkarten: Schwan und Schloss sind ohne Lesen den Balletten zuzuordnen, die Geschichte ordnet Bescherung vor Nussknacker',()=>{
  const h=ort('arbeitszimmer','album').hinweise[1];
  for(const w of['Schwan','Schloss','Schwanensee','Dornröschen'])assert.ok(h.includes(w),'Hinweisstufe 2 des Albums ohne '+w);
  /* Entscheidung 20.12.2026, Nr. 12: Die Rückmeldung nach einem Fehler gibt Stufen; schon die Hinweise des Buchhändlers ordnen Geschenke vor Nussknacker, nennen die Reihenfolge aber nie ganz */
  const F=ort('buchladen','buch').raetsel.falsch;
  assert.ok(/Geschenke/.test(F[0])&&/Geschenke[^.]*dann[^.]*Nussknacker/i.test(F[1]),'Geschenke vor Nussknacker: '+F);
  for(const f of F)assert.ok(!(/Geschenke/.test(f)&&/Nussknacker/.test(f)&&/Mitternacht/.test(f)&&/Prinz/.test(f)),'nennt die ganze Reihenfolge: '+f);
});
test('Rückmeldung nach einem Fehler: je Fehler die nächste Stufe, die letzte wiederholt sich, der Spielstand bleibt unverändert; keine Stufe nennt die ganze Reihenfolge (Fotoalbum, Buch)',()=>{
  for(const[rid,id,falsch,karten]of[['buchladen','buch',['g_nussknacker','g_bescherung','g_mitternacht','g_prinz'],4],['arbeitszimmer','album',['l_rubinstein','l_wotkinsk','l_ballette','l_auftrag'],4]]){
    const q=ort(rid,id).raetsel;assert.equal(q.falsch.length,3,id+': drei Stufen');assert.equal(q.karten.length,karten);
    const z=nachBlatt1({blatt2_suche:true});z.raum=rid;WELT.gelesen(z,id==='buch'?'handlung1':'lebenslauf');
    const vorher=JSON.stringify(z),zeilen=Array.from({length:5},()=>{const r=WELT.lege(z,RAEUME,id,falsch);assert.equal(r.art,'falsch');assert.equal(r.lines.length,1);return r.lines[0]});
    assert.equal(JSON.stringify(z),vorher,id+': ein Fehler ändert den Spielstand nicht');
    assert.deepEqual(zeilen,[q.falsch[0],q.falsch[1],q.falsch[2],q.falsch[2],q.falsch[2]],id+': Stufen, dann wiederholt sich die letzte');
    for(const f of q.falsch)assert.ok(!/Zähler|helfe|Fehlversuch|\d/.test(f),id+': kein Zähler und kein „Ich helfe dir“: '+f);
  }
});

/* ---- K24d: Ende von Akt 1 ---- */
test('Ende von Akt 1: Tschaikowski fasst zusammen (Ballett, zwei Akte, Märchen, Musik), Notizbuch-Eintrag, Ausblick auf die Probe',()=>{
  const t=ort('arbeitszimmer','tsch'),e=t.knoten.ende1;
  assert.deepEqual(t.start.find(e=>e.knoten==='ende1'),{wenn:['blatt2_benannt'],nicht:['akt1_ende'],knoten:'ende1'});
  const g=e.lines.join(' ');for(const w of['zwei Akten','Märchen','Musik','Orchestergraben'])assert.ok(g.includes(w),w);
  assert.equal(e.wissen,'akt1');assert.match(KATALOG.wissen.akt1.text,/Blumenwalzer/);assert.match(KATALOG.wissen.akt1.text,/Marsch/);
  assert.deepEqual(e.optionen.map(a=>a.setzt),[['akt1_ende']]);
  const z=nachBlatt1({blatt2_suche:true,blatt2_benannt:true,tsch_blatt2:true});z.blaetter=['b1','b2'];
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende1');WELT.waehle(z,RAEUME,'tsch','ende1',0);assert.equal(z.flaggen.akt1_ende,true);
  assert.notEqual(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende1','danach wie gewohnt');
});
test('Die blau-goldene Tür zum Zuschauerraum ist der Übergang: vor dem Ende von Akt 1 zu (mit Auskunft), danach führt sie hinein und meldet einmal akt_ende 1',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  const vor=WELT.ausloesen(z,RAEUME,'zuschauerraum',null);assert.equal(vor.art,'gesperrt');assert.match(vor.sperrgrund,/Zuschauerraum/);assert.equal(vor.akt_ende,undefined);
  z.flaggen.akt1_ende=true;
  const r=WELT.ausloesen(z,RAEUME,'zuschauerraum',null);
  assert.equal(r.art,'ausgang');assert.equal(r.raum,'zuschauerraum');assert.equal(r.akt_ende,1);assert.match(r.lines.join(' '),/erste Akt ist geschafft/);
  z.raum='foyer';assert.equal(WELT.ausloesen(z,RAEUME,'zuschauerraum',null).akt_ende,undefined,'nur beim ersten Mal');
  z.raum='foyer';assert.equal(WELT.ausloesen(z,RAEUME,'ballettsaal',null).art,'gesperrt','der Ballettsaal öffnet erst mit dem Auftrag');
});

/* ---- K26: Ganze Stücke nur im Finale, Orchester nur bei Proben, Klänge gehören an ihren Ort; Instrumente spielen ---- */
test('Katalog: gehoertAls ist die Fassung des Hören-Orts (Marsch Drehorgel, Walzer und Zuckerfee Spieluhr), ausschnitt (Rückfallklang) ist diese Fassung',()=>{
  assert.deepEqual(Object.fromEntries(Object.entries(MELODIEN).filter(([id])=>AKT1_MELODIEN.includes(id)).map(([id,m])=>[id,m.gehoertAls])),{marsch:'drehorgel',walzer:'spieluhr',zuckerfee:'spieluhr'});
  for(const[id,m]of Object.entries(MELODIEN).filter(([id])=>AKT1_MELODIEN.includes(id)))assert.equal(m.ausschnitt,m.klang[m.gehoertAls].replace(/^audio\//,'').replace(/\.mp3$/,''),id);
});
test('Akt 1: kein Ort spielt das Orchester, es gibt noch keine Probe; die Orchesterfassung bleibt im Katalog (für Proben und Tests)',()=>{
  for(const[rid,o]of akt1Orte()){
    assert.equal(o.probe,undefined,rid+'.'+o.id+': in Akt 1 gibt es keine Probe');
    if(o.art==='hoeren')assert.ok(o.fassung&&o.fassung!=='orchester',rid+'.'+o.id+': spielt '+(o.fassung||'orchester (Standard)'));
    assert.ok(!/-orchester-|fassung":"orchester/.test(JSON.stringify(o)),rid+'.'+o.id+' verweist auf eine Orchesterfassung');
  }
  for(const[id,m]of Object.entries(MELODIEN)){assert.ok(m.klang.orchester,id+': Orchesterfassung fehlt im Katalog');da(m.klang.orchester)}
});
test('Notizbuch: kein Eintrag liefert eine Fassung eines Orts (Orchester, Drehorgel, Spieluhr, Klavier); je Melodie nur Notenbild und Summen',()=>{
  const n=WELT.notizbuch(alleFlaggen(),KATALOG,RAEUME),alles=JSON.stringify(n);
  for(const f of['orchester','drehorgel','spieluhr','klavier'])assert.ok(!new RegExp('-'+f+'-').test(alles),'Fassung '+f+' im Notizbuch');
  for(const m of n.melodien){
    assert.equal(m.ausschnitt,undefined,m.id+': ohne ausschnitt zeigt die Ansicht keinen Anhören-Knopf');
    assert.equal('audio/'+m.summen+'.mp3',KATALOG.melodien[m.id].klang.summen,m.id);da('audio/'+m.summen+'.mp3');
  }
});
test('Notizbuch: die Flöte ist ein Melodieinstrument, Triangel und Tamburin tippen mit; erst gesammelt, und nur bei benannten Melodien',()=>{
  const z=alleFlaggen(),m=WELT.notizbuch(z,KATALOG,RAEUME).melodien[0];
  assert.deepEqual(m.spielbarMit,[{id:'glockenspiel',name:'Glockenspiel'},{id:'kontrabass',name:'Kontrabass'},{id:'floete',name:'Querflöte'},{id:'harfe',name:'Harfe'}],'das Klavier zählt nicht, es bleibt bei Tschaikowski');
  assert.deepEqual(m.mittippenMit.map(i=>i.id),['triangel','tamburin','kleinetrommel','becken']);
  delete z.flaggen['instrument:floete'];assert.deepEqual(WELT.notizbuch(z,KATALOG,RAEUME).melodien[0].spielbarMit.map(i=>i.id),['glockenspiel','kontrabass','harfe'],'ohne Flöte die übrigen');
  const f=KATALOG.instrumente.floete;assert.deepEqual([f.art,f.lage,f.umfang],['melodie',0,['c4','c7']]); // K28: Flöte wie notiert (Klangwerkstatt)da(f.bild);da(f.klang);
});
test('Klavier bei Tschaikowski: selbst spielen alle gehörten und benannten Melodien; Tschaikowskis Satz verrät kein Blatt; Spielen ändert nichts',()=>{
  const o=ort('arbeitszimmer','klavier');
  assert.equal(o.spielbar,'klavier');assert.equal(KATALOG.instrumente.klavier.ort,'arbeitszimmer.klavier');
  assert.deepEqual(Object.keys(o.spielsaetze).sort(),Object.keys(KATALOG.melodien).filter(id=>!KATALOG.melodien[id].ohneBlatt&&(!KATALOG.melodien[id].vorlaeufig||id==='chinesisch')).sort(),'jede Melodie mit Blatt (der Chinesische Tanz hat auch vorläufig Noten und einen Satz)');
  for(const[m,l]of Object.entries(o.spielsaetze)){assert.equal(l.length,1,m);assert.match(l[0],/^T\|/);assert.ok(!/Blatt|Pult|Notenblatt/.test(l[0]),m+' verrät das Blatt: '+l[0])}
  const z=WELT.neu(RAEUME,START);z.raum='arbeitszimmer';z.flaggen['gehoert:walzer']=true;z.flaggen['kennt:walzer']=true;
  const vorher=JSON.stringify(z),r=WELT.spielen(z,RAEUME,'klavier',KATALOG);
  assert.deepEqual(r.melodien.map(m=>[m.id,m.name,m.takt]),[['walzer','Blumenwalzer','3/4']]);
  assert.equal(r.instrument,'klavier');assert.equal(JSON.stringify(z),vorher);
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'klavier',null).lines,['T|Am Klavier spiele ich dir gern vor. Leg dein Notenblatt auf das Pult daneben!'],'die Reaktion bleibt');
});

/* ---- K27: Melodieinstrumente bekommt das Kind von Menschen: der Drehorgelspieler schenkt die Flöte ---- */
/* ---- Grischa, der Drehorgelspieler (Entscheidungen 18.12.2026): Bitte, Kennenlernen, Begrüßungen mit Antworten, die seinen Satz aufgreifen; erledigte Fragen verschwinden; das Kind siezt ihn ---- */
const grischa=()=>ort('markt','spieler');
/* ein Gespräch von Hand spielen: Antworten nach Text wählen, Zustand z bleibt der des Kindes; liest Wissen wie die Ansicht */
const spiele=(z,kid,...texte)=>{for(const t of texte){const k=WELT.knoten(z,RAEUME,'spieler',kid);if(k.wissen)WELT.gelesen(z,k.wissen);
    const a=k.optionen.find(o=>o.text===t);assert.ok(a,'Antwort fehlt in '+kid+': '+t+' (da: '+k.optionen.map(o=>o.text).join(' | ')+')');
    const w=WELT.waehle(z,RAEUME,'spieler',kid,a.i);assert.ok(w.ok);kid=w.weiter;if(!kid)return null}return kid};
const GEBEN=['Ja, gern!','Geschafft!','Gern geschehen!','Vielen Dank!','Freut mich, Grischa!'];
const nachGeschenk=(f={})=>{const z=amMarkt(f);spiele(z,WELT.ausloesen(z,RAEUME,'spieler').knoten,...GEBEN);return z};
const optTexte=(z,kid)=>WELT.knoten(z,RAEUME,'spieler',kid).optionen.map(o=>o.text);
const FENSTER={wieder1:{},wieder2:{blatt_ganz:true,tsch_blatt1:true},wieder3:{blatt_ganz:true,tsch_blatt1:true,akt1_ende:true,akt2_ende:true},
  wieder4:{blatt_ganz:true,tsch_blatt1:true,akt1_ende:true,akt2_ende:true,auftrag3:true,akt3_ende:true,auftrag4:true},wieder5:{blatt_ganz:true,tsch_blatt1:true,akt1_ende:true,akt2_ende:true,auftrag3:true,akt3_ende:true,auftrag4:true,akt4_ende:true}};
const besuch=(f,spaeter)=>{const z=nachGeschenk(f);Object.assign(z.flaggen,f);return z};
test('Grischa, erster Kontakt: Er spricht das Kind an und bittet ums Kurbeln, auch ohne dass es die Drehorgel gehört hat; „Später“ ist möglich und die Bitte kommt wieder',()=>{
  const z=amMarkt();
  assert.equal(WELT.ausloesen(z,RAEUME,'spieler').knoten,'bitte');
  const b=WELT.knoten(z,RAEUME,'spieler','bitte');assert.match(b.lines.join(' '),/Finger/);assert.match(b.lines.join(' '),/kurbeln/);
  assert.deepEqual(b.optionen.map(o=>o.text),['Ja, gern!','Später vielleicht.']);
  assert.equal(spiele(z,'bitte','Später vielleicht.'),'spaeter');assert.equal(spiele(z,'spaeter','Bis bald!'),null);
  assert.ok(!z.flaggen['instrument:floete']&&!z.tasche.includes('floete'));
  assert.equal(WELT.ausloesen(z,RAEUME,'spieler').knoten,'bitte','nach „Später“ beginnt das nächste Gespräch wieder mit der Bitte');
  const o=amMarkt({'gehoert:marsch':true,'kennt:marsch':true});assert.equal(WELT.ausloesen(o,RAEUME,'spieler').knoten,'bitte_orgel','wer schon selbst gekurbelt hat, wird darauf angesprochen');
  assert.notEqual(WELT.knoten(o,RAEUME,'spieler','bitte_orgel').lines.join(),b.lines.join(),'nicht wortgleich');
});
test('Grischa: erst die Aufforderung mit dem Taktknopf (eins, zwei, drei, vier: der Marsch steht im Viervierteltakt), danach sein Lob, dann Flöte und Vorstellung (nur der Name, kein Du-Angebot)',()=>{
  assert.equal(KATALOG.melodien.marsch.takt,'4/4');
  const z=amMarkt();let k=WELT.ausloesen(z,RAEUME,'spieler').knoten;
  k=spiele(z,k,'Ja, gern!');assert.equal(k,'drehen');
  const d=WELT.knoten(z,RAEUME,'spieler','drehen');
  assert.deepEqual(d.takt,{melodie:'marsch',fassung:'drehorgel'});assert.match(d.lines[0],/eins, zwei, drei, vier/);assert.ok(!/Genau im Takt|Finger/.test(d.lines.join(' ')),'das Lob kommt erst danach');
  assert.ok(!/Marsch/.test(d.lines.join(' ')),'der Name steht nur an der Drehorgel');
  k=spiele(z,k,'Geschafft!');assert.equal(k,'lob');
  const l=WELT.knoten(z,RAEUME,'spieler','lob');assert.equal(l.takt,undefined);assert.match(l.lines[0],/^D\|Genau im Takt! Jetzt sind meine Finger wieder warm\.$/);
  assert.ok(!z.flaggen['instrument:floete']);
  k=spiele(z,k,'Gern geschehen!');assert.equal(k,'geschenk');assert.equal(z.flaggen['instrument:floete'],true);assert.ok(z.tasche.includes('floete'));
  const g=WELT.knoten(z,RAEUME,'spieler','geschenk');assert.equal(g.zeigt,'tasche');assert.match(g.lines[0],/^D\|.*als Junge/);assert.match(g.lines[1],/steckt in deiner Tasche/);
  k=spiele(z,k,'Vielen Dank!');assert.equal(k,'vorstellung');
  const v=WELT.knoten(z,RAEUME,'spieler','vorstellung').lines.join(' ');
  assert.match(v,/Ich heiße übrigens Grischa/);assert.match(v,/viele Jahre auf diesem Markt/);assert.match(v,/Leute vom Theater kaufen bei mir Mandeln/);
  assert.ok(!/\bDu\b|\bdu\b.*\bzu mir\b|duzen|Sag ruhig/.test(v),'er bietet das Du nicht an');
  assert.match(WELT.knoten(z,RAEUME,'spieler','scharmanka').lines.join(' '),/Scharmanka/);
  assert.deepEqual(WELT.notizbuch(z,KATALOG,RAEUME).melodien,[],'der Mann nennt den Namen des Marschs nicht');
  assert.equal(WELT.ausloesen(z,RAEUME,'spieler').knoten,'wieder1_a','die Bitte kommt nur einmal');
});
test('Grischa und die Drehorgel: auf beiden Wegen hört das Kind den Marsch, erfährt seinen Namen, hat die Flöte und hat_gehoert; nichts wird unerreichbar',()=>{
  const ziel=z=>[z.flaggen['instrument:floete'],z.flaggen['kennt:marsch'],z.flaggen['gehoert:marsch'],z.flaggen.hat_gehoert,z.tasche.includes('floete')];
  const a=nachGeschenk(); // zuerst der Mann
  assert.equal(a.flaggen['kennt:marsch'],undefined,'noch ohne Namen');
  const ra=WELT.ausloesen(a,RAEUME,'drehorgel');assert.equal(ra.art,'hoeren');assert.equal(ra.erstmals,true);assert.match(ra.lines.join(' '),/Marsch/);
  assert.deepEqual(ziel(a),[true,true,true,true,true]);
  const b=amMarkt(); // zuerst die Orgel
  assert.equal(WELT.ausloesen(b,RAEUME,'drehorgel').art,'hoeren');assert.equal(b.flaggen['instrument:floete'],undefined);
  spiele(b,WELT.ausloesen(b,RAEUME,'spieler').knoten,'Ja, gern!','Geschafft!','Gern geschehen!');
  assert.deepEqual(ziel(b),[true,true,true,true,true]);
  assert.equal(WELT.notizbuch(a,KATALOG,RAEUME).melodien.find(m=>m.id==='marsch').name,'Marsch');
  assert.equal(lauf('haupt_akt1',RAEUME,KOMBI,ZIEL_AKT1).loesbar,true);
});
const THEATER=/vom Theater/,SCHLOSS=/Schloss/;
const gruss=z=>WELT.ausloesen(z,RAEUME,'spieler').knoten;
const eilig=(z)=>{const k=spiele(z,gruss(z),'Mir ist warm, ich bin den ganzen Weg gerannt.');assert.match(k,/^eilig_/);return k};
test('Grischa: erst nach dem Kennenlernen die Fragen; drei Zustände des Tipps: (a) Tipp fehlt: Theaterfrage, (b) Tipp gehört, Schloss zu: Nachfrage in eigenen Worten, (c) Schloss offen: nichts mehr zum Gehilfen',()=>{
  for(const k of['bitte','bitte_orgel','spaeter','drehen','lob','geschenk'])assert.ok(!optTexte(amMarkt(),k).some(t=>/Papier|Theater|Schloss/.test(t)),'vor dem Kennenlernen keine Fragen: '+k);
  /* (a) */
  const z=nachGeschenk();assert.match(gruss(z),/^wieder1_a$/);
  let e=eilig(z);assert.equal(e,'eilig_a');
  assert.deepEqual(optTexte(z,e),['Kennen Sie jemanden vom Theater, Grischa?','Haben Sie hier Papier gesehen?','Das verrate ich nicht!'],'erst Theater, dann Papier');
  assert.equal(spiele(z,e,'Kennen Sie jemanden vom Theater, Grischa?'),'gehilfe');
  assert.deepEqual(optTexte(z,'gehilfe'),['Danke für den Tipp, Grischa!']);
  assert.equal(spiele(z,'gehilfe','Danke für den Tipp, Grischa!'),null);assert.equal(z.flaggen['gelernt:tipp_gehilfe'],true);
  /* (b) Nachfrage in eigenen Worten, mit neu formulierter Antwort; die weitere Nachfrage gleich danach, nicht beim nächsten Besuch */
  assert.equal(gruss(z),'wieder1_b');e=eilig(z);assert.equal(e,'eilig_b');
  assert.deepEqual(optTexte(z,e),['Ich komme beim Schloss im Büro nicht weiter, Grischa.','Haben Sie hier Papier gesehen?','Das verrate ich nicht!']);
  assert.ok(!optTexte(z,e).some(t=>THEATER.test(t)),'die Theaterfrage nicht noch einmal');
  assert.equal(spiele(z,e,'Ich komme beim Schloss im Büro nicht weiter, Grischa.'),'tipp2');
  const t1=WELT.knoten(z,RAEUME,'spieler','tipp2').lines.join(' '),t0=WELT.knoten(z,RAEUME,'spieler','gehilfe').lines.join(' ');
  assert.notEqual(t1,t0);assert.ok(!/Hausnummer/.test(t1),'neu formuliert, nicht wiederholt');
  assert.deepEqual(optTexte(z,'tipp2'),['Das hilft mir noch nicht weiter, Grischa.','Danke, Grischa!']);
  assert.equal(spiele(z,'tipp2','Das hilft mir noch nicht weiter, Grischa.'),'tipp3');
  assert.notEqual(WELT.knoten(z,RAEUME,'spieler','tipp3').lines.join(' '),t1);spiele(z,'tipp3','Danke, Grischa!');
  assert.ok(!optTexte(z,eilig(z)).some(t=>THEATER.test(t)||SCHLOSS.test(t)),'beide Nachfragen sind beantwortet: keine dritte Wahl');
  /* (c) Schloss offen: alles zum Gehilfen ist weg, auch ohne Tipp */
  const o=nachGeschenk({'geklaert:jahr1892':true});assert.equal(gruss(o),'wieder1_c');
  assert.ok(!optTexte(o,'vorstellung').some(t=>THEATER.test(t)||SCHLOSS.test(t)));
  assert.ok(!optTexte(o,eilig(o)).some(t=>THEATER.test(t)||SCHLOSS.test(t)));
  const o2=nachGeschenk({'geklaert:jahr1892':true,'gelernt:tipp_gehilfe':true});assert.equal(gruss(o2),'wieder1_c');
  /* Zustände b1 und b2 gibt es nur mit offenem Schloss nicht: bei offenem Schloss jedes Gelernte egal */
  /* Vorstellung: Theaterfrage nur im Zustand (a) */
  const v=amMarkt();spiele(v,gruss(v),'Ja, gern!','Geschafft!','Gern geschehen!','Vielen Dank!');
  assert.deepEqual(optTexte(v,'vorstellung'),['Kennen Sie jemanden vom Theater, Grischa?','Haben Sie hier Papier gesehen, Grischa?','Wie heißt Ihre Drehorgel?','Freut mich, Grischa!']);
  spiele(v,'vorstellung','Kennen Sie jemanden vom Theater, Grischa?','Danke für den Tipp, Grischa!');
  assert.ok(!optTexte(v,'vorstellung').some(t=>THEATER.test(t)),'schon gehört: weg');
  /* Papier: nur einmal mit Auskunft, danach weg; nur eine Nachfrage in eigenen Worten, die gleich folgt; nach dem Fund weg */
  const p=nachGeschenk();e=eilig(p);assert.equal(spiele(p,e,'Haben Sie hier Papier gesehen?'),'blatt');
  assert.deepEqual(optTexte(p,'blatt'),['Ich finde den Stand nicht, Grischa.','Danke, Grischa!']);
  assert.equal(spiele(p,'blatt','Ich finde den Stand nicht, Grischa.'),'blatt2');
  const b2=WELT.knoten(z,RAEUME,'spieler','blatt2');assert.notEqual(b2.lines.join(' '),WELT.knoten(z,RAEUME,'spieler','blatt').lines.join(' '));
  assert.ok(!/rechts|unter dem Stand|links/.test(b2.lines.join(' ')),'nie deutlicher als Pips zweite Stufe');
  spiele(p,'blatt2','Danke, Grischa!');
  assert.ok(!optTexte(p,eilig(p)).some(t=>/Papier/.test(t)),'die Papierfrage ist erledigt');
  const w=nachGeschenk({zehn_uhr:true});assert.ok(!optTexte(w,eilig(w)).some(t=>/Papier/.test(t)),'Blatt gefunden: keine Papierfrage');
  assert.deepEqual(optTexte(nachGeschenk({zehn_uhr:true}),'blatt').filter(t=>/Stand/.test(t)),[],'Blatt gefunden: auch keine Nachfrage zum Stand');
});
test('Grischa: der Tipp ist Hilfe und keine Voraussetzung; wer ihn nicht fragt, verpasst nichts am Hauptweg',()=>{
  for(const[rid,o]of alleOrte()){const bed=[...(o.braucht||[]),...((o.zeige||{}).wenn||[]),...((o.zeige||{}).nicht||[])];
    assert.ok(!bed.includes('gelernt:tipp_gehilfe'),rid+'.'+o.id)}
  assert.ok(!ohneGespraeche(kopie(RAEUME)).markt.orte.some(o=>o.id==='spieler'));
  assert.equal(loesbarOhne(()=>{},'grischa'),true,'ohne sein Gespräch bleibt das Spiel lösbar');
  /* gewollt (18.12.2026): Theaterfrage und Nachfragen hängen an gelernt:tipp_gehilfe und geklaert:jahr1892; der Suchlauf wird größer (9686 auf 19370 Zustände) */
  const W=PRUEFUNG.wirksameFlaggen(RAEUME);assert.ok(W.has('gelernt:tipp_gehilfe')&&W.has('geklaert:jahr1892'));
  const flaggen=new Set(antworten(grischa()).flatMap(a=>[...(a.setzt||[]),...(a.braucht||[]),...(a.nicht||[])]));
  assert.deepEqual([...flaggen].filter(f=>f.startsWith('g_')),[],'keine eigene Flagge (sie bräuchte einen Eintrag in tools/drehbuch.js und verdoppelte den Suchlauf)');
});
test('Grischa, spätere Besuche: je Stand ein Gruß; jede Begrüßung hat Antworten, die seinen Satz aufgreifen und ins Thema führen; jedes Thema genau einmal; zuletzt bleibt „Ich muss gleich weiter“',()=>{
  const GRUSS={wieder1:/Kalt heute/,wieder2:/strahlst/,wieder3:/viel erlebt/,wieder4:/in der Luft/,wieder5:/summt/};
  for(const[n,f]of Object.entries(FENSTER)){
    const z=nachGeschenk();Object.assign(z.flaggen,f);
    if(n>='wieder3')z.flaggen['geklaert:jahr1892']=true;
    const k=gruss(z);assert.ok(k.startsWith(n),n+' ≠ '+k);
    assert.match(WELT.knoten(z,RAEUME,'spieler',k).lines.join(' '),GRUSS[n],n);
    const o=WELT.knoten(z,RAEUME,'spieler',k).optionen,rohe=grischa().knoten[k].optionen,themen=o.filter(a=>rohe[a.i].weiter&&!rohe[a.i].immer&&!THEATER.test(a.text)&&!SCHLOSS.test(a.text));
    assert.ok(themen.length>=1,n+': keine Antwort, die auf seinen Satz eingeht');
    assert.ok(o.some(a=>/gleich weiter/.test(a.text)),n+': „Ich muss gleich weiter“');
    assert.ok(o.length<=4);
    for(const t of themen){let kk=spiele(z,k,t.text);while(kk){const kn=WELT.knoten(z,RAEUME,'spieler',kk);kk=spiele(z,kk,kn.optionen[0].text)}}
    const rest=optTexte(z,gruss(z));
    for(const t of themen)assert.ok((n==='wieder1'&&/gerannt/.test(t.text))||!rest.includes(t.text),n+': besprochen, kommt nicht wieder: '+t.text); // „gerannt“ führt zu Theater, Schloss und Papier, getestet im Test davor
    assert.ok(rest.some(t=>/gleich weiter/.test(t)),n+': der freundliche Wechsel bleibt');
  }
  /* Theaterfrage, Nachfragen und Papier nur dort, wo sie passen: früh (gerannt) und beim Strahlen (vor dem Fund des Schlosses); ab Akt 2 ist das Schloss offen */
  for(const n of['wieder3','wieder4','wieder5'])for(const[kid,nd]of Object.entries(grischa().knoten))if(kid.startsWith(n))assert.ok(!nd.optionen.some(a=>THEATER.test(a.text)||SCHLOSS.test(a.text)),kid);
  const z2=nachGeschenk();Object.assign(z2.flaggen,FENSTER.wieder2);delete z2.flaggen['geklaert:jahr1892'];assert.equal(gruss(z2),'wieder2_a');
  assert.ok(optTexte(z2,'wieder2_a').includes('Kaufen auch Leute vom Theater bei Ihnen ein, Grischa?'),'passt zu „Du strahlst ja richtig!“');
  spiele(z2,'wieder2_a','Kaufen auch Leute vom Theater bei Ihnen ein, Grischa?','Danke für den Tipp, Grischa!');
  assert.equal(gruss(z2),'wieder2_b');assert.ok(optTexte(z2,'wieder2_b').includes('Nur halb: Das Zahlenschloss im Büro klemmt noch.'));
  assert.ok(!optTexte(z2,'wieder2_b').some(t=>THEATER.test(t)));
  spiele(z2,'wieder2_b','Nur halb: Das Zahlenschloss im Büro klemmt noch.','Danke, Grischa!');
  assert.ok(!optTexte(z2,'wieder2_b').some(t=>THEATER.test(t)||SCHLOSS.test(t)),'die Nachfrage ist beantwortet');
  z2.flaggen['geklaert:jahr1892']=true;assert.equal(gruss(z2),'wieder2_c');
  /* ab dem Ende von Akt 1 ist das Schloss in jedem erreichbaren Zustand offen */
  assert.ok(hauptAlle().every(z=>!z.flaggen.akt1_ende||z.flaggen['geklaert:jahr1892']),'akt1_ende ohne offenes Schloss');
  /* Walze nur, wenn sie da ist (auftrag3); Aufführung nicht mehr nach akt4_ende; was das Kind behauptet, steht in seinen Bedingungen */
  const z3=nachGeschenk();Object.assign(z3.flaggen,FENSTER.wieder3,{'geklaert:jahr1892':true});delete z3.flaggen.auftrag3;
  assert.ok(!optTexte(z3,gruss(z3)).some(t=>/Walze/.test(t)),'die Walze gibt es noch nicht');
  Object.assign(z3.flaggen,{auftrag3:true});assert.ok(optTexte(z3,gruss(z3)).some(t=>/Walze/.test(t)));
  spiele(z3,gruss(z3),'Stimmt! Im Theater wird schon getanzt.','Ja, und wie!');assert.ok(!optTexte(z3,gruss(z3)).includes('Stimmt! Im Theater wird schon getanzt.'),'besprochen');
  const z5=nachGeschenk();Object.assign(z5.flaggen,FENSTER.wieder5,{'geklaert:jahr1892':true});assert.ok(!optTexte(z5,gruss(z5)).some(t=>/bald ist es so weit/.test(t)));
  const BEHAUPTET=[[/Tschaikowski!/,'tsch_blatt1'],[/ganzes Notenblatt/,'blatt_ganz'],[/Im Theater wird schon getanzt/,'akt2_ende'],[/neue Walze/,'auftrag3'],[/Aufführung gesehen/,'akt4_ende']];
  for(const[kid,n]of Object.entries(grischa().knoten))for(const a of n.optionen)for(const[re,f]of BEHAUPTET)if(re.test(a.text))assert.ok((a.braucht||[]).includes(f),kid+': „'+a.text+'“ behauptet etwas ohne Bedingung '+f);
  /* Nachfragen behaupten nur, was gilt: Das Schloss ist zu */
  for(const[kid,n]of Object.entries(grischa().knoten))for(const a of n.optionen)if(/Schloss/.test(a.text))assert.ok((a.nicht||[]).includes('geklaert:jahr1892'),kid+': Schloss-Nachfrage ohne „Schloss zu“');
});
test('Grischa: Das Kind siezt ihn (mit Vornamen, nicht in jeder Antwort), er duzt das Kind; keine Antwort des Kindes sagt du, dir, dich oder dein',()=>{
  const s=grischa();let mitName=0,alle=0;
  for(const[kid,n]of Object.entries(s.knoten)){
    for(const a of n.optionen){alle++;assert.ok(!/\b(du|dir|dich|dein\w*|Du|Dir|Dich|Dein\w*)\b/.test(a.text),kid+': Antwort duzt: '+a.text);if(/Grischa/.test(a.text))mitName++;
      assert.ok(!/Grischa.*Grischa/.test(a.text),'der Name nur einmal: '+a.text)}
    for(const t of n.lines)if(t.startsWith('D|'))assert.ok(!/\bSie\b|\bIhnen\b|\bIhre\w*\b/.test(t),kid+': Grischa siezt nicht: '+t)}
  assert.ok(mitName/alle<0.7&&mitName/alle>0.2,'der Vorname kommt vor, aber nicht in jeder Antwort: '+mitName+' von '+alle);
  assert.ok(antworten(s).some(a=>/\bSie\b|\bIhre?\b/.test(a.text)),'das Kind sagt Sie');
});
test('Grischa: Texte kurz und warm, Sprecher D, P, E, nichts „leicht“ oder „schwer“, höchstens vier Antworten, jeder Knoten hat einen Ausgang, keine Sackgasse',()=>{
  const s=grischa();
  for(const[kid,n]of Object.entries(s.knoten)){
    assert.ok(n.lines.length<=2,kid);
    for(const t of[...n.lines,...(n.verweis||[])]){assert.match(t,/^[DPE]\|/,kid+': '+t);
      const satz=t.slice(2).split(/(?<=[.!?])\s+/).filter(Boolean);assert.ok(satz.length<=2,kid+': mehr als zwei Sätze in einer Sprechblase: '+t)}
    assert.ok(n.optionen.some(a=>!a.braucht&&!a.nicht),kid+': keine Antwort ohne Bedingung');
    assert.ok(n.optionen.length<=4&&n.optionen.every(a=>a.ende||a.weiter),kid);
    for(const a of n.optionen)assert.ok(a.text.length<=60,a.text)}
  assert.ok(!/leicht|schwer|einfach/i.test(zeilen(s)),'kein Satz nennt etwas leicht oder schwer');
  assert.equal(RAEUME.markt.fertig,false);
});
test('Grischa: Mandeln und die Scharmanka; die Leerklicks am Markt wiederholen die Mandeln nicht',()=>{
  const t=zeilen(grischa());assert.ok((t.match(/Mandeln/g)||[]).length<=2);assert.match(t,/Scharmanka/);assert.match(t,/Walze mit kleinen Stiften/);
});
test('Regel: kein Versteck schenkt ein Melodieinstrument; die Flöte kommt nur vom Drehorgelspieler',()=>{
  for(const[rid,o]of alleOrte())if(o.art==='versteck'&&o.lohn.art==='instrument')assert.equal(KATALOG.instrumente[o.lohn.id].art,'schlag',rid);
  const geber=alleOrte().filter(([,o])=>antworten(o).some(a=>(a.setzt||[]).includes('instrument:floete'))).map(([rid,o])=>rid+'.'+o.id);
  assert.deepEqual(geber,['markt.spieler']);
});
test('Suchlauf: die Flöte ist schon vor dem Fund am Marktstand zu haben; sie ändert die Lösbarkeit nicht',()=>{
  const R=ohneGespraeche(kopie(RAEUME),false);R.markt.orte=RAEUME.markt.orte.map(kopie);
  assert.equal(lauf('k27:floete_vor_stand',R,KOMBI,z=>z.flaggen['instrument:floete']===true&&!z.erledigt['markt.stand']).loesbar,true);
  const ohne=kopie(RAEUME);ohne.markt.orte.find(o=>o.id==='spieler').start.shift();
  assert.equal(lauf('k27:ohne_floete',ohne,KOMBI,ZIEL).loesbar,true,'ohne die Bitte bleibt das Spiel lösbar');
});

/* ---- Auftrag „Plakat“ (17.12.2026): Nussknacker und Clara statt Ballerina, Notenstück fällt, Pip hebt es auf, Bildfolgen und einrollen als Daten ---- */
const zeilenText=o=>JSON.stringify(o);
test('Plakat: keine Ballerina und keine Tänzerin auf dem Plakat; der Nussknacker mit Clara vor dem Weihnachtsbaum; der Wortlaut auf dem Plakat bleibt',()=>{
  const gross=ort('theater_aussen','plakat'),t=zeilenText([gross.reaktionen,gross.sonst,GEGENSTAENDE.plakat.ansehen]);
  assert.ok(!/Ballerina|Tänzerin|Zehenspitzen/.test(t),t);assert.match(t,/Nussknacker/);assert.match(t,/Clara/);assert.match(t,/Weihnachtsbaum/);
  const p=gross.reaktionen[0].lines.join(' ');assert.match(p,/Der Nussknacker, ein Ballett in zwei Akten, mit Musik von Tschaikowski\./); // vorgelesen (Durchsicht 19.12.2026), das Bild trägt „Musik: P. Tschaikowski“
  assert.ok(!('oben'in GEGENSTAENDE.plakat.schau)&&!('unten'in GEGENSTAENDE.plakat.schau),'der Text steht im Bild');
  assert.equal(RAEUME.theater_aussen.fertig,false);assert.equal(RAEUME.plakatwand.fertig,false);
});
test('Plakat: Beim Einrollen fällt das Notenstück zu Boden, Pip hebt es auf und gibt es erst nach der richtigen Antwort her',()=>{
  const e=ort('plakatwand','plakat'),f=ort('plakatwand','fetzen'),t=e.lines.join(' ');
  assert.match(t,/zu Boden/);assert.match(f.cap,/Pip/);assert.ok(/heb|hebe/.test(t),'Pip hebt es auf');assert.ok(!e.gibt||e.gibt==='plakat','das Einrollen gibt nur das Plakat');
  assert.equal(f.gibt,'blatt2_c','erst die Antwort gibt das Stück');assert.match(f.nach.join(' '),/Hier, bitte/);
  const z=vorDemTheater();WELT.ausloesen(z,RAEUME,'plakat_lose');WELT.ausloesen(z,RAEUME,'plakat',undefined,()=>0,HAND_SAETZE);
  assert.ok(!z.tasche.includes('blatt2_c'),'nach dem Einrollen hat Pip das Stück');WELT.ausloesen(z,RAEUME,'fetzen');WELT.geloest(z,RAEUME,'fetzen');assert.ok(z.tasche.includes('blatt2_c'));
});
test('Plakat, Regel 15: die Antwort auf eine falsche Frage gehört zum Rätsel, ohne Sonderhilfe: kein „Ich helfe“, kein „noch einmal“, kein Zähler',()=>{
  const f=ort('plakatwand','fetzen'),why=f.raetsel.why;
  assert.ok(!/helf|noch einmal|nochmal|versuch|Versuch|Moment|doch|\d/.test(why),why);assert.match(why,/Schwanensee und Dornröschen/);
  assert.equal(f.raetsel.zaehler,undefined);assert.equal(f.hinweise.length,3);
});
const bildDa=f=>assert.ok(fs.existsSync(path.join(__dirname,'..',f)),'Datei fehlt: '+f);
test('Plakat: bildfolge am Raumzustand (lose Ecke), einrollen an der Nahansicht und bildfolge für Pip mit dem Stück, mit den vereinbarten Werten; die Bilder liegen vor',()=>{
  const b=RAEUME.theater_aussen.bilder.find(x=>x.bild==='img/szenen/aussen-theater-plakat-lose.jpg');
  assert.deepEqual(b.bildfolge,{bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200});
  assert.deepEqual(b.nicht,['plakat_ab'],'nur solange das Plakat lose hängt');
  assert.deepEqual(ort('plakatwand','plakat').einrollen,{px:[440,146,400,510],fetzen:[645,408]});
  assert.deepEqual(ort('plakatwand','fetzen').bildfolge,{bild:'img/anim/pip-fetzen.webp',bilder:8,folge:[0,1,2,3,4,5,6,7],takt:125,pause:0});
  for(const f of['img/anim/plakat-ecke-theater.webp','img/anim/pip-fetzen.webp'])bildDa(f);
  for(const[,r]of Object.entries(RAEUME)){for(const x of r.bilder||[])if(x.bildfolge)bildDa(x.bildfolge.bild);for(const o of r.orte)if(o.bildfolge)bildDa(o.bildfolge.bild)}
});

/* ---- Grischa sagt dem Kind nie, dass es etwas schon weiß; keine Wahl führt zweimal zur selben Auskunft (Entscheidung 18.12.2026) ---- */
test('Grischa: keine Zeile sagt dem Kind, dass es etwas schon weiß oder schon gefragt hat',()=>{
  const SCHON=/schon (erzählt|gesagt|gefragt|gehört|besprochen|bekannt)|habe ich dir (schon|doch)|hab ich dir (schon|doch)|kennst du (das |ihn |sie |den \w+ )?schon[.!]|das weißt du|weißt du (doch|ja) schon|steht (bestimmt |ja |doch )?in deinem Notizbuch|schau in dein Notizbuch|wie gesagt|noch einmal erzählt|das hatten wir|von mir schon|schon von mir/i;
  const s=grischa();
  for(const[kid,n]of Object.entries(s.knoten))for(const t of[...n.lines,...(n.verweis||[])])assert.ok(!SCHON.test(t),kid+': '+t);
  for(const[kid,n]of Object.entries(s.knoten))assert.equal(n.verweis,undefined,kid+': kein verweis');
  assert.ok(!SCHON.test(zeilen(s)));
});
test('Grischa im Suchlauf der Gespräche: In keinem erreichbaren Zustand führt eine Wahl des Kindes zu einer Auskunft, die es schon gehört hat (außer „Ich muss gleich weiter“ und dem Gruß)',()=>{
  const s=grischa(),starts=new Set(s.start.map(e=>e.knoten)),gk=(z,kid)=>(z.gesehen['markt.spieler']||[]).includes('k:'+kid);
  const FLAG={};for(const[n,f]of Object.entries(FENSTER))FLAG[n]=f;
  const varianten=[{},{zehn_uhr:true},{'gelernt:tipp_gehilfe':true},{'geklaert:jahr1892':true},{'geklaert:jahr1892':true,zehn_uhr:true}];
  let zustaende=0;
  for(const[fn,f]of Object.entries(FENSTER))for(const v of varianten){
    const z0=nachGeschenk();Object.assign(z0.flaggen,f,v);
    const gesehenKeys=new Set(),stack=[[z0,null,0]];
    while(stack.length){
      const[z,kid0,besuche]=stack.pop();let kid=kid0;
      if(kid===null){if(besuche>=6)continue;kid=WELT.ausloesen(z,RAEUME,'spieler').knoten}
      const key=JSON.stringify([Object.keys(z.flaggen).sort(),(z.gesehen['markt.spieler']||[]).slice().sort(),kid,Math.min(besuche,6)]);
      if(gesehenKeys.has(key))continue;gesehenKeys.add(key);zustaende++;
      const k=WELT.knoten(z,RAEUME,'spieler',kid);if(k.wissen)WELT.gelesen(z,k.wissen);
      const knoten=s.knoten[kid];
      assert.ok(k.optionen.length>=1,fn+': '+kid+': keine Antwort');
      for(const o of k.optionen){
        const a=knoten.optionen[o.i];
        /* ein Frageknoten (eilig_*) darf noch einmal kommen, solange er eine offene Frage hat; jeder andere Knoten ist eine Auskunft */
        const offen=a.weiter&&WELT.knoten(z,RAEUME,'spieler',a.weiter).optionen.some(q=>{const r=s.knoten[a.weiter].optionen[q.i];return r.weiter&&!r.immer&&!starts.has(r.weiter)&&!gk(z,r.weiter)});
        if(a.weiter&&!a.immer&&!starts.has(a.weiter)&&!offen)assert.ok(!gk(z,a.weiter),fn+' '+JSON.stringify(v)+': '+kid+' „'+a.text+'“ führt zu schon Gehörtem ('+a.weiter+')');
        const c=WELT.klon(z),w=WELT.waehle(c,RAEUME,'spieler',kid,o.i);assert.ok(w.ok);
        stack.push(w.weiter?[c,w.weiter,besuche]:[c,null,besuche+1]);
      }
    }
  }
  assert.ok(zustaende>200,'zu wenige Gesprächszustände geprüft: '+zustaende);
});
