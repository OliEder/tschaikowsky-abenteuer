#!/usr/bin/env node
"use strict";
/* Drehbuch: lesbare Fassung aller Texte und Abläufe der Spielwelt (ohne die App), für den Auftraggeber.
   Aufruf: node tools/drehbuch.js            schreibt docs/drehbuch.md, docs/drehbuch.html und docs/drehbuch-bilder/*.jpg
           node tools/drehbuch.js --pruefen  meldet mit Exit-Code 1, wenn die Dateien nicht zu den Daten passen (die Standzeile zählt nicht)
           node tools/drehbuch.js --pruefen --streng  dazu Exit-Code 1 bei Warnungen oder Zeilen unter „Noch nicht beschrieben“ (für die Integration;
                                             tests/drehbuch.test.js prüft nur, dass keine Zeile fehlt und nichts kaputt ist)
           Am Ende steht immer eine Zeile „n Warnungen, m Zeilen noch nicht beschrieben“.
           weitere Schalter: --quelle <Ordner> (Projekt, Standard: der Ordner über tools/), --ziel <Ordner> (Standard: <quelle>/docs),
                             --stand "<Text>" (statt git log -1, zum Beispiel für einen Export ohne .git),
                             --ansicht <Datei> (Quelltext der Ansicht für „Texte der Bedienung“, Standard: alle Teile unter ansicht/ aus <quelle>/skripte.json)
   Nur Standardbibliothek. Liest raeume.js (Daten) und welt.js (Regeln, für die Gegenprobe der Zeilen).
   Grundsatz: Jede gesprochene Zeile der Daten steht im Drehbuch. Der Generator sucht dafür alle Texte der Form „X|…“ in allen Daten (mit ihrem Pfad)
   und zeigt jede, die keine Beschreibung aufgenommen hat, im Abschnitt „Noch nicht beschrieben“, ebenso unbekannte Felder und Ort-Arten (mit Rohdaten).
   Neue Felder brechen den Lauf deshalb nie ab, sie erscheinen dort und als Warnung.
   Bei gleichen Daten entsteht byteweise dieselbe Ausgabe, nur die Zeilen mit „Stand der Daten:“ hängen vom Commit ab.
   Vorschaubilder (480 px breit, JPEG) entstehen mit sips (macOS), magick oder convert; ein vorhandenes, neueres Vorschaubild bleibt. */
const fs=require('fs'),path=require('path'),cp=require('child_process');

/* ================= kleine Helfer ================= */
const arr=x=>Array.isArray(x)?x:[];
const einfach=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const obj=x=>einfach(x)?x:{};
const text=x=>typeof x==='string'&&x.length>0;
const eigen=(o,k)=>einfach(o)&&Object.prototype.hasOwnProperty.call(o,k);
const pad=(n,l=2)=>String(n).padStart(l,'0');
const cap1=s=>String(s).charAt(0).toUpperCase()+String(s).slice(1);
const zahlWort=n=>['null','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][n]||String(n);
const und=l=>l.length<=1?l.join(''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];
const ZEILE_RE=/^([A-Z][A-Z0-9]?)\|([\s\S]+)$/;
const zerlege=raw=>{const m=ZEILE_RE.exec(String(raw));return m?{sp:m[1],tx:m[2]}:{sp:'?',tx:String(raw)}};
const istZeile=x=>typeof x==='string'&&ZEILE_RE.test(x);
const roh=x=>{let s;try{s=JSON.stringify(x,(k,v)=>typeof v==='function'?'(Funktion) '+String(v).slice(0,200):v)}catch(e){s=String(x)}return s===undefined?String(x):s};
/* Dateiname der Aufnahme einer Zeile: dieselbe Funktion wie im Spiel (aufnahme.js), aus Sprecherkürzel und Text */
const{aufnahmeSchluessel}=require('../aufnahme.js');

const SPRECHER={E:'Erzählerin',T:'Tschaikowski',P:'Pip',K:'Mäusekönig',B:'Buchhändler',D:'Drehorgelspieler',G:'Dirigent',H:'Händlerin',Z:'Bühnenbauer',W:'Warja',N:'Kolja',S:'Sonja',I:'Iwanow',R:'Kaffeehauswirt',O:'Kaffeehausmusiker',L:'Teedame',Y:'Tochter der Teedame',F:'Hafenarbeiter',M:'Matrose',J:'Schiffsjunge',U:'Sohn des Kaffeehauswirts',C:'Instrumentenbauer',X:'Kleiner Nussknacker',A:'Pianist'};
const ARTWORT={ansehen:'Ansehen',gegenstand:'Fundstelle',figur:'Figur',raetsel:'Rätsel',ausgang:'Ausgang',gespraech:'Gespräch',hoeren:'Hören',versteck:'Versteckter Nussknacker'};
const RAUMKUERZEL={foyer:'FOY',theater_aussen:'THA',markt:'MAR',buero:'BUE',arbeitszimmer:'ARB',buchladen_aussen:'BUA',buchladen:'BUC',probensaal:'PRS',zuschauerraum:'ZUS',orchestergraben:'ORG',ballettsaal:'BAL',suesswaren_aussen:'SWA',suesswaren:'SWL',buehnenbau_aussen:'BBA',buehnenbau:'BBW'};
const RAUMREIHE=['foyer','theater_aussen','plakatwand','markt','buero','arbeitszimmer','buchladen_aussen','buchladen','probensaal','zuschauerraum','orchestergraben','ballettsaal','suesswaren_aussen','suesswaren','buehnenbau_aussen','buehnenbau','kaffeehaus_aussen','kaffeehaus','teestube','hafen','instrumentenbauer_aussen','instrumentenbauer','probebuehne','kulissenlager'];
/* In welchem Akt ein Raum zum ersten Mal betretbar ist, leitet raumAkte (in erzeuge) aus den Daten ab: Türen mit akt_ende, Türen und Stationen mit braucht. */
const WNAME={anfang:'Worum es geht',jahr1892:'Das Jahr 1892',lebenslauf:'Tschaikowskis Lebenslauf',hoffmann:'Hoffmanns Märchen',ballett:'Vom Märchen zum Ballett',mariinski:'Das Mariinski-Theater',
 auftrag:'Der Auftrag für den Nussknacker',garderobe:'Die Garderobe',spitzenschuhe:'Spitzenschuhe',buehne:'Hinter der Bühne',orchestergraben:'Der Orchestergraben',striezelmarkt:'Der Dresdner Striezelmarkt',
 spieluhr:'Wie eine Spieluhr funktioniert',hoffmann_vielseitig:'Hoffmann war vielseitig',tipp_fragen:'Menschen fragen',tipp_musik:'Musik vorher hören',tipp_gehilfe:'Die Zahlen des Gehilfen',
 blatt1:'Das erste Notenblatt',blatt2:'Das zweite Notenblatt',blatt3:'Das dritte Notenblatt',blatt4:'Das vierte Notenblatt',akt2:'Akt 2 geschafft',handlung2:'Die Geschichte, zweiter Teil',
 beschreiben:'Musik beschreiben',ouverture:'Die Ouvertüre',marzipan:'Marzipan',tipp_beschreiben:'Musik beschreiben (Tipp)',kulissen:'Kulissen',schneeflocken:'Der Tanz der Schneeflocken',suessigkeiten:'Das Reich der Süßigkeiten',handlung1:'Die Geschichte, erster Teil',akt1:'Akt 1 geschafft',zar:'Der Zar',erzgebirge:'Nussknacker aus dem Erzgebirge'};
const KN={
 'foyer.tsch_anfang':{anfang:'Das Foyer, kurz vor Weihnachten',tsch:'Tschaikowski stellt sich vor',weg:'Die Notenblätter sind verschwunden',karte:'Der Stadtplan und die Bitte',koenig:'Der Mäusekönig?',stolpern:'Stolpern über Pip',pip:'Pip stellt sich vor',reste:'Pips Familie',notiz:'Das Notizbuch'},
 'probensaal.dirigent_auftakt':{abbruch:'Die Probe macht Pause',auftrag:'Der Auftrag des Dirigenten',woerter:'Drei Wortpaare',frage:'Wie war die Ouvertüre?',anders:'Fast richtig',richtig:'Richtig',hell:'Warum hell?'},
 'probensaal.dirigent':{hallo:'Begrüßung',woerter:'Drei Wortpaare',iwanow:'Ballettmeister Iwanow'},
 'suesswaren.haendlerin':{hallo:'Begrüßung',laden:'Der Laden',hilfe:'Die Requisiten',taenze:'Süßes im Ballett',glocken:'Das Glockenspiel als Dank',glocken2:'Pip und das Glockenspiel'},
 'buehnenbau.buehnenbauer':{hallo:'Begrüßung',bauen:'Was er baut',brummen:'Das Brummen beschreiben',nochmal:'Noch einmal',richtig:'Richtig: tief und langsam',unglueck:'Die Katastrophe: Die Kulissen sind umgefallen',handlung2a:'Die Geschichte, zweiter Teil',handlung2b:'Das Ende der Geschichte',bass:'Der Kontrabass als Dank',bass2:'Pip und der Kontrabass'},
 'markt.spieler':{drehen:'Selbst an der Kurbel drehen',geschenk:'Die Flöte als Geschenk',hallo:'Begrüßung',spielen:'Die Melodie der Drehorgel',blatt:'Das Blatt Papier',gehilfe:'Tschaikowskis Gehilfe (Tipp zum Schloss)'},
 'arbeitszimmer.tsch':{hallo:'Erster Besuch',wieder:'Wiederkehr',fund:'Was hast du gefunden?',stueck:'Ein Stück Notenblatt',gefunden:'Das ganze Notenblatt (Anlaufstelle)',gefunden2:'Das zweite Notenblatt (Anlaufstelle)',
  blatt2:'Das nächste Blatt (Auslöser für Blatt 2)',keine_zeit:'Keine Zeit für die ganze Geschichte',ende1:'Ende von Akt 1',ende2:'Ende von Akt 2',gefunden3:'Das dritte Notenblatt (Anlaufstelle)',gefunden4:'Das vierte Notenblatt (Anlaufstelle)',maerchen:'Das Märchen (nach dem Buchladen)',
  leben:'Lebenslauf',werke:'Werke',auftrag:'Der Auftrag für das Ballett',melodien:'Melodien',marsch:'Der Marsch',walzer:'Der Blumenwalzer',zuckerfee:'Der Tanz der Zuckerfee'},
 'buchladen.buchhaendler':{hallo:'Begrüßung',wieder:'Wiederkehr',hoffmann:'Das Buch von Hoffmann',ballett:'Vom Märchen zum Ballett',musik:'Die Musik zum Ballett',
  geschichte1:'Die Geschichte: Weihnachtsabend',geschichte2:'Die Geschichte: Mitternacht und der Prinz'}};
const ORD=['','erste','zweite','dritte','vierte','fünfte','sechste','siebte','achte'],ordW=n=>ORD[n]||n+'.',ordN=n=>ORD[n]?ORD[n]+'n':n+'.';
const FASSUNG={streicher:'Streicherfassung',floeten:'Flötenfassung',drehorgel:'Drehorgelfassung',orchester:'Orchesterfassung',klavier:'Klavierfassung',spieluhr:'Spieluhrfassung',summen:'gesummte Fassung',celesta:'Celestafassung'};
const DAUER={1:'Achtel',2:'Viertel',3:'punktierte Viertel',4:'Halbe',6:'punktierte Halbe',8:'Ganze'};
const ORT_FELDER=['id','art','x','y','cap','e','figur','hoehe','zeige','braucht','mit','sperrgrund','hinweise','irre','flagge','gibt','blatt','klaert','flaeche','fuehrt','darstellung','leitet',
 'lines','nach','reaktionen','sonst','nachFund','start','knoten','rat','gefuehrt','raetsel','melodie','fassung','nennt','lohn','ziel','nimmt','probe','spielbar','spielsaetze','akt_ende','uebergang','versteckt','figurBei','akt','bildfolge','einrollen','folgt','figurVorspiel'];
const RAUM_FELDER=['titel','bild','fertig','massstab','snow','weg','eingaenge','eintritt','orte','weiter','musik','bilder','nah','tiefe','zuschauen'];
const EXPORTE=['RAEUME','KOMBI','GEGENSTAENDE','KATALOG','KARTE','LEER','PIP_WARTE','KARTE_DRINNEN','HAND_SAETZE','START','ZIEL','ZIEL_AKT1','ZIEL_AKT3','AKTE','BLAETTER_GESAMT','FIGUREN'];

/* ================= Erzeugen ================= */
/* erzeuge({quelle, daten?, welt?, stand?}) → {md, html, bilder:[{quelle,ziel}], warnungen, zahlen, unbeschrieben, zeilen}
   daten: die Exporte von raeume.js (für Tests; sonst aus quelle geladen). Schreibt nichts. */
function erzeuge(opt={}){
  const quelle=opt.quelle?path.resolve(opt.quelle):null;
  const D=opt.daten||require(path.join(quelle,'raeume.js'));
  let WELT=opt.welt||null;
  if(!WELT&&quelle)try{WELT=require(path.join(quelle,'welt.js'))}catch(e){WELT=null}
  const R=obj(D.RAEUME),K=arr(D.KOMBI),G=obj(D.GEGENSTAENDE),KAT=obj(D.KATALOG),KARTE=obj(D.KARTE),LEER=obj(D.LEER),WARTE=arr(D.PIP_WARTE),DRINNEN=arr(D.KARTE_DRINNEN);
  const FIG=obj(D.FIGUREN);
  const HAND=obj(D.HAND_SAETZE),mitHand=einfach(D.HAND_SAETZE); // seit K23: Tasche und Hand
  const alleOrte=()=>Object.entries(R).flatMap(([rid,r])=>arr(obj(r).orte).filter(einfach).map(o=>[rid,o]));
  const reihenfolgeDa=alleOrte().some(([,o])=>text(obj(o.raetsel).reihenfolge));
  /* seit K32: schon gestellte Fragen verschwinden (welt.js knoten); erkannt an der Regel in welt.js */
  const fragenVerschwinden=(()=>{try{return!!quelle&&/ausgeschoepft/.test(fs.readFileSync(path.join(quelle,'welt.js'),'utf8'))}catch(e){return false}})();
  const teileVon=k=>Array.isArray(obj(k).stuecke)?k.stuecke.map(x=>obj(x).gegenstand):[obj(k).a,obj(k).b];
  const WARN=[];const warn=m=>{if(!WARN.includes(m))WARN.push(m)};
  const UNB=[]; // {pfad, grund, wert}
  const unbekannt=(pfad,grund,wert)=>{UNB.push({pfad,grund,wert:roh(wert)});warn(grund+': '+pfad)};
  const pruefeFelder=(o,bekannt,pfad)=>{for(const k of Object.keys(obj(o)))if(!bekannt.includes(k))unbekannt(pfad+'.'+k,'Unbekanntes Feld',o[k])};

  /* ---------- Namen ---------- */
  const raumTitel=id=>text(obj(R[id]).titel)?R[id].titel:String(id);
  const RK=new Map();
  const rk=id=>{if(RK.has(id))return RK.get(id);let k=RAUMKUERZEL[id]||String(id).replace(/[^a-z0-9]/gi,'').slice(0,3).toUpperCase()||'RAU';
    const belegt=new Set([...RK.values(),...Object.entries(RAUMKUERZEL).filter(([r])=>r!==id&&eigen(R,r)).map(([,v])=>v)]);let n=2;const b=k;while(belegt.has(k))k=b+(n++);RK.set(id,k);return k};
  const melName=id=>text(obj(obj(KAT.melodien)[id]).name)?KAT.melodien[id].name:String(id);
  const instrName=id=>text(obj(obj(KAT.instrumente)[id]).name)?KAT.instrumente[id].name:String(id);
  const itemName=id=>text(obj(G[id]).name)?G[id].name:cap1(String(id).replace(/_/g,' '));
  const wName=id=>{if(WNAME[id])return WNAME[id];const w=obj(obj(KAT.wissen)[id]);if(text(w.text))return w.text.split(' ').slice(0,5).join(' ')+' …';return cap1(String(id).replace(/_/g,' '))};
  const wArt=id=>{const w=obj(obj(KAT.wissen)[id]);return w.tipp?'Tipp':w.zusatz?'Zusatzwissen':'Grundwissen'};
  const blattName=b=>{const m=/^b(\d+)$/.exec(String(b));return m?'Notenblatt '+m[1]:'Notenblatt „'+b+'“'};
  /* Ton in deutscher Schreibweise: c4 = c′ (eingestrichen), c3 = c, c2 = C */
  const tonW=t=>{const m=/^([a-g])([#b]?)(\d)$/.exec(String(t));if(!m)return String(t);
    let n=m[1]==='b'&&!m[2]?'h':m[1];if(m[2]==='#')n=m[1]+'is';if(m[2]==='b')n=m[1]==='b'?'b':(m[1]==='e'||m[1]==='a'?m[1]+'s':m[1]+'es');
    const o=+m[3];return o>=4?n+(['′','″','‴'][o-4]||'′'.repeat(o-3)):o===3?n:n.charAt(0).toUpperCase()+n.slice(1)+','.repeat(2-o)};
  /* Akte (AKTE): je Akt, ob er freigegeben ist, und welche Blätter sein Ziel braucht (aus der Zielfunktion ermittelt) */
  const BLAETTER=[...new Set(Object.values(R).flatMap(r=>arr(obj(r).orte)).filter(einfach).map(o=>o.blatt).filter(text))];
  const AKTE=arr(D.AKTE).map((a,i)=>[a,i]).filter(([a])=>einfach(a)).map(([a,i])=>{let braucht=[];
    pruefeFelder(a,['akt','titel','ziel','freigegeben','ausblick','raeume'],'AKTE['+i+']');
    if(typeof a.ziel==='function')try{braucht=BLAETTER.filter(b=>!a.ziel({blaetter:BLAETTER.filter(x=>x!==b),flaggen:{},tasche:[]}))}catch(e){warn('Ziel von Akt '+a.akt+' nicht auswertbar: '+e.message)}
    return{akt:a.akt,freigegeben:a.freigegeben===true,braucht,titel:text(a.titel)?a.titel:'',ausblick:a.ausblick,raeume:arr(a.raeume).filter(text),i}});
  const GESAMT=Number.isInteger(D.BLAETTER_GESAMT)&&D.BLAETTER_GESAMT>0?D.BLAETTER_GESAMT:null; // seit K29: so viele Blätter hat das ganze Spiel
  if(D.BLAETTER_GESAMT!==undefined&&!GESAMT)unbekannt('BLAETTER_GESAMT','Keine ganze Zahl',D.BLAETTER_GESAMT);
  const aktVonBlatt=b=>{for(const a of[...AKTE].sort((x,y)=>x.akt-y.akt))if(a.braucht.includes(b))return a;return null};
  const aktText=a=>a?'Akt '+a.akt+(a.freigegeben?'':', noch nicht freigegeben'):'';
  const knName=(raum,ort,kid)=>(KN[raum+'.'+ort]||(Object.entries(KN).find(([k])=>k.split('.')[1]===ort)||[0,{}])[1])[kid]||cap1(String(kid).replace(/_/g,' '));
  /* Akt eines Raums aus den Daten: Start in Akt 1; eine Tür mit akt_ende n führt in Akt n+1; eine Tür oder Station mit braucht gehört zum Akt, in dem die
     späteste ihrer Flaggen zuerst gesetzt werden kann (Flaggen, die nirgends in den Daten gesetzt werden, gelten als Akt 1). Wiederholt, bis sich nichts ändert. */
  const RAUM_AKT=(()=>{const akt={},SETZT=new Map(),setze=(f,r)=>{if(text(f)){if(!SETZT.has(f))SETZT.set(f,new Set());SETZT.get(f).add(r)}};
    for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte).filter(einfach)){setze(o.flagge,rid);for(const e of arr(o.nachFund))for(const f of arr(obj(e).setzt))setze(f,rid);
      for(const n of Object.values(obj(o.knoten)))for(const a of arr(obj(n).optionen))for(const f of arr(obj(a).setzt))setze(f,rid);
      if(einfach(o.raetsel)&&text(o.raetsel.flagge))setze(o.raetsel.flagge,rid)}
    for(const k of K)if(text(obj(k).flagge))for(const t of teileVon(k))for(const[rid,r]of Object.entries(R))if(arr(obj(r).orte).some(o=>obj(o).gibt===t))setze(k.flagge,rid);
    const fAkt=f=>{const rs=SETZT.get(f);if(!rs)return 1;let m=Infinity;for(const r of rs)if(akt[r]<m)m=akt[r];return m};
    const stufe=b=>Math.max(1,...arr(b).map(fAkt));
    const start=text(obj(D.START).raum)?D.START.raum:Object.keys(R)[0];if(!eigen(R,start))return{};akt[start]=1;
    for(let runde=0;runde<30;runde++){let neu=false;
      const setzeAkt=(r,a)=>{if(eigen(R,r)&&Number.isFinite(a)&&!(akt[r]<=a)){akt[r]=a;neu=true}};
      for(const[rid,r]of Object.entries(R)){const a=akt[rid];if(!Number.isFinite(a))continue;
        for(const o of arr(obj(r).orte).filter(x=>einfach(x)&&x.art==='ausgang')){const b=Math.max(a,stufe(o.braucht),Number.isInteger(o.akt_ende)?o.akt_ende+1:1);
          if(o.ziel==='karte'){for(const st of Object.values(obj(KARTE.stationen)).filter(einfach))if(arr(st.einstieg)[0])setzeAkt(st.einstieg[0],Math.max(b,stufe(st.braucht),typeof st.gesperrt==='string'?Infinity:1))}
          else if(Array.isArray(o.ziel))setzeAkt(o.ziel[0],b)}}
      if(!neu)break}
    const aus={};for(const[r,a]of Object.entries(akt))if(a>1)aus[r]=a;return aus})();
  const ortAnker=(raum,id)=>'ort-'+raum+'-'+id;
  const ortName=(raum,id)=>{const o=arr(obj(R[raum]).orte).find(x=>obj(x).id===id);return o&&text(o.cap)?o.cap:String(id)};
  const ortLink=(raum,id)=>({a:'#'+ortAnker(raum,id),text:ortName(raum,id)+' ('+raumTitel(raum)+')'});

  /* ---------- Merkzeichen in Worten: [erfüllt, nicht erfüllt, Bedeutung] ---------- */
  const FL={
   kennt_tsch:['das Kind Tschaikowski kennengelernt hat','das Kind Tschaikowski noch nicht kennt','Das Kind kennt Tschaikowski: Er ist der Komponist und bittet um Hilfe.'],
   hat_karte:['das Kind den Stadtplan hat','das Kind den Stadtplan noch nicht hat','Das Kind hat den Stadtplan; draußen öffnet sich damit die Stadtkarte.'],
   pip_da:['Pip dabei ist (nach der Anfangsszene)','Pip noch nicht dabei ist (während der Anfangsszene)','Pip ist dabei: Die Anfangsszene ist vorbei.'],
   nb_da:['das Notizbuch da ist','das Notizbuch noch nicht da ist','Das Notizbuch ist da (Pip hat es überreicht).'],
   blatt_geklaut:['das Kind weiß, dass die Notenblätter verschwunden sind','das Kind noch nicht weiß, dass die Notenblätter verschwunden sind','Das Kind weiß, dass die Notenblätter verschwunden sind.'],
   kennt_ballett:['das Kind weiß, dass der Nussknacker ein Ballett ist','das Kind noch nicht weiß, dass der Nussknacker ein Ballett ist','Das Kind weiß, dass „Der Nussknacker“ ein Ballett ist.'],
   zehn_uhr:['die Turmuhr zehn geschlagen hat','die Turmuhr noch nicht zehn geschlagen hat','Die Turmuhr hat zehn geschlagen (beim Fund am Marktstand). Erst jetzt geht die Tür vom Foyer ins Büro auf (Zehn-Uhr-Tor).'],
   auftrag2:['der Dirigent das Kind um die nächsten Blätter gebeten hat','der Dirigent das Kind noch nicht um die nächsten Blätter gebeten hat','Der Dirigent hat das Kind gebeten, Tschaikowski noch zwei Blätter zu bringen (Auslöser für Blatt 3 und 4).'],
   staebe_geordnet:['die Klangstäbe des Glockenspiels geordnet sind','die Klangstäbe des Glockenspiels noch nicht geordnet sind','Die Klangstäbe des Glockenspiels liegen von tief nach hoch (Rätsel am Ladentisch gelöst).'],
   kulissen_geordnet:['die Kulissen im Modelltheater geordnet sind','die Kulissen im Modelltheater noch nicht geordnet sind','Die Kulissen im Modelltheater stehen in der Reihenfolge der Geschichte.'],
   buehnenbild_steht:['das Bühnenbild steht','das Bühnenbild noch nicht steht','Das Bühnenbild steht: Jede Kulisse hat ihre Musik. Danach probt das Orchester mit Bühnenbild.'],
   tasche_erklaert:['Pip die Tasche schon erklärt hat','Pip die Tasche noch nicht erklärt hat','Pip hat beim ersten Fund erklärt, wie Tasche und Hand funktionieren (nur einmal im Spiel).'],
   hat_gehoert:['das Kind schon eine Melodie gehört hat','das Kind noch keine Melodie gehört hat','Das Kind hat mindestens eine Melodie gehört.'],
   t_gruss:['das Kind schon einmal mit Tschaikowski im Arbeitszimmer gesprochen hat','das Kind noch nie mit Tschaikowski im Arbeitszimmer gesprochen hat','Tschaikowski hat das Kind im Arbeitszimmer schon begrüßt (danach beginnt das Gespräch mit „Da bist du ja wieder“).'],
   b_gruss:['das Kind schon mit dem Buchhändler gesprochen hat','das Kind noch nie mit dem Buchhändler gesprochen hat','Der Buchhändler hat das Kind schon begrüßt (danach beginnt das Gespräch anders).'],
   klavier_gespielt:['am Klavier schon gespielt wurde','am Klavier noch nicht gespielt wurde','Altes Merkzeichen aus der Zeit, als das Klavier das Rätsel war (nur noch für alte Spielstände).'],
   plakat_ab:['das lose Plakat eingerollt in der Tasche steckt','das lose Plakat noch an der Tafel hängt','Das Kind hat an der Plakattafel das lose Plakat eingerollt und in die Tasche gesteckt; dabei ist ein Notenfetzen herausgefallen. Vor dem Theater zeigt das Raumbild jetzt die Tafel ohne Plakat.'],
   plakat_frage:['Pips Frage zum Plakat beantwortet ist','Pips Frage zum Plakat noch offen ist','Pip hat den Notenfetzen aufgehoben, seine Frage zum Plakat (welches Ballett nicht von Tschaikowski ist) ist richtig beantwortet. Vor dem Theater ist die Tafel danach leer.'],
   auftrag3:['Ballettmeister Iwanow das Kind um Hilfe gebeten hat','Ballettmeister Iwanow das Kind noch nicht um Hilfe gebeten hat','Iwanow hat das Kind gebeten, die Noten für die Tänze der Süßigkeiten zu suchen (Auslöser von Akt 3). Jetzt öffnen sich Hafen, Instrumentenbauer und Kaffeehaus, und Blatt 5 und 6 werden gesucht.'],
   auftrag4:['der Dirigent das Kind um das siebte Blatt gebeten hat','der Dirigent das Kind noch nicht um das siebte Blatt gebeten hat','Der Dirigent hat das Kind im Orchestergraben gebeten, den Trepak fürs Orchester zu besorgen (Auslöser von Akt 4). Blatt 7 und 8 werden gesucht.'],
   familien_sortiert:['das Kind die Instrumentenfamilien sortiert hat','das Kind die Instrumentenfamilien noch nicht sortiert hat','Das Kind hat im Orchestergraben die umgefallenen Instrumentenkoffer den vier Familien zugeordnet. Erst danach lässt sich der Sitzplan legen.'],
   sitzplan_gelegt:['das Kind den Sitzplan des Orchesters gelegt hat','das Kind den Sitzplan des Orchesters noch nicht gelegt hat','Das Kind hat im Orchestergraben die Familien auf dem Sitzplan richtig platziert (Leise vorn, Laute hinten). Erst danach lässt sich „Wer spielt da?“ lösen.'],
   klaenge_erkannt:['das Kind die Soloinstrumente erkannt hat','das Kind die Soloinstrumente noch nicht erkannt hat','Das Kind hat im Orchestergraben vier Soloklänge den richtigen Instrumenten zugeordnet (Stück A von Blatt 7).'],
   trepak_getippt:['das Kind die Trepak-Probe im Ballettsaal bestanden hat','das Kind die Trepak-Probe im Ballettsaal noch nicht bestanden hat','Das Kind hat im Ballettsaal beim Trepak die zwei Schläge richtig erkannt (Stück B von Blatt 7).'],
   warja_geholfen:['das Kind Warja am Klavier geholfen hat','das Kind Warja am Klavier noch nicht geholfen hat','Das Kind hat Warja beim Üben der Zuckerfee geholfen (Hörfrage hoch oder tief; Stück A von Blatt 8).'],
   klangvergleich:['das Kind die Klänge von Klavier, Harfe und Celesta unterschieden hat','das Kind die Klänge von Klavier, Harfe und Celesta noch nicht unterschieden hat','Das Kind hat auf der Probebühne dieselbe Melodie auf Klavier, Harfe und Celesta gehört und jeden Klang richtig zugeordnet (Stück B von Blatt 8).'],
   celesta_darf:['Tschaikowski die Celesta für die Aufführung eingeplant hat','Tschaikowski die Celesta noch nicht eingeplant hat','Tschaikowski hat auf der Probebühne erlaubt, dass die Celesta in der Zuckerfee mitspielt. Erst jetzt lässt sich der Klangvergleich an der Celesta machen.'],
   generalprobe:['die Generalprobe begonnen hat','die Generalprobe noch nicht begonnen hat','Blatt 8 ist benannt, Tschaikowski ruft zur Generalprobe auf die Probebühne. Dort geht gleich die Celesta kaputt.'],
   celesta_kaputt:['die Celesta auf der Probebühne kaputt ist','die Celesta auf der Probebühne noch heil ist','Die Celesta klingt falsch, ein Klangplättchen fehlt. Tschaikowski schickt das Kind los; durch die Luke geht es ins Kulissenlager (Wendung von Akt 4).'],
   luecke_gefunden:['das Kind die Lücke in der Celesta gefunden hat','das Kind die Lücke in der Celesta noch nicht gefunden hat','Das Kind hat an der Celesta aus der Länge der Nachbarplättchen erschlossen, welches Plättchen fehlt (lange Plättchen klingen tiefer). Jetzt weiß es, welches es braucht.'],
   plaettchen_da:['das Kind das Klangplättchen der Celesta hat','das Kind das Klangplättchen der Celesta noch nicht hat','Der Mäusekönig hat dem Kind das Klangplättchen gegeben, nachdem alle neun Rätsel gelöst waren. Es kommt in die Tasche.'],
   celesta_repariert:['die Celesta repariert ist','die Celesta noch kaputt ist','Das Kind hat das Plättchen an der richtigen Stelle eingesetzt (fünf Plättchen von c5 bis g5, geordnet nach der Länge). Die Celesta klingt wieder. Danach geht es zur Uraufführung.'],
   k_start:['das Kind beim Mäusekönig mitspielt','das Kind beim Mäusekönig noch nicht mitspielt','Das Kind hat dem Mäusekönig zugesagt, seine neun Rätsel zu lösen, um das Plättchen zu bekommen. Die Rätsel erscheinen nacheinander am Spiegel.'],
   k_r1:['das Kind das erste Rätsel des Mäusekönigs gelöst hat','das Kind das erste Rätsel des Mäusekönigs noch nicht gelöst hat','Erstes Rätsel am Spiegel gelöst: Walzer, Mitzählen im Dreiertakt (Aufwärmen).'],
   k_r2:['das Kind das zweite Rätsel des Mäusekönigs gelöst hat','das Kind das zweite Rätsel des Mäusekönigs noch nicht gelöst hat','Zweites Rätsel am Spiegel gelöst: Marsch, die Geschichte des Balletts in die richtige Reihenfolge bringen.'],
   k_r3:['das Kind das dritte Rätsel des Mäusekönigs gelöst hat','das Kind das dritte Rätsel des Mäusekönigs noch nicht gelöst hat','Drittes Rätsel am Spiegel gelöst: Ouvertüre, in der die tiefsten Streicher schweigen (Hörfrage).'],
   k_r4:['das Kind das vierte Rätsel des Mäusekönigs gelöst hat','das Kind das vierte Rätsel des Mäusekönigs noch nicht gelöst hat','Viertes Rätsel am Spiegel gelöst: Süßigkeiten den Ländern und Tänzen zuordnen.'],
   k_r5:['das Kind das fünfte Rätsel des Mäusekönigs gelöst hat','das Kind das fünfte Rätsel des Mäusekönigs noch nicht gelöst hat','Fünftes Rätsel am Spiegel gelöst: Chinesischer Tanz, die hohe, leichte Flöte erkennen (Hörfrage).'],
   k_r6:['das Kind das sechste Rätsel des Mäusekönigs gelöst hat','das Kind das sechste Rätsel des Mäusekönigs noch nicht gelöst hat','Sechstes Rätsel am Spiegel gelöst: Arabischer Tanz, die Klangfarbe der Klarinette erkennen (Hörfrage).'],
   k_r7:['das Kind das siebte Rätsel des Mäusekönigs gelöst hat','das Kind das siebte Rätsel des Mäusekönigs noch nicht gelöst hat','Siebtes Rätsel am Spiegel gelöst: Sitzplan, wer im Orchester wo sitzt.'],
   k_r8:['das Kind das achte Rätsel des Mäusekönigs gelöst hat','das Kind das achte Rätsel des Mäusekönigs noch nicht gelöst hat','Achtes Rätsel am Spiegel gelöst: Celesta, die Länge der Plättchen und die Tonhöhe (Hörfrage).'],
   k_r9:['das Kind alle neun Rätsel des Mäusekönigs gelöst hat','das Kind noch nicht alle neun Rätsel des Mäusekönigs gelöst hat','Neuntes und letztes Rätsel am Spiegel gelöst: Tschaikowski, zwei seiner berühmten Ballette (Hörfrage). Jetzt gibt der Mäusekönig das Plättchen her.'],
   koenig_eingeladen:['das Kind den Mäusekönig zur Uraufführung eingeladen hat','das Kind den Mäusekönig nicht zur Uraufführung eingeladen hat','Das Kind hat den einsamen Mäusekönig freiwillig zur Uraufführung eingeladen. Im Finale sitzt er oben am Kronleuchter.'],
   loge_frei:['die Loge im Zuschauerraum frei ist','die Loge im Zuschauerraum noch nicht frei ist','Die Celesta ist heil, Tschaikowski schickt das Kind zur Uraufführung. Im Zuschauerraum öffnet sich die Loge, das Finale beginnt.'],
   finale:['der Vorhang zur Uraufführung aufgegangen ist','der Vorhang zur Uraufführung noch zu ist','Das Kind sitzt in der Loge und hat den Vorhang geöffnet. Jetzt lassen sich die acht Stücke des Programms nacheinander anhören.'],
   spiel_ende:['das Spiel zu Ende ist','das Spiel noch nicht zu Ende ist','Das Kind hat die Uraufführung bis zum Schluss erlebt (Schlussgespräch in der Loge). Das ist das Ende des Spiels; danach darf es weiter herumhören.'],
   tee_gehoert:['das Kind die Teekarte der Teestube gelöst hat','das Kind die Teekarte der Teestube noch nicht gelöst hat','Das Kind hat in der Teestube die Teekarte gelöst (Stück A von Blatt 5, Hörfrage zur Spieluhr). Zusammen mit der Tanztafel löst das den Unfall aus.'],
   tanztafel:['das Kind die Tafel mit den Tänzen im Ballettsaal geordnet hat','das Kind die Tafel mit den Tänzen noch nicht geordnet hat','Das Kind hat im Ballettsaal vier Tänze den vier Ländern zugeordnet (Stück B von Blatt 5). Zusammen mit der Teekarte löst das den Unfall aus.'],
   kolja_aus:['Kolja sich verletzt hat und nicht tanzen kann','Kolja noch gesund ist','Kolja hat sich beim Üben den Fuß verletzt (Unfall, Iwanow erzählt es beim Betreten des Ballettsaals). Er sitzt auf der Bank, ein Ersatz für den Chinesischen Tanz wird gesucht.'],
   ersatz_gefunden:['ein Ersatz für Kolja gefunden ist','noch kein Ersatz für Kolja gefunden ist','Eines der drei Kinder (Sohn des Wirts, Tochter der Teedame, Schiffsjunge) kann den Takt des Chinesischen Tanzes und tanzt für Kolja.'],
   ersatz_wirtssohn:['der Sohn des Wirts für Kolja tanzt','der Sohn des Wirts nicht für Kolja tanzt','Der Sohn des Kaffeehauswirts ist der Ersatz für Kolja und steht danach im Ballettsaal (im Kaffeehaus ist er weg).'],
   ersatz_teetochter:['die Tochter der Teedame für Kolja tanzt','die Tochter der Teedame nicht für Kolja tanzt','Die Tochter der Teedame ist der Ersatz für Kolja und steht danach im Ballettsaal (in der Teestube ist sie weg).'],
   ersatz_schiffsjunge:['der Schiffsjunge für Kolja tanzt','der Schiffsjunge nicht für Kolja tanzt','Der Schiffsjunge ist der Ersatz für Kolja und steht danach im Ballettsaal (im Hafen ist er weg).'],
   probiert_wirtssohn:['das Kind den Takt beim Sohn des Wirts probiert hat','das Kind den Takt beim Sohn des Wirts noch nicht probiert hat','Das Kind hat dem Sohn des Wirts den Takt des Chinesischen Tanzes vorgemacht. Erst wenn alle drei Kinder probiert haben, findet das zuletzt besuchte den Takt.'],
   probiert_teetochter:['das Kind den Takt bei der Tochter der Teedame probiert hat','das Kind den Takt bei der Tochter der Teedame noch nicht probiert hat','Das Kind hat der Tochter der Teedame den Takt des Chinesischen Tanzes vorgemacht. Erst wenn alle drei Kinder probiert haben, findet das zuletzt besuchte den Takt.'],
   probiert_schiffsjunge:['das Kind den Takt beim Schiffsjungen probiert hat','das Kind den Takt beim Schiffsjungen noch nicht probiert hat','Das Kind hat dem Schiffsjungen den Takt des Chinesischen Tanzes vorgemacht. Erst wenn alle drei Kinder probiert haben, findet das zuletzt besuchte den Takt.'],
   kolja_lohn:['Kolja sich schon bedankt hat','Kolja sich noch nicht bedankt hat','Kolja hat sich für den Ersatz bedankt und das dritte Stück von Blatt 5 gegeben (Stück C).'],
   kaffee_beschrieben:['das Kind die Kaffeesäcke im Kaffeehaus gelöst hat','das Kind die Kaffeesäcke im Kaffeehaus noch nicht gelöst hat','Das Kind hat den Arabischen Tanz mit dem Chinesischen Tanz verglichen (langsam und leise gegen hoch und hell; Stück A von Blatt 6, Rätsel an den Kaffeesäcken).'],
   kiste_gefragt:['das Kind den Hafenarbeiter nach der Kiste gefragt hat','das Kind den Hafenarbeiter noch nicht nach der Kiste gefragt hat','Der Hafenarbeiter hat gesagt, dass er die Kiste aus Paris nur gegen Tschaikowskis Frachtbrief herausgibt. Jetzt liegt der Frachtbrief im Arbeitszimmer bereit, und die Kiste im Hafen lässt sich öffnen.'],
   frachtbrief_da:['das Kind den Frachtbrief hat','das Kind den Frachtbrief noch nicht hat','Das Kind hat im Arbeitszimmer den von Tschaikowski unterschriebenen Frachtbrief für die Kiste aus Paris mitgenommen.'],
   kiste_uebergeben:['die Kiste aus Paris geöffnet und übergeben ist','die Kiste aus Paris noch zu ist','Das Kind hat dem Hafenarbeiter den Frachtbrief gegeben und die Kiste geöffnet (Stück B von Blatt 6). Die Kiste geht zum Instrumentenbauer.'],
   harfe_gestimmt:['die große Harfe gestimmt ist','die große Harfe noch verstimmt ist','Das Kind hat in der Werkstatt die Saiten der großen Harfe von tief nach hoch gelegt und sie damit gestimmt; der Instrumentenbauer schenkt danach eine kleine Harfe.'],
   celesta_gezeigt:['der Instrumentenbauer die Celesta gezeigt hat','der Instrumentenbauer die Celesta noch nicht gezeigt hat','Der Instrumentenbauer hat die Celesta aus der Kiste gezeigt. Erst jetzt öffnet sich der Vorhang mit dem Rätsel.'],
   klangfarben_erkannt:['das Kind die Klangfarben erkannt hat','das Kind die Klangfarben noch nicht erkannt hat','Das Kind hat hinter dem Vorhang Harfe, Glockenspiel und Celesta an ihrem Klang erkannt (Stück C von Blatt 6, Klangfarben-Detektiv).']};
  function flagge(n){
    if(FL[n])return{ja:FL[n][0],nein:FL[n][1],was:FL[n][2]};
    let b;
    if((b=/^blatt(\d*)_ganz$/.exec(n))){const i=+(b[1]||1);return{ja:'das Kind das '+ordW(i)+' Notenblatt zusammengesetzt hat',nein:'das '+ordW(i)+' Notenblatt noch nicht zusammengesetzt ist',was:'Das '+ordW(i)+' Notenblatt ist aus seinen Stücken zusammengesetzt.'}}
    if((b=/^tsch_blatt(\d+)$/.exec(n))){const i=+b[1];return{ja:'Tschaikowski das ganze '+ordW(i)+' Blatt gesehen hat',nein:'Tschaikowski das ganze '+ordW(i)+' Blatt noch nicht gesehen hat',was:'Das Kind hat Tschaikowski das ganze '+ordW(i)+' Blatt gezeigt (Anlaufstelle). Erst dann öffnet sich das Notenpult dafür.'}}
    if((b=/^blatt(\d+)_benannt$/.exec(n))){const i=+b[1];return{ja:'das Stück auf dem '+ordN(i)+' Blatt benannt ist',nein:'das Stück auf dem '+ordN(i)+' Blatt noch nicht benannt ist',was:'Am Notenpult ist das Stück des '+ordN(i)+' Blatts richtig benannt: Das Rätsel ist gelöst, das Blatt liegt auf dem Pult.'}}
    if((b=/^blatt(\d+)_suche$/.exec(n))){const i=+b[1];return{ja:'Tschaikowski das Kind nach dem '+ordN(i)+' Blatt geschickt hat',nein:'Tschaikowski das Kind noch nicht nach dem '+ordN(i)+' Blatt geschickt hat',was:'Tschaikowski hat das Kind losgeschickt, das '+ordW(i)+' Blatt zu suchen (Auslöser). Erst jetzt erscheinen die Fundstellen dieses Blatts.'}}
    if((b=/^akt(\d+)_ende$/.exec(n))){const i=+b[1];return{ja:'Akt '+i+' abgeschlossen ist',nein:'Akt '+i+' noch nicht abgeschlossen ist',was:'Akt '+i+' ist abgeschlossen (Tschaikowski hat sich bedankt'+(i===1?', jetzt geht es zur Probe':'')+(AKTE.find(x=>x.akt===i)&&AKTE.find(x=>x.akt===i).titel?'; „'+AKTE.find(x=>x.akt===i).titel+'“':'')+').'}}
    const m=/^([a-z_]+):(.+)$/.exec(String(n));
    if(m){const[,f,id]=m;
      if(f==='gehoert')return{ja:'das Kind die Melodie „'+melName(id)+'“ gehört hat',nein:'das Kind die Melodie „'+melName(id)+'“ noch nicht gehört hat',was:'Die Melodie „'+melName(id)+'“ wurde gehört (sie steht im Notizbuch).'};
      if(f==='prog_gehoert')return{ja:'das Kind „'+melName(id)+'“ in der Loge gehört hat',nein:'das Kind „'+melName(id)+'“ in der Loge noch nicht gehört hat',was:'„'+melName(id)+'“ wurde in der Loge beim Finale gehört (Programmzettel).'};
      if(f==='kennt')return{ja:'das Kind den Namen „'+melName(id)+'“ kennt',nein:'das Kind den Namen „'+melName(id)+'“ noch nicht kennt',was:'Das Kind kennt den Namen der Melodie „'+melName(id)+'“.'};
      if(f==='gelernt')return{ja:'das Kind „'+wName(id)+'“ gelesen hat',nein:'das Kind „'+wName(id)+'“ noch nicht gelesen hat',was:'„'+wName(id)+'“ ist gelesen und steht im Notizbuch.'};
      if(f==='geklaert')return{ja:'das Rätsel zu „'+wName(id)+'“ gelöst ist',nein:'das Rätsel zu „'+wName(id)+'“ noch offen ist',was:'Das Rätsel zu „'+wName(id)+'“ ist gelöst; Erinnerungen ans Notizbuch dazu hören auf.'};
      if(f==='nuss')return{ja:'der versteckte Nussknacker in „'+raumTitel(id)+'“ gefunden ist',nein:'der versteckte Nussknacker in „'+raumTitel(id)+'“ noch nicht gefunden ist',was:'Der versteckte Nussknacker in „'+raumTitel(id)+'“ ist gefunden.'};
      if(f==='instrument')return{ja:'das Instrument „'+instrName(id)+'“ gesammelt ist',nein:'das Instrument „'+instrName(id)+'“ noch nicht gesammelt ist',was:'Das Instrument „'+instrName(id)+'“ ist in der Sammlung.'};
      if(f==='abgelegt'){const[ra,oi]=id.split('.');return{ja:'der Gegenstand an „'+ortName(ra,oi)+'“ abgegeben ist',nein:'der Gegenstand an „'+ortName(ra,oi)+'“ noch nicht abgegeben ist',was:'Der Gegenstand ist an „'+ortName(ra,oi)+'“ abgegeben und bleibt dort.'}}}
    warn('Merkzeichen ohne Beschreibung: '+n);
    return{ja:'das Merkzeichen „'+n+'“ gesetzt ist',nein:'das Merkzeichen „'+n+'“ nicht gesetzt ist',was:'Noch ohne Beschreibung im Drehbuch.'}}
  const klauseln=b=>[...arr(obj(b).wenn).map(f=>flagge(f).ja),...arr(obj(b).braucht).map(f=>flagge(f).ja),...arr(obj(b).hat).map(g=>'das Kind „'+itemName(g)+'“ in der Tasche hat'),
    ...arr(obj(b).nicht).map(f=>flagge(f).nein),...arr(obj(b).ohne).map(g=>'das Kind „'+itemName(g)+'“ nicht in der Tasche hat')];
  const wennSatz=(vorn,b)=>{const k=klauseln(b);return k.length?vorn+' '+und(k)+'.':null};
  /* Zahlen mit Komma, Sekunden aus Millisekunden */
  const dez=n=>String(Math.round(n*100)/100).replace('.',',');
  const sek=ms=>dez(ms/1000);
  /* bildfolge (seit dem Plakat): eine kleine Bewegung im Bild, aus einem Streifen von Einzelbildern (img/anim/*.webp) */
  function bildfolgeSatz(f,pfad,imRaumbild){
    if(!einfach(f)){unbekannt(pfad,'bildfolge ist kein Objekt',f);return null}
    pruefeFelder(f,['bild','bilder','px','folge','takt','pause'],pfad);
    const folge=arr(f.folge).filter(Number.isInteger).map(n=>n+1),pause=Number.isFinite(f.pause)?f.pause:0;
    const px=arr(f.px).length===4&&arr(f.px).every(Number.isFinite)?f.px:null;
    return (imRaumbild?'Im Bild bewegt sich '+(px?'eine kleine Stelle':'etwas'):'An diesem Ort bewegt sich das Bild')+' (Bildfolge: Datei '+(text(f.bild)?path.basename(f.bild):'?')+', '+(Number.isInteger(f.bilder)?f.bilder+' Bilder':'Zahl der Bilder offen')
      +(folge.length?', Folge '+folge.join(', '):'')+(Number.isFinite(f.takt)?', alle '+f.takt+' Millisekunden das nächste Bild':'')
      +(pause>0?', danach '+sek(pause)+' Sekunden Pause, dann von vorn':', ohne Pause, immer weiter')
      +(px?'; Randnotiz: Ausschnitt '+dez(px[2])+' mal '+dez(px[3])+' Punkte im Raumbild, links oben bei '+dez(px[0])+' und '+dez(px[1]):'')+').'}
  /* akt: ein Teil gehört zu einem späteren Akt und erscheint erst, wenn dieser freigegeben ist */
  function aktHinweis(n,pfad,d){
    if(!Number.isInteger(n)){unbekannt(pfad,'akt ist keine ganze Zahl',n);return}
    const a=AKTE.find(x=>x.akt===n);
    NOTE(['Gehört zu Akt '+n+': Gibt es erst, wenn Akt '+n+' freigegeben ist'+(a&&!a.freigegeben?' (zurzeit noch nicht freigegeben)':'')+'.'],d)}

  /* ---------- Dokument ---------- */
  const DOC=[];const add=n=>{DOC.push(n);return n};
  const H=(l,t,id)=>add({t:'h',l,text:t,id:id||null});
  const P=(inl,d=null,k='')=>add({t:'p',inl:[].concat(inl),d,k});
  const NOTE=(inl,d)=>P(inl,d,'note');
  const COND=(inl,d)=>P(inl,d,'cond');
  const WIRK=(inl,d)=>P(inl,d,'wirk');
  const ABGEDECKT=new Map(); // Pfad in den Daten -> Kennung
  const ZEILEN=[];             // {id,sp,tx,pfad}
  const ZAEHL=new Map();
  const kennung=pre=>{const n=(ZAEHL.get(pre)||0)+1;ZAEHL.set(pre,n);return pre+'-'+pad(n)};
  /* eine gesprochene Zeile ausgeben (pfad: Stelle in den Daten, für die Vollständigkeit) */
  function sage(pre,raw,pfad,d=0,tag=''){
    const id=kennung(pre),{sp,tx}=zerlege(raw);
    if(!SPRECHER[sp])warn('Unbekanntes Sprecherkürzel „'+sp+'“ in '+pfad);
    ZEILEN.push({id,sp,tx,pfad});if(pfad)ABGEDECKT.set(pfad,id);
    return add({t:'z',id,sp,tx,d,tag})}
  const sageAlle=(pre,liste,pfad,d=0,tag='')=>arr(liste).forEach((z,i)=>{if(istZeile(z))sage(pre,z,pfad+'['+i+']',d,tag);else if(z!==undefined)unbekannt(pfad+'['+i+']','Zeile ohne Sprecherkürzel',z)});
  /* Abschluss eines Akts (seit K29: AKTE[n].titel und ausblick): beim ersten Ort, an dem der Akt endet, mit den Zeilen des Ausblicks; an weiteren Stellen ein Verweis */
  const AUSBLICK=new Map();
  function ausblick(n,d){
    const a=AKTE.find(x=>x.akt===n);if(!a)return;
    if(AUSBLICK.has(n)){P(['Danach der Abschluss von Akt '+n+' (Zeilen beim ',{a:'#'+AUSBLICK.get(n),text:'ersten Ende des Akts'},').'],d,'note');return}
    const anker='abschluss-akt'+n;AUSBLICK.set(n,anker);
    P([{anker},{b:'Abschluss von Akt '+n+(a.titel?' „'+a.titel+'“':'')+':'},' Das Spiel zeigt die geretteten Blätter'+(GESAMT?' (… von '+GESAMT+')':'')+', was das Kind gelernt hat, die gefundenen Nussknacker und Instrumente'+(arr(a.ausblick).length?', dazu den Ausblick:':'.')],d);
    sageAlle('AKT'+n,a.ausblick,'AKTE['+a.i+'].ausblick',d+1,'Ausblick')}

  /* ---------- Bilder ---------- */
  const BILDER=[];
  function bildDatei(datei,unter='',breite=480){
    const name=(unter?unter+'/':'')+path.basename(datei).replace(/\.[^.]+$/,'')+'.jpg';
    if(!BILDER.some(b=>b.ziel===name))BILDER.push({quelle:datei,ziel:name,breite});
    return 'drehbuch-bilder/'+name}
  function bild(datei,alt){
    if(!text(datei))return;
    add({t:'img',src:bildDatei(datei),alt})}

  /* ---------- gesetzt und abgefragt (für die Merkzeichen) ---------- */
  const GESETZT=new Map(),GELESEN=new Map();
  const merke=(M,f,wo)=>{if(!M.has(f))M.set(f,[]);const l=M.get(f);if(!l.some(x=>JSON.stringify(x)===JSON.stringify(wo)))l.push(wo)};
  const leseBed=(b,wo)=>{for(const k of['wenn','nicht','braucht'])for(const f of arr(obj(b)[k]))if(text(f))merke(GELESEN,f,wo)};

  /* ================= Kopf ================= */
  const fertigeRaeume=Object.entries(R).filter(([,r])=>obj(r).fertig===true).map(([id])=>id);
  const aktHoch=Math.max(1,...AKTE.map(a=>a.akt));
  H(1,'Drehbuch: Das Nussknacker-Abenteuer, '+(aktHoch>1?(aktHoch===2?'Akt 1 und 2':'Akt 1 bis '+aktHoch):'Akt 1'),'titel');
  P(['Achtung, verrät alle Lösungen.'],null,'warnung');
  P(['Lesbare Fassung aller Texte und Abläufe der Spielwelt, erzeugt aus den Daten des Spiels (',{code:'raeume.js'},'). Jede gesprochene Zeile steht hier mit Sprecher und einer festen Kennung (zum Beispiel ',{code:'MAR-stand-01'},': Raum, Ort, laufende Nummer). Was das Kind als Antwort auswählt, steht in Anführungszeichen hinter „Das Kind“.']);
  P(fertigeRaeume.length?['Freigegeben sind: '+und(fertigeRaeume.map(raumTitel))+'. Alle anderen Räume sind Entwürfe. Zeilen mit eigener Aufnahme tragen die Marke „Aufnahme“.']
    :['Alle Räume sind noch Entwürfe (nicht freigegeben). Keine Zeile hat bisher eine eigene Aufnahme, es sei denn, sie trägt die Marke „Aufnahme“.']);
  add({t:'stand'});

  /* ================= Überblick ================= */
  H(2,AKTE.some(a=>a.akt===2)?'Überblick: der rote Faden der Akte':'Überblick: der rote Faden von Akt 1','ueberblick');
  {
    const da=(raum,id)=>arr(obj(R[raum]).orte).some(o=>obj(o).id===id);
    const ortV=(raum,id)=>obj(arr(obj(R[raum]).orte).find(o=>obj(o).id===id));
    const raumVon=id=>Object.keys(R).find(r=>da(r,id))||null; // seit K30 heißen die Räume von Akt 2 anders (Probensaal → Zuschauerraum, Orchestergraben, Ballettsaal)
    const aktTuer=Object.entries(R).flatMap(([r,x])=>arr(obj(x).orte).filter(o=>einfach(o)&&o.art==='ausgang'&&o.akt_ende===1).map(o=>[r,o])) [0]||null;
    const akt2Raum=aktTuer&&Array.isArray(aktTuer[1].ziel)?raumTitel(aktTuer[1].ziel[0]):'Probensaal';
    const probeRaum=raumVon('dirigent_auftakt')?raumTitel(raumVon('dirigent_auftakt')):akt2Raum;
    /* zwei Fassungen: mit zweitem Blatt (seit K24) oder nur mit dem ersten; gewählt nach den Daten */
    const drei=AKTE.some(a=>a.akt===2)&&!!raumVon('dirigent_auftakt')&&!!raumVon('pult');
    const zwei=!drei&&K.filter(k=>Array.isArray(obj(k).stuecke)).length>=2&&da('arbeitszimmer','notenpult2');
    const stuetzen=[['foyer','tsch_anfang'],['markt','stand'],['foyer','buerotuer'],['buero','schublade'],['buero','papierkorb'],['arbeitszimmer','tsch'],['arbeitszimmer','notenpult'],['buero','spieluhr'],
      ...(zwei?[['arbeitszimmer','notenpult2'],['arbeitszimmer','album'],['buchladen','buch'],['theater_aussen','plakat_lose'],['markt','drehorgel'],['buchladen','buchhaendler']]:[])];
    if(drei)stuetzen.push(['arbeitszimmer','notenpult2'],['arbeitszimmer','album'],['buchladen','buch'],['theater_aussen','plakat_lose'],[raumVon('dirigent_auftakt'),'dirigent_auftakt'],[raumVon('pult'),'pult'],
      ['suesswaren','ladentisch'],['suesswaren','haendlerin'],['buehnenbau','buehnenbauer'],['buehnenbau','modell_ordnen'],['buehnenbau','stimmung'],[raumVon('probe2')||'?','probe2'],['suesswaren','schachtel'],['arbeitszimmer','notenpult3'],['arbeitszimmer','notenpult4']);
    const fehlt=stuetzen.filter(([r,i])=>!r||!da(r,i));
    if(drei&&!aktTuer)fehlt.push(['Tür mit akt_ende 1']);
    if(drei&&!eigen(obj(ortV('arbeitszimmer','tsch').knoten),'ende2'))fehlt.push(['arbeitszimmer','tsch','ende2']);
    if(zwei&&!eigen(obj(ortV('arbeitszimmer','tsch').knoten),'blatt2'))fehlt.push(['arbeitszimmer','tsch','blatt2']);
    if(fehlt.length)warn('Überblick veraltet: es fehlen '+fehlt.map(x=>x.join('.')).join(', '));
    const loesVon=id=>{const q=obj(ortV('arbeitszimmer',id).raetsel);return text(q.benennen)?melName(q.benennen):'?'};
    const loes=loesVon('notenpult'),loes2=loesVon('notenpult2'),loes3=loesVon('notenpult3'),loes4=loesVon('notenpult4');
    const akt2=AKTE.find(a=>a.akt===2),frei2=!!(akt2&&akt2.freigegeben),A2=frei2?'':' (noch nicht freigegeben)';
    const code=obj(ortV('buero','schublade').raetsel).ans;
    const hand=mitHand?'Den Schlüssel in die Hand nehmen und auf die Tür tippen; er bleibt in der Tür stecken.':'Mit dem Schlüssel geht es hinein.';
    const L=drei?[
     ['Akt 1, Anfangsszene im Foyer (geführt): ','Tschaikowski stellt sich vor; seine Notenblätter sind verschwunden, zuletzt hatte er sie auf dem Weihnachtsmarkt. Er gibt den Stadtplan und bittet: „Komm zu mir, sobald du etwas Neues gefunden hast.“ Das Kind stolpert über Pip, Pip gibt das Notizbuch.'],
     ['Akt 1, Markt und Büro: ','Unter dem Marktstand liegt ein halbes Notenblatt'+(mitHand?' (Pip erklärt Tasche und Hand)':'')+', dabei schlägt die Turmuhr zehn: Erst jetzt geht im Foyer die Bürotür auf (Zehn-Uhr-Tor). Die Drehorgel spielt den Marsch; wer für den Drehorgelspieler die Kurbel dreht, bekommt seine Flöte. Im Büro: Kalender '+(text(code)?code:'?')+' öffnet die Schublade (Schlüssel), im Papierkorb liegt das andere halbe Blatt, die Spieluhr spielt den „'+loes+'“.'],
     ['Akt 1, Blatt 1: ','Zusammensetzen, Tschaikowski im Arbeitszimmer zeigen (Anlaufstelle), am Notenpult summen, vorspielen, benennen: „'+loes+'“.'],
     ['Akt 1, Blatt 2: ','Tschaikowski schickt das Kind los: Das nächste Blatt gehört zum Anfang der Geschichte. Drei Stücke: Bilder der Geschichte ordnen (Buchladen), Bilder von Tschaikowskis Leben ordnen (Fotoalbum), Pips Frage zum Plakat: Das Kind rollt an der Plakattafel das lose Plakat ein, dabei fällt ein Notenfetzen zu Boden, und Pip hebt ihn erst nach der richtigen Antwort heraus. Zusammensetzen, zeigen, benennen: „'+loes2+'“.'],
     ['Ende von Akt 1: ','Tschaikowski dankt, „Auf zur Probe!“; die Tür zum '+akt2Raum+' führt in Akt 2.'+(frei2?'':' Im veröffentlichten Spiel endet der Ausschnitt hier.')],
     ['Akt 2'+A2+', '+probeRaum+': ','Das Orchester probt die Ouvertüre. Der Dirigent bittet um zwei weitere Blätter und lehrt drei Wortpaare, um Musik zu beschreiben: schnell oder langsam, laut oder leise, hoch oder tief.'],
     ['Akt 2'+A2+', Blatt 3: ','Drei Stücke: am Dirigentenpult zweimal richtig dirigieren (Schnee: schnell und leise; Riese: langsam und laut), im Süßwarenladen die Klangstäbe des Glockenspiels von tief nach hoch legen (die Händlerin schenkt das Glockenspiel), beim Bühnenbauer das Brummen seines Kontrabasses beschreiben (tief und langsam). Die Requisiten der Händlerin öffnen das Tor der Werkstatt. Zusammensetzen, zeigen, benennen: „'+loes3+'“.'],
     ['Akt 2'+A2+', die Katastrophe: ','Beim Bühnenbauer sind alle Kulissen umgefallen. Er erzählt den zweiten Teil der Geschichte; das Kind ordnet die Kulissen im Modelltheater und gibt jeder Kulisse ihre Musik. Das Bühnenbild steht, als Dank gibt es den Kontrabass.'],
     ['Akt 2'+A2+', Blatt 4: ','Bei der Probe mit Bühnenbild spielt das Orchester den Tanz der Rohrflöten; Frage, wie sich die Musik verändert. In der Marzipanschachtel im Süßwarenladen liegt ein weiteres Stück. Zusammensetzen, zeigen, benennen: „'+loes4+'“.'],
     ['Ende von Akt 2'+A2+': ','Tschaikowski: Vier Blätter liegen auf dem Pult, „Auf in den Ballettsaal!“ Dort proben schon die Tänze aus dem Reich der Süßigkeiten; auf der Karte erscheinen Hafen, Instrumentenbauer und Kaffeehaus, betreten kann man sie erst nach Iwanows Auftrag. Nebenbei: versteckte Nussknacker in jedem Raum, Pips Hilfe in drei Stufen.']]
    :zwei?[
     ['Anfangsszene im Foyer (geführt): ','Tschaikowski stellt sich vor. Seine Notenblätter sind verschwunden, zuletzt hatte er sie auf dem Weihnachtsmarkt. Er gibt den Stadtplan und bittet: „Komm zu mir, sobald du etwas Neues gefunden hast“ (sein Arbeitszimmer liegt hinter dem Büro). Das Kind stolpert über Pip, Pip gibt das Notizbuch.'],
     ['Markt: ','Durch die Eingangstür hinaus, mit dem Stadtplan zum Weihnachtsmarkt. Unter dem Marktstand liegt ein halbes Notenblatt'+(mitHand?'; beim ersten Fund erklärt Pip Tasche und Hand':'')+'. Die Drehorgel spielt den Marsch und nennt seinen Namen. Der Drehorgelspieler gibt einen Tipp zum Zahlenschloss.'],
     ['Zehn-Uhr-Tor: ','Beim Fund am Marktstand schlägt die Turmuhr zehn. Erst danach geht im Foyer die Tür zum Büro auf.'],
     ['Büro: ','Am Kalender steht '+(text(code)?code:'?')+', die Zahl für das Schloss der Schublade; darin liegt der Schlüssel. Im Papierkorb liegt das andere halbe Blatt. Die Spieluhr spielt den „'+loes+'“ (Schildchen).'],
     ['Blatt 1 zusammensetzen und zeigen: ','Die zwei Stücke in die richtige Reihenfolge und richtig herum legen (Notenschlüssel zuerst). '+hand+' Tschaikowski sieht das ganze Blatt („Ich habe etwas gefunden!“), erst dann öffnet sich das Notenpult.'],
     ['Notenpult, Blatt 1: ','Blatt ablegen, summen, vorspielen, Frage nach dem Namen. Lösung: „'+loes+'“ (Name von der Spieluhr). Das Blatt bleibt auf dem Pult.'],
     ['Auslöser für Blatt 2: ','Tschaikowski spricht das Kind von selbst an: Das nächste Blatt gehört zum Anfang der Geschichte, zur Weihnachtsfeier. Jetzt erscheinen drei neue Fundstellen.'],
     ['Drei Stücke: ','Im Buchladen erzählt der Buchhändler die Geschichte; danach legt das Kind die Bilder der Geschichte in die richtige Reihenfolge und bekommt das Lesezeichen aus dem Buch. Im Arbeitszimmer ordnet es nach Tschaikowskis Lebenslauf die Bilder seines Fotoalbums. Vor dem Theater beantwortet es Pips Frage nach Titel und Komponist (die Antwort steht auf dem großen Plakat) und findet ein Stück hinter dem losen Plakat.'],
     ['Blatt 2 zusammensetzen und zeigen: ','Drei Stücke: das mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende. Dann Tschaikowski zeigen.'],
     ['Notenpult, Blatt 2: ','Lösung: „'+loes2+'“ (den Namen kennt das Kind von der Drehorgel). Danach dankt Tschaikowski: Ende von Akt 1, „Auf zur Probe!“; an der Tür zum '+akt2Raum+' schließt der Akt. Nebenbei: versteckte Nussknacker in jedem Raum, Pips Hilfe in drei Stufen.']]
    :[
     ['Anfangsszene im Foyer (geführt): ','Tschaikowski stellt sich vor. Seine Notenblätter sind verschwunden, zuletzt hatte er sie auf dem Weihnachtsmarkt. Er gibt den Stadtplan und bittet: „Komm zu mir, sobald du etwas Neues gefunden hast“ (sein Arbeitszimmer liegt hinter dem Büro). Das Kind stolpert über Pip, Pip gibt das Notizbuch.'],
     ['Hinaus in die Stadt: ','Durch die Eingangstür, draußen den Stadtplan aufschlagen und zum Weihnachtsmarkt fahren.'],
     ['Markt: ','Unter dem Marktstand liegt ein halbes Notenblatt. Die Drehorgel spielt den Marsch (hier erfährt das Kind den Namen). Der Drehorgelspieler gibt einen Tipp zum Zahlenschloss im Büro.'],
     ['Zehn-Uhr-Tor: ','Beim Fund am Marktstand schlägt die Turmuhr zehn. Erst danach geht im Foyer die Tür zum Büro auf.'],
     ['Büro: ','Am Kalender steht das Jahr '+(text(code)?code:'?')+'; das ist die Zahl für das Schloss der Schublade, darin liegt der Schlüssel. Im Papierkorb liegt das andere halbe Notenblatt.'],
     ['Zusammensetzen: ','Das Kind tippt die beiden Stücke an und legt sie in die richtige Reihenfolge und richtig herum (das Stück mit dem Notenschlüssel zuerst). So entsteht das ganze Notenblatt.'],
     ['Arbeitszimmer, die Anlaufstelle: ','Mit dem Schlüssel geht es hinein. Das Kind zeigt Tschaikowski das ganze Blatt („Ich habe etwas gefunden!“); erst danach öffnet sich das Notenpult. Legt das Kind das Blatt vorher aufs Pult, spricht Tschaikowski es von selbst darauf an.'],
     ['Notenpult: ','Tschaikowski lässt das Blatt summen, spielt es vor und fragt, wie das Stück heißt.'],
     ['Spieluhr: ','Wer den Namen noch nicht kennt, findet ihn an der Spieluhr im Büro (Schildchen „'+loes+'“).'],
     ['Lösung: ','„'+loes+'“ ist richtig. Das erste von acht Blättern bleibt auf dem Pult, damit endet der Ausschnitt. Nebenbei: der Buchladen (Hoffmanns Märchen, die Musikdose), versteckte Nussknacker in jedem Raum, Pips Hilfe in drei Stufen.']];
    if(AKTE.length){add({t:'table',head:['Akt','Titel','im Spiel','Ziel','Räume'],rows:AKTE.map(a=>[[{b:'Akt '+a.akt}],[a.titel||'–'],[a.freigegeben?'freigegeben':'noch nicht freigegeben'],[a.braucht.length?a.braucht.map(blattName).join(', ')+' benannt':'–'],[a.raeume.length?a.raeume.filter(x=>eigen(R,x)).map(raumTitel).join(', '):'–']])});
      if(GESAMT)P(['Das ganze Spiel hat '+GESAMT+' Notenblätter; der Abschluss jedes Akts zählt, wie viele davon gerettet sind (zum Beispiel „2 von '+GESAMT+'“). Was das Spiel beim Abschluss eines Akts zeigt und sagt, steht dort, wo der Akt endet (siehe „Abschluss von Akt …“).']);
      if(AKTE.some(a=>!a.freigegeben))P(['Nicht freigegebene Akte sind fertig beschrieben, im veröffentlichten Spiel aber noch nicht zu erreichen.'],null,'warnung')}
    if(drei&&da('ballettsaal','iwanow_auftakt')){const a3=AKTE.find(a=>a.akt===3),A3=a3&&!a3.freigegeben?' (noch nicht freigegeben)':'';
      L.push(
       ['Akt 3'+A3+', Auftakt im Ballettsaal: ','Beim Betreten probt der Pianist den Trepak am Klavier. Ballettmeister Iwanow (Petipa ist krank) erzählt, dass jeder Tanz zu einer Köstlichkeit aus einem fernen Land gehört, und bittet das Kind, sich in der Stadt nach den fehlenden Noten umzuhören. Danach sind Hafen, Instrumentenbauer und Kaffeehaus auf der Karte betretbar; die Drehorgel spielt eine neue Walze, den Trepak.'],
       ['Akt 3'+A3+', Blatt 5 („'+loesVon('notenpult5')+'“): ','Drei Stücke: in der Teestube die Teekarte (Hörfrage mit der Spieluhr), im Ballettsaal die Tafel mit den Tänzen (vier Tänze den vier Ländern zuordnen), das dritte Stück gibt Kolja, nachdem für ihn Ersatz gefunden ist. Zusammensetzen, zeigen, benennen.'],
       ['Akt 3'+A3+', Kolja fällt aus: ','Sobald Teekarte und Tafel gelöst sind, verletzt sich Kolja (Iwanow erzählt es beim Betreten des Ballettsaals); er sitzt auf der Bank. Als Ersatz kommen der Sohn des Wirts (Kaffeehaus), die Tochter der Teedame (Teestube) und der Schiffsjunge (Hafen) in Frage. Bei jedem lässt das Kind den Takt des Chinesischen Tanzes probieren; wer zuletzt besucht wird, trifft ihn und tanzt für Kolja. Die beiden anderen helfen anders, Kolja bedankt sich mit dem dritten Stück.'],
       ['Akt 3'+A3+', Blatt 6 („'+loesVon('notenpult6')+'“): ','Drei Stücke: im Kaffeehaus an den Kaffeesäcken den Arabischen mit dem Chinesischen Tanz vergleichen; im Hafen die Kiste aus Paris, die der Hafenarbeiter nur gegen Tschaikowskis Frachtbrief herausgibt (den holt das Kind im Arbeitszimmer), und die der Instrumentenbauer bekommt; in der Werkstatt die Harfe stimmen, die Celesta ansehen und hinter dem Vorhang die Klangfarben erkennen. Zusammensetzen, zeigen, benennen.'],
       ['Ende von Akt 3'+A3+': ','Tschaikowski dankt: Sechs Notenblätter liegen auf dem Pult, und die Celesta ist heil angekommen.'])}

    if(drei&&da('kulissenlager','koenig')&&da('probebuehne','tsch_buehne')){const a4=AKTE.find(a=>a.akt===4),A4=a4&&!a4.freigegeben?' (noch nicht freigegeben)':'';
      L.push(
       ['Akt 4'+A4+', Auftakt im Orchestergraben: ','Das Orchester stimmt, der Dirigent bittet das Kind um das siebte Blatt, den Trepak fürs Orchester. Zwei neue Räume gehören zum Akt: die Probebühne (Tür im Zuschauerraum) und das Kulissenlager darunter.'],
       ['Akt 4'+A4+', Blatt 7 („'+loesVon('notenpult7')+'“): ','Zwei Stücke: im Orchestergraben die Koffer den Instrumentenfamilien zuordnen, den Sitzplan legen und die Soloklänge erkennen („Wer spielt da?“); im Ballettsaal die Trepak-Probe (Hörfrage mit zwei Schlägen). Zusammensetzen, zeigen, benennen.'],
       ['Akt 4'+A4+', Blatt 8 („'+loesVon('notenpult8')+'“): ','Zwei Stücke: im Ballettsaal Warja beim Üben helfen (hoch oder tief), auf der Probebühne an der Celesta Klavier, Harfe und Celesta am Klang unterscheiden. Zusammensetzen, zeigen, benennen; danach ruft Tschaikowski zur Generalprobe.'],
       ['Akt 4'+A4+', Wendung: ','Bei der Generalprobe klingt die Celesta falsch, ein Klangplättchen fehlt. Das Kind findet die Lücke (Plättchen nach der Länge vergleichen) und steigt durch die Luke ins Kulissenlager.'],
       ['Akt 4'+A4+', Mäusekönig: ','Im Kulissenlager sitzt der Mäusekönig auf einem Thron aus alten Programmheften und gibt das Plättchen nur her, wenn das Kind neun Rätsel am Spiegel löst. Sie wiederholen den Stoff aus dem ganzen Spiel (Walzer, Geschichte, Ouvertüre, Süßigkeiten, Chinesischer und Arabischer Tanz, Sitzplan, Celesta, Tschaikowski). Danach darf das Kind ihn freiwillig zur Uraufführung einladen.'],
       ['Akt 4'+A4+', Reparatur: ','Mit dem Plättchen setzt das Kind die Celesta wieder zusammen (fünf Plättchen nach der Länge ordnen). Dann ist die Loge im Zuschauerraum frei.'],
       ['Akt 4'+A4+', Finale und Ende des Spiels: ','In der Loge beginnt die Uraufführung. Acht Hören-Orte (Ouvertüre, Marsch, Zuckerfee, Trepak, Arabischer und Chinesischer Tanz, Rohrflöten, Walzer) spielen das Programm in der Reihenfolge des Balletts. Im Schlussgespräch endet das Spiel; danach darf das Kind weiter herumhören.'])}
    L.forEach(([a,b],i)=>P([{b:(i+1)+'. '+a},b],0));
    NOTE(['Dieser Überblick ist von Hand zusammengefasst; maßgeblich sind die Abschnitte darunter, die aus den Daten entstehen.']);
  }

  /* ================= Lesehilfe ================= */
  H(2,'So liest man das Drehbuch','lesehilfe');
  for(const t of[
    [{b:'Kennung:'},' Jede gesprochene Zeile hat eine feste Kennung aus Raum, Ort und Nummer, zum Beispiel ',{code:'BUE-kalender-01'},'. Wer eine Zeile ändern lassen will, nennt die Kennung.'],
    [{b:'Gespräche'},' stehen als Baum: Unter einem Abschnitt stehen die Zeilen der Figur, darunter die Antworten, die das Kind wählen kann („Das Kind: …“), und darunter, wie es weitergeht. Steht ein Abschnitt schon an anderer Stelle, heißt es „weiter bei …“.'+(fragenVerschwinden?' Eine Frage, deren Antwort das Kind schon gehört hat und die nichts Neues bringt, verschwindet beim nächsten Mal (Abschiede und der Weg zurück bleiben, Fragen mit „bleibt immer stehen“ auch); das Drehbuch zeigt trotzdem alle Fragen.':'')],
    [{b:'Bedingungen'},' stehen kursiv („Geht erst, wenn …“, „Zu sehen, wenn …“). Ein Pfeil (→) nennt, was danach gilt: was ins Notizbuch kommt, welcher Gegenstand in die Tasche kommt, welches Merkzeichen gesetzt wird.'],
    [{b:'Pips Hilfe:'},' Tippt das Kind auf Pip, hilft er beim ersten offenen Ort des Raums (Zusammensetzen geht vor) in bis zu drei Stufen, erst vage, dann deutlicher. Die nächste Stufe gibt es erst, wenn das Kind inzwischen etwas Neues getan hat; sonst kommt ein Satz aus „Pip wartet“. Selten führt Pip kurz in die Irre und gesteht es beim nächsten Mal.'],
    [{b:'Erinnerung:'},' Manche Orte erinnern ans Notizbuch, solange das passende Rätsel noch offen ist (die ersten drei Male immer, danach manchmal).'],
    ...(mitHand?[[{b:'Tasche und Hand:'},' Funde kommen in die Tasche. Zum Benutzen nimmt das Kind einen Gegenstand in die Hand und tippt dann auf die Stelle. „Geht erst, wenn das Kind … in die Hand nimmt“ heißt das bei den Orten; „bleibt danach hier“ heißt, dass der Ort den Gegenstand behält (siehe „Tasche und Hand“ unter „Überall gleich“).']]:[]),
    ...(AKTE.length?[[{b:'Akte:'},' Räume und Blätter, die erst in einem späteren Akt vorkommen, tragen den Akt im Titel. Steht dort „noch nicht freigegeben“, ist der Teil fertig beschrieben, im veröffentlichten Spiel aber noch nicht zu erreichen.']]:[]),
    ...(reihenfolgeDa?[[{b:'Bildkarten:'},' Bei „Bilder ordnen“ liegen Karten mit Bild und Kurztext gemischt da; das Drehbuch zeigt sie in der richtigen Reihenfolge, mit dem Bild, das auch im Spiel zu sehen ist.']]:[]),
    [{b:'Randnotiz:'},' Angaben zur Darstellung (Figurengröße, große Tippflächen) sind nur technische Hinweise.']])P(t,0);

  /* ================= Sprecher ================= */
  H(2,'Sprecher','sprecher');
  add({t:'table',head:['Kürzel','Sprecher','Zeilen im Drehbuch'],rows:'sprecher'});

  /* ================= Räume ================= */
  const reihe=[...RAUMREIHE.filter(r=>eigen(R,r)),...Object.keys(R).filter(r=>!RAUMREIHE.includes(r))];
  const versteckSonst=[];
  for(const r of Object.values(R))for(const o of arr(obj(r).orte))if(obj(o).art==='versteck'&&Array.isArray(o.sonst))versteckSonst.push(JSON.stringify(o.sonst));
  const geteilt=new Set(versteckSonst.filter((j,_,a)=>a.filter(x=>x===j).length>1));
  const NUSS_VERWEISE=[];
  const FRAGEN=[];

  H(2,'Räume','raeume');
  if(einfach(D.START))P(['Das Spiel beginnt in „'+raumTitel(D.START.raum)+'“. Die Räume stehen hier in der Reihenfolge, in der ein Kind sie meist betritt.']);
  for(const rid of reihe){
    const r=obj(R[rid]),rp='RAEUME.'+rid,pre=rk(rid);
    pruefeFelder(r,RAUM_FELDER,rp);
    if(AKTE.length&&RAUM_AKT[rid]&&!reihe.slice(0,reihe.indexOf(rid)).some(x=>RAUM_AKT[x]===RAUM_AKT[rid])){
      const a=AKTE.find(x=>x.akt===RAUM_AKT[rid]);
      P(['Ab hier: die Räume von Akt '+RAUM_AKT[rid]+(a&&!a.freigegeben?', noch nicht freigegeben (im veröffentlichten Spiel endet der Ausschnitt vorher).':'.')],null,'warnung')}
    H(3,raumTitel(rid)+(AKTE.length&&RAUM_AKT[rid]?' (Akt '+RAUM_AKT[rid]+')':''),'raum-'+rid);
    bild(r.bild,'Bild: '+raumTitel(rid));
    const info=[r.fertig===true?'freigegeben':'Entwurf'];
    if(r.snow)info.push('mit Schneefall');
    const st=Object.entries(obj(KARTE.raumStation)).filter(([raum])=>raum===rid).map(([,s])=>obj(obj(KARTE.stationen)[s]).name).filter(text);
    if(st.length)info.push('auf der Karte: '+st[0]);
    if(typeof r.massstab==='number')info.push('Randnotiz: Figurengröße in diesem Bild Faktor '+String(r.massstab).replace('.',','));
    if(r.nah===true)info.push('Nahansicht: Der Stadtplan führt hier nicht zur Karte, sondern erst einmal zurück (durch den ersten Ausgang)');
    else if(r.nah!==undefined)unbekannt(rp+'.nah','nah ist nicht true',r.nah);
    if(einfach(r.tiefe)){pruefeFelder(r.tiefe,['gang','yUnten','massUnten','yOben','massOben'],rp+'.tiefe');
      info.push('Randnotiz: Figurengröße hängt von der Tiefe ab (unten Faktor '+dez(r.tiefe.massUnten)+', oben '+dez(r.tiefe.massOben)+'; die Figuren gehen im Raum nach hinten kleiner)')}
    else if(r.tiefe!==undefined)unbekannt(rp+'.tiefe','tiefe ist kein Objekt',r.tiefe);
    if(r.musik==='orchester')info.push('Musik: Hier spielt das Orchester (bei Proben)');
    else if(r.musik==='klavier')info.push('Musik: Hier gibt es nur ein Klavier, jede Probe spielt der Pianist');
    else if(r.musik!==undefined)unbekannt(rp+'.musik','Unbekannte Musik',r.musik);
    NOTE([cap1(info.join(' · '))]);
    arr(r.bilder).forEach((b,i)=>{const bp=rp+'.bilder['+i+']';if(!einfach(b)){unbekannt(bp,'Raumbild ist kein Objekt',b);return}
      pruefeFelder(b,['wenn','nicht','bild','bildfolge'],bp);leseBed(b,{raum:rid});
      P([{b:'Anderes Raumbild, '},(wennSatz('wenn',b)||'immer').replace(/\.$/,'')+(i?' (und keine Zeile davor gilt)':'')+':'],0);bild(b.bild,'Bild: '+raumTitel(rid)+', '+(wennSatz('wenn',b)||'').replace(/\.$/,''));
      if(b.bildfolge!==undefined){const t=bildfolgeSatz(b.bildfolge,bp+'.bildfolge',true);if(t)NOTE([t],0)}});
    arr(r.eintritt).forEach((e,i)=>{
      leseBed(e,{raum:rid,ort:obj(e).ort});pruefeFelder(e,['wenn','nicht','ort','akt'],rp+'.eintritt['+i+']');
      const s=wennSatz('wenn',e);
      P([{b:'Beim Betreten: '},(s?cap1(s.slice(0,-1))+', ':'')+'beginnt sofort ',ortLink(rid,obj(e).ort),' (ohne Antippen, auch nach dem Neuladen).'+(Number.isInteger(obj(e).akt)?' Gilt erst, wenn Akt '+e.akt+' freigegeben ist.':'')])});
    arr(r.orte).forEach((o,oi)=>ort(rid,o,rp+'.orte['+oi+']',pre));
    if(Array.isArray(LEER[rid])&&LEER[rid].length){
      H(4,'Klick ins Leere in diesem Raum','leer-'+rid);
      NOTE(['Tippt das Kind auf eine Stelle ohne Ort, kommt eine dieser Antworten oder eine allgemeine (siehe „Überall gleich“), nie zweimal dieselbe hintereinander. Pip spricht erst, wenn er dabei ist.']);
      LEER[rid].forEach((g,i)=>sageAlle('LEER-'+pre,g,'LEER.'+rid+'['+i+']',0))}
    if(r.weiter!==undefined){
      H(4,'Wohin jetzt? Pips Hinweis zu diesem Raum','weiter-'+rid);
      NOTE(['Ist dort, wo das Kind gerade steht, nichts mehr zu tun und liegt das nächste Ziel in diesem Raum, hilft Pip mit diesen Sätzen, wie überall in bis zu drei Stufen: erst, dass es anderswo weitergeht, dann die Richtung, zuletzt dieser Raum. Die nächste Stufe gibt es erst nach einer neuen Handlung.']);
      if(!Array.isArray(r.weiter))unbekannt(rp+'.weiter','Keine Liste',r.weiter);
      else r.weiter.forEach((h,i)=>{if(istZeile(h))sage(pre+'-weiter',h,rp+'.weiter['+i+']',0,'Stufe '+(i+1));else unbekannt(rp+'.weiter['+i+']','Hinweis ohne Sprecherkürzel',h)})}
  }
  for(const a of AKTE)if(!AUSBLICK.has(a.akt)&&arr(a.ausblick).length){H(3,'Abschluss von Akt '+a.akt,'abschluss-'+a.akt);NOTE(['Kein Ort beendet diesen Akt bisher (akt_ende fehlt); so sähe sein Abschluss aus:']);ausblick(a.akt,0)}

  /* ---------- ein Ort ---------- */
  function ort(rid,o,op,pre){
    if(!einfach(o)){unbekannt(op,'Ort ist kein Objekt',o);return}
    const id=text(o.id)?o.id:'ort'+pad(DOC.length,4),zp=pre+'-'+id;
    pruefeFelder(o,ORT_FELDER,op);
    const art=ARTWORT[o.art];
    const titel=text(o.cap)?o.cap:id;
    H(4,titel===art?titel:titel+' · '+(art||('Art „'+o.art+'“')),ortAnker(rid,id));
    if(!art){unbekannt(op,'Unbekannte Ort-Art „'+o.art+'“',o);NOTE(['Diese Art von Ort ist im Drehbuch noch nicht beschrieben; ihre Zeilen stehen im Abschnitt „Noch nicht beschrieben“.']);return}
    const lage=[];
    if(typeof o.x==='number'&&typeof o.y==='number')lage.push((o.figur?'Figur, ':'')+(o.y<40?'oben ':o.y>70?'unten ':'')+(o.x<53?'links':o.x>107?'rechts':'in der Mitte')+' im Bild');
    if(text(o.fuehrt))lage.push('führt: '+o.fuehrt);
    if(text(o.figur)&&einfach(FIG[o.figur])&&Number.isFinite(FIG[o.figur].groesse))lage.push('Randnotiz: Figurengröße Faktor '+dez(FIG[o.figur].groesse)+' gegen einen stehenden Erwachsenen');
    if(Array.isArray(o.flaeche))lage.push('Randnotiz: große Tippfläche aus '+zahlWort(o.flaeche.length)+(o.flaeche.length>1?' Rechtecken':'em Rechteck'));
    if(o.versteckt===true)lage.push('versteckt: kein Tippkreis, auch nicht mit „Tippstellen zeigen“, nicht in der Tastaturfolge; antippen geht trotzdem');
    else if(o.versteckt!==undefined)unbekannt(op+'.versteckt','versteckt ist nicht true',o.versteckt);
    NOTE([cap1(lage.join(' · '))+(lage.length?' · ':'')+'Kennung ',{code:rid+'.'+id}]);
    arr(o.figurBei).forEach((b,i)=>{const bp=op+'.figurBei['+i+']';if(!einfach(b)){unbekannt(bp,'Lage ist kein Objekt',b);return}
      pruefeFelder(b,['wenn','nicht','x','y','bis'],bp);leseBed(b,{raum:rid,ort:id});
      NOTE([cap1((wennSatz('wenn',b)||'immer').replace(/\.$/,''))+(i?' (und keine Zeile davor gilt)':'')+': Die Figur steht an einer anderen Stelle'+(typeof b.x==='number'?' ('+(b.x<53?'links':b.x>107?'rechts':'in der Mitte')+' im Bild)':'')+(Number.isFinite(b.bis)?', unten verdeckt (zum Beispiel hinter einem Tresen)':'')+'.'],0)});
    if(o.akt!==undefined)aktHinweis(o.akt,op+'.akt',0);
    if(einfach(o.zeige)){leseBed(o.zeige,{raum:rid,ort:id});COND([cap1(wennSatz('zu sehen, wenn',o.zeige)||'Immer zu sehen.')])}
    if(o.bildfolge!==undefined){const t=bildfolgeSatz(o.bildfolge,op+'.bildfolge',false);if(t)NOTE([t],0)}
    if(einfach(o.figurVorspiel))for(const[ins,fig]of Object.entries(o.figurVorspiel))NOTE(['Solange im Raum das Instrument „'+instrName(ins)+'“ vorgespielt wird, zeigt die Figur ein anderes Bild („'+fig+'“'+(einfach(FIG[fig])&&Number.isFinite(FIG[fig].groesse)?', Randnotiz: Figurengröße Faktor '+dez(FIG[fig].groesse):'')+').'],0);
    else if(o.figurVorspiel!==undefined)unbekannt(op+'.figurVorspiel','figurVorspiel ist kein Objekt',o.figurVorspiel);
    if(o.einrollen!==undefined){
      if(!einfach(o.einrollen))unbekannt(op+'.einrollen','einrollen ist kein Objekt',o.einrollen);
      else{pruefeFelder(o.einrollen,['px','fetzen'],op+'.einrollen');const e=o.einrollen,px=arr(e.px),fe=arr(e.fetzen);
        P([{b:'Beim Antippen:'},' Das Plakat rollt sich ein und verschwindet in der Tasche. Dahinter kommt ein Notenfetzen zum Vorschein, löst sich und fällt zu Boden'+(text(o.folgt)?'; Pip hebt ihn auf':'')+'.'
          +(px.length===4||fe.length===2?' (Randnotiz: '+(px.length===4?'das Papier liegt im Bild bei '+dez(px[0])+' und '+dez(px[1])+', '+dez(px[2])+' mal '+dez(px[3])+' Punkte groß':'')+(px.length===4&&fe.length===2?'; ':'')+(fe.length===2?'der Fetzen liegt zuerst bei '+dez(fe[0])+' und '+dez(fe[1]):'')+'.)':'')],0)}}
    if(einfach(o.leitet)){
      const l=o.leitet;leseBed(l,{raum:rid,ort:id});pruefeFelder(l,['wenn','nicht','ort','knoten'],op+'.leitet');
      COND([cap1((wennSatz('wenn',l)||'immer').replace(/\.$/,''))+': Wer hier tippt, kommt ins Gespräch mit ',ortLink(rid,l.ort),', Abschnitt „'+knName(rid,l.ort,l.knoten)+'“ (das geht vor der Sperre).'])}
    if(arr(o.braucht).length||o.mit){
      leseBed(o,{raum:rid,ort:id});
      const k=klauseln({braucht:o.braucht});
      const benutzt=o.mit?(mitHand?'wenn das Kind „'+itemName(o.mit)+'“ in die Hand nimmt und dann hier tippt':'wenn das Kind „'+itemName(o.mit)+'“ aus der Tasche benutzt (erst den Gegenstand in der Leiste antippen, dann hier)'):'';
      COND(['Geht erst, '+[k.length?'wenn '+und(k):'',benutzt].filter(Boolean).join(' und ')+'. Vorher:'],0);
      if(istZeile(o.sperrgrund))sage(zp,o.sperrgrund,op+'.sperrgrund',1,'gesperrt');
      else NOTE(['Ohne eigenen Satz; Pip sagt dann „Das geht noch nicht.“'],1)}
    else if(istZeile(o.sperrgrund))sage(zp,o.sperrgrund,op+'.sperrgrund',0,'gesperrt');
    if(o.nimmt===true&&text(o.mit))merke(GESETZT,'abgelegt:'+rid+'.'+id,{raum:rid,ort:id});
    if(o.nimmt===true&&text(o.mit))WIRK(['„'+itemName(o.mit)+'“ bleibt danach hier: Beim ersten Benutzen verlässt der Gegenstand Tasche und Hand.'],0);
    switch(o.art){
     case 'ansehen':case 'figur':reaktionen(rid,o,op,zp);break;
     case 'gegenstand':gegenstandOrt(rid,o,op,zp);break;
     case 'hoeren':hoeren(rid,o,op,zp);break;
     case 'gespraech':gespraech(rid,o,op,zp);break;
     case 'raetsel':raetsel(rid,o,op,zp);break;
     case 'versteck':versteck(rid,o,op,zp);break;
     case 'ausgang':ausgang(rid,o,op,zp);break}
    if(o.folgt!==undefined){
      if(text(o.folgt)&&arr(obj(R[rid]).orte).some(x=>obj(x).id===o.folgt))P(['Danach geht es gleich weiter bei ',ortLink(rid,o.folgt),' (ohne Antippen).'],0,'note');
      else unbekannt(op+'.folgt','folgt nennt keinen Ort dieses Raums',o.folgt)}
    if(o.art!=='versteck'&&!(o.art==='raetsel'&&text(obj(o.raetsel).benennen)))wirkungen(rid,o,0);
    if(Array.isArray(o.hinweise)){
      P([{b:'Pips Hilfe'},' (Stufe 1 bis '+o.hinweise.length+'):'],0);
      o.hinweise.forEach((h,i)=>{if(istZeile(h))sage(zp,h,op+'.hinweise['+i+']',1,'Stufe '+(i+1));else unbekannt(op+'.hinweise['+i+']','Hinweis ohne Sprecherkürzel',h)})}
    if(einfach(o.irre)){
      pruefeFelder(o.irre,['text','ort','gestaendnis'],op+'.irre');
      P([{b:'Pips Irrweg'},' (selten, höchstens einmal, nie auf der letzten Stufe; schickt zu ',ortLink(rid,o.irre.ort),'):'],0);
      if(istZeile(o.irre.text))sage(zp,o.irre.text,op+'.irre.text',1,'Irrweg');
      if(istZeile(o.irre.gestaendnis))sage(zp,o.irre.gestaendnis,op+'.irre.gestaendnis',1,'Geständnis beim nächsten Tipp auf Pip')}
  }
  function wirkungen(rid,o,d,dazu=[]){
    const w=[...dazu];
    if(text(o.gibt))w.push('Das Kind bekommt „'+itemName(o.gibt)+'“.');
    if(text(o.blatt))w.push(blattName(o.blatt)+' ist gerettet (das Ziel des Ausschnitts).');
    if(text(o.flagge)&&o.art!=='hoeren'){merke(GESETZT,o.flagge,{raum:rid,ort:o.id});w.push('Merkzeichen: '+flagge(o.flagge).was)}
    for(const k of arr(o.klaert)){merke(GESETZT,'geklaert:'+k,{raum:rid,ort:o.id});w.push('Das Rätsel zu „'+wName(k)+'“ gilt als gelöst.')}
    if(w.length)WIRK([w.join(' ')],d)}
  function selbstSpielen(rid,o,op,zp){
    if(o.spielbar===undefined&&o.spielsaetze===undefined)return;
    P([{b:'Selbst spielen:'},' Danach bietet das Spiel an, '+(text(o.spielbar)?'auf dem Instrument „'+instrName(o.spielbar)+'“':'hier')+' selbst zu spielen: jede Melodie, die das Kind gehört und benannt hat. Hat es eine gespielt, sagt Tschaikowski dazu:'],0);
    for(const[m,z]of Object.entries(obj(o.spielsaetze))){add({t:'antwort',text:melName(m),d:1,bed:'selbst gespielt'});sageAlle(zp,z,op+'.spielsaetze.'+m,2)}}
  function reaktionen(rid,o,op,zp){
    const RE=arr(o.reaktionen);
    if(!RE.length&&!arr(o.lines).length&&!arr(o.sonst).length)NOTE(['Ohne eigene Sätze.'],0);
    if(arr(o.lines).length){P([{b:'Beim Antippen:'}],0);sageAlle(zp,o.lines,op+'.lines',1)}
    RE.forEach((x,i)=>{
      const p=op+'.reaktionen['+i+']';
      if(Array.isArray(x)){P([{b:'Reihum, '+(i+1)+'. Mal:'}],0);sageAlle(zp,x,p,1);return}
      if(!einfach(x)){unbekannt(p,'Reaktion ist kein Objekt',x);return}
      pruefeFelder(x,['id','lines','wissen','verweis','wenn','nicht','immer','spielt','akt_ende'],p);
      leseBed(x,{raum:rid,ort:o.id});
      const b=wennSatz('wenn',x);
      const erste=RE.findIndex(y=>einfach(y)&&!y.immer);
      P([{b:x.immer?'Bei jedem Antippen':(i===erste?'Beim ersten Antippen':'Beim nächsten Antippen')},(b?', '+b.slice(0,-1):'')+':'],0);
      sageAlle(zp,x.lines,p+'.lines',1);
      if(text(x.spielt))WIRK(['Tschaikowski spielt dazu „'+melName(x.spielt)+'“ auf dem Klavier.'],1);
      if(Number.isInteger(x.akt_ende)){WIRK(['Hier endet Akt '+x.akt_ende+': Das Spiel zeigt den Abschluss des Akts.'],1);ausblick(x.akt_ende,1)}
      if(text(x.wissen)){merke(GESETZT,'gelernt:'+x.wissen,{raum:rid,ort:o.id});WIRK(['Notizbuch: „'+wName(x.wissen)+'“ wird eingetragen (',{a:'#nb-'+x.wissen,text:wArt(x.wissen)},').'],1)}
      if(Array.isArray(x.verweis)){P(['Tippt das Kind später wieder hierher, solange das passende Rätsel noch offen ist (die ersten drei Male immer, danach manchmal), statt der Zeilen oben:'],1,'note');sageAlle(zp,x.verweis,p+'.verweis',2,'Erinnerung')}});
    if(Array.isArray(o.sonst)&&o.sonst.length){P([{b:'Danach'},' bei jedem weiteren Antippen eine dieser Antworten (nie zweimal dieselbe hintereinander):'],0);o.sonst.forEach((g,i)=>sageAlle(zp,g,op+'.sonst['+i+']',1))}
    selbstSpielen(rid,o,op,zp)}
  function gegenstandOrt(rid,o,op,zp){
    P([{b:'Beim Fund'},' (nur einmal; danach ist hier nichts mehr):'],0);
    sageAlle(zp,o.lines,op+'.lines',1);
    nachFund(rid,o,op,zp,1)}
  /* Zeilen nach dem Fund (nachFund:[{hat,ohne,wenn,nicht,setzt,lines}]) in Worten: einmal im Spiel, beim n-ten Stück eines Blatts, sonst die Bedingung */
  function nachFundSatz(o,e){
    const einmal=arr(e.setzt).filter(f=>arr(e.nicht).includes(f)),nicht=arr(e.nicht).filter(f=>!einmal.includes(f));
    const blatt=K.find(k=>Array.isArray(obj(k).stuecke)&&teileVon(k).includes(o.gibt));
    const teile=blatt?teileVon(blatt):[],nurTeile=blatt&&[...arr(e.hat),...arr(e.ohne)].every(g=>teile.includes(g))&&!arr(e.wenn).length&&!nicht.length&&!einmal.length&&(arr(e.hat).length||arr(e.ohne).length);
    if(nurTeile){const n=arr(e.hat).length+1,ges=teile.length;
      return 'Beim '+ordN(n)+(n===ges?' und letzten':'')+' Stück von '+blattName(text(blatt.id)?blatt.id:'?')+(arr(e.hat).length?' (wenn schon '+und(arr(e.hat).map(g=>'„'+itemName(g)+'“'))+' in der Tasche '+(arr(e.hat).length>1?'liegen':'liegt')+')':'')+', kommt dazu:'}
    const k=klauseln({wenn:e.wenn,nicht,hat:e.hat,ohne:e.ohne});
    return einmal.length?'Nur beim allerersten Fund im ganzen Spiel'+(k.length?' und wenn '+und(k)+',':'')+' kommt dazu:':k.length?'Wenn beim Fund '+und(k)+', kommt dazu:':'Immer kommt dazu:'}
  function nachFund(rid,o,op,zp,d){
    arr(o.nachFund).forEach((e,i)=>{const p=op+'.nachFund['+i+']';
      if(!einfach(e)){unbekannt(p,'nachFund ist kein Objekt',e);return}
      pruefeFelder(e,['hat','ohne','wenn','nicht','setzt','lines'],p);leseBed(e,{raum:rid,ort:o.id});
      P([nachFundSatz(o,e)],d,'cond');sageAlle(zp,e.lines,p+'.lines',d+1);
      const w=arr(e.setzt).map(f=>{merke(GESETZT,f,{raum:rid,ort:o.id});return flagge(f).was});
      if(w.length)WIRK(['Merkzeichen: '+w.join(' ')],d+1)})}
  function hoeren(rid,o,op,zp){
    const m=obj(obj(KAT.melodien)[o.melodie]),f=text(o.fassung)?o.fassung:'orchester';
    if(!text(o.melodie)||!eigen(KAT.melodien,o.melodie))warn('Hören-Ort ohne Melodie im Katalog: '+op);
    P([{b:'Es erklingt '},'„'+melName(o.melodie)+'“ ('+(FASSUNG[f]||f)+(text(obj(m.klang)[f])?', Datei '+path.basename(m.klang[f]):'')+'). Das Kind kann so oft hören, wie es will.'],0);
    if(einfach(o.probe)){const pr=o.probe;pruefeFelder(pr,['wenn','nicht','pause','akt'],op+'.probe');leseBed(pr,{raum:rid,ort:o.id});if(pr.akt!==undefined)aktHinweis(pr.akt,op+'.probe.akt',0);
      COND(['Eine Probe: Gespielt wird nur, '+(wennSatz('wenn',pr)||'immer.').replace(/\.$/,'')+'. Sonst ist Pause, es erklingt nichts und es zählt nichts:'],0);sageAlle(zp,pr.pause,op+'.probe.pause',1,'Pause')}
    P([{b:'Nur beim ersten Hören dieser Melodie'},' (gleich an welchem Ort):'],0);
    sageAlle(zp,o.lines,op+'.lines',1);
    merke(GESETZT,'gehoert:'+o.melodie,{raum:rid,ort:o.id});
    if(text(o.flagge))merke(GESETZT,o.flagge,{raum:rid,ort:o.id});
    const w=['Die Melodie kommt ins Notizbuch („Eine Melodie '+(text(m.fundort)?m.fundort:'unterwegs')+'“, mit Noten).'];
    if(o.nennt===true){merke(GESETZT,'kennt:'+o.melodie,{raum:rid,ort:o.id});w.push('Hier erfährt das Kind den Namen „'+melName(o.melodie)+'“: Ab jetzt steht er im Notizbuch und als Antwort am Notenpult.')}
    WIRK([w.join(' ')],1)}
  function versteck(rid,o,op,zp){
    const l=obj(o.lohn);pruefeFelder(l,['art','id'],op+'.lohn');
    merke(GESETZT,'nuss:'+rid,{raum:rid,ort:o.id});
    const lohn=l.art==='instrument'?'schenkt das Instrument „'+instrName(l.id)+'“; das Notizbuch zeigt dann die Sammlung':l.art==='wissen'?'verrät Zusatzwissen „'+wName(l.id)+'“ fürs Notizbuch':l.art==='tipp'?'gibt den Tipp „'+wName(l.id)+'“ fürs Notizbuch':'gibt eine noch nicht beschriebene Belohnung';
    if(!['instrument','wissen','tipp'].includes(l.art))unbekannt(op+'.lohn','Unbekannte Belohnung',l);
    if(l.art==='instrument')merke(GESETZT,'instrument:'+l.id,{raum:rid,ort:o.id});else if(text(l.id))merke(GESETZT,'gelernt:'+l.id,{raum:rid,ort:o.id});
    const nN=Object.values(R).reduce((s,r)=>s+arr(obj(r).orte).filter(x=>obj(x).art==='versteck').length,0);
    P([{b:'Beim ersten Fund:'},' Er '+lohn+'. Der Fund zählt im Notizbuch („Nussknacker n von '+nN+'“).'],0);
    sageAlle(zp,o.lines,op+'.lines',1);
    if(Array.isArray(o.sonst)){
      const j=JSON.stringify(o.sonst);
      if(geteilt.has(j)){
        P(['Danach: eine der gemeinsamen Antworten aller versteckten Nussknacker (',{a:'#nuss-gemeinsam',text:'siehe „Überall gleich“'},').'],0,'note');
        o.sonst.forEach((g,i)=>arr(g).forEach((z,k)=>NUSS_VERWEISE.push({pfad:op+'.sonst['+i+']['+k+']',raw:z,j})))}
      else{P([{b:'Danach'},' eine dieser Antworten:'],0);o.sonst.forEach((g,i)=>sageAlle(zp,g,op+'.sonst['+i+']',1))}}}
  function ausgang(rid,o,op,zp){
    if(o.ziel==='karte')P([{b:'Öffnet die Stadtkarte'},' (alle Stationen; ein Tipp auf eine Station fährt dorthin). Der Stadtplan in der Leiste tut hier dasselbe.'],0);
    else if(Array.isArray(o.ziel))P([{b:'Führt nach '},{a:'#raum-'+o.ziel[0],text:raumTitel(o.ziel[0])},'.'],0);
    else unbekannt(op+'.ziel','Unbekanntes Ziel',o.ziel);
    if(Number.isInteger(o.akt_ende)){const n=AKTE.find(a=>a.akt===o.akt_ende+1);
      P([{b:'Ende von Akt '+o.akt_ende+':'},' Beim ersten Durchgehen zeigt das Spiel den Abschluss des Akts'+(n&&!n.freigegeben?'. Akt '+n.akt+' ist noch nicht freigegeben: Im veröffentlichten Spiel endet der Ausschnitt hier, die Tür führt dann nicht weiter.':' und führt dann hinein.')],0);
      sageAlle(zp,o.uebergang,op+'.uebergang',1,'Übergang');ausblick(o.akt_ende,1)}
    else if(o.uebergang!==undefined)sageAlle(zp,o.uebergang,op+'.uebergang',1,'Übergang')}
  function raetsel(rid,o,op,zp){
    const q=obj(o.raetsel),p=op+'.raetsel';
    pruefeFelder(q,['why','intro','code','ans','choice','a','hear','clip','order','pairs','game','passt','optionen','benennen','nachhoeren','wissen','summen','vorspielen','frage','nochmal','spaeter','vergleich','falsch','reihenfolge','karten','instrument','klaenge',
      'dirigieren','fassung','regler','start','durchgaenge','rueckmeldung','zuordnen','paare','antworten'],p);
    if(istZeile(q.intro)){P([{b:'Einleitung:'}],0);sage(zp,q.intro,p+'.intro',1)}
    if(text(q.benennen)){benennen(rid,o,q,op,zp);return}
    if(text(q.dirigieren)){dirigieren(rid,o,q,op,zp)}
    else if(text(q.zuordnen)){
      P([{b:'Zuordnen:'},' Zu jedem Bild gehört eine Beschreibung; das Kind ordnet sie zu (',{code:q.zuordnen},').'],0);
      sageAlle(zp,q.frage,p+'.frage',1,'Frage');
      const ant=Object.fromEntries(arr(q.antworten).filter(einfach).map(a=>[a.id,a.text]));
      P([{b:'Richtige Zuordnung:'}],0);
      arr(q.paare).forEach((x,i)=>{const pp=p+'.paare['+i+']';if(!einfach(x)){unbekannt(pp,'Paar ist kein Objekt',x);return}
        pruefeFelder(x,['id','text','bild','vorspiel','passt'],pp);
        const v=einfach(x.vorspiel)?' Dazu erklingt „'+melName(x.vorspiel.melodie)+'“ auf dem Instrument „'+instrName(x.vorspiel.instrument)+'“.':'';
        add({t:'karte',nr:i+1,alt:text(x.text)?x.text:'Bild',text:(text(x.text)?x.text:'–')+' → „'+(text(ant[x.passt])?ant[x.passt]:String(x.passt))+'“.'+v,src:text(x.bild)?bildDatei(x.bild,'karten',240):null,code:text(x.id)?x.id:'',d:1})});
      arr(q.antworten).forEach((a,i)=>pruefeFelder(a,['id','text'],p+'.antworten['+i+']'));
      if(arr(q.falsch).length){P(['Bei einer falschen Zuordnung:'],0);sageAlle(zp,q.falsch,p+'.falsch',1,'falsch')}}
    else if(text(q.code)){P([{b:'Zahlenschloss: '},'„'+q.code+'“ Lösung: ',{b:String(q.ans)},'.'],0);FRAGEN.push(q.code)}
    else if(text(q.reihenfolge)){
      const stab=arr(q.karten).some(k=>einfach(k)&&text(k.ton));
      P([{b:stab?'Klangstäbe ordnen:':'Bilder ordnen:'},stab?' Die Stäbe'+(text(q.instrument)?' des Instruments „'+instrName(q.instrument)+'“':'')+' liegen gemischt da; jeder klingt beim Antippen. Das Kind legt sie von tief nach hoch (':' Die Bildkarten liegen gemischt da, das Kind legt sie in die richtige Reihenfolge (',{code:q.reihenfolge},').'],0);
      sageAlle(zp,q.frage,p+'.frage',1,'Frage');
      P([{b:'Richtige Reihenfolge:'}],0);
      arr(q.karten).forEach((k,i)=>{const kp=p+'.karten['+i+']';if(!einfach(k)){unbekannt(kp,'Karte ist kein Objekt',k);return}
        pruefeFelder(k,['id','bild','text','ton','klang','laenge'],kp);
        add({t:'karte',nr:i+1,text:(text(k.text)?k.text:'–')+(text(k.ton)?' (Ton '+tonW(k.ton)+(typeof k.laenge==='number'?', Länge '+String(k.laenge).replace('.',','):'')+')':''),src:text(k.bild)?bildDatei(k.bild,'karten',240):null,code:text(k.id)?k.id:'',d:1})});
      if(arr(q.falsch).length){P(['Bei einer falschen Reihenfolge:'],0);sageAlle(zp,q.falsch,p+'.falsch',1,'falsch')}}
    else if(text(q.choice)||text(q.hear)){
      const A=Array.isArray(q.a)?q.a:[q.a];
      P([{b:'Frage: '},'„'+(q.choice||q.hear)+'“ Richtig: ',{b:typeof A[0]==='string'?A[0]:roh(A[0])},'.'+(A.length>1?' Zur Wahl außerdem: '+A.slice(1).map(x=>'„'+(typeof x==='string'?x:roh(x))+'“').join(', ')+'.':'')],0);FRAGEN.push(q.choice||q.hear);
      if(arr(q.klaenge).length)P(['Vorher erklingen nacheinander: '+arr(q.klaenge).map(k=>'„'+melName(obj(k).melodie)+'“ ('+(FASSUNG[obj(k).fassung]||obj(k).fassung||'Fassung offen')+')').join(', dann ')+'.'],1,'note')}
    else if(q.order||q.pairs||q.game||q.passt){P([{b:'Rätsel (Rohdaten): '},roh(q).slice(0,300)],0);for(const k of['order','pairs'])if(text(q[k]))FRAGEN.push(q[k])}
    else unbekannt(p,'Unbekannte Rätselart',q);
    if(istZeile(q.why)){P(['Bei einer falschen Antwort:'],0);sage(zp,q.why,p+'.why',1,'falsch')}
    if(arr(o.nach).length&&!text(q.dirigieren)){P([{b:'Gelöst:'}],0);sageAlle(zp,o.nach,op+'.nach',1)}
    nachFund(rid,o,op,zp,1)}
  function dirigieren(rid,o,q,op,zp){
    const p=op+'.raetsel',RG=obj(q.regler),stufe=(n,i)=>arr(RG[n])[i]!==undefined?arr(RG[n])[i]:String(i),bereich=(n,b)=>{const[x,y]=arr(b);return x===y?stufe(n,x):stufe(n,x)+' bis '+stufe(n,y)};
    P([{b:'Dirigieren:'},' Am Pult spielt das Orchester „'+melName(q.dirigieren)+'“ ('+(FASSUNG[q.fassung]||q.fassung||'Fassung offen')+'). Das Kind stellt Tempo ('+arr(RG.tempo).join(', ')+') und Lautstärke ('+arr(RG.laut).join(', ')+') ein'+(einfach(q.start)?'; am Anfang steht beides auf „'+stufe('tempo',q.start.tempo)+'“ und „'+stufe('laut',q.start.laut)+'“':'')+'. Scheitern kann man nicht, der Dirigent hilft weiter.'],0);
    arr(q.durchgaenge).forEach((g,i)=>{const gp=p+'.durchgaenge['+i+']';if(!einfach(g)){unbekannt(gp,'Durchgang ist kein Objekt',g);return}
      pruefeFelder(g,['auftrag','ziel','geschafft'],gp);
      P([{b:'Durchgang '+(i+1)+':'},' Ziel: Tempo '+bereich('tempo',obj(g.ziel).tempo)+', Lautstärke '+bereich('laut',obj(g.ziel).laut)+'.'],1);
      sageAlle(zp,g.auftrag,gp+'.auftrag',2,'Auftrag');sageAlle(zp,g.geschafft,gp+'.geschafft',2,'geschafft')});
    const rm=obj(q.rueckmeldung);
    P(['Passt die Einstellung noch nicht, sagt der Dirigent je Abweichung einen Satz:'],0);
    for(const[gr,F]of[['tempo',[['zu_langsam','zu langsam'],['zu_schnell','zu schnell']]],['laut',[['zu_leise','zu leise'],['zu_laut','zu laut']]]])
      for(const[f,w]of F)sageAlle(zp,obj(rm[gr])[f],p+'.rueckmeldung.'+gr+'.'+f,1,w);
    if(arr(o.nach).length){P([{b:'Nach dem letzten Durchgang:'}],0);sageAlle(zp,o.nach,op+'.nach',1)}
    }
  function benennen(rid,o,q,op,zp){
    const p=op+'.raetsel',m=obj(obj(KAT.melodien)[q.benennen]),kl=obj(m.klang);
    P([{b:'Das Stück benennen'},' (gesucht ist „'+melName(q.benennen)+'“). Ablauf am Pult:'],0);
    P(['Schritt 1: Summen'+(text(kl.summen)?' (gesummte Fassung, '+path.basename(kl.summen)+')':'')+':'],1);sageAlle(zp,q.summen,p+'.summen',2);
    P(['Schritt 2: Vorspielen'+(text(kl.klavier)?' (Klavierfassung, '+path.basename(kl.klavier)+')':'')+':'],1);sageAlle(zp,q.vorspielen,p+'.vorspielen',2);
    P(['Schritt 3: Frage'],1);sageAlle(zp,q.frage,p+'.frage',2);
    P(['Zur Wahl stehen jeder Melodienname, den das Kind schon kennt (von den Hören-Orten), dazu „'+obj(q.nochmal).text+'“ und „'+obj(q.spaeter).text+'“'+(q.nachhoeren===true?'; vorspielen lassen geht jederzeit wieder':'')+'.'],1,'note');
    add({t:'antwort',text:melName(q.benennen),d:1,bed:'richtig'});
    sageAlle(zp,o.nach,op+'.nach',2,'richtig');nachFund(rid,o,op,zp,2);
    if(text(q.wissen))merke(GESETZT,'gelernt:'+q.wissen,{raum:rid,ort:o.id});
    wirkungen(rid,o,2,text(q.wissen)?['Notizbuch: „'+wName(q.wissen)+'“ wird eingetragen.']:[]);
    for(const[mel,z]of Object.entries(obj(q.vergleich))){add({t:'antwort',text:melName(mel),d:1,bed:'falsch; Tschaikowski spielt zum Vergleich „'+melName(mel)+'“'});sageAlle(zp,z,p+'.vergleich.'+mel,2,'falsch')}
    const andere=Object.keys(obj(KAT.melodien)).filter(x=>x!==q.benennen&&!eigen(q.vergleich,x));
    if(andere.length)add({t:'antwort',text:andere.map(melName).join('“ oder „'),d:1,bed:'falsch'});else P(['Für jeden anderen falschen Namen (heute gibt es keinen weiteren):'],1,'note');
    sageAlle(zp,q.falsch,p+'.falsch',2,'falsch');
    if(einfach(q.nochmal)){add({t:'antwort',text:q.nochmal.text,d:1,bed:'Tschaikowski spielt noch einmal'});sageAlle(zp,q.nochmal.lines,p+'.nochmal.lines',2);pruefeFelder(q.nochmal,['text','lines'],p+'.nochmal')}
    if(einfach(q.spaeter)){add({t:'antwort',text:q.spaeter.text,d:1,bed:'das Pult bleibt offen, später geht es weiter'});sageAlle(zp,q.spaeter.lines,p+'.spaeter.lines',2);pruefeFelder(q.spaeter,['text','lines'],p+'.spaeter')}
    if(istZeile(q.why)){P(['Bei einer falschen Antwort außerdem:'],1);sage(zp,q.why,p+'.why',2,'falsch')}}

  /* ---------- Gespräche ---------- */
  function gespraech(rid,o,op,zp){
    const kn=obj(o.knoten);
    if(o.gefuehrt===true)NOTE(['Geführte Szene: kein „Gespräch beenden“, jede Antwort führt weiter, bis die Szene endet. Wer neu lädt oder zurückgeht, beginnt sie beim nächsten Betreten neu'+(eigen(kn,'stolpern')?' (nach dem Stadtplan bei „'+knName(rid,o.id,'stolpern')+'“)':'')+'.'],0);
    if(arr(o.start).length){
      const t=[];let bedingt=false;
      arr(o.start).forEach((s,i)=>{pruefeFelder(s,['wenn','nicht','knoten'],op+'.start['+i+']');leseBed(s,{raum:rid,ort:o.id});
        const b=wennSatz('wenn',s);t.push((b?cap1(b.slice(0,-1)):bedingt?'Sonst':'Immer')+': „'+knName(rid,o.id,obj(s).knoten)+'“');if(b)bedingt=true});
      P([{b:'Das Gespräch beginnt'},' – '+t.join('. ')+'.'],0)}
    if(einfach(o.rat))rat(rid,o,op,zp);
    const gesehen=new Set(),warte=[];
    const zeigeKnoten=(kid,d)=>{
      if(!eigen(kn,kid)){P(['→ Abschnitt „'+kid+'“ fehlt in den Daten.'],d,'ziel');warn('Gesprächsabschnitt fehlt: '+op+'.knoten.'+kid);return}
      const anker='kn-'+rid+'-'+o.id+'-'+kid;
      if(gesehen.has(kid)){P(['→ weiter bei „'+knName(rid,o.id,kid)+'“ (',{a:'#'+anker,text:'steht oben'},')'],d,'ziel');return}
      if(d>6){P(['→ weiter bei „'+knName(rid,o.id,kid)+'“ (',{a:'#'+anker,text:'steht unten'},')'],d,'ziel');if(!warte.includes(kid))warte.push(kid);return}
      gesehen.add(kid);
      const n=obj(kn[kid]),np=op+'.knoten.'+kid;
      pruefeFelder(n,['lines','optionen','wissen','verweis','leuchtet','takt','zeigt','vorspiel'],np);
      add({t:'kn',text:knName(rid,o.id,kid),id:anker,d,code:kid});
      sageAlle(zp,n.lines,np+'.lines',d+1);
      if(text(n.wissen)){merke(GESETZT,'gelernt:'+n.wissen,{raum:rid,ort:o.id});WIRK(['Notizbuch: „'+wName(n.wissen)+'“ wird eingetragen ('+wArt(n.wissen)+').'],d+1)}
      if(Array.isArray(n.verweis)){P(['Kommt das Kind später wieder in diesen Abschnitt, statt der Zeilen oben:'],d+1,'note');sageAlle(zp,n.verweis,np+'.verweis',d+2,'Wiederholung')}
      if(einfach(n.takt))WIRK(['Dazu erklingt „'+melName(n.takt.melodie)+'“ ('+(FASSUNG[n.takt.fassung]||n.takt.fassung||'Fassung offen')+'), später mit dem Taktspiel.'],d+1);
      if(einfach(n.vorspiel))WIRK(['Dazu erklingt „'+melName(n.vorspiel.melodie)+'“ auf dem Instrument „'+instrName(n.vorspiel.instrument)+'“.'],d+1);
      if(n.zeigt!==undefined)WIRK([n.zeigt==='notizbuch:instrumente'?'Danach zeigt das Notizbuch die gesammelten Instrumente.':'Danach zeigt das Spiel: '+String(n.zeigt)+'.'],d+1);
      if(arr(n.leuchtet).length)WIRK(['Danach leuchtet einmal der Knopf auf: '+arr(n.leuchtet).map(x=>({pip:'Pip',notizbuch:'Notizbuch',karte:'Stadtplan'}[x]||x)).join(', ')+'.'],d+1);
      arr(n.optionen).forEach((a,i)=>{
        const ap=np+'.optionen['+i+']';pruefeFelder(a,['text','weiter','ende','braucht','nicht','setzt','gibt','akt_ende','immer'],ap);
        leseBed({wenn:a.braucht,nicht:a.nicht},{raum:rid,ort:o.id});
        const b=wennSatz('nur, wenn',{braucht:a.braucht,nicht:a.nicht});
        add({t:'antwort',text:text(obj(a).text)?a.text:'–',d:d+1,bed:b});
        const w=[];
        for(const f of arr(a.setzt)){merke(GESETZT,f,{raum:rid,ort:o.id});w.push(flagge(f).was)}
        if(text(a.gibt))w.push('Das Kind bekommt „'+itemName(a.gibt)+'“.');
        if(Number.isInteger(a.akt_ende))w.push('Hier endet Akt '+a.akt_ende+': Das Spiel zeigt den Abschluss des Akts.');
        if(a.immer===true)w.push('Diese Frage bleibt immer stehen, auch wenn sie schon gestellt ist (das Kind darf sie wiederholen).');
        if(w.length)WIRK([w.join(' ')],d+2);
        if(Number.isInteger(a.akt_ende))ausblick(a.akt_ende,d+2);
        if(a.ende||!a.weiter)P(['→ Ende des Gesprächs'],d+2,'ziel');
        else zeigeKnoten(a.weiter,d+2)})};
    const starts=arr(o.start).filter(s=>text(obj(s).knoten)),ohneBed=s=>!arr(s.wenn).length&&!arr(s.nicht).length;
    for(const s of[...starts.filter(ohneBed),...starts.filter(s=>!ohneBed(s)).reverse()])if(!gesehen.has(s.knoten))zeigeKnoten(s.knoten,0); // die Bedingten in der Reihenfolge der Geschichte (die Daten nennen die spätesten zuerst)
    while(warte.length){const k=warte.shift();if(!gesehen.has(k))zeigeKnoten(k,0)}
    for(const k of Object.keys(kn).filter(k=>!gesehen.has(k))){
      if(gesehen.has(k))continue;
      const umleitung=arr(obj(R[rid]).orte).filter(x=>einfach(x)&&einfach(x.leitet)&&x.leitet.ort===o.id&&x.leitet.knoten===k);
      if(umleitung.length)NOTE(['Nur über eine Umleitung erreichbar (von ',...umleitung.flatMap((x,i)=>i?[', ',ortLink(rid,x.id)]:[ortLink(rid,x.id)]),'):'],0);
      else{NOTE(['Von keinem Gesprächsbeginn aus erreichbar:'],0);warn('Gesprächsabschnitt nicht erreichbar: '+op+'.knoten.'+k)}
      zeigeKnoten(k,0);while(warte.length){const w=warte.shift();if(!gesehen.has(w))zeigeKnoten(w,0)}}}
  function rat(rid,o,op,zp){
    const r=o.rat,p=op+'.rat';pruefeFelder(r,['ab','reihen'],p);
    P([{b:'Rat von '+(text(o.cap)?o.cap:'der Figur')},': Kommt das Kind zum '+(r.ab||'?')+'. Mal hintereinander, ohne inzwischen etwas Neues getan zu haben, sagt '+(text(o.cap)?o.cap:'die Figur')+' vor dem Gespräch von sich aus einen Satz. Es gilt die erste passende Reihe; beim nächsten Mal kommt ihr zweiter Satz:'],0);
    arr(r.reihen).forEach((x,i)=>{const rp=p+'.reihen['+i+']';pruefeFelder(x,['id','wenn','nicht','hat','ohne','hinweise'],rp);leseBed(x,{raum:rid,ort:o.id});
      P([cap1((wennSatz('wenn',x)||'immer').replace(/\.$/,''))+':'],1,'cond');
      arr(x.hinweise).forEach((h,k)=>{if(istZeile(h))sage(zp,h,rp+'.hinweise['+k+']',2,'Rat '+(k+1))})})}

  /* ================= Zusammensetzen und Kombinationen ================= */
  const woher=id=>{const l=[];for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte)){if(obj(o).gibt===id)l.push(ortLink(rid,o.id));for(const n of Object.values(obj(obj(o).knoten)))for(const a of arr(obj(n).optionen))if(obj(a).gibt===id)l.push(ortLink(rid,o.id))}
    for(const k of K)if(obj(k).ergibt===id)l.push({a:'#kombi',text:'Zusammensetzen'});return l};
  const gebraucht=id=>{const l=[];for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte))if(obj(o).mit===id)l.push(ortLink(rid,o.id));
    for(const k of K)if(arr(obj(k).stuecke).some(s=>obj(s).gegenstand===id)||k.a===id||k.b===id)l.push({a:'#kombi',text:'Zusammensetzen'});
    for(const k of K)if(obj(k).ergibt===id&&text(k.melodie))for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte))if(obj(obj(o).raetsel).benennen===k.melodie)l.push(ortLink(rid,o.id));
    return l};
  H(2,'Blätter','kombi');
  P(['Jedes Notenblatt ist zerrissen. Das Kind findet die Stücke, setzt sie zusammen, zeigt das ganze Blatt Tschaikowski und benennt am Notenpult das Stück, das darauf steht. Hier steht das je Blatt im Zusammenhang; die Zeilen selbst stehen bei den Orten.']);
  K.forEach((k,i)=>{
    const p='KOMBI['+i+']',zp='KOMBI-'+(text(obj(k).id)?k.id:pad(i+1));
    pruefeFelder(k,['id','a','b','ergibt','flagge','melodie','lines','stuecke','hinweise','ohneAufwand'],p);
    if(Array.isArray(k.stuecke)){
      const ak=AKTE.length?aktVonBlatt(k.id):null;
      H(3,blattName(text(k.id)?k.id:'?')+(text(k.melodie)?': '+melName(k.melodie):'')+' ('+zahlWort(k.stuecke.length)+' Stücke'+(ak?' · '+aktText(ak):'')+')','kombi-'+(text(k.id)?k.id:i));
      blattUeberblick(k);
      P([{b:'Zusammensetzen'}]);
      P([(mitHand?'Liegen mindestens zwei Stücke dieses Blatts in der Tasche, bietet die Tasche „Zusammensetzen“ an':'Tippt das Kind nacheinander zwei Stücke in der Tasche an, öffnet sich das Zusammensetzen')+': Die Stücke liegen gemischt da, manche auf dem Kopf. Das Kind schiebt sie in die richtige Reihenfolge und dreht sie richtig herum. Fehlt noch ein Stück, sagt das Spiel es.']);
      const folge=k.stuecke.map((s,j)=>{pruefeFelder(s,['gegenstand','takte','schluessel','taktangabe','schluss'],p+'.stuecke['+j+']');
        const t=arr(obj(s).takte),mk=[s.schluessel?'Notenschlüssel':'',s.taktangabe?'Taktangabe':'',s.schluss?'Schlussstrich':''].filter(Boolean);
        return (j+1)+'. „'+itemName(s.gegenstand)+'“ (Takt '+(t[0]===t[1]?t[0]:t[0]+' bis '+t[1])+(mk.length?', mit '+und(mk):'')+')'});
      P([{b:'Richtige Lage, von links nach rechts: '},folge.join('; ')+'. Alle Stücke richtig herum.']);
      if(text(k.melodie))NOTE(['Auf dem Blatt steht „'+melName(k.melodie)+'“ (den Namen erfährt das Kind erst am Notenpult).'])}
    else{H(3,'Kombination „'+itemName(k.a)+'“ und „'+itemName(k.b)+'“','kombi-'+i);P(['Das Kind tippt beide Gegenstände nacheinander in der Leiste an.'])}
    P([{b:'Gelungen:'}],0);sageAlle(zp,k.lines,p+'.lines',1);
    const w=['Das Kind bekommt „'+itemName(k.ergibt)+'“, die Einzelteile sind weg.'];
    if(text(k.flagge)){merke(GESETZT,k.flagge,{kombi:k.id||i});w.push('Merkzeichen: '+flagge(k.flagge).was)}
    WIRK([w.join(' ')],1);
    if(Array.isArray(k.hinweise)){P([{b:'Pips Hilfe'},' (solange die Stücke in der Tasche liegen, vor allen anderen Hinweisen'+(k.ohneAufwand?'; hier steigert Pip auch ohne neue Handlung':'')+'):'],0);
      k.hinweise.forEach((h,j)=>{if(istZeile(h))sage(zp,h,p+'.hinweise['+j+']',1,'Stufe '+(j+1))})}});
  if(!K.length)P(['Keine.']);

  function blattUeberblick(k){
    const teile=teileVon(k),geber=[];
    for(const[rid,o]of alleOrte())if(teile.includes(o.gibt))geber.push([rid,o]);
    const rows=teile.map(g=>{const q=geber.find(([,o])=>o.gibt===g);return[[{b:itemName(g)}],q?[ortLink(q[0],q[1].id)]:['–'],q?[cap1((klauseln({braucht:q[1].braucht})[0]?'erst wenn '+und(klauseln({braucht:q[1].braucht})):'ohne Bedingung')+(text(obj(q[1].raetsel).reihenfolge)?'; Bilder ordnen':obj(q[1].raetsel).choice?'; Frage beantworten':q[1].art==='gegenstand'?'; einfach finden':''))]:['–']]});
    add({t:'table',head:['Stück','Fundstelle','Wie'],rows});
    const zeigen=[...new Set(geber.flatMap(([,o])=>arr(obj(o.zeige).wenn)))];
    if(zeigen.length){const von=zeigen.flatMap(f=>arr(GESETZT.get(f)).filter(w=>w.raum).map(w=>({f,w})));
      P(['Die Fundstellen erscheinen erst, wenn '+und(zeigen.map(f=>flagge(f).ja))+(von.length?' (gesetzt bei ':''),...von.flatMap((x,i)=>[i?', ':'',ortLink(x.w.raum,x.w.ort)]),von.length?').':'.'],null,'note')}
    const tsch=[];
    for(const[rid,o]of alleOrte())for(const[kid,n]of Object.entries(obj(o.knoten)))if(arr(obj(n).optionen).some(a=>arr(obj(a).braucht).includes(k.flagge)))
      for(const a of arr(n.optionen))if(arr(obj(a).braucht).includes(k.flagge)&&text(a.weiter))tsch.push([rid,o,a.weiter]);
    const pult=alleOrte().find(([,o])=>text(obj(o.raetsel).benennen)&&o.raetsel.benennen===k.melodie);
    const L=[];
    if(tsch.length)L.push(['Tschaikowski zeigen: ',...tsch.flatMap(([rid,o,kid],i)=>[i?'; ':'',ortLink(rid,o.id),', Abschnitt ',{a:'#kn-'+rid+'-'+o.id+'-'+kid,text:'„'+knName(rid,o.id,kid)+'“'}]),' (erst danach öffnet sich das Pult).']);
    if(pult){const q=pult[1].raetsel;L.push(['Notenpult: ',ortLink(pult[0],pult[1].id),'. Lösung: ',{b:melName(q.benennen)},'.'+(Object.keys(obj(q.vergleich)).length?' Bei '+Object.keys(q.vergleich).map(m=>'„'+melName(m)+'“').join(' oder ')+' spielt Tschaikowski die falsche Melodie zum Vergleich vor.':'')]);
      const kennt=arr(GESETZT.get('kennt:'+q.benennen)).filter(w=>w.raum);if(kennt.length)L.push(['Den Namen „'+melName(q.benennen)+'“ erfährt das Kind bei ',...kennt.flatMap((w,i)=>[i?', ':'',ortLink(w.raum,w.ort)]),'.'])}
    const flaggenB=new Set([k.flagge,...teile,...(pult?[pult[1].flagge,...arr(pult[1].braucht)]:[]),...zeigen].filter(text));
    const rat=[];
    for(const[rid,o]of alleOrte())if(einfach(o.rat))arr(o.rat.reihen).forEach((x,i)=>{
      if(![...arr(x.wenn),...arr(x.nicht),...arr(x.hat),...arr(x.ohne)].some(f=>flaggenB.has(f)))return;
      const ids=arr(x.hinweise).map((_,j)=>ABGEDECKT.get('RAEUME.'+rid+'.orte['+arr(R[rid].orte).indexOf(o)+'].rat.reihen['+i+'].hinweise['+j+']')).filter(Boolean);
      if(ids.length)rat.push(ids.join(', '))});
    if(rat.length)L.push(['Tschaikowskis Rat zu diesem Blatt (Kennungen): '+rat.join('; ')+'.']);
    for(const l of L)P(l,0)}

  /* ================= Überall gleich ================= */
  H(2,'Überall gleich','ueberall');
  H(3,'Klick ins Leere, in jedem Raum','leer-allgemein');
  NOTE(['Diese Antworten kommen in jedem Raum dazu (Pip erst, wenn er dabei ist).']);
  arr(LEER.allgemein).forEach((g,i)=>sageAlle('LEER-ALL',g,'LEER.allgemein['+i+']',0));
  for(const k of Object.keys(LEER))if(k!=='allgemein'&&!eigen(R,k))unbekannt('LEER.'+k,'Leerklick-Vorrat für einen unbekannten Raum',LEER[k]);
  {
    const mitOrte=alleOrte().filter(([,o])=>text(o.mit));
    if(mitHand||mitOrte.length){
      H(3,mitHand?'Tasche und Hand':'Tasche','tasche-hand');
      if(mitHand){
        P(['Alles, was das Kind findet, kommt in die Tasche (der Stadtplan hat einen eigenen Knopf). Um etwas zu benutzen, nimmt das Kind einen Gegenstand in die Hand, höchstens einen, und tippt dann auf die Stelle, wo er helfen soll. Gegenstände werden nie von selbst benutzt.']);
        const intro=[];for(const[rid,o]of alleOrte())arr(o.nachFund).forEach((e,i)=>{const ein=arr(obj(e).setzt).filter(f=>arr(e.nicht).includes(f));
          if(ein.length)arr(e.lines).forEach((_,j)=>{const id=ABGEDECKT.get('RAEUME.'+rid+'.orte['+arr(R[rid].orte).indexOf(o)+'].nachFund['+i+'].lines['+j+']');if(id)intro.push([rid,o,id])})});
        if(intro.length)P(['Pip erklärt das beim allerersten Fund (je nachdem, wo das Kind zuerst etwas findet): ',...intro.flatMap(([rid,o,id],i)=>[i?'; ':'',ortLink(rid,o.id),' ',{code:id}]),'.']);
        P(['Passt der Gegenstand in der Hand nicht zum angetippten Ort, bleibt er in der Hand, und es kommt einer dieser Sätze (nie zweimal derselbe hintereinander, Pip erst, wenn er dabei ist):'],0);
        arr(HAND.passt).forEach((z,i)=>{if(istZeile(z))sage('HAND',z,'HAND_SAETZE.passt['+i+']',1,'passt nicht')});
        P(['Braucht ein Ort einen Gegenstand, der in der Tasche liegt, aber nicht in der Hand:'],0);
        arr(HAND.tasche).forEach((z,i)=>{if(istZeile(z))sage('HAND',z,'HAND_SAETZE.tasche['+i+']',1,'aus der Tasche')});
        for(const k of Object.keys(HAND))if(!['passt','tasche'].includes(k))unbekannt('HAND_SAETZE.'+k,'Unbekannter Vorrat der Hand',HAND[k])}
      else P(['Alles, was das Kind findet, kommt in die Leiste. Um etwas zu benutzen, tippt das Kind erst den Gegenstand in der Leiste an und dann die Stelle.']);
      if(alleOrte().some(([,o])=>o.nimmt===true))P([{b:'„Behält ihn“'},' heißt: Der Ort nimmt den Gegenstand beim ersten Benutzen an sich. Er verschwindet aus Tasche und Hand und bleibt dort (zum Beispiel der Schlüssel in der Tür oder das Blatt auf dem Pult).']);
      add({t:'table',head:['Ort','braucht'+(mitHand?' in der Hand':''),'danach'],rows:mitOrte.map(([rid,o])=>[[ortLink(rid,o.id)],['„'+itemName(o.mit)+'“'],[o.nimmt===true?'behält ihn':'der Gegenstand bleibt in der Tasche']])})}
  }
  H(3,'Pip wartet','pip-warte');
  NOTE(['Tippt das Kind auf Pip, ohne seit dem letzten Hinweis etwas Neues getan zu haben, steigert Pip die Hilfe nicht, sondern sagt einen dieser Sätze (nie zweimal denselben hintereinander):']);
  WARTE.forEach((z,i)=>{if(istZeile(z))sage('WARTE',z,'PIP_WARTE['+i+']',0)});
  H(3,'Stadtplan drinnen','karte-drinnen');
  NOTE(['Tippt das Kind drinnen auf den Stadtplan in der Leiste, öffnet sich keine Karte, sondern es kommt einer dieser Sätze (Pip erst, wenn er dabei ist):']);
  DRINNEN.forEach((z,i)=>{if(istZeile(z))sage('DRINNEN',z,'KARTE_DRINNEN['+i+']',0)});
  H(3,'Versteckte Nussknacker: nach dem Fund','nuss-gemeinsam');
  if(NUSS_VERWEISE.length){
    NOTE(['Tippt das Kind einen schon gefundenen Nussknacker noch einmal an, kommt eine dieser Antworten (für alle Räume gleich):']);
    const ids=new Map();
    for(const v of NUSS_VERWEISE){
      const s=v.j+'|'+v.raw;
      if(!ids.has(s)){const n=sage('NUSS',v.raw,v.pfad,0);ids.set(s,n.id)}
      else ABGEDECKT.set(v.pfad,ids.get(s))}}
  else NOTE(['Keine gemeinsamen Antworten: Jeder Nussknacker hat eigene (siehe die Räume).']);

  /* ================= Notizbuch ================= */
  H(2,'Notizbuch','notizbuch');
  P(['Das Notizbuch hat drei Teile: Melodien, Gelerntes (dazu die gefundenen Instrumente und der Zähler der Nussknacker) und offene Fragen.']);
  pruefeFelder(KAT,['melodien','instrumente','wissen','fragen','aufgaben'],'KATALOG');
  const woWort=w=>w.station?{a:'#karte',text:'Karte, Station '+(obj(obj(KARTE.stationen)[w.station]).name||w.station)}:w.raum&&w.ort===undefined?{a:'#raum-'+w.raum,text:raumTitel(w.raum)+' (Raumbild)'}:w.raum?ortLink(w.raum,w.ort):w.kombi!==undefined?{a:'#kombi',text:'Zusammensetzen'}:w.gegenstand?{a:'#geg-'+w.gegenstand,text:itemName(w.gegenstand)}:w.frage!==undefined?{a:'#nb-fragen',text:'Notizbuch, offene Frage'}:w.aufgabe!==undefined?{a:'#aufgabenbuch',text:'Aufgabenbuch'}:'–';
  const zelle=l=>{const u=[];for(const x of l)if(!u.some(y=>JSON.stringify(y)===JSON.stringify(x)))u.push(x);return u.length?u.flatMap((x,i)=>i?['; ',x]:[x]):['–']};
  H(3,'Gelernt','nb-gelernt');
  add({t:'table',head:['Eintrag','Art','Text im Notizbuch','Wo das Kind es erfährt'],rows:Object.entries(obj(KAT.wissen)).map(([id,w])=>{pruefeFelder(w,['text','zusatz','tipp'],'KATALOG.wissen.'+id);
    return[[{anker:'nb-'+id},{b:wName(id)}],[wArt(id)],[text(obj(w).text)?w.text:'–'],zelle(arr(GESETZT.get('gelernt:'+id)).map(woWort))]})});
  H(3,'Melodien','nb-melodien');
  NOTE(['Töne in deutscher Schreibweise mit Oktave (′ eingestrichen, ″ zweigestrichen) und Notenwert; dahinter die Schreibweise der Daten.']);
  const ton=tonW;
  const instrArt=Object.values(obj(KAT.instrumente)).some(x=>einfach(x)&&x.art!==undefined);
  if(instrArt)P(['Hat das Kind eine Melodie gehört und benannt, kann es sie im Notizbuch mit jedem gesammelten Melodieinstrument selbst spielen und mit dem gesammelten Schlagwerk mittippen. Klänge der Orte (Drehorgel, Spieluhr, Orchester) gibt es im Notizbuch nicht, nur das Summen.']);
  for(const[id,m]of Object.entries(obj(KAT.melodien))){
    pruefeFelder(m,['name','fundort','ausschnitt','summen','klang','takt','noten','aehnlich','gehoertAls','ohneBlatt','tonart','takte','anfang','profi','ausserUmfang'],'KATALOG.melodien.'+id);
    if(m.ohneBlatt===true)P(['Ohne Notenblatt: Diese Melodie gehört zu keinem Blatt; sie erklingt nur, wenn jemand sie vorspielt, und ist nicht zu summen.'],0,'note');
    H(4,text(m.name)?m.name:id,'nb-mel-'+id);
    P(['Im Notizbuch zuerst als „Eine Melodie '+(text(m.fundort)?m.fundort:'unterwegs')+'“, mit Namen erst, wenn das Kind ihn erfahren hat. Takt '+(text(m.takt)?m.takt:'unbekannt')+'.'],0);
    P([{b:'Noten: '},arr(m.noten).map(n=>ton(arr(n)[0])+' ('+(DAUER[arr(n)[1]]||arr(n)[1]+' Achtel')+')').join(' · ')+'  ',{code:arr(m.noten).map(n=>arr(n).join(':')).join(' ')}],0);
    const kl=obj(m.klang);if(Object.keys(kl).length)P([{b:'Klänge: '},Object.entries(kl).map(([f,d])=>(FASSUNG[f]||f)+' ('+path.basename(String(d))+')').join(', ')],0,'note');
    if(text(m.gehoertAls))P(['Das Kind hört sie als '+(FASSUNG[m.gehoertAls]||m.gehoertAls)+' (am Hören-Ort); im Notizbuch gibt es nur das Notenbild und das Summen.'],0,'note');
    P(['Zu hören: ',...zelle(arr(GESETZT.get('gehoert:'+id)).map(woWort)),'. Den Namen erfährt das Kind: ',...zelle(arr(GESETZT.get('kennt:'+id)).map(woWort)),'.'],0);
    if(arr(m.aehnlich).length)P(['Ähnlich klingt: '+arr(m.aehnlich).map(melName).join(', ')+'.'],0,'note')}
  H(3,'Instrumente','nb-instrumente');
  if(instrArt)P(['Melodieinstrumente schenken Menschen (nach einem Gespräch oder einer Hilfe), Schlagwerk schenken die versteckten Nussknacker. Ein Instrument mit festem Ort (das Klavier) bleibt dort und steht nicht im Notizbuch.']);
  const lageW=l=>l===0?'klingt wie notiert':Math.abs(l)===1?'klingt eine Oktave '+(l>0?'höher':'tiefer')+' als notiert':'klingt '+zahlWort(Math.abs(l))+' Oktaven '+(l>0?'höher':'tiefer')+' als notiert';
  add({t:'table',head:['Instrument','Art und Familie','Text im Notizbuch','Wo'],rows:Object.entries(obj(KAT.instrumente)).map(([id,x])=>{pruefeFelder(x,['name','familie','bild','klang','text','art','lage','umfang','gross','ort'],'KATALOG.instrumente.'+id);
    const art=[x.art==='melodie'?'Melodieinstrument':x.art==='schlag'?'Schlagwerk zum Mittippen':x.art!==undefined?String(x.art):'',text(x.familie)&&!(x.art==='schlag'&&x.familie==='Schlagwerk')?x.familie:'',
      Array.isArray(x.umfang)?'Tonraum '+tonW(x.umfang[0])+' bis '+tonW(x.umfang[1]):'',typeof x.lage==='number'?lageW(x.lage):'',x.gross===true?'groß (passt nicht in die Tasche, spielt trotzdem im Notizbuch)':''].filter(Boolean).join('; ');
    const wo=text(x.ort)?(()=>{const[ra,oi]=x.ort.split('.');return[{b:'bleibt am Ort: '},ortLink(ra,oi)]})():zelle(arr(GESETZT.get('instrument:'+id)).map(woWort));
    return[[{b:instrName(id)}],[art||'–'],[text(x.text)?x.text:'–'],wo]})});
  H(3,'Offene Fragen','nb-fragen');
  add({t:'table',head:['Frage','Steht im Notizbuch'],rows:arr(KAT.fragen).map((f,i)=>{pruefeFelder(f,['id','text','wenn','nicht'],'KATALOG.fragen['+i+']');leseBed(f,{frage:obj(f).id||i});
    return[[text(obj(f).text)?f.text:'–'],[cap1((wennSatz('wenn',f)||'immer').replace(/\.$/,''))]]})});

  /* ================= Aufgabenbuch (KATALOG.aufgaben, seit K33) ================= */
  if(KAT.aufgaben!==undefined){
    H(2,'Aufgabenbuch','aufgabenbuch');
    const A=obj(KAT.aufgaben);pruefeFelder(A,['muster','gewichte','haupt'],'KATALOG.aufgaben');
    const M=obj(A.muster),Gw=obj(A.gewichte),proz=n=>Math.round(n*100)+' von 100';
    P(['Das Aufgabenbuch sagt dem Kind in einfachen Sätzen, was gerade zu tun ist. Eine Aufgabe steht erst da, wenn das Kind davon weiß (Spalte „Erscheint“), und wird abgehakt, wenn sie erledigt ist (Spalte „Erledigt“). Es zeigt nur Aufgaben von Akten, die im Spiel freigegeben sind.']);
    P(['Zu jedem Notenblatt gehören vier Schritte in fester Reihenfolge, jeder erscheint erst, wenn der vorige erledigt ist: (1) die Stücke finden („'+(text(M.finden)?M.finden:'?')+'“), (2) zusammensetzen („'+(text(M.zusammen)?M.zusammen:'?')+'“), (3) Tschaikowski zeigen („'+(text(M.zeigen)?M.zeigen:'?')+'“), (4) benennen („'+(text(M.benennen)?M.benennen:'?')+'“). Statt „'+'das erste Notenblatt'+'“ steht im Buch der Name des Stücks, sobald das Kind ihn kennt.']);
    if(Object.keys(Gw).length)P(['Der Fortschrittsbalken zählt gewichtet: Hauptaufgaben '+proz(Gw.haupt||0)+', gefundene Nussknacker '+proz(Gw.nussknacker||0)+', gesammelte Instrumente '+proz(Gw.instrumente||0)+', gehörte Stücke '+proz(Gw.stuecke||0)+'.']);
    const wenn=l=>arr(l).length?cap1((wennSatz('wenn',{wenn:l})||'').replace(/\.$/,'')):'sofort';
    const zeilen=[];
    arr(A.haupt).forEach((e,i)=>{
      if(!einfach(e)){unbekannt('KATALOG.aufgaben.haupt['+i+']','Aufgabe ist kein Objekt',e);return}
      pruefeFelder(e,['id','blatt','akt','text','ordnung','bekannt','erledigt','ende'],'KATALOG.aufgaben.haupt['+i+']');
      leseBed({wenn:e.bekannt},{aufgabe:e.id||e.blatt});leseBed({wenn:e.erledigt},{aufgabe:e.id||e.blatt});
      if(text(e.blatt)){
        const akk='das '+(text(e.ordnung)?e.ordnung:'?')+' Notenblatt',gen='des '+(text(e.ordnung)?e.ordnung+'n':'?')+' Notenblatts',fuell=t=>String(t||'').replace('{akk}',akk).replace('{gen}',gen);
        ['finden','zusammen','zeigen','benennen'].forEach((st,k)=>zeilen.push(['Akt '+e.akt,fuell(M[st]),k===0?wenn(e.bekannt):'Wenn der Schritt davor erledigt ist',['Alle Stücke in der Tasche','Das Blatt ist zusammengesetzt','Tschaikowski hat das ganze Blatt gesehen','Das Stück auf dem Pult ist benannt'][k]]))}
      else zeilen.push(['Akt '+e.akt,text(e.text)?e.text:'?',wenn(e.bekannt),(arr(e.erledigt).length?wenn(e.erledigt):'–')+(e.ende===true?' (beendet den Akt)':'')])});
    add({t:'table',head:['Akt','Aufgabe im Buch','Erscheint','Erledigt'],rows:zeilen.map(z=>z.map(x=>[String(x)]))})}

  /* ================= Gegenstände ================= */
  H(2,'Gegenstände in der Tasche','gegenstaende');
  NOTE(['Tippt das Kind einen Gegenstand in der Leiste an und schaut ihn groß an, kommen diese Sätze. Stücke und Blätter zeigen dazu ihre Noten.']);
  for(const[id,g]of Object.entries(G)){
    pruefeFelder(g,['name','e','ansehen','summen','knopf','instrument','bild','schau'],'GEGENSTAENDE.'+id);
    H(3,(text(g.e)?g.e+' ':'')+itemName(id),'geg-'+id);
    if(text(g.bild))bild(g.bild,'Bild in der Tasche: '+itemName(id));
    if(text(g.instrument))NOTE(['Ein kleines Instrument aus dem Katalog („'+instrName(g.instrument)+'“): Es liegt in der Tasche und steht im Notizbuch bei den Instrumenten.'],0);
    P(['Woher: ',...zelle(woher(id)),'. Gebraucht für: ',...zelle(gebraucht(id)),'.'],0);
    if(Array.isArray(g.ansehen)){P([{b:'Groß ansehen:'}],0);sageAlle('GEG-'+id,g.ansehen,'GEGENSTAENDE.'+id+'.ansehen',1)}
    if(g.schau!==undefined){if(einfach(g.schau)){pruefeFelder(g.schau,['bild'],'GEGENSTAENDE.'+id+'.schau');
      P([{b:'Groß schauen:'},' Das Kind sieht das Bild ganz groß; der Text steht im Bild, nicht in den Daten.'],0);bild(g.schau.bild,'Großes Bild: '+itemName(id))}
      else unbekannt('GEGENSTAENDE.'+id+'.schau','schau ist kein Objekt',g.schau)}
    let ansicht=null;
    if(WELT&&typeof WELT.gegenstand==='function')try{ansicht=WELT.gegenstand({flaggen:{},tasche:[],erledigt:{}},G,K,KAT,id)}catch(e){warn('Ansicht des Gegenstands „'+id+'“ nicht berechenbar: '+e.message)}
    const nb=ansicht&&einfach(ansicht.noten)?ansicht.noten:null;
    if(nb){const t=arr(nb.takte),mk=[nb.schluessel?'Notenschlüssel':'',nb.taktangabe?'Taktangabe '+nb.takt:'',nb.schluss?'Schlussstrich':''].filter(Boolean),
      riss=[obj(nb.riss).links?'links':'',obj(nb.riss).rechts?'rechts':''].filter(Boolean);
      P([{b:'Noten: '},'Takt '+(t[0]===t[1]?t[0]:t[0]+' bis '+t[1])+': '+arr(nb.noten).map(n=>ton(arr(n)[0])).join(' · ')+(mk.length?'; mit '+und(mk):'')+(riss.length?'; Risskante '+und(riss):'')+'.'],1,'note')}
    else NOTE([id==='karte'?'Kein Ansehen: Draußen öffnet ein Tipp die Stadtkarte, drinnen kommt ein Satz (siehe „Stadtplan drinnen“).':'Kein Ansehen.'],0);
    if(g.knopf!==undefined)NOTE(['Hat einen eigenen Knopf'+(mitHand?' und kommt nicht in die Hand':'')+'.'],0);
    if(einfach(g.summen)){leseBed(g.summen,{gegenstand:id});NOTE(['Knopf „Summen“ beim Ansehen, '+(wennSatz('sobald',g.summen)||'immer.')],0)}}

  /* ================= Karte ================= */
  H(2,'Stadtkarte','karte');
  bild('img/karte.jpg','Die Stadtkarte');
  pruefeFelder(KARTE,['stationen','wege','raumStation'],'KARTE');
  P([(Object.values(obj(KARTE.stationen)).some(x=>einfach(obj(x).zeige))?'Die meisten Stationen sind von Anfang an da, einige erscheinen später (Spalte „Zu sehen“).':'Alle Stationen sind von Anfang an da.')+' Draußen öffnet ein Ausgang zur Stadt (oder der Stadtplan in der Leiste) die Karte; ein Tipp auf eine Station fährt dorthin.']);
  add({t:'table',head:['Station','Man kommt an','Wege nach','Zu sehen'],rows:Object.entries(obj(KARTE.stationen)).map(([id,s])=>{pruefeFelder(s,['name','x','y','einstieg','zeige','gesperrt','braucht','sperrgrund','akt','spaeter'],'KARTE.stationen.'+id);
    if(einfach(s.zeige))leseBed(s.zeige,{station:id});
    if(s.braucht!==undefined)leseBed({braucht:s.braucht},{station:id});
    const sperre=arr(s.braucht).length?'; betreten erst, '+(wennSatz('wenn',{wenn:s.braucht})||'').replace(/\.$/,''):'';
    const w=arr(KARTE.wege).filter(x=>arr(x)[0]===id||arr(x)[1]===id).map(x=>obj(obj(KARTE.stationen)[x[0]===id?x[1]:x[0]]).name).filter(text);
    return[[{b:text(s.name)?s.name:id}],[arr(s.einstieg)[0]?{a:'#raum-'+s.einstieg[0],text:raumTitel(s.einstieg[0])}:'noch nicht betretbar'],[w.length?w.join(', '):'–'],[(einfach(s.zeige)?cap1((wennSatz('wenn',s.zeige)||'immer').replace(/\.$/,'')):'von Anfang an')+sperre+(Number.isInteger(s.akt)?'; gehört zu Akt '+s.akt:'')]]})});
  const gesperrt=Object.entries(obj(KARTE.stationen)).filter(([,s])=>istZeile(obj(s).gesperrt));
  if(gesperrt.length){P(['Stationen, die man sieht, aber noch nicht betreten kann (ein Tipp darauf ergibt diesen Satz):']);
    for(const[id,s]of gesperrt)sage('KARTE-'+id,s.gesperrt,'KARTE.stationen.'+id+'.gesperrt',0,obj(s).name||id)}
  const vorAkt=Object.entries(obj(KARTE.stationen)).filter(([,s])=>istZeile(obj(s).spaeter));
  if(vorAkt.length){P(['Stationen eines Akts, der noch nicht freigegeben ist: Solange der Akt nicht freigegeben ist, ergibt ein Tipp auf die Station diesen Satz, und die Fahrt fällt aus (ohne ihn käme „Dieser Teil des Abenteuers kommt noch.“):']);
    for(const[id,s]of vorAkt){P([{b:(obj(s).name||id)+':'},' Solange Akt '+(Number.isInteger(s.akt)?s.akt:'?')+' nicht freigegeben ist.'],0);sage('KARTE-'+id,s.spaeter,'KARTE.stationen.'+id+'.spaeter',1,'noch nicht freigegeben')}}
  const spaeter=Object.entries(obj(KARTE.stationen)).filter(([,s])=>istZeile(obj(s).sperrgrund));
  if(spaeter.length){P(['Stationen, die man erst später betreten kann (bis dahin ergibt ein Tipp darauf diesen Satz, und die Fahrt fällt aus):']);
    for(const[id,s]of spaeter){P([{b:(obj(s).name||id)+':'},' '+cap1(wennSatz('gesperrt, bis',{wenn:s.braucht})||'gesperrt.')],0);sage('KARTE-'+id,s.sperrgrund,'KARTE.stationen.'+id+'.sperrgrund',1,'gesperrt')}}

  /* ================= Merkzeichen ================= */
  H(2,'Merkzeichen','merkzeichen');
  P(['Merkzeichen sind kleine Vermerke im Spielstand, an denen das Spiel erkennt, was das Kind schon getan oder erfahren hat. In den Abschnitten oben stehen sie in Worten („erst wenn …“). Hier stehen ihre technischen Namen.']);
  const alle=[...new Set([...GESETZT.keys(),...GELESEN.keys()])].sort((a,b)=>(a.includes(':')-b.includes(':'))||a.localeCompare(b));
  add({t:'table',head:['Merkzeichen','Bedeutung','Gesetzt bei','Abgefragt bei'],rows:alle.map(f=>[[{code:f}],[flagge(f).was],zelle(arr(GESETZT.get(f)).map(woWort)),zelle(arr(GELESEN.get(f)).map(woWort))])});
  const nieGesetzt=alle.filter(f=>GELESEN.has(f)&&!GESETZT.has(f));
  if(nieGesetzt.length){NOTE(['Abgefragt, aber nirgends gesetzt: '+nieGesetzt.join(', ')+'.']);warn('Merkzeichen abgefragt, aber nirgends gesetzt: '+nieGesetzt.join(', '))}

  /* ================= Texte der Bedienung (aus den Teilen unter ansicht/, nur zum Lesen, zählen nicht zu den Zeilen der Daten) ================= */
  {
    const quellen=ansichtQuellen(opt.ansicht,quelle);
    const T=quellen.length?bedienTexte(quellen):null;
    H(2,'Texte der Bedienung','bedienung');
    if(!T)NOTE(['Die Dateien der Ansicht (ansicht/) lagen beim Erzeugen nicht vor.']);
    else{
      P(['Diese Sätze und Beschriftungen stehen nicht in den Daten, sondern im Programm der Ansicht (',{code:'ansicht/'},'). Sie sind hier nur zum Lesen gesammelt, mit der Zeile, in der sie stehen; Ändern geht nur im Programm. Platzhalter für Zahlen oder Namen stehen als „…“.']);
      if(T.gesprochen.length){H(3,'Gesprochene Sätze','bedienung-gesprochen');add({t:'bedien',items:T.gesprochen})}
      if(T.sonst.length){H(3,'Knöpfe, Überschriften und Hinweise','bedienung-sonst');add({t:'bedien',items:T.sonst})}}
  }

  /* ================= Vollständigkeit ================= */
  const SCAN=[];
  const gehe=(x,p,seen)=>{if(istZeile(x)){SCAN.push({pfad:p,raw:x});return}
    if(Array.isArray(x)){x.forEach((y,i)=>gehe(y,p+'['+i+']',seen));return}
    if(einfach(x)){if(seen.includes(x))return;const s=[...seen,x];for(const k of Object.keys(x))gehe(x[k],p+'.'+k,s)}};
  for(const k of Object.keys(D)){if(!EXPORTE.includes(k))unbekannt(k,'Unbekannter Export von raeume.js',typeof D[k]==='function'?'(Funktion)':D[k]);gehe(D[k],k,[])}
  const fehlend=SCAN.filter(s=>!ABGEDECKT.has(s.pfad));
  const scanPfade=new Set(SCAN.map(s=>s.pfad));
  for(const p of ABGEDECKT.keys())if(!scanPfade.has(p))warn('Interner Pfad ohne Zeile in den Daten: '+p);
  let gegenprobe=null;
  if(WELT&&typeof WELT.zeilenVon==='function'){
    const off=[];
    try{
      for(const r of Object.values(R))for(const o of arr(obj(r).orte))if(einfach(o))off.push(...WELT.zeilenVon(o));
      if(typeof WELT.zeilenKombi==='function')for(const k of K)off.push(...WELT.zeilenKombi(k));
      if(typeof WELT.zeilenLeer==='function')off.push(...WELT.zeilenLeer(LEER));
      off.push(...WARTE,...DRINNEN,...arr(HAND.passt),...arr(HAND.tasche));
      for(const s of Object.values(obj(KARTE.stationen))){if(istZeile(obj(s).gesperrt))off.push(s.gesperrt);if(istZeile(obj(s).sperrgrund))off.push(s.sperrgrund);if(istZeile(obj(s).spaeter))off.push(s.spaeter)} /* spaeter: liest nur die Ansicht der Karte (stationSperre), zeilenVon kennt es nicht */
      for(const r of Object.values(R))off.push(...arr(obj(r).weiter)); /* Pips Weg-Hinweise (welt.js hinweis, Zielraum) */
      for(const a of arr(D.AKTE))off.push(...arr(obj(a).ausblick)); /* Ausblick beim Aktende (liest die Ansicht direkt) */ /* Sätze der Karte (liest die Ansicht direkt) */for(const g of Object.values(G))off.push(...arr(obj(g).ansehen));
      const texte=new Set([...ZEILEN.map(z=>z.sp+'|'+z.tx),...fehlend.map(f=>f.raw)]);
      const nicht=off.filter(z=>istZeile(z)&&!texte.has(z));
      for(const z of nicht)warn('Gegenprobe: Zeile aus welt.js fehlt im Drehbuch: '+z);
      gegenprobe={stellen:off.filter(istZeile).length,fehlen:nicht.length};
      if(gegenprobe.stellen!==SCAN.length)warn('Gegenprobe: welt.js zählt '+gegenprobe.stellen+' Stellen, die Suche in den Daten '+SCAN.length+' (ein Feld mit Zeilen, das welt.js nicht kennt?)')}
    catch(e){warn('Gegenprobe mit welt.js gescheitert: '+e.message)}}
  else warn('welt.js nicht geladen: keine Gegenprobe');

  /* ================= Noch nicht beschrieben ================= */
  H(2,'Noch nicht beschrieben','unbeschrieben');
  add({t:'unb-start'});
  if(!fehlend.length&&!UNB.length)P(['Nichts: Alle Felder und Zeilen der Daten sind oben beschrieben.']);
  if(fehlend.length){
    H(3,'Zeilen ohne Beschreibung','unb-zeilen');
    NOTE(['Diese Zeilen stehen in den Daten an einer Stelle, die das Drehbuch noch nicht kennt. Sie stehen hier mit ihrem Fundort.']);
    for(const f of fehlend){warn('Zeile ohne Beschreibung: '+f.pfad);P([{code:f.pfad}],0,'note');sage('ROH',f.raw,f.pfad,1)}}
  if(UNB.length){
    H(3,'Felder und Arten ohne Beschreibung','unb-felder');
    for(const u of UNB){P([{b:u.grund},' ',{code:u.pfad}],0);add({t:'pre',text:u.wert.length>1200?u.wert.slice(0,1200)+' …':u.wert,d:1})}}
  if(WARN.length){H(3,'Warnungen','warnungen');add({t:'warnliste'})}
  add({t:'unb-ende'});

  /* ================= Zahlen und Stand ================= */
  H(2,'Zahlen und Stand','zahlen');
  const orte=Object.values(R).flatMap(r=>arr(obj(r).orte)).filter(einfach);
  const gesp=orte.filter(o=>o.art==='gespraech');
  const mitAufnahme=(sp,tx)=>!!quelle&&fs.existsSync(path.join(quelle,'audio','vo',aufnahmeSchluessel(sp,tx)+'.mp3'));
  const zahlen={raeume:Object.keys(R).length,orte:orte.length,gespraeche:gesp.length,knoten:gesp.reduce((s,o)=>s+Object.keys(obj(o.knoten)).length,0),
    antworten:gesp.reduce((s,o)=>s+Object.values(obj(o.knoten)).reduce((t,n)=>t+arr(obj(n).optionen).length,0),0),
    stellenDaten:SCAN.length,stellenDrehbuch:SCAN.filter(s=>ABGEDECKT.has(s.pfad)).length,ohneBeschreibung:fehlend.length,zeilenDrehbuch:ZEILEN.length,
    verschieden:new Set(SCAN.map(s=>s.raw)).size,vertont:ZEILEN.filter(z=>mitAufnahme(z.sp,z.tx)).length,gegenprobe,
    wissen:Object.keys(obj(KAT.wissen)).length,melodien:Object.keys(obj(KAT.melodien)).length,instrumente:Object.keys(obj(KAT.instrumente)).length,
    gegenstaende:Object.keys(G).length,nussknacker:orte.filter(o=>o.art==='versteck').length,merkzeichen:alle.length,warnungen:0};
  add({t:'table',head:['Was','Anzahl'],rows:'zahlen'});
  add({t:'stand'});
  NOTE(['Erzeugt mit ',{code:'node tools/drehbuch.js'},' aus den Daten. Nicht von Hand ändern; nach jeder Änderung der Daten neu erzeugen (Prüfung: ',{code:'node tools/drehbuch.js --pruefen'},').']);

  zahlen.warnungen=WARN.length;
  const jeSp={};for(const z of ZEILEN)jeSp[z.sp]=(jeSp[z.sp]||0)+1;
  for(const n of DOC){
    if(n.t==='table'&&n.rows==='sprecher')n.rows=Object.keys({...SPRECHER,...jeSp}).map(k=>[[{code:k}],[SPRECHER[k]||'unbekannt'],[String(jeSp[k]||0)]]);
    if(n.t==='table'&&n.rows==='zahlen')n.rows=[
      ['Räume',zahlen.raeume],['Orte',zahlen.orte],['Gespräche',zahlen.gespraeche],['Gesprächsabschnitte',zahlen.knoten],['Antworten des Kindes in Gesprächen',zahlen.antworten],
      ['Gesprochene Zeilen in den Daten (Stellen)',zahlen.stellenDaten],['davon im Drehbuch beschrieben',zahlen.stellenDrehbuch-zahlen.ohneBeschreibung],['davon unter „Noch nicht beschrieben“',zahlen.ohneBeschreibung],
      ['Verschiedene Zeilen',zahlen.verschieden],['Zeilen im Drehbuch (gemeinsame Zeilen einmal)',zahlen.zeilenDrehbuch],['Gegenprobe mit welt.js (Stellen)',gegenprobe?gegenprobe.stellen:'–'],
      ['Zeilen mit eigener Aufnahme',zahlen.vertont],['Einträge „Gelernt“',zahlen.wissen],['Melodien',zahlen.melodien],['Instrumente',zahlen.instrumente],['Gegenstände',zahlen.gegenstaende],
      ['Versteckte Nussknacker',zahlen.nussknacker],['Merkzeichen',zahlen.merkzeichen],['Warnungen',zahlen.warnungen]].map(([a,b])=>[[a],[String(b)]]);
    if(n.t==='z'&&mitAufnahme(n.sp,n.tx))n.tag=(n.tag?n.tag+', ':'')+'Aufnahme'}

  const stand=text(opt.stand)?opt.stand:'unbekannt';
  return{md:md(DOC,stand,WARN),html:html(DOC,stand,WARN),bilder:BILDER,warnungen:WARN,zahlen,unbeschrieben:{zeilen:fehlend,felder:UNB},zeilen:ZEILEN}}

/* Texte der Bedienung aus dem Quelltext der Ansicht: gesprochene Sätze („X|…“) und sichtbare Beschriftungen (Text zwischen > und <, Zeichenketten
   mit einem Großbuchstaben oder Zeichen am Anfang). Ausgelassen: Kommentare, Fehlermeldungen (Error), Tastennamen, Code und Dateinamen. Platzhalter ${…} werden zu „…“. */
const TASTEN=/^(Arrow\w+|Escape|Enter|Home|End|Tab|Page(Up|Down)|AbortError|Backspace|Space)$/;
/* Dateien der Ansicht: die Teildateien unter ansicht/, die skripte.json im Quellordner nennt, in Ladereihenfolge (ohne skripte.json nur ansicht.js, den Einstieg für Node, der keine Texte enthält; ein älterer Stand mit der ganzen Datei ansicht.js in der Liste wird ebenfalls gelesen);
   eine mit --ansicht genannte Datei ersetzt alle. Ergebnis: [{datei, text}], fehlende Dateien fehlen. */
function ansichtQuellen(explizit,quelle){
  if(explizit){const d=path.resolve(explizit);return fs.existsSync(d)?[{datei:'ansicht.js',text:fs.readFileSync(d,'utf8')}]:[]}
  if(!quelle)return[];
  let namen=['ansicht.js'];
  try{namen=JSON.parse(fs.readFileSync(path.join(quelle,'skripte.json'),'utf8')).filter(f=>f==='ansicht.js'||f.startsWith('ansicht/'))}catch(e){}
  return namen.filter(f=>fs.existsSync(path.join(quelle,f))).map(f=>({datei:f,text:fs.readFileSync(path.join(quelle,f),'utf8')}))}
function bedienTexte(quellen){
  const gespr=new Map(),sonst=new Map();
  for(const{datei,text}of quellen)text.split('\n').forEach((l,i)=>{
    if(/^\s*(\/\*|\/\/|\*)/.test(l)||/Error\(/.test(l))return;
    const code=l.replace(/\/\*.*?\*\//g,'').replace(/\/\/ .*$/,''),kand=[];
    for(const m of code.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g))kand.push(m[1]!==undefined?m[1]:m[2]);
    for(const m of code.matchAll(/>([^<>]{2,140})</g))kand.push(m[1]);
    for(const roh of kand){
      const t=roh.replace(/\$\{[^}]*\}/g,'…').replace(/\\(['"])/g,'$1').trim();
      const z=ZEILE_RE.exec(t);
      if(z){if(!gespr.has(t))gespr.set(t,{sp:z[1],tx:z[2],z:[]});gespr.get(t).z.push([datei,i+1]);continue}
      if(!/[a-zäöüß]{2}/.test(t)||TASTEN.test(t)||!/^[\p{Lu}\p{Extended_Pictographic}„…↩✕⏭▶➜]/u.test(t))continue;
      if(/[<>=;{}|\\]|\.(js|mp3|webp|jpg|png)\b|^[A-Za-z]+\(/.test(t))continue;
      if(!/\s/.test(t)&&t.length<4)continue;
      if(!sonst.has(t))sonst.set(t,{tx:t,z:[]});sonst.get(t).z.push([datei,i+1])}});
  const wo=x=>{const je=new Map();for(const[d,n]of x.z){if(!je.has(d))je.set(d,new Set());je.get(d).add(n)}return[...je].map(([d,n])=>d+', Zeile '+[...n].join(', ')).join('; ')};
  return{gesprochen:[...gespr.values()].map(x=>({sp:x.sp,tx:x.tx,wo:wo(x)})),sonst:[...sonst.values()].map(x=>({tx:x.tx,wo:wo(x)}))}}

/* ================= Markdown ================= */
const mdEsc=t=>String(t).replace(/([\\`*_<>\[\]|#])/g,'\\$1');
const fett=t=>{const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(String(t));return m[2]?m[1]+'**'+mdEsc(m[2])+'**'+m[3]:String(t)};
function mdInl(l){return arr(l).map(x=>typeof x==='string'?mdEsc(x):x.b!==undefined?fett(x.b):x.code!==undefined?'`'+String(x.code).replace(/`/g,"'")+'`':x.a?'['+mdEsc(x.text)+']('+x.a+')':x.anker?'<a id="'+x.anker+'"></a>':'').join('')}
function md(DOC,stand,WARN){
  const out=[];let liste=false;
  const push=(s,l)=>{if(out.length)out.push(liste&&l?'\n':'\n\n');out.push(s);liste=l};
  const li=(d,s)=>'  '.repeat(d||0)+'- '+s;
  const kursiv=s=>'_'+s+'_';
  for(const n of DOC){
    switch(n.t){
     case 'h':push((n.id?'<a id="'+n.id+'"></a>\n':'')+'#'.repeat(n.l)+' '+mdEsc(n.text),false);break;
     case 'p':{const i=mdInl(n.inl),s=n.k==='warnung'?'> **'+i+'**':n.k==='cond'||n.k==='note'?kursiv(i):n.k==='wirk'?'→ '+i:n.k==='ziel'?i:i;
       if(n.d===null||n.d===undefined)push(s,false);else push(li(n.d,s),true);break}
     case 'z':push(li(n.d,'`'+n.id+'` **'+mdEsc(SPRECHER[n.sp]||n.sp)+':** '+mdEsc(n.tx)+(n.tag?' _('+mdEsc(n.tag)+')_':'')),true);break;
     case 'kn':push(li(n.d,'<a id="'+n.id+'"></a>**Abschnitt „'+mdEsc(n.text)+'“** `'+n.code+'`'),true);break;
     case 'antwort':push(li(n.d,'Das Kind: **„'+mdEsc(n.text)+'“**'+(n.bed?' _('+mdEsc(n.bed.replace(/\.$/,''))+')_':'')),true);break;
     case 'img':push('!['+mdEsc(n.alt)+']('+n.src+')',false);break;
     case 'karte':push(li(n.d,'Karte '+n.nr+': '+(n.src?'!['+mdEsc(n.alt||n.text)+']('+n.src+') ':'')+mdEsc(n.text)+(n.code?' `'+n.code+'`':'')),true);break;
     case 'bedien':push(n.items.map(x=>li(0,(x.sp?'**'+mdEsc(SPRECHER[x.sp]||x.sp)+':** ':'')+mdEsc(x.tx)+' _('+mdEsc(x.wo)+')_')).join('\n'),false);break;
     case 'pre':push(li(n.d,'`'+String(n.text).replace(/`/g,"'").replace(/\n/g,' ')+'`'),true);break;
     case 'table':push([n.head.map(mdEsc),n.head.map(()=>'---'),...arr(n.rows).map(r=>r.map(c=>mdInl(c).replace(/\n/g,' ')))].map(x=>'| '+x.join(' | ')+' |').join('\n'),false);break;
     case 'stand':push('Stand der Daten: '+mdEsc(stand),false);break;
     case 'warnliste':push(WARN.map(w=>li(0,mdEsc(w))).join('\n'),false);break;
     default:break}}
  return out.join('')+'\n'}

/* ================= HTML ================= */
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function hInl(l){return arr(l).map(x=>typeof x==='string'?esc(x):x.b!==undefined?'<b>'+esc(x.b)+'</b>':x.code!==undefined?'<code>'+esc(x.code)+'</code>':x.a?'<a href="'+esc(x.a)+'">'+esc(x.text)+'</a>':x.anker?'<span id="'+esc(x.anker)+'"></span>':'').join('')}
const dStil=d=>d===null||d===undefined?'':' style="--d:'+d+'"';
function html(DOC,stand,WARN){
  const titel=(DOC.find(n=>n.t==='h'&&n.l===1)||{text:'Drehbuch'}).text,kurz=titel.replace(/^Drehbuch: Das Nussknacker-Abenteuer, /,'Drehbuch ');
  const toc=DOC.filter(n=>n.t==='h'&&(n.l===2||n.l===3)&&n.id);
  const tocH='<ul>'+toc.map(n=>'<li class="t'+n.l+'"><a href="#'+esc(n.id)+'">'+esc(n.text)+'</a></li>').join('')+'</ul>';
  const body=DOC.map(n=>{
    switch(n.t){
     case 'h':return '<h'+n.l+(n.id?' id="'+esc(n.id)+'"':'')+'>'+esc(n.text)+'</h'+n.l+'>';
     case 'p':return n.d===null||n.d===undefined?'<p'+(n.k?' class="'+n.k+'"':'')+'>'+hInl(n.inl)+'</p>':'<div class="e'+(n.k?' '+n.k:'')+'"'+dStil(n.d)+'>'+hInl(n.inl)+'</div>';
     case 'z':return '<div class="e z s-'+esc(n.sp)+'" id="z-'+esc(n.id)+'"'+dStil(n.d)+'><a class="k" href="#z-'+esc(n.id)+'">'+esc(n.id)+'</a><span class="sp">'+esc(SPRECHER[n.sp]||n.sp)+'</span><span class="tx">'+esc(n.tx)+(n.tag?' <span class="tag">'+esc(n.tag)+'</span>':'')+'</span></div>';
     case 'kn':return '<div class="e kn" id="'+esc(n.id)+'"'+dStil(n.d)+'>Abschnitt „'+esc(n.text)+'“ <code>'+esc(n.code)+'</code></div>';
     case 'antwort':return '<div class="e antwort"'+dStil(n.d)+'><span class="sp">Das Kind</span><b>„'+esc(n.text)+'“</b>'+(n.bed?' <span class="bed">('+esc(n.bed.replace(/\.$/,''))+')</span>':'')+'</div>';
     case 'img':return '<figure><img src="'+esc(n.src)+'" alt="'+esc(n.alt)+'" width="480" loading="lazy"></figure>';
     case 'karte':return '<div class="e karte"'+dStil(n.d)+'><span class="nr">'+n.nr+'</span>'+(n.src?'<img src="'+esc(n.src)+'" alt="'+esc(n.alt||n.text)+'" width="160" loading="lazy">':'')+'<span>'+esc(n.text)+(n.code?' <code>'+esc(n.code)+'</code>':'')+'</span></div>';
     case 'bedien':return '<ul class="bedien">'+n.items.map(x=>'<li>'+(x.sp?'<span class="sp s-'+esc(x.sp)+'">'+esc(SPRECHER[x.sp]||x.sp)+'</span> ':'')+esc(x.tx)+' <span class="wo">('+esc(x.wo)+')</span></li>').join('')+'</ul>';
     case 'pre':return '<pre class="e"'+dStil(n.d)+'>'+esc(n.text)+'</pre>';
     case 'table':return '<div class="tw"><table><thead><tr>'+n.head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+arr(n.rows).map(r=>'<tr>'+r.map(c=>'<td>'+hInl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
     case 'stand':return '<p class="stand">Stand der Daten: '+esc(stand)+'</p>';
     case 'warnliste':return '<ul class="warn">'+WARN.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>';
     case 'unb-start':return '<div class="unb">';
     case 'unb-ende':return '</div>';
     default:return ''}}).join('\n');
  return '<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>'+esc(titel)+'</title>\n<style>'+CSS+'</style></head>\n<body>\n<header class="bar"><b>'+esc(kurz)+'</b><span class="achtung">Achtung, verrät alle Lösungen.</span><input id="suche" type="search" placeholder="Suchen (Text oder Kennung) …" aria-label="Im Drehbuch suchen"><span id="info" aria-live="polite"></span><a class="recht" rel="nofollow" href="../rechtliches.html">Impressum und Datenschutz</a></header>\n<div class="seite"><nav class="toc" aria-label="Inhalt">'+tocH+'</nav>\n<main>\n<details class="mobil"><summary>Inhalt</summary>'+tocH+'</details>\n'+body+'\n</main></div>\n<script>'+JS+'</script>\n</body></html>\n'}
const CSS=`
:root{color-scheme:light dark;--bg:#fbfaf7;--fg:#222;--mut:#5f5f5f;--lin:#e2ddd2;--acc:#2f5597;--kart:#fff;--mark:#fff1a8;--wirk:#f1efe8;--warn:#9b1c1c;--E:#55595e;--T:#1f3b7a;--P:#7a4e22;--B:#2e6b31;--D:#a14b00;--K:#7b3fa0}
@media (prefers-color-scheme:dark){:root{--bg:#15171b;--fg:#e8e6e1;--mut:#a7adb4;--lin:#30343b;--acc:#9ab7ff;--kart:#1c1f24;--mark:#5c4f00;--wirk:#23272e;--warn:#ff8a80;--E:#b8bdc2;--T:#9ab7ff;--P:#e0a96d;--B:#86d18b;--D:#ffad5c;--K:#cfa5f5}}
*{box-sizing:border-box}html{scroll-padding-top:4rem}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
a{color:var(--acc)}
header.bar{position:sticky;top:0;z-index:5;background:var(--kart);border-bottom:1px solid var(--lin);padding:.45rem 1rem;display:flex;gap:.4rem .8rem;align-items:center;flex-wrap:wrap}
.achtung{color:var(--warn);font-weight:700}
.recht{color:var(--mut);font-size:.8rem;white-space:nowrap}
#suche{flex:1 1 12rem;min-width:9rem;padding:.35rem .55rem;border:1px solid var(--lin);border-radius:.4rem;background:var(--bg);color:var(--fg);font:inherit}
#info{font-size:.85rem;color:var(--mut)}
.seite{display:flex;align-items:flex-start;max-width:1300px;margin:0 auto}
nav.toc{flex:0 0 260px;position:sticky;top:3.1rem;max-height:calc(100vh - 3.2rem);overflow:auto;padding:1rem;font-size:.88rem;border-right:1px solid var(--lin)}
nav.toc ul,details.mobil ul{list-style:none;margin:0;padding:0}nav.toc li.t2,details.mobil li.t2{margin-top:.6rem;font-weight:650}nav.toc li.t3,details.mobil li.t3{padding-left:.8rem}
nav.toc a,details.mobil a{text-decoration:none;display:block;padding:.08rem 0}
details.mobil{display:none;background:var(--kart);border:1px solid var(--lin);border-radius:.4rem;padding:.3rem .8rem;margin:.6rem 0}
main{flex:1 1 auto;min-width:0;padding:1rem 1.5rem 4rem;max-width:940px}
h1{font-size:1.8rem;margin:.5rem 0}h2{font-size:1.45rem;margin:2.4rem 0 .6rem;border-bottom:2px solid var(--lin);padding-bottom:.2rem}
h3{font-size:1.2rem;margin:1.8rem 0 .5rem}h4{font-size:1.02rem;margin:1.4rem 0 .3rem;padding:.35rem .6rem;background:var(--wirk);border-radius:.4rem}
p{margin:.45rem 0}p.warnung{color:var(--warn);font-weight:700;font-size:1.1rem}
.note,.cond{color:var(--mut);font-size:.9rem}.cond{font-style:italic}
.wirk{font-size:.88rem;background:var(--wirk);border-radius:.3rem;padding:.15rem .5rem}
.e{margin:.18rem 0 .18rem calc(var(--d,0)*1.15rem);padding-left:.45rem;border-left:2px solid var(--lin)}
.e.wirk{border-left-color:var(--mut)}
.z{display:flex;flex-wrap:wrap;gap:0 .55rem;align-items:baseline}
.z .k{flex:0 0 8.8rem;font:.74rem ui-monospace,Menlo,monospace;color:var(--mut);text-decoration:none}
.sp{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;margin-right:.45rem}.z .sp{flex:0 0 8.2rem}
.z .tx{flex:1 1 16rem;min-width:11rem}
.s-E .sp,.s-E .tx{color:var(--E)}.s-E .tx{font-style:italic}.s-T .sp,.s-T .tx{color:var(--T)}.s-P .sp,.s-P .tx{color:var(--P)}
.s-B .sp,.s-B .tx{color:var(--B)}.s-D .sp,.s-D .tx{color:var(--D)}.s-K .sp,.s-K .tx{color:var(--K)}
.tag{font-size:.7rem;border:1px solid var(--lin);border-radius:.7rem;padding:0 .4rem;color:var(--mut);background:var(--wirk);font-style:normal;white-space:nowrap}
.kn{font-weight:650;margin-top:.7rem;border-left:3px solid var(--acc)}.antwort .sp{color:var(--mut)}.bed{color:var(--mut);font-size:.88rem}.ziel{color:var(--mut);font-size:.9rem}
code{font:.82em ui-monospace,Menlo,monospace;background:var(--wirk);padding:0 .3rem;border-radius:.25rem}
figure{margin:.4rem 0}figure img{max-width:100%;height:auto;border-radius:.5rem;border:1px solid var(--lin)}
.tw{overflow-x:auto;margin:.6rem 0}table{border-collapse:collapse;width:100%;font-size:.9rem;background:var(--kart)}
th,td{border:1px solid var(--lin);padding:.35rem .5rem;text-align:left;vertical-align:top}th{background:var(--wirk)}
pre{white-space:pre-wrap;word-break:break-word;font:.8rem ui-monospace,Menlo,monospace;background:var(--kart);padding:.4rem;border-radius:.3rem}
.unb{border:1px dashed var(--lin);padding:.2rem .8rem;border-radius:.5rem}.warn{color:var(--warn);font-size:.9rem}
.stand{color:var(--mut);font-size:.9rem}
.karte{display:flex;gap:.6rem;align-items:center}.karte .nr{font-weight:700;min-width:1.2rem}.karte img{width:160px;height:auto;border-radius:.3rem;border:1px solid var(--lin)}
ul.bedien{padding-left:1.2rem}ul.bedien .wo{color:var(--mut);font-size:.85rem}
.treffer{background:var(--mark)!important}.aktiv{outline:2px solid var(--acc)}
@media (max-width:900px){.karte img{width:110px}header.bar{flex-wrap:nowrap;padding:.35rem .6rem}header.bar .achtung{display:none}header.bar .recht{display:none}header.bar b{font-size:.9rem;white-space:nowrap}#suche{min-width:0}nav.toc{display:none}details.mobil{display:block}main{padding:.8rem}.z .k{flex-basis:100%}.z .sp{flex-basis:auto}.e{margin-left:calc(var(--d,0)*.6rem)}}
@media print{header.bar,nav.toc,details.mobil{display:none}main{max-width:none;padding:0}h4,.z,figure,tr{break-inside:avoid}a{color:inherit;text-decoration:none}body{font-size:11pt;background:#fff;color:#000}}
`;
const JS=`(function(){var q=document.getElementById('suche'),info=document.getElementById('info'),t=[],i=-1;
function weg(){t.forEach(function(e){e.classList.remove('treffer','aktiv')});t=[];i=-1}
function such(){weg();var s=q.value.trim().toLowerCase();if(s.length<2){info.textContent='';return}
document.querySelectorAll('main .e, main p, main td, main h4').forEach(function(e){if(e.textContent.toLowerCase().indexOf(s)>=0)t.push(e)});
t.forEach(function(e){e.classList.add('treffer')});info.textContent=t.length?t.length+' Treffer':'nichts gefunden';geh(1)}
function geh(r){if(!t.length)return;if(i>=0)t[i].classList.remove('aktiv');i=(i+r+t.length)%t.length;t[i].classList.add('aktiv');t[i].scrollIntoView({block:'center'});info.textContent=(i+1)+' von '+t.length+' (Enter: weiter)'}
var z;q.addEventListener('input',function(){clearTimeout(z);z=setTimeout(such,250)});
q.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();geh(e.shiftKey?-1:1)}})})();`;

/* ================= Dateien ================= */
const STAND_RE=/^.*Stand der Daten: .*$/gm;
const ohneStand=s=>String(s).replace(STAND_RE,'Stand der Daten: (Standzeile)');
function gitStand(quelle){
  const r=cp.spawnSync('git',['-C',quelle,'log','-1','--format=%h vom %cs'],{encoding:'utf8'});
  const s=r.status===0?String(r.stdout).trim():'';
  return s?'Commit '+s:'unbekannt'}
function vorschau(quellDatei,ziel,breite=480){
  fs.mkdirSync(path.dirname(ziel),{recursive:true});
  const v=[['sips',['-s','format','jpeg','-s','formatOptions','70','--resampleWidth',String(breite),quellDatei,'--out',ziel]],
    ['magick',[quellDatei,'-resize',breite+'x','-strip','-quality','70',ziel]],['convert',[quellDatei,'-resize',breite+'x','-strip','-quality','70',ziel]]];
  for(const[c,a]of v){const r=cp.spawnSync(c,a,{stdio:'ignore'});if(r.status===0&&fs.existsSync(ziel))return true}
  return false}
function argument(name){const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:null}

if(require.main===module){
  const quelle=path.resolve(argument('--quelle')||path.join(__dirname,'..'));
  const ziel=path.resolve(argument('--ziel')||path.join(quelle,'docs'));
  const stand=argument('--stand')||gitStand(quelle);
  let e;
  try{e=erzeuge({quelle,stand,ansicht:argument('--ansicht')})}catch(err){console.error('Drehbuch: Fehler beim Erzeugen: '+(err&&err.stack||err));process.exit(2)}
  const dMd=path.join(ziel,'drehbuch.md'),dHtml=path.join(ziel,'drehbuch.html'),dBild=path.join(ziel,'drehbuch-bilder');
  const streng=process.argv.includes('--streng');
  const bilanz=()=>{const n=e.warnungen.length,m=e.zahlen.ohneBeschreibung;console.log(n+' Warnung'+(n===1?'':'en')+', '+m+' Zeile'+(m===1?'':'n')+' noch nicht beschrieben');return n===0&&m===0};
  if(process.argv.includes('--pruefen')){
    const fehler=[];
    for(const[d,s]of[[dMd,e.md],[dHtml,e.html]])if(!fs.existsSync(d)||ohneStand(fs.readFileSync(d,'utf8'))!==ohneStand(s))fehler.push(path.relative(quelle,d));
    for(const b of e.bilder)if(!fs.existsSync(path.join(dBild,b.ziel)))fehler.push(path.relative(quelle,path.join(dBild,b.ziel)));
    if(fehler.length)console.log('Drehbuch veraltet: '+fehler.join(', ')+'. Neu erzeugen mit: node tools/drehbuch.js');
    else console.log('Drehbuch ist aktuell ('+e.zahlen.stellenDaten+' Zeilen).');
    if(streng)for(const w of e.warnungen)console.log('Warnung: '+w);
    const sauber=bilanz();
    process.exit(fehler.length||(streng&&!sauber)?1:0)}
  fs.mkdirSync(dBild,{recursive:true});
  for(const b of e.bilder){const z=path.join(dBild,b.ziel),q=path.join(quelle,b.quelle);
    if(!fs.existsSync(q)){e.warnungen.push('Bild fehlt: '+b.quelle);continue}
    if(fs.existsSync(z)&&fs.statSync(z).mtimeMs>=fs.statSync(q).mtimeMs)continue;
    if(!vorschau(q,z,b.breite))e.warnungen.push('Vorschaubild nicht erzeugt (sips, magick und convert fehlen?): '+b.quelle)}
  /* Ändert sich nur die Standzeile, bleibt die Datei, wie sie ist: sonst wäre das Drehbuch nach jedem Commit „geändert“ (npm run doku läuft auf jedem Branch). */
  for(const[d,s]of[[dMd,e.md],[dHtml,e.html]])if(!fs.existsSync(d)||ohneStand(fs.readFileSync(d,'utf8'))!==ohneStand(s))fs.writeFileSync(d,s);
  const z=e.zahlen;
  console.log('Drehbuch geschrieben: '+path.relative(process.cwd(),dMd)+', '+path.relative(process.cwd(),dHtml)+', '+e.bilder.length+' Bilder. Zeilen: '+z.stellenDaten+' in den Daten, '+(z.stellenDrehbuch-z.ohneBeschreibung)+' beschrieben, '+z.ohneBeschreibung+' noch nicht beschrieben.');
  for(const w of e.warnungen)console.warn('Warnung: '+w);
  const sauber=bilanz();
  if(streng&&!sauber)process.exit(1)}
module.exports={erzeuge,ohneStand,gitStand,mdEsc,esc,ansichtQuellen,bedienTexte};
