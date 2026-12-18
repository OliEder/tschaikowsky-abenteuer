/* Gemeinsame Hilfen der Raum-Tests (tests/raeume*.test.js): Daten, Suchläufe mit Zwischenspeicher, Orte, Flaggen-Stände. Keine eigene Testdatei. */
/* Tests für den Inhalt in raeume.js (Akt-1-Ausschnitt): Struktur, Lösbarkeit, Dateien, Karte, Katalog. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const WELT=require('../welt.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE,FIGUREN}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG,leer:LEER,warte:PIP_WARTE,drinnen:KARTE_DRINNEN,gegenstaende:GEGENSTAENDE,hand:HAND_SAETZE,figuren:FIGUREN};
/* Der Suchlauf ist die teuerste Stelle der Tests: gleiche Läufe werden einmal gerechnet und geteilt. */
const laeufe=new Map();
const lauf=(schluessel,R,K,ziel)=>{if(!laeufe.has(schluessel))laeufe.set(schluessel,PRUEFUNG.loesbar(R,K,START,ziel,{karte:KARTE,max:300000}));return laeufe.get(schluessel)};
const hauptlauf=()=>{if(!laeufe.has('haupt'))laeufe.set('haupt',PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt2_ende}));return laeufe.get('haupt')};
const hauptAlle=()=>hauptlauf().alle;
const irgendwo=p=>hauptAlle().some(p); // gibt es im Hauptlauf einen erreichbaren Zustand mit p? (dasselbe wie ein eigener Lauf mit Ziel p über die unveränderte Welt) // alle Zustände des Hauptlaufs: Fragen „gibt es einen Zustand, in dem …“ ohne eigenen Lauf
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);
const alleOrte=()=>Object.entries(RAEUME).flatMap(([rid,r])=>r.orte.map(o=>[rid,o]));
const AKT3_MELODIEN=['trepak','chinesisch','arabisch','spanisch']; // Akt 3: Hören-Orte erst nach dem Ende von Akt 2 (eigener Suchlauf), der Trepak hat zwei (Pianist und Drehorgel), der Spanische Tanz kein Blatt
const MELODIEN_ALLE=Object.fromEntries(Object.entries(KATALOG.melodien).filter(([,m])=>!m.vorlaeufig&&!m.ohneBlatt)); // Melodien mit Blatt, Hören-Ort und Klängen (ohne vorläufige und ohne die nur für ein Vorspiel, wie den Schneeflockenwalzer)
const MELODIEN=Object.fromEntries(Object.entries(MELODIEN_ALLE).filter(([id])=>!AKT3_MELODIEN.includes(id))); // die Melodien von Akt 1 und 2 (der Hauptlauf hält am Ende von Akt 2)
const AKT1=['markt','buero','arbeitszimmer','buchladen','foyer','theater_aussen','plakatwand','buchladen_aussen'],AKT2=['ballettsaal','zuschauerraum','orchestergraben','suesswaren_aussen','suesswaren','buehnenbau_aussen','buehnenbau'];
  AKT3=['kaffeehaus_aussen','kaffeehaus','teestube','hafen','instrumentenbauer_aussen','instrumentenbauer'],AKT4=['probebuehne','kulissenlager','loge'];
/* Orte von Akt 3: die neuen Räume und die Orte, die in alten Räumen erst nach dem Ende von Akt 2 erscheinen (der Hauptlauf hält am Ende von Akt 2, Akt 3 hat einen eigenen Suchlauf) */
const AKT3_ALT=['markt.drehorgel_trepak','ballettsaal.korrepetitor','ballettsaal.iwanow_auftakt','ballettsaal.iwanow','ballettsaal.tafel','ballettsaal.kolja_bank','ballettsaal.ersatz_wirtssohn','ballettsaal.ersatz_teetochter','ballettsaal.ersatz_schiffsjunge','arbeitszimmer.notenpult5','arbeitszimmer.notenpult6','arbeitszimmer.frachtbrief'];
const akt3Ort=k=>AKT3.includes(k.split('.')[0])||AKT3_ALT.includes(k);
/* Akt 4: die neuen Räume und jeder Ort mit akt:4; der Hauptlauf hält am Ende von Akt 2, Akt 3 am Ende von Akt 3, Akt 4 hat einen eigenen Suchlauf (tests/raeume-akt4.test.js) */
const akt4Ort=k=>{const[rid,id]=k.split('.');return AKT4.includes(rid)||((RAEUME[rid]||{orte:[]}).orte.find(o=>o.id===id)||{}).akt===4},spaeterOrt=k=>akt3Ort(k)||akt4Ort(k);
const akt1Orte=()=>alleOrte().filter(([rid])=>AKT1.includes(rid)),AKT1_MELODIEN=['marsch','walzer','zuckerfee'];
const knoten=o=>Object.values(o.knoten||{});
const antworten=o=>knoten(o).flatMap(n=>n.optionen);

/* Zwei Orte, die nie zugleich sichtbar sind (zeige: der eine nicht, der andere wenn dieselbe Flagge), dürfen an derselben Stelle liegen (Notenpult je Blatt, K24) */
const nieZugleich=(a,b)=>[[a,b],[b,a]].some(([x,y])=>((x.zeige||{}).nicht||[]).some(f=>((y.zeige||{}).wenn||[]).includes(f)));
const ort=(rid,id)=>RAEUME[rid].orte.find(o=>o.id===id);
const zeilen=o=>WELT.zeilenVon(o).join('\n');
const kopie=x=>JSON.parse(JSON.stringify(x));

/* Die Hauptsperren sind echte Sperren: fällt eine Quelle weg, ist das Ziel unerreichbar.
   (Fiele stattdessen die Bedingung an der Sperre weg, bliebe die Welt lösbar, und dieser Test schlüge an.) */
/* Die übrigen Gespräche gehören nicht zum Hauptweg und blähen den Suchlauf auf; die Läufe hier lassen sie weg. Es bleiben die Anfangsszene (foyer.tsch_anfang,
   ohne sie kommt man nicht aus dem Foyer) und von Tschaikowski im Arbeitszimmer nur die Anlaufstelle (Antworten zum Knoten gefunden und die Ausstiege):
   erst nach ihr öffnet sich das Klavier (tsch_blatt1). Mit anlauf:false fällt auch sie weg (für Ziele, die das Klavier nicht brauchen). */
/* K24: Für Blatt 2 bleiben dazu der Weg zur Geschichte beim Buchhändler (Stück A) und Tschaikowskis Lebenslauf (Stück B). */
const HAUPTWEG_KNOTEN=['fund','gefunden','gefunden2','stueck','leben','hoffmann','geschichte1','geschichte2'];
const ohneGespraeche=(R,anlauf=true)=>{
  for(const[rid,r]of Object.entries(R))r.orte=r.orte.filter(o=>o.art!=='gespraech'||['tsch_anfang','dirigent_auftakt'].includes(o.id)||(anlauf&&['arbeitszimmer.tsch','buchladen.buchhaendler','suesswaren.haendlerin','buehnenbau.buehnenbauer'].includes(rid+'.'+o.id)));
  for(const t of[R.arbeitszimmer.orte.find(o=>o.id==='tsch'),R.buchladen.orte.find(o=>o.id==='buchhaendler')])
    if(t)for(const n of Object.values(t.knoten))n.optionen=n.optionen.filter(a=>a.ende||HAUPTWEG_KNOTEN.includes(a.weiter));
  for(const[,r]of Object.entries(R))for(const o of r.orte)if(o.leitet&&!r.orte.some(x=>x.id===o.leitet.ort))delete o.leitet; // ohne das Gespräch keine Umleitung dorthin
  return R};
const loesbarOhne=(f,n)=>{const R=ohneGespraeche(kopie(RAEUME)),K=kopie(KOMBI);f(R,K);return lauf('ohne:'+n,R,K,ZIEL).loesbar};
/* Räume, in denen das Kind steht und geht; eine Nahansicht (nah:true, B11) hat keine Figuren, keinen Maßstab und kein Versteck */
const RAUM_IDS=Object.keys(RAEUME).filter(rid=>RAEUME[rid].nah!==true);
const verstecke=()=>RAUM_IDS.filter(rid=>rid!=='loge').map(rid=>[rid,RAEUME[rid].orte.filter(o=>o.art==='versteck')]); // die Loge (Akt 4) hat keinen Nussknacker

const SZENE=['kennt_tsch','hat_karte','pip_da','nb_da','blatt_geklaut','kennt_ballett'];
/* Alle Stände eines Gesprächs: [Knoten, Zustand] für jede Stelle, die man erreichen kann, und die Zustände nach jedem Ende */
const gespraech=(z0,rid,id)=>{
  const o=ort(rid,id),start=WELT.ausloesen(WELT.klon(z0),RAEUME,id).knoten,stellen=[],enden=[],gesehen=new Set(),warte=[[start,WELT.klon(z0)]];
  while(warte.length){const[kid,z]=warte.pop(),s=kid+JSON.stringify(z.flaggen)+z.tasche;if(gesehen.has(s))continue;gesehen.add(s);
    const n=WELT.knoten(z,RAEUME,id,kid);if(n.wissen)WELT.gelesen(z,n.wissen);stellen.push([kid,z]);
    for(const{i}of n.optionen){const c=WELT.klon(z),a=WELT.waehle(c,RAEUME,id,kid,i);if(a.ende)enden.push(c);else warte.push([a.weiter,c])}}
  return{o,stellen,enden}};

/* pip_da setzt die Anfangsszene erst, wenn alles andere gesetzt ist (Test oben): wer pip_da hat, hat das ganze Vorwissen */
const abschluss=G=>{const s=new Set(G);if(s.has('pip_da'))for(const f of SZENE)s.add(f);return s};
/* Flaggen, die an jedem Knoten eines Gesprächs sicher gesetzt sind (über alle Wege dorthin): Start (wenn), Antworten (braucht, setzt), gelesenes Wissen.
   lehrt[knoten]: Flaggen, die ein Knoten selbst einführt (sie gelten ab ihm); schliesse: was aus einer Menge von Flaggen sicher folgt. */
const garantiert=(o,basis,lehrt={},schliesse=abschluss)=>{
  const G={},schnitt=(k,roh)=>{const s=schliesse([...roh,...(lehrt[k]||[])]);if(!G[k]){G[k]=s;return true}const n=new Set([...G[k]].filter(f=>s.has(f)));if(n.size<G[k].size){G[k]=n;return true}return false};
  for(const e of o.start)schnitt(e.knoten,[...basis,...(e.wenn||[])]);
  for(let neu=true;neu;){neu=false;
    for(const[kid,n]of Object.entries(o.knoten))if(G[kid])for(const a of n.optionen)if(a.weiter&&schnitt(a.weiter,[...G[kid],...(a.braucht||[]),...(a.setzt||[]),...(n.wissen?['gelernt:'+n.wissen]:[])]))neu=true}
  return G};
/* Die Anfangsszene lehrt das Vorwissen selbst: Jeder dieser Knoten führt ein, was ab ihm gesagt werden darf (Pip erst ab dem Stolpern, das Notizbuch erst
   ab notiz, der Stadtplan erst ab karte). Wer den Stadtplan hat, hat auch, was dieselbe Antwort setzt (nach einem Abbruch beginnt die Szene bei stolpern). */
const SZENE_LEHRT={anfang:['kennt_ballett'],tsch:['kennt_tsch'],weg:['blatt_geklaut'],karte:['hat_karte'],stolpern:['pip_da'],notiz:['nb_da']};
const szeneSchluss=o=>{const gabe=antworten(o).find(a=>(a.setzt||[]).includes('hat_karte'));return G=>{const s=new Set(G);if(s.has('hat_karte')&&gabe)for(const f of gabe.setzt)s.add(f);return s}};
/* Jede gesprochene Zeile mit den Flaggen, die beim Sprechen sicher gesetzt sind, und dem Wissen, das sie selbst lehrt.
   Außerhalb des Foyers gilt das ganze Vorwissen (aus dem Foyer kommt man nur mit pip_da), im Foyer nur an Orten mit zeige:{wenn:['pip_da']}.
   Pips Hinweise und Sätze beim Warten erscheinen erst ab pip_da (der Pip-Knopf, Ansicht). Die Anfangsszene gilt Knoten für Knoten (SZENE_LEHRT).
   im:<raum> heißt: die Zeile fällt in diesem Raum (wer dort steht, sieht seine Menschen); allgemeine Leerklicks und Pips Warten fallen überall. */
const zeilenMitWissen=(R=RAEUME,L=LEER,W=PIP_WARTE,D=KARTE_DRINNEN,G=GEGENSTAENDE)=>{
  const aus=[],nimm=(wo,zl,G,lehrt=[],schluss=abschluss)=>{for(const t of zl||[])aus.push({wo,t,G:schluss(G),lehrt})};
  for(const[rid,r]of Object.entries(R))for(const o of r.orte){
    const wo=rid+'.'+o.id,im='im:'+rid;
    if(rid==='foyer'&&o.id==='tsch_anfang'){const sl=szeneSchluss(o),G=garantiert(o,[im],SZENE_LEHRT,sl);
      for(const[kid,n]of Object.entries(o.knoten))nimm(wo+':'+kid,n.lines,G[kid]||[],[n.wissen].filter(Boolean),sl);
      continue}
    const basis=[im,...(rid!=='foyer'||((o.zeige||{}).wenn||[]).includes('pip_da')?SZENE:[]),...((o.zeige||{}).wenn||[])],mit=[...basis,...(o.braucht||[]),...(o.art==='hoeren'&&o.nennt?['kennt:'+o.melodie]:[])]; // ein Hören-Ort mit nennt lehrt den Namen selbst
    nimm(wo,[o.sperrgrund],basis);nimm(wo,o.hinweise,[...basis,'pip_da']);
    if(o.irre)nimm(wo,[o.irre.text,o.irre.gestaendnis],[...basis,'pip_da']);
    nimm(wo,o.lines,mit,o.art==='versteck'?[o.lohn.id]:[]);
    nimm(wo,o.nach,[...mit,...(o.raetsel&&(o.raetsel.passt||o.raetsel.benennen)?['kennt:'+(o.raetsel.passt||o.raetsel.benennen)]:[])]);
    if(o.raetsel&&o.raetsel.benennen){const q=o.raetsel; // Zeilen am Pult; ein Vergleich kommt nur nach einer Antwort, deren Namen das Kind kennt
      nimm(wo,[...q.summen,...q.vorspielen,...q.frage,...q.nochmal.lines,...q.spaeter.lines,...(q.falsch||[])],mit);
      for(const[m,l]of Object.entries(q.vergleich||{}))nimm(wo+':'+m,l,[...mit,'kennt:'+m])}
    if(o.raetsel)nimm(wo,[o.raetsel.why,o.raetsel.intro].filter(Boolean),mit);
    for(const r of(o.reaktionen||[]).filter(r=>!Array.isArray(r))){nimm(wo+':'+r.id,r.lines,[...mit,...(r.wenn||[])],[r.wissen].filter(Boolean));nimm(wo+':'+r.id,r.verweis,[...mit,...(r.wenn||[]),'gelernt:'+r.wissen])}
    nimm(wo,(o.sonst||[]).flat(),mit);
    for(const e of o.nachFund||[])nimm(wo+':nachFund',e.lines,mit); // K22: Zeile beim zweiten Stück
    for(const x of (o.rat||{}).reihen||[])nimm(wo+':rat:'+x.id,x.hinweise,[...mit,...(x.wenn||[])]); // K22: Tschaikowskis Rat
    if(o.art==='gespraech'){const G=garantiert(o,mit);for(const[kid,n]of Object.entries(o.knoten)){nimm(wo+':'+kid,n.lines,G[kid]||[],[n.wissen].filter(Boolean));nimm(wo+':'+kid,n.verweis,[...(G[kid]||[]),'gelernt:'+n.wissen])}}}
  for(const[k,v]of Object.entries(L))for(const a of v)for(const t of a)nimm('LEER.'+k,[t],[...(/^P\|/.test(t)?['pip_da']:k!=='foyer'&&k!=='allgemein'?SZENE:[]),...(k==='allgemein'?[]:['im:'+k])]);
  nimm('PIP_WARTE',W,['pip_da']);
  for(const t of D)nimm('KARTE_DRINNEN',[t],['hat_karte',...(/^P\|/.test(t)?['pip_da']:[])]); // nur wer den Stadtplan hat, tippt ihn an; Pip erst ab pip_da
  for(const[id,g]of Object.entries(G))nimm('GEGENSTAENDE.'+id,g.ansehen,SZENE); // Gegenstände hat das Kind erst nach der Anfangsszene
  return aus};
/* Was eine Zeile voraussetzt: [Muster, Flagge, Wissen, das die Zeile selbst lehren darf] */
const VORAUS=[[/^P\|/,'pip_da'],[/\bPip\b/,'pip_da'],[/Tschaikowski/,'kennt_tsch'],[/Notizbuch|aufgeschrieben|schreibst dir/,'nb_da'],[/Mäusekönig/,'blatt_geklaut'],[/Stadtplan/,'hat_karte'],[/Ballett/,'kennt_ballett'],
  [/Drehorgelspieler/,'im:markt'],[/Hoffmann/,'gelernt:hoffmann',['hoffmann','hoffmann_vielseitig']],[/Dumas/,'gelernt:ballett',['ballett']],[/Gehilfe/,'gelernt:tipp_gehilfe',['tipp_gehilfe']],
  [/Blumenwalzer/,'kennt:walzer'],[/Zuckerfee/,'kennt:zuckerfee'],[/\bMarsch\b/,'kennt:marsch'],
  [/Ouvertüre/,'kennt:ouverture'],[/Rohrflöten/,'kennt:rohrfloeten',['suessigkeiten']]]; // K28: die Händlerin erzählt vom Tanz der Rohrflöten (Wissen suessigkeiten)
const fehlerWissen=(...a)=>{const fehler=[];
  for(const{wo,t,G,lehrt}of zeilenMitWissen(...a))for(const[m,f,erlaubt=[]]of VORAUS)if(m.test(t)&&!G.has(f)&&!lehrt.some(w=>erlaubt.includes(w)))fehler.push(wo+' braucht '+f+': '+t);
  return fehler};

const ZUSTAENDE=19370; // 18.12.2026: Grischas Theaterfrage und seine Nachfragen hängen an gelernt:tipp_gehilfe und geklaert:jahr1892 (vorher 9686); Läufe über das ganze Akt 1 ohne halt haben dann rund 56000 Zustände (max 300000). K31: der Hauptlauf hält am Ende von Akt 2 (halt), Akt 3 hat eigene Läufe; K33d: das lose Plakat hat drei Schritte statt einem (9738, vorher 8770) // genaue Zahl des Hauptlaufs: ändert sie sich, hat sich der Suchraum geändert (Verlauf in docs/arbeit/kern.md)
/* Grenze für Akt 1: loesbar bricht bei 50000 Zuständen ab. Jede weitere Flagge, die in einer Bedingung steht (wirksam), verdoppelt die Zahl ungefähr,
   ebenso jede weitere Antwort, die etwas gibt. Mit 25000 bleibt Akt 1 genau eine solche Verdopplung Luft. Die Akte 2 bis 4 werden je Akt mit eigenem
   Start und Ziel geprüft (eigener Lauf, eigene Grenze), ihr Wachstum zählt also nicht hier. Wer die Grenze reißt, prüft zuerst, ob die neue Flagge wirklich
   in einer Bedingung stehen muss (eine Merkflagge nicht gelernt an einer Antwort lässt sich fast immer durch einen verweis am Knoten ersetzen). */
const reihe=(rid,id)=>ort(rid,id).hinweise;
/* Ein Stand im Büro, der alles erkundet hat: jeder Ort aller Räume angetippt, jeder Raum betreten, alles Wissen gelesen; nur das Schloss ist offen */
const allesErkundet=()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.tasche=['karte'];z.bekannt={};
  for(const[rid,r]of Object.entries(RAEUME)){z.bekannt['r:'+rid]=true;for(const o of r.orte)z.bekannt['o:'+rid+'.'+o.id]=true;z.flaggen['nuss:'+rid]=true}
  for(const id of Object.keys(KATALOG.wissen))z.flaggen['gelernt:'+id]=true;
  for(const[rid,o]of alleOrte())if(o.art==='gespraech')for(const k of Object.keys(o.knoten))z.bekannt['g:'+rid+'.'+o.id+':'+k]=true;
  z.erledigt['markt.stand']=true;z.erledigt['buero.papierkorb']=true;z.tasche.push('notenblatt');z.flaggen.zehn_uhr=true;z.flaggen.blatt_ganz=true;
  z.raum='buero';return z};
const knotenText=(rid,id,kid)=>ort(rid,id).knoten[kid].lines.join(' ');
const REGEL='Komm zu mir, sobald du etwas Neues gefunden hast. Mein Arbeitszimmer ist gleich hinter dem Büro.'; // K21: mit dem Ort
/* Höhe des Kindes wie in ansicht.js (PROPORTION: vorn y 92 30 Einheiten, hinten y 64 22, dazwischen linear) mal massstab des Raums */
const skala=y=>22+Math.min(1,Math.max(0,(y-64)/28))*8,kind=(rid,y)=>skala(y)*(RAEUME[rid].massstab??1);
const MASSSTAB={foyer:1.05,theater_aussen:0.95,buero:1.7,arbeitszimmer:1.45,markt:1.1,buchladen_aussen:1.05,buchladen:0.8,
  ballettsaal:1.4,zuschauerraum:0.85,orchestergraben:1.3,suesswaren_aussen:1.15,suesswaren:1.2,buehnenbau_aussen:1.05,buehnenbau:1.0,
  kaffeehaus_aussen:0.9,kaffeehaus:1.3,teestube:1.15,hafen:0.85,instrumentenbauer_aussen:0.9,instrumentenbauer:1.6,probebuehne:1.2,kulissenlager:1.2,loge:1.2}; // Akt 4: probebuehne und kulissenlager sind geschätzt, nicht gemessen // gemessen an den Bildern (docs/arbeit/kern.md, K19c)
/* Maße aus ansicht.js (strang/ansicht, A16c): PROPORTION.HELD_BASIS 20 (Kind 12 breit, 20 hoch im Grundmaß), Pip 6,1 breit und 10 hoch, 7,9 bis 14 neben der Mitte,
   links vom Kind (pipLinks), rechts, wenn er links aus dem Bild ragte. Der sichtbare Körper des Kindes ist etwa 0,4 seiner Höhe breit. */
const HELD_BASIS=20,PIP_NAH=7.9,PIP_FERN=14,PIP_HOCH=10,TIPPKREIS=9;
const kastenKreis=([x1,y1,x2,y2],o)=>Math.hypot(o.x-Math.max(x1,Math.min(o.x,x2)),o.y-Math.max(y1,Math.min(o.y,y2)))<TIPPKREIS;
const figurenAm=(rid,[x,y])=>{const h=kind(rid,y),f=h/HELD_BASIS,links=x-PIP_FERN*f>=0||x+PIP_FERN*f>160;
  return{kind:[x-0.2*h,y-h,x+0.2*h,y],pip:links?[x-PIP_FERN*f,y-PIP_HOCH*f,x-PIP_NAH*f,y]:[x+PIP_NAH*f,y-PIP_HOCH*f,x+PIP_FERN*f,y]}};
const pultSoll=()=>ort('arbeitszimmer','notenpult');
const imZimmer=(flaggen={})=>{const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'zehn_uhr'])z.flaggen[f]=true;Object.assign(z.flaggen,flaggen);z.raum='arbeitszimmer';z.tasche=['karte','schluessel','notenblatt'];z.flaggen.blatt_ganz=true;return z};
const TUEREN=['foyer.eingangstuer','foyer.buerotuer','foyer.ballettsaal','foyer.buehne','foyer.zuschauerraum','orchestergraben.treppe','buero.strasse','buero.tuer','arbeitszimmer.treppe','buchladen.tuer_raus','theater_aussen.tuer','buchladen_aussen.tuer',
  'suesswaren_aussen.tuer','suesswaren.tuer','buehnenbau_aussen.tor','buehnenbau.tor',
  'kaffeehaus_aussen.tuer','kaffeehaus.tuer','kaffeehaus.vorhang','teestube.bogen','instrumentenbauer_aussen.tuer','instrumentenbauer.tuer','probebuehne.luke','kulissenlager.tuer'];
const nachBlatt1=(f={})=>{const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true,blatt1_benannt:true,...f});z.tasche=['karte'];z.blaetter=['b1'];z.flaggen['abgelegt:arbeitszimmer.notenpult']=true;return z};
const alleFlaggen=()=>{const z=WELT.neu(RAEUME,START);
  for(const id of Object.keys(MELODIEN)){z.flaggen['gehoert:'+id]=true;z.flaggen['kennt:'+id]=true}
  for(const id of Object.keys(KATALOG.instrumente))z.flaggen['instrument:'+id]=true;
  for(const[rid,o]of alleOrte())z.erledigt[rid+'.'+o.id]=true;
  return z};
const amMarkt=(f={})=>{const z=WELT.neu(RAEUME,START);for(const n of SZENE)z.flaggen[n]=true;z.raum='markt';Object.assign(z.flaggen,f);return z};
const nachAkt1=()=>{const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'akt1_ende','blatt1_benannt','blatt2_benannt','blatt2_suche','t_gruss','tsch_blatt1','tsch_blatt2','blatt_ganz','blatt2_ganz','zehn_uhr'])z.flaggen[f]=true;z.blaetter=['b1','b2'];return z};
const imAkt2=(f={})=>{const z=nachAkt1();for(const n of['gehoert:ouverture','kennt:ouverture','gehoert:marsch','kennt:marsch','gehoert:walzer','kennt:walzer','auftrag2','gelernt:beschreiben','gelernt:ouverture','hat_gehoert'])z.flaggen[n]=true;Object.assign(z.flaggen,f);return z};
const nachBlatt3=(f={})=>{const z=imAkt2({blatt3_benannt:true,tsch_blatt3:true,blatt3_ganz:true,staebe_geordnet:true});z.blaetter.push('b3');Object.assign(z.flaggen,f);return z};
const erreichbareRaeume=z=>{ // unabhängig von welt.js nachgespielt: Ausgänge antippen (mit passendem Gegenstand), über die Karte reisen
  const da=new Set([z.raum]),warte=[WELT.klon(z)];
  while(warte.length){const c=warte.pop();
    for(const o of RAEUME[c.raum].orte)if(o.art==='ausgang')for(const b of[null,...(o.mit&&c.tasche.includes(o.mit)?[o.mit]:[])]){
      const d=WELT.klon(c),r=WELT.ausloesen(d,RAEUME,o.id,b);
      const ziele=r.art==='ausgang'?[d]:r.art==='karte'?Object.keys(KARTE.stationen).map(s=>{const e=WELT.klon(c);return WELT.reise(e,RAEUME,KARTE,s).ok?e:null}).filter(Boolean):[];
      for(const e of ziele)if(!da.has(e.raum)){da.add(e.raum);warte.push(e)}}}
  return da};
module.exports={RAUM_IDS,FIGUREN,MELODIEN,MELODIEN_ALLE,AKT3_MELODIEN,test,assert,fs,path,PRUEFUNG,WELT,RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE,extra,laeufe,lauf,hauptlauf,hauptAlle,irgendwo,wurzel,da,alleOrte,AKT1,AKT2,AKT4,akt4Ort,spaeterOrt,akt1Orte,AKT1_MELODIEN,knoten,antworten,nieZugleich,ort,zeilen,kopie,HAUPTWEG_KNOTEN,ohneGespraeche,loesbarOhne,verstecke,SZENE,gespraech,abschluss,garantiert,SZENE_LEHRT,szeneSchluss,zeilenMitWissen,VORAUS,fehlerWissen,ZUSTAENDE,reihe,allesErkundet,knotenText,REGEL,skala,kind,MASSSTAB,HELD_BASIS,PIP_NAH,PIP_FERN,PIP_HOCH,TIPPKREIS,kastenKreis,figurenAm,pultSoll,imZimmer,TUEREN,nachBlatt1,alleFlaggen,amMarkt,nachAkt1,imAkt2,nachBlatt3,erreichbareRaeume,AKT3,AKT3_ALT,akt3Ort};
