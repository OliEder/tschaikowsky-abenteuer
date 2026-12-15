#!/usr/bin/env node
"use strict";
/* Drehbuch: lesbare Fassung aller Texte und Abläufe der Spielwelt (ohne die App), für den Auftraggeber.
   Aufruf: node tools/drehbuch.js            schreibt docs/drehbuch.md, docs/drehbuch.html und docs/drehbuch-bilder/*.jpg
           node tools/drehbuch.js --pruefen  meldet mit Exit-Code 1, wenn die Dateien nicht zu den Daten passen (die Standzeile zählt nicht)
           weitere Schalter: --quelle <Ordner> (Projekt, Standard: der Ordner über tools/), --ziel <Ordner> (Standard: <quelle>/docs),
                             --stand "<Text>" (statt git log -1, zum Beispiel für einen Export ohne .git)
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
/* wie hash() in app.js: Dateiname der Aufnahme einer Zeile */
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};

const SPRECHER={E:'Erzählerin',T:'Tschaikowski',P:'Pip',K:'Mäusekönig',B:'Buchhändler',D:'Drehorgelspieler'};
const ARTWORT={ansehen:'Ansehen',gegenstand:'Fundstelle',figur:'Figur',raetsel:'Rätsel',ausgang:'Ausgang',gespraech:'Gespräch',hoeren:'Hören',versteck:'Versteckter Nussknacker'};
const RAUMKUERZEL={foyer:'FOY',theater_aussen:'THA',markt:'MAR',buero:'BUE',arbeitszimmer:'ARB',buchladen_aussen:'BUA',buchladen:'BUC'};
const RAUMREIHE=['foyer','theater_aussen','markt','buero','arbeitszimmer','buchladen_aussen','buchladen'];
const WNAME={anfang:'Worum es geht',jahr1892:'Das Jahr 1892',lebenslauf:'Tschaikowskis Lebenslauf',hoffmann:'Hoffmanns Märchen',ballett:'Vom Märchen zum Ballett',mariinski:'Das Mariinski-Theater',
 auftrag:'Der Auftrag für den Nussknacker',garderobe:'Die Garderobe',spitzenschuhe:'Spitzenschuhe',buehne:'Hinter der Bühne',orchestergraben:'Der Orchestergraben',striezelmarkt:'Der Dresdner Striezelmarkt',
 spieluhr:'Wie eine Spieluhr funktioniert',hoffmann_vielseitig:'Hoffmann war vielseitig',tipp_fragen:'Menschen fragen',tipp_musik:'Musik vorher hören',tipp_gehilfe:'Die Zahlen des Gehilfen',
 blatt1:'Das erste Notenblatt',zar:'Der Zar',erzgebirge:'Nussknacker aus dem Erzgebirge'};
const KN={
 'foyer.tsch_anfang':{anfang:'Das Foyer, kurz vor Weihnachten',tsch:'Tschaikowski stellt sich vor',weg:'Die Notenblätter sind verschwunden',karte:'Der Stadtplan und die Bitte',koenig:'Der Mäusekönig?',stolpern:'Stolpern über Pip',pip:'Pip stellt sich vor',reste:'Pips Familie',notiz:'Das Notizbuch'},
 'markt.spieler':{hallo:'Begrüßung',spielen:'Die Melodie der Drehorgel',blatt:'Das Blatt Papier',gehilfe:'Tschaikowskis Gehilfe (Tipp zum Schloss)'},
 'arbeitszimmer.tsch':{hallo:'Erster Besuch',wieder:'Wiederkehr',fund:'Was hast du gefunden?',stueck:'Ein Stück Notenblatt',gefunden:'Das ganze Notenblatt (Anlaufstelle)',maerchen:'Das Märchen (nach dem Buchladen)',
  leben:'Lebenslauf',werke:'Werke',auftrag:'Der Auftrag für das Ballett',melodien:'Melodien',marsch:'Der Marsch',walzer:'Der Blumenwalzer',zuckerfee:'Der Tanz der Zuckerfee'},
 'buchladen.buchhaendler':{hallo:'Begrüßung',wieder:'Wiederkehr',hoffmann:'Das Buch von Hoffmann',ballett:'Vom Märchen zum Ballett',musik:'Die Musik zum Ballett'}};
const FASSUNG={orchester:'Orchesterfassung',klavier:'Klavierfassung',spieluhr:'Spieluhrfassung',summen:'gesummte Fassung',celesta:'Celestafassung'};
const DAUER={1:'Achtel',2:'Viertel',3:'punktierte Viertel',4:'Halbe',6:'punktierte Halbe',8:'Ganze'};
const ORT_FELDER=['id','art','x','y','cap','e','figur','hoehe','zeige','braucht','mit','sperrgrund','hinweise','irre','flagge','gibt','blatt','klaert','flaeche','fuehrt','darstellung','leitet',
 'lines','nach','reaktionen','sonst','nachFund','start','knoten','rat','gefuehrt','raetsel','melodie','fassung','nennt','lohn','ziel'];
const RAUM_FELDER=['titel','bild','fertig','massstab','snow','weg','eingaenge','eintritt','orte'];
const EXPORTE=['RAEUME','KOMBI','GEGENSTAENDE','KATALOG','KARTE','LEER','PIP_WARTE','KARTE_DRINNEN','START','ZIEL'];

/* ================= Erzeugen ================= */
/* erzeuge({quelle, daten?, welt?, stand?}) → {md, html, bilder:[{quelle,ziel}], warnungen, zahlen, unbeschrieben, zeilen}
   daten: die Exporte von raeume.js (für Tests; sonst aus quelle geladen). Schreibt nichts. */
function erzeuge(opt={}){
  const quelle=opt.quelle?path.resolve(opt.quelle):null;
  const D=opt.daten||require(path.join(quelle,'raeume.js'));
  let WELT=opt.welt||null;
  if(!WELT&&quelle)try{WELT=require(path.join(quelle,'welt.js'))}catch(e){WELT=null}
  const R=obj(D.RAEUME),K=arr(D.KOMBI),G=obj(D.GEGENSTAENDE),KAT=obj(D.KATALOG),KARTE=obj(D.KARTE),LEER=obj(D.LEER),WARTE=arr(D.PIP_WARTE),DRINNEN=arr(D.KARTE_DRINNEN);
  const WARN=[];const warn=m=>{if(!WARN.includes(m))WARN.push(m)};
  const UNB=[]; // {pfad, grund, wert}
  const unbekannt=(pfad,grund,wert)=>{UNB.push({pfad,grund,wert:roh(wert)});warn(grund+': '+pfad)};
  const pruefeFelder=(o,bekannt,pfad)=>{for(const k of Object.keys(obj(o)))if(!bekannt.includes(k))unbekannt(pfad+'.'+k,'Unbekanntes Feld',o[k])};

  /* ---------- Namen ---------- */
  const raumTitel=id=>text(obj(R[id]).titel)?R[id].titel:String(id);
  const rk=id=>RAUMKUERZEL[id]||String(id).replace(/[^a-z0-9]/gi,'').slice(0,3).toUpperCase()||'RAU';
  const melName=id=>text(obj(obj(KAT.melodien)[id]).name)?KAT.melodien[id].name:String(id);
  const instrName=id=>text(obj(obj(KAT.instrumente)[id]).name)?KAT.instrumente[id].name:String(id);
  const itemName=id=>text(obj(G[id]).name)?G[id].name:cap1(String(id).replace(/_/g,' '));
  const wName=id=>{if(WNAME[id])return WNAME[id];const w=obj(obj(KAT.wissen)[id]);if(text(w.text))return w.text.split(' ').slice(0,5).join(' ')+' …';return cap1(String(id).replace(/_/g,' '))};
  const wArt=id=>{const w=obj(obj(KAT.wissen)[id]);return w.tipp?'Tipp':w.zusatz?'Zusatzwissen':'Grundwissen'};
  const blattName=b=>{const m=/^b(\d+)$/.exec(String(b));return m?'Notenblatt '+m[1]:'Notenblatt „'+b+'“'};
  const knName=(raum,ort,kid)=>(KN[raum+'.'+ort]||{})[kid]||cap1(String(kid).replace(/_/g,' '));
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
   blatt_ganz:['das Kind das erste Notenblatt zusammengesetzt hat','das erste Notenblatt noch nicht zusammengesetzt ist','Das erste Notenblatt ist aus seinen Stücken zusammengesetzt.'],
   tsch_blatt1:['Tschaikowski das ganze erste Blatt gesehen hat','Tschaikowski das ganze erste Blatt noch nicht gesehen hat','Das Kind hat Tschaikowski das ganze erste Blatt gezeigt (Anlaufstelle). Erst dann öffnet sich das Notenpult.'],
   blatt1_benannt:['das Stück auf dem ersten Blatt benannt ist','das Stück auf dem ersten Blatt noch nicht benannt ist','Am Notenpult ist das Stück des ersten Blatts richtig benannt: Das Rätsel ist gelöst.'],
   hat_gehoert:['das Kind schon eine Melodie gehört hat','das Kind noch keine Melodie gehört hat','Das Kind hat mindestens eine Melodie gehört.'],
   t_gruss:['das Kind schon einmal mit Tschaikowski im Arbeitszimmer gesprochen hat','das Kind noch nie mit Tschaikowski im Arbeitszimmer gesprochen hat','Tschaikowski hat das Kind im Arbeitszimmer schon begrüßt (danach beginnt das Gespräch mit „Da bist du ja wieder“).'],
   b_gruss:['das Kind schon mit dem Buchhändler gesprochen hat','das Kind noch nie mit dem Buchhändler gesprochen hat','Der Buchhändler hat das Kind schon begrüßt (danach beginnt das Gespräch anders).'],
   klavier_gespielt:['am Klavier schon gespielt wurde','am Klavier noch nicht gespielt wurde','Altes Merkzeichen aus der Zeit, als das Klavier das Rätsel war (nur noch für alte Spielstände).']};
  function flagge(n){
    if(FL[n])return{ja:FL[n][0],nein:FL[n][1],was:FL[n][2]};
    const m=/^([a-z_]+):(.+)$/.exec(String(n));
    if(m){const[,f,id]=m;
      if(f==='gehoert')return{ja:'das Kind die Melodie „'+melName(id)+'“ gehört hat',nein:'das Kind die Melodie „'+melName(id)+'“ noch nicht gehört hat',was:'Die Melodie „'+melName(id)+'“ wurde gehört (sie steht im Notizbuch).'};
      if(f==='kennt')return{ja:'das Kind den Namen „'+melName(id)+'“ kennt',nein:'das Kind den Namen „'+melName(id)+'“ noch nicht kennt',was:'Das Kind kennt den Namen der Melodie „'+melName(id)+'“.'};
      if(f==='gelernt')return{ja:'das Kind „'+wName(id)+'“ gelesen hat',nein:'das Kind „'+wName(id)+'“ noch nicht gelesen hat',was:'„'+wName(id)+'“ ist gelesen und steht im Notizbuch.'};
      if(f==='geklaert')return{ja:'das Rätsel zu „'+wName(id)+'“ gelöst ist',nein:'das Rätsel zu „'+wName(id)+'“ noch offen ist',was:'Das Rätsel zu „'+wName(id)+'“ ist gelöst; Erinnerungen ans Notizbuch dazu hören auf.'};
      if(f==='nuss')return{ja:'der versteckte Nussknacker in „'+raumTitel(id)+'“ gefunden ist',nein:'der versteckte Nussknacker in „'+raumTitel(id)+'“ noch nicht gefunden ist',was:'Der versteckte Nussknacker in „'+raumTitel(id)+'“ ist gefunden.'};
      if(f==='instrument')return{ja:'das Instrument „'+instrName(id)+'“ gesammelt ist',nein:'das Instrument „'+instrName(id)+'“ noch nicht gesammelt ist',was:'Das Instrument „'+instrName(id)+'“ ist in der Sammlung.'}}
    warn('Merkzeichen ohne Beschreibung: '+n);
    return{ja:'das Merkzeichen „'+n+'“ gesetzt ist',nein:'das Merkzeichen „'+n+'“ nicht gesetzt ist',was:'Noch ohne Beschreibung im Drehbuch.'}}
  const klauseln=b=>[...arr(obj(b).wenn).map(f=>flagge(f).ja),...arr(obj(b).braucht).map(f=>flagge(f).ja),...arr(obj(b).hat).map(g=>'das Kind „'+itemName(g)+'“ in der Tasche hat'),
    ...arr(obj(b).nicht).map(f=>flagge(f).nein),...arr(obj(b).ohne).map(g=>'das Kind „'+itemName(g)+'“ nicht in der Tasche hat')];
  const wennSatz=(vorn,b)=>{const k=klauseln(b);return k.length?vorn+' '+und(k)+'.':null};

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

  /* ---------- Bilder ---------- */
  const BILDER=[];
  function bild(datei,alt){
    if(!text(datei))return;
    const name=path.basename(datei).replace(/\.[^.]+$/,'')+'.jpg';
    if(!BILDER.some(b=>b.ziel===name))BILDER.push({quelle:datei,ziel:name});
    add({t:'img',src:'drehbuch-bilder/'+name,alt})}

  /* ---------- gesetzt und abgefragt (für die Merkzeichen) ---------- */
  const GESETZT=new Map(),GELESEN=new Map();
  const merke=(M,f,wo)=>{if(!M.has(f))M.set(f,[]);const l=M.get(f);if(!l.some(x=>JSON.stringify(x)===JSON.stringify(wo)))l.push(wo)};
  const leseBed=(b,wo)=>{for(const k of['wenn','nicht','braucht'])for(const f of arr(obj(b)[k]))if(text(f))merke(GELESEN,f,wo)};

  /* ================= Kopf ================= */
  const fertigeRaeume=Object.entries(R).filter(([,r])=>obj(r).fertig===true).map(([id])=>id);
  H(1,'Drehbuch: Das Nussknacker-Abenteuer, Akt 1','titel');
  P(['Achtung, verrät alle Lösungen.'],null,'warnung');
  P(['Lesbare Fassung aller Texte und Abläufe der Spielwelt, erzeugt aus den Daten des Spiels (',{code:'raeume.js'},'). Jede gesprochene Zeile steht hier mit Sprecher und einer festen Kennung (zum Beispiel ',{code:'MAR-stand-01'},': Raum, Ort, laufende Nummer). Was das Kind als Antwort auswählt, steht in Anführungszeichen hinter „Das Kind“.']);
  P(fertigeRaeume.length?['Freigegeben sind: '+und(fertigeRaeume.map(raumTitel))+'. Alle anderen Räume sind Entwürfe. Zeilen mit eigener Aufnahme tragen die Marke „Aufnahme“.']
    :['Alle Räume sind noch Entwürfe (nicht freigegeben). Keine Zeile hat bisher eine eigene Aufnahme, es sei denn, sie trägt die Marke „Aufnahme“.']);
  add({t:'stand'});

  /* ================= Überblick ================= */
  H(2,'Überblick: der rote Faden von Akt 1','ueberblick');
  {
    const da=(raum,id)=>arr(obj(R[raum]).orte).some(o=>obj(o).id===id);
    const fehlt=[['foyer','tsch_anfang'],['markt','stand'],['foyer','buerotuer'],['buero','schublade'],['buero','papierkorb'],['arbeitszimmer','tsch'],['arbeitszimmer','notenpult'],['buero','spieluhr']].filter(([r,i])=>!da(r,i));
    if(fehlt.length)warn('Überblick veraltet: es fehlen '+fehlt.map(x=>x.join('.')).join(', '));
    const pult=obj(arr(obj(R.arbeitszimmer).orte).find(o=>obj(o).id==='notenpult')),loes=text(obj(pult.raetsel).benennen)?melName(pult.raetsel.benennen):'?';
    const code=obj(obj(arr(obj(R.buero).orte).find(o=>obj(o).id==='schublade')).raetsel).ans;
    const L=[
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
    L.forEach(([a,b],i)=>P([{b:(i+1)+'. '+a},b],0));
    NOTE(['Dieser Überblick ist von Hand zusammengefasst; maßgeblich sind die Abschnitte darunter, die aus den Daten entstehen.']);
  }

  /* ================= Lesehilfe ================= */
  H(2,'So liest man das Drehbuch','lesehilfe');
  for(const t of[
    [{b:'Kennung:'},' Jede gesprochene Zeile hat eine feste Kennung aus Raum, Ort und Nummer, zum Beispiel ',{code:'BUE-kalender-01'},'. Wer eine Zeile ändern lassen will, nennt die Kennung.'],
    [{b:'Gespräche'},' stehen als Baum: Unter einem Abschnitt stehen die Zeilen der Figur, darunter die Antworten, die das Kind wählen kann („Das Kind: …“), und darunter, wie es weitergeht. Steht ein Abschnitt schon an anderer Stelle, heißt es „weiter bei …“.'],
    [{b:'Bedingungen'},' stehen kursiv („Geht erst, wenn …“, „Nur zu sehen, solange …“). Ein Pfeil (→) nennt, was danach gilt: was ins Notizbuch kommt, welcher Gegenstand in die Tasche kommt, welches Merkzeichen gesetzt wird.'],
    [{b:'Pips Hilfe:'},' Tippt das Kind auf Pip, hilft er beim ersten offenen Ort des Raums (Zusammensetzen geht vor) in bis zu drei Stufen, erst vage, dann deutlicher. Die nächste Stufe gibt es erst, wenn das Kind inzwischen etwas Neues getan hat; sonst kommt ein Satz aus „Pip wartet“. Selten führt Pip kurz in die Irre und gesteht es beim nächsten Mal.'],
    [{b:'Erinnerung:'},' Manche Orte erinnern ans Notizbuch, solange das passende Rätsel noch offen ist (die ersten drei Male immer, danach manchmal).'],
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
    H(3,raumTitel(rid),'raum-'+rid);
    bild(r.bild,'Bild: '+raumTitel(rid));
    const info=[r.fertig===true?'freigegeben':'Entwurf'];
    if(r.snow)info.push('mit Schneefall');
    const st=Object.entries(obj(KARTE.raumStation)).filter(([raum])=>raum===rid).map(([,s])=>obj(obj(KARTE.stationen)[s]).name).filter(text);
    if(st.length)info.push('auf der Karte: '+st[0]);
    if(typeof r.massstab==='number')info.push('Randnotiz: Figurengröße in diesem Bild Faktor '+String(r.massstab).replace('.',','));
    NOTE([cap1(info.join(' · '))]);
    arr(r.eintritt).forEach((e,i)=>{
      leseBed(e,{raum:rid,ort:obj(e).ort});pruefeFelder(e,['wenn','nicht','ort'],rp+'.eintritt['+i+']');
      const s=wennSatz('solange',e);
      P([{b:'Beim Betreten: '},(s?cap1(s.slice(0,-1))+', ':'')+'beginnt sofort ',ortLink(rid,obj(e).ort),' (ohne Antippen, auch nach dem Neuladen).'])});
    arr(r.orte).forEach((o,oi)=>ort(rid,o,rp+'.orte['+oi+']',pre));
    if(Array.isArray(LEER[rid])&&LEER[rid].length){
      H(4,'Klick ins Leere in diesem Raum','leer-'+rid);
      NOTE(['Tippt das Kind auf eine Stelle ohne Ort, kommt eine dieser Antworten oder eine allgemeine (siehe „Überall gleich“), nie zweimal dieselbe hintereinander. Pip spricht erst, wenn er dabei ist.']);
      LEER[rid].forEach((g,i)=>sageAlle('LEER-'+pre,g,'LEER.'+rid+'['+i+']',0))}
  }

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
    if(Array.isArray(o.flaeche))lage.push('Randnotiz: große Tippfläche aus '+zahlWort(o.flaeche.length)+(o.flaeche.length>1?' Rechtecken':'em Rechteck'));
    NOTE([cap1(lage.join(' · '))+(lage.length?' · ':'')+'Kennung ',{code:rid+'.'+id}]);
    if(einfach(o.zeige)){leseBed(o.zeige,{raum:rid,ort:id});COND([cap1(wennSatz('nur zu sehen, solange',o.zeige)||'Immer zu sehen.')])}
    if(einfach(o.leitet)){
      const l=o.leitet;leseBed(l,{raum:rid,ort:id});pruefeFelder(l,['wenn','nicht','ort','knoten'],op+'.leitet');
      COND([cap1((wennSatz('solange',l)||'immer').replace(/\.$/,''))+': Wer hier tippt, kommt ins Gespräch mit ',ortLink(rid,l.ort),', Abschnitt „'+knName(rid,l.ort,l.knoten)+'“ (das geht vor der Sperre).'])}
    if(arr(o.braucht).length||o.mit){
      leseBed(o,{raum:rid,ort:id});
      const k=klauseln({braucht:o.braucht});
      COND(['Geht erst, '+[k.length?'wenn '+und(k):'',o.mit?'wenn das Kind „'+itemName(o.mit)+'“ aus der Tasche benutzt (erst den Gegenstand in der Leiste antippen, dann hier)':''].filter(Boolean).join(' und ')+'. Vorher:'],0);
      if(istZeile(o.sperrgrund))sage(zp,o.sperrgrund,op+'.sperrgrund',1,'gesperrt');
      else NOTE(['Ohne eigenen Satz; Pip sagt dann „Das geht noch nicht.“'],1)}
    else if(istZeile(o.sperrgrund))sage(zp,o.sperrgrund,op+'.sperrgrund',0,'gesperrt');
    switch(o.art){
     case 'ansehen':case 'figur':reaktionen(rid,o,op,zp);break;
     case 'gegenstand':gegenstandOrt(rid,o,op,zp);break;
     case 'hoeren':hoeren(rid,o,op,zp);break;
     case 'gespraech':gespraech(rid,o,op,zp);break;
     case 'raetsel':raetsel(rid,o,op,zp);break;
     case 'versteck':versteck(rid,o,op,zp);break;
     case 'ausgang':ausgang(rid,o,op);break}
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
  function reaktionen(rid,o,op,zp){
    const RE=arr(o.reaktionen);
    if(!RE.length&&!arr(o.lines).length&&!arr(o.sonst).length)NOTE(['Ohne eigene Sätze.'],0);
    if(arr(o.lines).length){P([{b:'Beim Antippen:'}],0);sageAlle(zp,o.lines,op+'.lines',1)}
    RE.forEach((x,i)=>{
      const p=op+'.reaktionen['+i+']';
      if(Array.isArray(x)){P([{b:'Reihum, '+(i+1)+'. Mal:'}],0);sageAlle(zp,x,p,1);return}
      if(!einfach(x)){unbekannt(p,'Reaktion ist kein Objekt',x);return}
      pruefeFelder(x,['id','lines','wissen','verweis','wenn','nicht','immer','spielt'],p);
      leseBed(x,{raum:rid,ort:o.id});
      const b=wennSatz('wenn',x);
      P([{b:x.immer?'Bei jedem Antippen':(i===0?'Beim ersten Antippen':'Beim nächsten Antippen')},(b?', '+b.slice(0,-1):'')+':'],0);
      sageAlle(zp,x.lines,p+'.lines',1);
      if(text(x.spielt))WIRK(['Tschaikowski spielt dazu „'+melName(x.spielt)+'“ auf dem Klavier.'],1);
      if(text(x.wissen)){merke(GESETZT,'gelernt:'+x.wissen,{raum:rid,ort:o.id});WIRK(['Notizbuch: „'+wName(x.wissen)+'“ wird eingetragen (',{a:'#nb-'+x.wissen,text:wArt(x.wissen)},').'],1)}
      if(Array.isArray(x.verweis)){P(['Tippt das Kind später wieder hierher, solange das passende Rätsel noch offen ist (die ersten drei Male immer, danach manchmal), statt der Zeilen oben:'],1,'note');sageAlle(zp,x.verweis,p+'.verweis',2,'Erinnerung')}});
    if(Array.isArray(o.sonst)&&o.sonst.length){P([{b:'Danach'},' bei jedem weiteren Antippen eine dieser Antworten (nie zweimal dieselbe hintereinander):'],0);o.sonst.forEach((g,i)=>sageAlle(zp,g,op+'.sonst['+i+']',1))}}
  function gegenstandOrt(rid,o,op,zp){
    P([{b:'Beim Fund'},' (nur einmal; danach ist hier nichts mehr):'],0);
    sageAlle(zp,o.lines,op+'.lines',1);
    arr(o.nachFund).forEach((e,i)=>{const p=op+'.nachFund['+i+']';pruefeFelder(e,['hat','lines'],p);
      P(['Hat das Kind beim Fund schon '+und(arr(obj(e).hat).map(g=>'„'+itemName(g)+'“'))+' in der Tasche, kommt dazu:'],1,'cond');sageAlle(zp,obj(e).lines,p+'.lines',2)})}
  function hoeren(rid,o,op,zp){
    const m=obj(obj(KAT.melodien)[o.melodie]),f=text(o.fassung)?o.fassung:'orchester';
    if(!text(o.melodie)||!eigen(KAT.melodien,o.melodie))warn('Hören-Ort ohne Melodie im Katalog: '+op);
    P([{b:'Es erklingt '},'„'+melName(o.melodie)+'“ ('+(FASSUNG[f]||f)+(text(obj(m.klang)[f])?', Datei '+path.basename(m.klang[f]):'')+'). Das Kind kann so oft hören, wie es will.'],0);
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
  function ausgang(rid,o,op){
    if(o.ziel==='karte')P([{b:'Öffnet die Stadtkarte'},' (alle Stationen; ein Tipp auf eine Station fährt dorthin). Der Stadtplan in der Leiste tut hier dasselbe.'],0);
    else if(Array.isArray(o.ziel))P([{b:'Führt nach '},{a:'#raum-'+o.ziel[0],text:raumTitel(o.ziel[0])},'.'],0);
    else unbekannt(op+'.ziel','Unbekanntes Ziel',o.ziel)}
  function raetsel(rid,o,op,zp){
    const q=obj(o.raetsel),p=op+'.raetsel';
    pruefeFelder(q,['why','intro','code','ans','choice','a','hear','clip','order','pairs','game','passt','optionen','benennen','nachhoeren','wissen','summen','vorspielen','frage','nochmal','spaeter','vergleich','falsch'],p);
    if(istZeile(q.intro)){P([{b:'Einleitung:'}],0);sage(zp,q.intro,p+'.intro',1)}
    if(text(q.benennen)){benennen(rid,o,q,op,zp);return}
    if(text(q.code)){P([{b:'Zahlenschloss: '},'„'+q.code+'“ Lösung: ',{b:String(q.ans)},'.'],0);FRAGEN.push(q.code)}
    else if(text(q.choice)||text(q.hear)){P([{b:'Frage: '},'„'+(q.choice||q.hear)+'“ Richtig: ',{b:roh(q.a)},'.'],0);FRAGEN.push(q.choice||q.hear)}
    else if(q.order||q.pairs||q.game||q.passt){P([{b:'Rätsel (Rohdaten): '},roh(q).slice(0,300)],0);for(const k of['order','pairs'])if(text(q[k]))FRAGEN.push(q[k])}
    else unbekannt(p,'Unbekannte Rätselart',q);
    if(istZeile(q.why)){P(['Bei einer falschen Antwort:'],0);sage(zp,q.why,p+'.why',1,'falsch')}
    if(arr(o.nach).length){P([{b:'Gelöst:'}],0);sageAlle(zp,o.nach,op+'.nach',1)}}
  function benennen(rid,o,q,op,zp){
    const p=op+'.raetsel',m=obj(obj(KAT.melodien)[q.benennen]),kl=obj(m.klang);
    P([{b:'Das Stück benennen'},' (gesucht ist „'+melName(q.benennen)+'“). Ablauf am Pult:'],0);
    P(['Schritt 1: Summen'+(text(kl.summen)?' (gesummte Fassung, '+path.basename(kl.summen)+')':'')+':'],1);sageAlle(zp,q.summen,p+'.summen',2);
    P(['Schritt 2: Vorspielen'+(text(kl.klavier)?' (Klavierfassung, '+path.basename(kl.klavier)+')':'')+':'],1);sageAlle(zp,q.vorspielen,p+'.vorspielen',2);
    P(['Schritt 3: Frage'],1);sageAlle(zp,q.frage,p+'.frage',2);
    P(['Zur Wahl stehen jeder Melodienname, den das Kind schon kennt (von den Hören-Orten), dazu „'+obj(q.nochmal).text+'“ und „'+obj(q.spaeter).text+'“'+(q.nachhoeren===true?'; vorspielen lassen geht jederzeit wieder':'')+'.'],1,'note');
    add({t:'antwort',text:melName(q.benennen),d:1,bed:'richtig'});
    sageAlle(zp,o.nach,op+'.nach',2,'richtig');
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
    if(o.gefuehrt===true)NOTE(['Geführte Szene: kein „Gespräch beenden“, jede Antwort führt weiter, bis die Szene endet. Wer neu lädt oder zurückgeht, beginnt sie beim nächsten Betreten neu (nach dem Stadtplan bei „'+knName(rid,o.id,'stolpern')+'“).'],0);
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
      pruefeFelder(n,['lines','optionen','wissen','verweis','leuchtet'],np);
      add({t:'kn',text:knName(rid,o.id,kid),id:anker,d,code:kid});
      sageAlle(zp,n.lines,np+'.lines',d+1);
      if(text(n.wissen)){merke(GESETZT,'gelernt:'+n.wissen,{raum:rid,ort:o.id});WIRK(['Notizbuch: „'+wName(n.wissen)+'“ wird eingetragen ('+wArt(n.wissen)+').'],d+1)}
      if(Array.isArray(n.verweis)){P(['Kommt das Kind später wieder in diesen Abschnitt, statt der Zeilen oben:'],d+1,'note');sageAlle(zp,n.verweis,np+'.verweis',d+2,'Wiederholung')}
      if(arr(n.leuchtet).length)WIRK(['Danach leuchtet einmal der Knopf auf: '+arr(n.leuchtet).map(x=>({pip:'Pip',notizbuch:'Notizbuch',karte:'Stadtplan'}[x]||x)).join(', ')+'.'],d+1);
      arr(n.optionen).forEach((a,i)=>{
        const ap=np+'.optionen['+i+']';pruefeFelder(a,['text','weiter','ende','braucht','nicht','setzt','gibt'],ap);
        leseBed({wenn:a.braucht,nicht:a.nicht},{raum:rid,ort:o.id});
        const b=wennSatz('nur, wenn',{braucht:a.braucht,nicht:a.nicht});
        add({t:'antwort',text:text(obj(a).text)?a.text:'–',d:d+1,bed:b});
        const w=[];
        for(const f of arr(a.setzt)){merke(GESETZT,f,{raum:rid,ort:o.id});w.push(flagge(f).was)}
        if(text(a.gibt))w.push('Das Kind bekommt „'+itemName(a.gibt)+'“.');
        if(w.length)WIRK([w.join(' ')],d+2);
        if(a.ende||!a.weiter)P(['→ Ende des Gesprächs'],d+2,'ziel');
        else zeigeKnoten(a.weiter,d+2)})};
    const starts=arr(o.start).filter(s=>text(obj(s).knoten)),ohneBed=s=>!arr(s.wenn).length&&!arr(s.nicht).length;
    for(const s of[...starts.filter(ohneBed),...starts.filter(s=>!ohneBed(s))])if(!gesehen.has(s.knoten))zeigeKnoten(s.knoten,0);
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
  H(2,'Blätter zusammensetzen','kombi');
  K.forEach((k,i)=>{
    const p='KOMBI['+i+']',zp='KOMBI-'+(text(obj(k).id)?k.id:pad(i+1));
    pruefeFelder(k,['id','a','b','ergibt','flagge','melodie','lines','stuecke','hinweise','ohneAufwand'],p);
    if(Array.isArray(k.stuecke)){
      H(3,blattName(text(k.id)?k.id:'?')+' aus '+zahlWort(k.stuecke.length)+' Stücken','kombi-'+(text(k.id)?k.id:i));
      P(['Tippt das Kind nacheinander zwei Stücke in der Tasche an, öffnet sich das Zusammensetzen: Die Stücke liegen gemischt da, manche auf dem Kopf. Das Kind schiebt sie in die richtige Reihenfolge und dreht sie richtig herum. Fehlt noch ein Stück, sagt das Spiel es.']);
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

  /* ================= Überall gleich ================= */
  H(2,'Überall gleich','ueberall');
  H(3,'Klick ins Leere, in jedem Raum','leer-allgemein');
  NOTE(['Diese Antworten kommen in jedem Raum dazu (Pip erst, wenn er dabei ist).']);
  arr(LEER.allgemein).forEach((g,i)=>sageAlle('LEER-ALL',g,'LEER.allgemein['+i+']',0));
  for(const k of Object.keys(LEER))if(k!=='allgemein'&&!eigen(R,k))unbekannt('LEER.'+k,'Leerklick-Vorrat für einen unbekannten Raum',LEER[k]);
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
  pruefeFelder(KAT,['melodien','instrumente','wissen','fragen'],'KATALOG');
  const woWort=w=>w.raum?ortLink(w.raum,w.ort):w.kombi!==undefined?{a:'#kombi',text:'Zusammensetzen'}:w.gegenstand?{a:'#geg-'+w.gegenstand,text:itemName(w.gegenstand)}:w.frage!==undefined?{a:'#nb-fragen',text:'Notizbuch, offene Frage'}:'–';
  const zelle=l=>{const u=[];for(const x of l)if(!u.some(y=>JSON.stringify(y)===JSON.stringify(x)))u.push(x);return u.length?u.flatMap((x,i)=>i?['; ',x]:[x]):['–']};
  H(3,'Gelernt','nb-gelernt');
  add({t:'table',head:['Eintrag','Art','Text im Notizbuch','Wo das Kind es erfährt'],rows:Object.entries(obj(KAT.wissen)).map(([id,w])=>{pruefeFelder(w,['text','zusatz','tipp'],'KATALOG.wissen.'+id);
    return[[{anker:'nb-'+id},{b:wName(id)}],[wArt(id)],[text(obj(w).text)?w.text:'–'],zelle(arr(GESETZT.get('gelernt:'+id)).map(woWort))]})});
  H(3,'Melodien','nb-melodien');
  NOTE(['Töne in deutscher Schreibweise mit Oktave (′ eingestrichen, ″ zweigestrichen) und Notenwert; dahinter die Schreibweise der Daten.']);
  const ton=t=>{const m=/^([a-g])([#b]?)(\d)$/.exec(String(t));if(!m)return String(t);
    let n=m[1]==='b'&&!m[2]?'h':m[1];if(m[2]==='#')n=m[1]+'is';if(m[2]==='b')n=m[1]==='b'?'b':(m[1]==='e'||m[1]==='a'?m[1]+'s':m[1]+'es');
    const o=+m[3];return n+(o===4?'′':o===5?'″':o===6?'‴':o===3?'':'('+o+')')};
  for(const[id,m]of Object.entries(obj(KAT.melodien))){
    pruefeFelder(m,['name','fundort','ausschnitt','summen','klang','takt','noten','aehnlich'],'KATALOG.melodien.'+id);
    H(4,text(m.name)?m.name:id,'nb-mel-'+id);
    P(['Im Notizbuch zuerst als „Eine Melodie '+(text(m.fundort)?m.fundort:'unterwegs')+'“, mit Namen erst, wenn das Kind ihn erfahren hat. Takt '+(text(m.takt)?m.takt:'unbekannt')+'.'],0);
    P([{b:'Noten: '},arr(m.noten).map(n=>ton(arr(n)[0])+' ('+(DAUER[arr(n)[1]]||arr(n)[1]+' Achtel')+')').join(' · ')+'  ',{code:arr(m.noten).map(n=>arr(n).join(':')).join(' ')}],0);
    const kl=obj(m.klang);if(Object.keys(kl).length)P([{b:'Klänge: '},Object.entries(kl).map(([f,d])=>(FASSUNG[f]||f)+' ('+path.basename(String(d))+')').join(', ')],0,'note');
    P(['Zu hören: ',...zelle(arr(GESETZT.get('gehoert:'+id)).map(woWort)),'. Den Namen erfährt das Kind: ',...zelle(arr(GESETZT.get('kennt:'+id)).map(woWort)),'.'],0);
    if(arr(m.aehnlich).length)P(['Ähnlich klingt: '+arr(m.aehnlich).map(melName).join(', ')+'.'],0,'note')}
  H(3,'Instrumente','nb-instrumente');
  add({t:'table',head:['Instrument','Familie','Text im Notizbuch','Wo'],rows:Object.entries(obj(KAT.instrumente)).map(([id,x])=>{pruefeFelder(x,['name','familie','bild','klang','text'],'KATALOG.instrumente.'+id);
    return[[{b:instrName(id)}],[text(x.familie)?x.familie:'–'],[text(x.text)?x.text:'–'],zelle(arr(GESETZT.get('instrument:'+id)).map(woWort))]})});
  H(3,'Offene Fragen','nb-fragen');
  add({t:'table',head:['Frage','Steht im Notizbuch'],rows:arr(KAT.fragen).map((f,i)=>{pruefeFelder(f,['id','text','wenn','nicht'],'KATALOG.fragen['+i+']');leseBed(f,{frage:obj(f).id||i});
    return[[text(obj(f).text)?f.text:'–'],[cap1((wennSatz('wenn',f)||'immer').replace(/\.$/,''))]]})});

  /* ================= Gegenstände ================= */
  H(2,'Gegenstände in der Tasche','gegenstaende');
  NOTE(['Tippt das Kind einen Gegenstand in der Leiste an und schaut ihn groß an, kommen diese Sätze. Stücke und Blätter zeigen dazu ihre Noten.']);
  const woher=id=>{const l=[];for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte)){if(obj(o).gibt===id)l.push(ortLink(rid,o.id));for(const n of Object.values(obj(obj(o).knoten)))for(const a of arr(obj(n).optionen))if(obj(a).gibt===id)l.push(ortLink(rid,o.id))}
    for(const k of K)if(obj(k).ergibt===id)l.push({a:'#kombi',text:'Zusammensetzen'});return l};
  const gebraucht=id=>{const l=[];for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte))if(obj(o).mit===id)l.push(ortLink(rid,o.id));
    for(const k of K)if(arr(obj(k).stuecke).some(s=>obj(s).gegenstand===id)||k.a===id||k.b===id)l.push({a:'#kombi',text:'Zusammensetzen'});
    for(const k of K)if(obj(k).ergibt===id&&text(k.melodie))for(const[rid,r]of Object.entries(R))for(const o of arr(obj(r).orte))if(obj(obj(o).raetsel).benennen===k.melodie)l.push(ortLink(rid,o.id));
    return l};
  for(const[id,g]of Object.entries(G)){
    pruefeFelder(g,['name','e','ansehen','summen'],'GEGENSTAENDE.'+id);
    H(3,(text(g.e)?g.e+' ':'')+itemName(id),'geg-'+id);
    P(['Woher: ',...zelle(woher(id)),'. Gebraucht für: ',...zelle(gebraucht(id)),'.'],0);
    if(Array.isArray(g.ansehen)){P([{b:'Groß ansehen:'}],0);sageAlle('GEG-'+id,g.ansehen,'GEGENSTAENDE.'+id+'.ansehen',1)}
    let ansicht=null;
    if(WELT&&typeof WELT.gegenstand==='function')try{ansicht=WELT.gegenstand({flaggen:{},tasche:[],erledigt:{}},G,K,KAT,id)}catch(e){warn('Ansicht des Gegenstands „'+id+'“ nicht berechenbar: '+e.message)}
    const nb=ansicht&&einfach(ansicht.noten)?ansicht.noten:null;
    if(nb){const t=arr(nb.takte),mk=[nb.schluessel?'Notenschlüssel':'',nb.taktangabe?'Taktangabe '+nb.takt:'',nb.schluss?'Schlussstrich':''].filter(Boolean),
      riss=[obj(nb.riss).links?'links':'',obj(nb.riss).rechts?'rechts':''].filter(Boolean);
      P([{b:'Noten: '},'Takt '+(t[0]===t[1]?t[0]:t[0]+' bis '+t[1])+': '+arr(nb.noten).map(n=>ton(arr(n)[0])).join(' · ')+(mk.length?'; mit '+und(mk):'')+(riss.length?'; Risskante '+und(riss):'')+'.'],1,'note')}
    else NOTE([id==='karte'?'Kein Ansehen: Draußen öffnet ein Tipp die Stadtkarte, drinnen kommt ein Satz (siehe „Stadtplan drinnen“).':'Kein Ansehen.'],0);
    if(einfach(g.summen)){leseBed(g.summen,{gegenstand:id});NOTE(['Knopf „Summen“ beim Ansehen, '+(wennSatz('sobald',g.summen)||'immer.')],0)}}

  /* ================= Karte ================= */
  H(2,'Stadtkarte','karte');
  bild('img/karte.jpg','Die Stadtkarte');
  pruefeFelder(KARTE,['stationen','wege','raumStation'],'KARTE');
  P(['Alle Stationen sind von Anfang an da. Draußen öffnet ein Ausgang zur Stadt (oder der Stadtplan in der Leiste) die Karte; ein Tipp auf eine Station fährt dorthin.']);
  add({t:'table',head:['Station','Man kommt an','Wege nach'],rows:Object.entries(obj(KARTE.stationen)).map(([id,s])=>{pruefeFelder(s,['name','x','y','einstieg'],'KARTE.stationen.'+id);
    const w=arr(KARTE.wege).filter(x=>arr(x)[0]===id||arr(x)[1]===id).map(x=>obj(obj(KARTE.stationen)[x[0]===id?x[1]:x[0]]).name).filter(text);
    return[[{b:text(s.name)?s.name:id}],[arr(s.einstieg)[0]?{a:'#raum-'+s.einstieg[0],text:raumTitel(s.einstieg[0])}:'–'],[w.length?w.join(', '):'–']]})});

  /* ================= Merkzeichen ================= */
  H(2,'Merkzeichen','merkzeichen');
  P(['Merkzeichen sind kleine Vermerke im Spielstand, an denen das Spiel erkennt, was das Kind schon getan oder erfahren hat. In den Abschnitten oben stehen sie in Worten („erst wenn …“). Hier stehen ihre technischen Namen.']);
  const alle=[...new Set([...GESETZT.keys(),...GELESEN.keys()])].sort((a,b)=>(a.includes(':')-b.includes(':'))||a.localeCompare(b));
  add({t:'table',head:['Merkzeichen','Bedeutung','Gesetzt bei','Abgefragt bei'],rows:alle.map(f=>[[{code:f}],[flagge(f).was],zelle(arr(GESETZT.get(f)).map(woWort)),zelle(arr(GELESEN.get(f)).map(woWort))])});
  const nieGesetzt=alle.filter(f=>GELESEN.has(f)&&!GESETZT.has(f));
  if(nieGesetzt.length){NOTE(['Abgefragt, aber nirgends gesetzt: '+nieGesetzt.join(', ')+'.']);warn('Merkzeichen abgefragt, aber nirgends gesetzt: '+nieGesetzt.join(', '))}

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
      off.push(...WARTE,...DRINNEN);for(const g of Object.values(G))off.push(...arr(obj(g).ansehen));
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
  const mitAufnahme=z=>!!quelle&&fs.existsSync(path.join(quelle,'audio','vo',hash(z)+'.mp3'));
  const zahlen={raeume:Object.keys(R).length,orte:orte.length,gespraeche:gesp.length,knoten:gesp.reduce((s,o)=>s+Object.keys(obj(o.knoten)).length,0),
    antworten:gesp.reduce((s,o)=>s+Object.values(obj(o.knoten)).reduce((t,n)=>t+arr(obj(n).optionen).length,0),0),
    stellenDaten:SCAN.length,stellenDrehbuch:SCAN.filter(s=>ABGEDECKT.has(s.pfad)).length,ohneBeschreibung:fehlend.length,zeilenDrehbuch:ZEILEN.length,
    verschieden:new Set(SCAN.map(s=>s.raw)).size,vertont:ZEILEN.filter(z=>mitAufnahme(z.tx)).length,gegenprobe,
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
    if(n.t==='z'&&mitAufnahme(n.tx))n.tag=(n.tag?n.tag+', ':'')+'Aufnahme'}

  const stand=text(opt.stand)?opt.stand:'unbekannt';
  return{md:md(DOC,stand,WARN),html:html(DOC,stand,WARN),bilder:BILDER,warnungen:WARN,zahlen,unbeschrieben:{zeilen:fehlend,felder:UNB},zeilen:ZEILEN}}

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
     case 'pre':return '<pre class="e"'+dStil(n.d)+'>'+esc(n.text)+'</pre>';
     case 'table':return '<div class="tw"><table><thead><tr>'+n.head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+arr(n.rows).map(r=>'<tr>'+r.map(c=>'<td>'+hInl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
     case 'stand':return '<p class="stand">Stand der Daten: '+esc(stand)+'</p>';
     case 'warnliste':return '<ul class="warn">'+WARN.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>';
     case 'unb-start':return '<div class="unb">';
     case 'unb-ende':return '</div>';
     default:return ''}}).join('\n');
  return '<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Drehbuch: Das Nussknacker-Abenteuer, Akt 1</title>\n<style>'+CSS+'</style></head>\n<body>\n<header class="bar"><b>Drehbuch Akt 1</b><span class="achtung">Achtung, verrät alle Lösungen.</span><input id="suche" type="search" placeholder="Suchen (Text oder Kennung) …" aria-label="Im Drehbuch suchen"><span id="info" aria-live="polite"></span></header>\n<div class="seite"><nav class="toc" aria-label="Inhalt">'+tocH+'</nav>\n<main>\n<details class="mobil"><summary>Inhalt</summary>'+tocH+'</details>\n'+body+'\n</main></div>\n<script>'+JS+'</script>\n</body></html>\n'}
const CSS=`
:root{color-scheme:light dark;--bg:#fbfaf7;--fg:#222;--mut:#5f5f5f;--lin:#e2ddd2;--acc:#2f5597;--kart:#fff;--mark:#fff1a8;--wirk:#f1efe8;--warn:#9b1c1c;--E:#55595e;--T:#1f3b7a;--P:#7a4e22;--B:#2e6b31;--D:#a14b00;--K:#7b3fa0}
@media (prefers-color-scheme:dark){:root{--bg:#15171b;--fg:#e8e6e1;--mut:#a7adb4;--lin:#30343b;--acc:#9ab7ff;--kart:#1c1f24;--mark:#5c4f00;--wirk:#23272e;--warn:#ff8a80;--E:#b8bdc2;--T:#9ab7ff;--P:#e0a96d;--B:#86d18b;--D:#ffad5c;--K:#cfa5f5}}
*{box-sizing:border-box}html{scroll-padding-top:4rem}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
a{color:var(--acc)}
header.bar{position:sticky;top:0;z-index:5;background:var(--kart);border-bottom:1px solid var(--lin);padding:.45rem 1rem;display:flex;gap:.4rem .8rem;align-items:center;flex-wrap:wrap}
.achtung{color:var(--warn);font-weight:700}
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
.treffer{background:var(--mark)!important}.aktiv{outline:2px solid var(--acc)}
@media (max-width:900px){header.bar{flex-wrap:nowrap;padding:.35rem .6rem}header.bar .achtung{display:none}header.bar b{font-size:.9rem;white-space:nowrap}#suche{min-width:0}nav.toc{display:none}details.mobil{display:block}main{padding:.8rem}.z .k{flex-basis:100%}.z .sp{flex-basis:auto}.e{margin-left:calc(var(--d,0)*.6rem)}}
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
function vorschau(quellDatei,ziel){
  const v=[['sips',['-s','format','jpeg','-s','formatOptions','70','--resampleWidth','480',quellDatei,'--out',ziel]],
    ['magick',[quellDatei,'-resize','480x','-strip','-quality','70',ziel]],['convert',[quellDatei,'-resize','480x','-strip','-quality','70',ziel]]];
  for(const[c,a]of v){const r=cp.spawnSync(c,a,{stdio:'ignore'});if(r.status===0&&fs.existsSync(ziel))return true}
  return false}
function argument(name){const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:null}

if(require.main===module){
  const quelle=path.resolve(argument('--quelle')||path.join(__dirname,'..'));
  const ziel=path.resolve(argument('--ziel')||path.join(quelle,'docs'));
  const stand=argument('--stand')||gitStand(quelle);
  let e;
  try{e=erzeuge({quelle,stand})}catch(err){console.error('Drehbuch: Fehler beim Erzeugen: '+(err&&err.stack||err));process.exit(2)}
  const dMd=path.join(ziel,'drehbuch.md'),dHtml=path.join(ziel,'drehbuch.html'),dBild=path.join(ziel,'drehbuch-bilder');
  if(process.argv.includes('--pruefen')){
    const fehler=[];
    for(const[d,s]of[[dMd,e.md],[dHtml,e.html]])if(!fs.existsSync(d)||ohneStand(fs.readFileSync(d,'utf8'))!==ohneStand(s))fehler.push(path.relative(quelle,d));
    for(const b of e.bilder)if(!fs.existsSync(path.join(dBild,b.ziel)))fehler.push(path.relative(quelle,path.join(dBild,b.ziel)));
    if(fehler.length){console.log('Drehbuch veraltet: '+fehler.join(', ')+'. Neu erzeugen mit: node tools/drehbuch.js');process.exit(1)}
    console.log('Drehbuch ist aktuell ('+e.zahlen.stellenDaten+' Zeilen).');process.exit(0)}
  fs.mkdirSync(dBild,{recursive:true});
  for(const b of e.bilder){const z=path.join(dBild,b.ziel),q=path.join(quelle,b.quelle);
    if(!fs.existsSync(q)){e.warnungen.push('Bild fehlt: '+b.quelle);continue}
    if(fs.existsSync(z)&&fs.statSync(z).mtimeMs>=fs.statSync(q).mtimeMs)continue;
    if(!vorschau(q,z))e.warnungen.push('Vorschaubild nicht erzeugt (sips, magick und convert fehlen?): '+b.quelle)}
  fs.writeFileSync(dMd,e.md);fs.writeFileSync(dHtml,e.html);
  const z=e.zahlen;
  console.log('Drehbuch geschrieben: '+path.relative(process.cwd(),dMd)+', '+path.relative(process.cwd(),dHtml)+', '+e.bilder.length+' Bilder. Zeilen: '+z.stellenDaten+' in den Daten, '+(z.stellenDrehbuch-z.ohneBeschreibung)+' beschrieben, '+z.ohneBeschreibung+' noch nicht beschrieben.');
  for(const w of e.warnungen)console.warn('Warnung: '+w)}
module.exports={erzeuge,ohneStand,gitStand,mdEsc,esc};
