/* Raum-Tests: Akt 4 (K35, Entwurf docs/superpowers/specs/2026-12-16-akt4-ablauf.md). Der Hauptlauf hält am Ende von Akt 2, Akt 3 am Ende von Akt 3;
   Akt 4 hat einen eigenen Suchlauf ab einem Stand am Ende von Akt 3 (Ziel: alle acht Blätter benannt, akt4_ende). */
const{GEGENSTAENDE,test,assert,PRUEFUNG,WELT,RAEUME,KOMBI,KATALOG,KARTE,LEER,AKTE,FIGUREN,hauptAlle,da,alleOrte,AKT4,akt4Ort,ort,zeilen,knoten,MASSSTAB}=require('./raeume-hilfen.js');
const ZIEL_AKT4=AKTE[3].ziel;

const einmal=f=>{let r;return()=>r===undefined?(r=f()):r};
const lauf3=einmal(()=>PRUEFUNG.loesbar(RAEUME,KOMBI,WELT.klon(hauptAlle().find(z=>z.flaggen.akt2_ende)),z=>!!z.flaggen.akt3_ende,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt3_ende}));
const endeAkt3=()=>WELT.klon(lauf3().alle.find(z=>z.flaggen.akt3_ende));
const lauf4=einmal(()=>PRUEFUNG.loesbar(RAEUME,KOMBI,endeAkt3(),z=>!!z.flaggen.akt4_ende&&ZIEL_AKT4(z),{karte:KARTE,max:50000,alle:true}));
const AKT4_ORTE=()=>alleOrte().filter(([rid,o])=>akt4Ort(rid+'.'+o.id)).map(([rid,o])=>rid+'.'+o.id);
/* ein Gespräch mit der ersten sichtbaren Antwort bis zum Ende führen */
const sprich=(z,id,wahl=0)=>{let k=WELT.ausloesen(z,RAEUME,id).knoten,n=0;while(k&&n++<30){const kn=WELT.knoten(z,RAEUME,id,k);if(kn.wissen)WELT.gelesen(z,kn.wissen);const a=WELT.waehle(z,RAEUME,id,k,wahl);if(a.ende)return a;k=a.weiter}return null};
const imGraben=()=>{const z=endeAkt3();z.raum='orchestergraben';return z};

test('Akt 4: zwei neue Räume ohne Aufnahmen, mit Maßstab, eigenem Bild und Leerklicks; beide gehören zur Station Theater; der Akt ist freigegeben (seit 0.21.0-alpha)',()=>{
  for(const rid of AKT4){const r=RAEUME[rid];assert.equal(r.fertig,false,rid);assert.equal(r.massstab,MASSSTAB[rid],rid);da(r.bild);assert.equal(r.weiter.length,3,rid);assert.equal(KARTE.raumStation[rid],'theater',rid);assert.ok(LEER[rid].length>=4,rid)}
  assert.deepEqual(AKTE[3].raeume,AKT4);assert.equal(AKTE[3].akt,4);assert.equal(AKTE[3].freigegeben,true,'Akt 4 ist freigegeben');assert.equal(AKTE[3].ziel,ZIEL_AKT4);
  assert.ok(!AKTE[3].ausblick.join(' ').includes('Orchestergraben'));
  for(const rid of AKT4)for(const o of RAEUME[rid].orte)assert.equal(o.akt,undefined,rid+'.'+o.id+': in einem Raum von Akt 4 trägt kein Ort akt');
});
test('Akt 4 beginnt nicht vor dem Ende von Akt 3: im Hauptlauf und im Suchlauf von Akt 3 kommt kein Raum und kein Ort von Akt 4 vor',()=>{
  assert.ok(!hauptAlle().some(z=>AKT4.includes(z.raum)||z.flaggen.auftrag4||z.flaggen.akt3_ende));
  const r=lauf3();assert.equal(r.loesbar,true);assert.ok(!r.alle.some(z=>AKT4.includes(z.raum)||z.flaggen.auftrag4||z.flaggen.finale),'Akt 3 hält am Ende von Akt 3');
  assert.deepEqual(r.nie.filter(akt4Ort).length>0,true);
});
test('Suchlauf Akt 4 ab dem Ende von Akt 3: alle acht Blätter, die Reparatur, das Finale und das Spielende sind erreichbar, ohne Sackgasse, jeder Ort von Akt 4 wird erreicht',()=>{
  const r=lauf4();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie.filter(akt4Ort),[]);assert.deepEqual(AKT4.filter(rid=>!r.raeume.includes(rid)),[]);
  assert.ok(r.zustaende<5000,'Zustände: '+r.zustaende);
  assert.ok(r.alle.some(z=>z.flaggen.akt4_ende&&z.flaggen.spiel_ende&&ZIEL_AKT4(z)),'das Spielende');
  for(const f of['auftrag4','familien_sortiert','sitzplan_gelegt','klaenge_erkannt','trepak_getippt','blatt7_benannt','warja_geholfen','klangvergleich','blatt8_benannt','generalprobe','celesta_kaputt','luecke_gefunden','k_start','k_r9','plaettchen_da','celesta_repariert','loge_frei','finale','akt4_ende'])
    assert.ok(r.alle.some(z=>z.flaggen[f]),f);
  assert.ok(r.alle.some(z=>z.flaggen.koenig_eingeladen)&&r.alle.some(z=>z.flaggen.akt4_ende&&!z.flaggen.koenig_eingeladen),'die Einladung des Mäusekönigs ist freiwillig');
});
test('Auftakt: Beim ersten Betreten des Orchestergrabens löst der Dirigent aus (Oboe stimmt, Generalprobe, die vier Familien); das Gespräch gibt den Auftrag',()=>{
  const z=imGraben();assert.equal(WELT.eintritt(z,RAEUME),'dirigent');
  const a=sprich(z,'dirigent');assert.equal(a.ende,true);assert.ok(z.flaggen.auftrag4&&z.flaggen['gelernt:familien']);assert.equal(WELT.eintritt(z,RAEUME),null);
  const n=ort('orchestergraben','dirigent').knoten;assert.match(n.stimmen.lines.join(' '),/Oboe/);assert.match(n.familien.lines.join(' '),/Streichern.*Holzbläsern.*Blechbläsern.*Schlagwerk/);
  assert.equal(KATALOG.wissen.familien.text.includes('Schlagwerk'),true);assert.ok(n.hallo.optionen.length<=4);
  assert.ok(RAEUME.orchestergraben.bilder.some(b=>b.wenn&&b.wenn.includes('akt3_ende')),'voll besetzt: das Bild mit den Musikern');
  assert.equal(WELT.raumBild(z,RAEUME,'orchestergraben'),'img/szenen/orchestergraben-probe.jpg');
  assert.equal(WELT.sichtbar(z,ort('orchestergraben','floeten')),false,'die Flötenprobe von Akt 2 weicht dem ganzen Orchester');
});
test('Blatt 7 (Trepak): Koffer, Sitzplan, Wer spielt da (Graben) und die Trepak-Probe (Ballettsaal); zwei Stücke (Hälften zu je acht Takten)',()=>{
  const k=ort('orchestergraben','koffer'),s=ort('orchestergraben','sitzplan'),w=ort('orchestergraben','solisten'),t=ort('ballettsaal','trepak_probe');
  assert.deepEqual(k.braucht,['gelernt:familien']);assert.equal(k.flagge,'familien_sortiert');assert.equal(k.raetsel.zuordnen,'familien');assert.equal(k.raetsel.paare.length,4);
  assert.deepEqual(s.braucht,['familien_sortiert','gelernt:sitzordnung']);assert.equal(s.flagge,'sitzplan_gelegt');assert.deepEqual(s.raetsel.paare.map(p=>p.passt),['vorn','zweite','dritte','hinten']);
  assert.deepEqual(w.braucht,['sitzplan_gelegt']);assert.equal(w.gibt,'blatt7_a');assert.deepEqual(w.raetsel.paare.map(p=>p.vorspiel.instrument),['floete','kontrabass','harfe','glockenspiel']);
  assert.deepEqual(t.braucht,['kennt:trepak']);assert.equal(t.gibt,'blatt7_b');assert.deepEqual(t.raetsel.klaenge,[{melodie:'trepak',fassung:'klavier'}]);assert.match(t.raetsel.a[0],/Zwei/);
  const b=KOMBI.find(x=>x.id==='b7');assert.equal(b.melodie,'trepak');assert.deepEqual(b.stuecke.map(x=>x.takte),[[1,8],[9,16]]);assert.equal(b.ergibt,'notenblatt7');
  assert.equal(KATALOG.melodien.trepak.noten.reduce((a,n)=>a+n[1],0)/4,16,'16 Takte zu vier Achteln');
  const p=ort('arbeitszimmer','notenpult7');assert.equal(p.akt,4);assert.equal(p.raetsel.benennen,'trepak');assert.equal(p.blatt,'b7');assert.deepEqual(p.leitet,{wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],ort:'tsch',knoten:'gefunden7'});
  assert.ok(WELT.sichtbar({flaggen:{blatt1_benannt:true,blatt2_benannt:true,blatt3_benannt:true,blatt4_benannt:true,blatt5_benannt:true,blatt6_benannt:true,auftrag3:true,akt3_ende:true}},p,'arbeitszimmer'));
  assert.ok(ort('arbeitszimmer','tsch').knoten.gefunden7&&KATALOG.wissen.blatt7&&KATALOG.wissen.sitzordnung);
  const r=ort('arbeitszimmer','tsch').rat.reihen.map(x=>x.id);for(const id of['b7_nennen','b7_zeigen','b7_zusammen','b7_suchen','b8_nennen','b8_zeigen','b8_zusammen','b8_suchen'])assert.ok(r.includes(id),id);
  const z=imGraben();z.flaggen.auftrag4=true;assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'koffer').art,'gesperrt','erst die Familien lernen');assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'sitzplan').art,'gesperrt');assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'solisten').art,'gesperrt');
  z.flaggen['gelernt:familien']=true;assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'koffer').art,'raetsel');
});
test('Blatt 8 (Zuckerfee): Warja am Klavier und Tschaikowski an der Celesta; zwei Stücke; Pult 8 weicht Pult 7',()=>{
  const a=ort('ballettsaal','warja_ueben'),c=ort('probebuehne','celesta_b'),p=ort('arbeitszimmer','notenpult8');
  assert.equal(a.gibt,'blatt8_a');assert.deepEqual(a.zeige,{wenn:['blatt7_benannt']});assert.deepEqual(a.braucht,['kennt:zuckerfee']);assert.deepEqual(a.raetsel.klaenge,[{melodie:'zuckerfee',fassung:'klavier'}]);
  assert.equal(c.gibt,'blatt8_b');assert.deepEqual(c.braucht,['celesta_darf']);assert.deepEqual(c.raetsel.paare.map(q=>q.vorspiel.instrument).sort(),['celesta','harfe','klavier']);
  const t=ort('probebuehne','tsch_buehne');assert.ok(t.knoten.celesta.optionen.length&&t.knoten.vergleich.optionen.some(x=>x.setzt&&x.setzt.includes('celesta_darf')));assert.deepEqual(t.knoten.celesta.vorspiel,{instrument:'celesta',melodie:'zuckerfee'});
  const b=KOMBI.find(x=>x.id==='b8');assert.equal(b.melodie,'zuckerfee');assert.deepEqual(b.stuecke.map(x=>x.takte),[[1,6],[7,12]]);assert.equal(KATALOG.melodien.zuckerfee.noten.reduce((s,n)=>s+n[1],0)/4,12,'zwölf Takte zu vier Achteln');
  assert.equal(p.raetsel.benennen,'zuckerfee');assert.equal(p.blatt,'b8');assert.ok(nieZugleichPulte('notenpult7','notenpult8')&&nieZugleichPulte('notenpult6','notenpult7')&&nieZugleichPulte('notenpult4','notenpult7'),'immer nur ein Notenpult');
  assert.deepEqual(KATALOG.melodien.zuckerfee.aehnlich,['walzer']);for(const m of Object.keys(p.raetsel.vergleich))assert.ok(KATALOG.melodien[m],m);
});
const nieZugleichPulte=(a,b)=>{const x=ort('arbeitszimmer',a),y=ort('arbeitszimmer',b);return[[x,y],[y,x]].some(([u,v])=>(u.zeige.nicht||[]).some(f=>(v.zeige.wenn||[]).includes(f)))};
test('Wendung, Lücke und Reparatur: Nach der Generalprobe klingt die Celesta falsch; der Mäusekönig hat ein Plättchen; das Kind findet die Lücke, später setzt es das Plättchen ein',()=>{
  const z=endeAkt3();Object.assign(z.flaggen,{blatt8_benannt:true,'kennt:zuckerfee':true,generalprobe:true});z.raum='probebuehne';
  assert.equal(WELT.eintritt(z,RAEUME),'tsch_buehne','die Wendung löst beim Betreten aus');
  assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'luke').art,'gesperrt','die Luke ist erst nach der Wendung offen');
  sprich(z,'tsch_buehne');assert.ok(z.flaggen.celesta_kaputt);assert.equal(WELT.eintritt(z,RAEUME),null);
  const l=ort('probebuehne','luecke'),r=ort('probebuehne','reparatur');
  assert.equal(WELT.sichtbar(z,l,'probebuehne'),true);assert.equal(WELT.sichtbar(z,r,'probebuehne'),false);assert.equal(WELT.sichtbar(z,ort('probebuehne','celesta_b'),'probebuehne'),false);
  assert.match(l.raetsel.a[0],/Kürzer.*länger/);assert.match(KATALOG.wissen.celesta_bau.text,/Lange Plättchen klingen tiefer/);
  assert.equal(r.mit,'plaettchen');assert.deepEqual(r.braucht,['plaettchen_da']);assert.equal(r.raetsel.instrument,'celesta');
  assert.deepEqual(r.raetsel.karten.map(k=>k.ton),['c5','d5','e5','f5','g5']);assert.ok(r.raetsel.karten.every((k,i,a)=>!i||k.laenge<a[i-1].laenge),'ein höherer Stab ist kürzer');for(const k of r.raetsel.karten)da(k.klang);
  assert.deepEqual(KATALOG.instrumente.celesta.umfang,['c5','c7']);
  z.flaggen.luecke_gefunden=true;assert.equal(WELT.sichtbar(z,r,'probebuehne'),true);assert.equal(WELT.sichtbar(z,l,'probebuehne'),false);
  z.flaggen.celesta_repariert=true;assert.equal(WELT.sichtbar(z,ort('probebuehne','celesta_fertig'),'probebuehne'),true);assert.equal(WELT.sichtbar(z,r,'probebuehne'),false);
  assert.match(ort('arbeitszimmer','tsch').knoten.ende4.lines.join(' '),/Probebühne/);assert.deepEqual(ort('arbeitszimmer','tsch').knoten.ende4.optionen.map(o=>o.setzt),[['generalprobe']]);
  const ak=sprich(Object.assign(WELT.klon(z),{}),'tsch_buehne');assert.ok(ak);
});
test('Mäusekönig: neun Rätsel (acht Blätter und Tschaikowski) in fester Reihenfolge an einer Stelle, jedes in einer anderen Form; er gibt das Plättchen erst nach dem letzten, die Einladung ist freiwillig',()=>{
  const ks=Array.from({length:9},(_,i)=>ort('kulissenlager','k'+(i+1)));
  const form=o=>Object.keys(o.raetsel).find(a=>['choice','zuordnen','reihenfolge'].includes(a));
  assert.deepEqual(ks.map(form),['choice','reihenfolge','choice','zuordnen','choice','choice','zuordnen','choice','choice']);
  ks.forEach((o,i)=>{assert.deepEqual([o.x,o.y],[153,62]);assert.ok(o.zeige.wenn.includes(i?'k_r'+i:'k_start'),o.id);assert.deepEqual(o.zeige.nicht,['k_r'+(i+1)]);assert.equal(o.flagge,'k_r'+(i+1));assert.equal(o.hinweise.length,3,'drei Stufen');assert.ok(o.nach[0].startsWith('K|'))});
  /* Regel 15: kein Scheitern, nichts Sonderhilfe; die Antwort gehört für alle zum Rätsel */
  for(const o of ks){const q=o.raetsel,t=[q.why,...(q.falsch||[])].filter(Boolean).join(' ');assert.ok(t.startsWith('K|'),o.id);assert.ok(!/helf|noch einmal|nochmal|versuch|\d/i.test(t),o.id+': '+t);assert.equal(o.braucht,undefined,o.id+': die Kette hält niemanden mit einer Bedingung fest')}
  for(const m of['walzer','ouverture','chinesisch','arabisch'])assert.ok(KATALOG.melodien[m]);
  assert.deepEqual(ks[0].raetsel.klaenge,[{melodie:'walzer',fassung:'klavier'}]);assert.match(ks[2].raetsel.a[0],/Celli und die Kontrabässe/);assert.match(ks[7].raetsel.a[0],/Celesta.*langen Plättchen klingen tiefer/);assert.match(ks[8].raetsel.a[0],/Schwanensee und Dornröschen/);
  assert.equal(ks[1].raetsel.karten.length,4);for(const k of ks[1].raetsel.karten)da(k.bild);
  const z=endeAkt3();z.flaggen.celesta_kaputt=true;z.raum='kulissenlager';assert.equal(WELT.eintritt(z,RAEUME),'koenig');
  sprich(z,'koenig');assert.ok(z.flaggen.k_start);assert.equal(WELT.eintritt(z,RAEUME),null);
  assert.equal(WELT.sichtbar(z,ks[0],'kulissenlager'),true);assert.equal(WELT.sichtbar(z,ks[1],'kulissenlager'),false);
  const kn=ort('kulissenlager','koenig');assert.equal(kn.figur,'koenig');
  z.flaggen.k_r9=true;let k=WELT.ausloesen(z,RAEUME,'koenig').knoten;assert.equal(k,'abgabe');const a=WELT.waehle(z,RAEUME,'koenig','abgabe',0);assert.equal(a.weiter,'beleidigt');assert.ok(z.flaggen.plaettchen_da&&z.tasche.includes('plaettchen'));
  const o=WELT.knoten(z,RAEUME,'koenig','beleidigt').optionen;assert.deepEqual(o.map(x=>x.text),['Komm doch zur Uraufführung!','Tschüss!']);assert.equal(WELT.waehle(WELT.klon(z),RAEUME,'koenig','beleidigt',1).ende,true,'sie ist freiwillig');
  WELT.waehle(z,RAEUME,'koenig','beleidigt',0);assert.ok(z.flaggen.koenig_eingeladen);
  assert.equal(GEGENSTAENDE.plaettchen.ansehen.length,2);
});
test('Finale: die Uraufführung in der Loge; acht Stücke in der Reihenfolge des Balletts, vom Orchester, auf der Bühne im Bild; Abschluss mit akt_ende 4 und Spielende',()=>{
  const prog=Array.from({length:8},(_,i)=>ort('loge','prog'+(i+1)));
  assert.deepEqual(prog.map(o=>o.melodie),['ouverture','marsch','arabisch','chinesisch','trepak','rohrfloeten','walzer','zuckerfee']);
  for(const o of prog){assert.equal(o.fassung,'orchester');assert.ok(o.probe&&o.probe.wenn.includes('finale'));assert.ok(KATALOG.melodien[o.melodie].klang.orchester);assert.ok(o.zeige.wenn.includes('finale'));assert.equal(o.akt,undefined)}
  assert.equal(RAEUME.loge.musik,'orchester');assert.equal(RAEUME.loge.bild,'img/szenen/loge.jpg');
  assert.deepEqual(prog.map(o=>o.cap.slice(0,2)),['1.','2.','3.','4.','5.','6.','7.','8.'],'die Reihenfolge im Programm');
  for(const o of prog)assert.ok(o.x>=101&&o.x<=155&&o.y>=44&&o.y<=78,o.id+' liegt auf der Bühne im Bild');
  assert.equal(RAEUME.zuschauerraum.orte.some(o=>/^prog/.test(o.id)),false);
  const z=endeAkt3();Object.assign(z.flaggen,{loge_frei:true});z.raum='zuschauerraum';assert.equal(WELT.eintritt(z,RAEUME),null);
  const zl=ort('zuschauerraum','zur_loge');assert.deepEqual([zl.art,zl.fuehrt,zl.ziel],['ausgang','Loge',['loge','tuer']]);assert.equal(WELT.sichtbar(z,zl,'zuschauerraum'),true);assert.equal(WELT.sichtbar(endeAkt3(),zl,'zuschauerraum'),false,'erst mit loge_frei');
  assert.equal(ort('loge','tuer').fuehrt,'Zuschauerraum');z.raum='loge';assert.equal(WELT.eintritt(z,RAEUME),'tsch_loge');
  const l=ort('loge','tsch_loge');assert.equal(l.art,'gespraech');assert.equal(l.figur,undefined);
  let r=sprich(z,'tsch_loge');assert.equal(r.ende,true);assert.ok(z.flaggen.finale);assert.equal(WELT.eintritt(z,RAEUME),null);
  assert.equal(WELT.raumBild(z,RAEUME,'zuschauerraum'),'img/szenen/zuschauerraum-probe.jpg','Vorhang auf');assert.equal(WELT.raumBild(z,RAEUME,'loge'),'img/szenen/loge.jpg');
  for(const o of prog)assert.equal(WELT.sichtbar({...z,flaggen:{...z.flaggen,['kennt:'+o.melodie]:true}},o,'loge'),true,o.id);
  z.flaggen['kennt:trepak']=true;const h4=WELT.ausloesen(WELT.klon(z),RAEUME,'prog5');assert.equal(h4.art,'hoeren');assert.equal(h4.melodie,'trepak');
  assert.equal(WELT.knoten(z,RAEUME,'tsch_loge','zettel').optionen.length,2);
  const ab=WELT.waehle(z,RAEUME,'tsch_loge','zettel',1);assert.equal(ab.weiter,'applaus');WELT.waehle(z,RAEUME,'tsch_loge','applaus',0);
  assert.match(WELT.knoten(z,RAEUME,'tsch_loge','echt').lines.join(' '),/Mariinski/);assert.ok(!/1892/.test(zeilen(l)),'das Jahr steht nur im Wissen');assert.match(KATALOG.wissen.urauffuehrung.text,/18\. Dezember 1892.*Mariinski-Theater/);
  const e=WELT.waehle(z,RAEUME,'tsch_loge','echt',0);assert.equal(e.weiter,'schluss');const f=WELT.waehle(z,RAEUME,'tsch_loge','schluss',0);assert.equal(f.akt_ende,4);assert.ok(z.flaggen.akt4_ende&&z.flaggen.spiel_ende);assert.ok(KATALOG.wissen.akt4);
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch_loge').knoten,'danach','danach bleibt das Spiel offen');
  const aend=[];for(const[rid,o]of alleOrte())for(const n of knoten(o))for(const a of n.optionen)if(a.akt_ende===4)aend.push(rid+'.'+o.id);assert.deepEqual(aend,['loge.tsch_loge']);
});
test('Hören-Orte von Akt 4: das ganze Orchester spielt nur bei einer Probe oder im Finale; die Stücke zählen im Aufgabenbuch nur einmal',()=>{
  const h=alleOrte().filter(([rid,o])=>o.art==='hoeren'&&(o.akt===4||rid==='loge'));assert.equal(h.length,10);
  for(const[rid,o]of h){assert.equal(o.fassung,'orchester',o.id);assert.ok(o.probe,o.id);assert.ok(['orchestergraben','loge'].includes(rid),o.id)}
  const z=WELT.neu(RAEUME,require('../raeume.js').START),a=WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).neben;
  assert.deepEqual([a.stuecke.je[1].vorhanden,a.stuecke.je[2].vorhanden,a.stuecke.je[3].vorhanden,a.stuecke.je[4].vorhanden],[3,2,4,0],'ein Stück zählt im ersten Akt, in dem es zu hören ist');
  assert.deepEqual([a.nussknacker.je[4].vorhanden,a.instrumente.je[4].vorhanden],[2,0]);
  const o=WELT.ausloesen(imGraben(),RAEUME,'orchester_trepak');assert.equal(o.art,'pause','ohne Noten stimmen die Musiker nur');
});
test('Freigabe-Schnitt: solange Akt 4 nicht freigegeben ist, gibt es keinen Auftakt, keine Treppe zur Probebühne und keine Loge',()=>{
  const z=endeAkt3();const A=AKTE.map(a=>({...a,freigegeben:a.akt<=3}));WELT.freigabe(z,A);assert.equal(z.frei,3);
  z.raum='orchestergraben';assert.equal(WELT.eintritt(z,RAEUME),null);
  for(const k of['zuschauerraum.buehnentreppe','zuschauerraum.zur_loge','orchestergraben.orchester_trepak','ballettsaal.trepak_probe','ballettsaal.warja_ueben','arbeitszimmer.notenpult7'])
    {const[rid,id]=k.split('.');assert.equal(WELT.sichtbar(z,ort(rid,id),rid),false,k)}
  assert.equal(WELT.sichtbar(z,ort('orchestergraben','floeten'),'orchestergraben'),false);
  assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult6'),'arbeitszimmer'),false,'Pult 6 ist belegt');
  WELT.freigabe(z,AKTE,{entwurf:true});assert.equal(z.frei,undefined);
  const v=PRUEFUNG.loesbar(RAEUME,KOMBI,Object.assign(WELT.klon(endeAkt3()),{frei:3}),()=>false,{karte:KARTE,max:50000});
  assert.deepEqual(v.raeume.filter(r=>AKT4.includes(r)),[],'kein Raum von Akt 4 ist betretbar');
});
test('Aufgabenbuch Akt 4: Auftrag, siebtes und achtes Blatt, das Plättchen; mit dem Spielende ist alles erledigt',()=>{
  const von=z=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf:true}).haupt;
  const r=lauf4();const ende=r.alle.find(z=>z.flaggen.akt4_ende&&ZIEL_AKT4(z));assert.ok(ende);
  const h=von(ende).filter(a=>a.akt===4);assert.deepEqual(h.map(a=>a.id.replace(/_.*/,'')),['auftrag4','b7','b7','b7','b7','b8','b8','b8','b8','plaettchen']);
  assert.ok(h.every(a=>a.status==='erledigt'),JSON.stringify(h.filter(a=>a.status!=='erledigt')));
  const am=von(endeAkt3()).filter(a=>a.akt===4);assert.deepEqual(am.map(a=>a.id),[],'vor dem Auftrag ist Akt 4 nicht bekannt');
  assert.ok(r.alle.some(z=>von(z).some(a=>a.id==='plaettchen'&&a.status==='offen')),'das Plättchen ist ab der Wendung eine offene Aufgabe');
});
test('Neue Sprecher und Figuren von Akt 4: der Mäusekönig spricht mit seinem Zeichen K, Tschaikowski auf der Probebühne; alle Bilder liegen vor',()=>{
  for(const k of['probebuehne.tsch_buehne','kulissenlager.koenig']){const[rid,id]=k.split('.'),o=ort(rid,id);da('img/fig/'+o.figur+'.webp');assert.ok(o.y>=75&&o.y<=95,k)}
  const zl=AKT4_ORTE().flatMap(k=>{const[rid,id]=k.split('.');return WELT.zeilenVon(ort(rid,id))});assert.ok(zl.some(t=>t.startsWith('K|')));
  for(const t of zl)assert.match(t,/^[EPTGIWKCOX]\|/,t);
  assert.equal(FIGUREN.koenig,undefined);
});
/* Programmzettel: nur das Anhören in der Loge setzt prog_gehoert:<melodie>; das Ende hängt nicht davon ab */
test('Finale ohne Zwang: prog_gehoert:<melodie> setzt nur das Hören in der Loge, das Ende der Aufführung bleibt immer offen',()=>{
  const prog=Array.from({length:8},(_,i)=>ort('loge','prog'+(i+1)));
  for(const o of prog)assert.equal(o.flagge,'prog_gehoert:'+o.melodie,o.id);
  for(const[rid,o]of alleOrte())if(rid!=='loge'||!/^prog\d$/.test(o.id))assert.ok(!String(o.flagge||'').startsWith('prog_gehoert'),rid+'.'+o.id);
  const z=endeAkt3();Object.assign(z.flaggen,{loge_frei:true,finale:true});z.raum='loge';
  assert.equal(Object.keys(z.flaggen).some(f=>f.startsWith('prog_gehoert:')),false,'gehoert:<melodie> aus Akt 3 zählt nicht');
  assert.equal(WELT.ausloesen(WELT.klon(z),RAEUME,'tsch_loge').knoten,'zettel','ohne ein Stück: Zettel, das Ende ist wählbar');
  const z1=WELT.klon(z);for(const f of Object.keys(z1.flaggen))if(f.startsWith('kennt:'))z1.flaggen[f]=true;
  WELT.ausloesen(z1,RAEUME,'prog5');assert.ok(z1.flaggen['prog_gehoert:trepak']);assert.equal(Object.keys(z1.flaggen).filter(f=>f.startsWith('prog_gehoert:')).length,1);
  /* ohne Zwang: das Ende hängt an keinem Merkzeichen, gleich wie viele Stücke gehört wurden */
  const zett=WELT.knoten(z1,RAEUME,'tsch_loge','zettel');assert.equal(WELT.waehle(WELT.klon(z1),RAEUME,'tsch_loge','zettel',1).weiter,'applaus');assert.ok(!zett.optionen.some(a=>a.braucht||a.wenn));
  for(const o of prog)WELT.ausloesen(z1,RAEUME,o.id);assert.equal(Object.keys(z1.flaggen).filter(f=>f.startsWith('prog_gehoert:')).length,8);
  assert.equal(WELT.ausloesen(WELT.klon(z1),RAEUME,'tsch_loge').knoten,'zettel','auch mit allen acht bleibt der Zettel, nichts ist Pflicht');
  for(const k of['zettel','applaus','echt','schluss'])assert.ok(!JSON.stringify(ort('loge','tsch_loge').knoten[k]).includes('prog_gehoert'),k);
});

/* ---- Update von 0.20.1-alpha auf 0.21.0-alpha: gespeicherte Stände vom Ende von Akt 3 und von Akt 2 (als JSON, wie sie im Browser liegen) ---- */
const AKTE_BIS3=AKTE.map(a=>a.akt>=4?{...a,freigegeben:false}:a);
test('Update auf 0.21.0-alpha: ein gespeicherter Stand vom Ende von Akt 3 (frei 3) wird geladen (migriere, freigabe), Akt 4 beginnt, und der Suchlauf erreicht spiel_ende',()=>{
  const alt=endeAkt3();WELT.freigabe(alt,AKTE_BIS3);assert.equal(alt.frei,3,'so hinterlässt ihn 0.20.1');
  const z=WELT.migriere(JSON.parse(JSON.stringify(alt)),KATALOG);WELT.freigabe(z,AKTE);assert.equal(z.frei,4);assert.ok(z.flaggen.akt3_ende);
  z.raum='orchestergraben';assert.notEqual(WELT.eintritt(z,RAEUME),null,'der Auftakt von Akt 4 beginnt im Graben');
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,z,s=>!!s.flaggen.spiel_ende,{karte:KARTE,max:50000});
  assert.equal(r.loesbar,true,'vom alten Stand aus ist das Spielende erreichbar');
});
test('Update auf 0.21.0-alpha: ein gespeicherter Stand vom Ende von Akt 2 (frei 2) kommt durch Akt 3 und Akt 4 bis zum Spielende',()=>{
  const alt=WELT.klon(hauptAlle().find(s=>s.flaggen.akt2_ende));WELT.freigabe(alt,AKTE.map(a=>a.akt>=3?{...a,freigegeben:false}:a));assert.equal(alt.frei,2);
  const z=WELT.migriere(JSON.parse(JSON.stringify(alt)),KATALOG);WELT.freigabe(z,AKTE);assert.equal(z.frei,4);
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,z,s=>!!s.flaggen.spiel_ende,{karte:KARTE,max:200000});
  assert.equal(r.loesbar,true,'vom Ende von Akt 2 ist das Spielende erreichbar');
});
