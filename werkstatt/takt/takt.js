"use strict";
/* Notenspiel, Werkstattseite: Menü, Einstellungen zum Ausprobieren und Ergebnisse. Das Spiel selbst (Uhr, Töne, Zeichnen, Runde, Eingaben)
   steckt im Kern ansicht/notenspiel/kern.js, die reinen Rechenfunktionen in ansicht/notenspiel/rein.js; das Spiel im Spiel benutzt dieselben beiden Dateien.
   Alle Zeiten der Noten sind Spielzeit in Sekunden (siehe rein.js). Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement. */
(function(){
const{STUECKE,TEMPI,TEMPO_FOLGE,INSTRUMENTE,STUFEN,KURBEL_STUFEN,KURBEL_RICHTUNG,FASSUNGEN,ergebnisSatz,herausforderung,bestAktualisieren,bestKey,hatTonhoehen,naechsteStufe,stufeFrage,melodisch,PIP_LAUF,BEGLEIT_FOLGE,BEGLEIT_NAME,BEGLEITUNG,begleitungsStufe,KLICK_VARIANTEN,KLICK_FOLGE,klickVariante,klickForm,abstandWert,metronomAn,METRONOM_NAME,ZAEHLEN_NAME,katalogZaehlen,zaehlSatz,kreisRadiusA,KREIS_RAND}=Takt;
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
const OHNE=/[?&]ohne=1/.test(location.search);   // ?ohne=1: ohne Kennenlernen und Einstimmen (für die Tests des Spiels der Runde)
const PARAM=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams()}})();
/* Kurbeln im Takt (Drehorgel): die Voreinstellungen sind die Wünsche des Auftraggebers (Reihenfolge oben, links, unten, rechts; die Musik folgt dem Kurbeln) */
const kurbelVor={art:'folgt',richtung:'gegen',anordnung:'ecken',hilfe:'punkt',leiern:.5,toleranz:.25,trepak:'halb',melodie:'marsch'};
const einst={begleitung:'leise',uebung:!OHNE,schwer:1,stufe:PARAM.get('spielart')==='selbst'?'selbst':'mitspielen',tempo:'schnecke',instrument:INSTRUMENTE[PARAM.get('instrument')]?PARAM.get('instrument'):'floete',stueck:STUECKE[PARAM.get('stueck')]&&!STUECKE[PARAM.get('stueck')].kurbel?PARAM.get('stueck'):'marsch-klavier',fassung:['profi','einfach'].includes(PARAM.get('fassung'))?PARAM.get('fassung'):null,   // null: einfach
  balken:true,platz:(()=>{const v=parseFloat(PARAM.get('platz'));return Number.isFinite(v)?Math.min(2,Math.max(.8,Math.round(v*100)/100)):null})(),zaehlen:PARAM.get('zaehlen')==='1'?true:PARAM.get('zaehlen')==='0'?false:undefined,metronom:PARAM.get('metronom')==='1',abstand:abstandWert(PARAM.get('abstand')),klickklang:klickVariante(PARAM.get('klang')),halten:false,mitzaehlen:true,kurbelAn:PARAM.get('kurbel')!=='0',kurbel:Object.assign({},kurbelVor)};
const imKurbeln=()=>einst.instrument==='drehorgel'&&einst.kurbelAn;
let kern=null;

function menueAn(an){$('menue').hidden=!an;$('ergebnis').hidden=true}
function einstellungen(){
  const v=id=>Number($(id).value);
  return{fenster:v('e-fenster'),schwelle:v('e-schwelle'),schritt:v('e-schritt'),takte:v('e-takte')}}
function versatzAnzeigen(){const a=$('e-versatz');if(a)a.textContent=kern.versatzText()}
/* Die Fassungen eines Stücks stehen im Katalog (seit K43: noten = einfach, profi.noten = Profi, takte, tonart). Rückgabe {einfach,profi (oder null)} oder null; kreuze: nur Kreuze, Be-Tonarten bleiben bei 0 (die Vorzeichen stehen dann an den Noten) */
function fassungenVon(st){
  const m=KATALOG.melodien[st.katalog];if(!m)return null;
  return{einfach:Takt.katalogFassung(m,'einfach'),profi:Takt.hatProfi(m)?Takt.katalogFassung(m,'profi'):null}}
function stueckWahl(st){
  const f=fassungenVon(st),w=(f&&f[einst.fassung||'einfach'])||(f&&f.einfach)||KATALOG.melodien[st.katalog];
  return{katalog:w,kreuze:w&&w.tonart!==undefined?Math.max(0,w.tonart):st.kreuze,fassungen:f}}
function starten(probe){
  const st=imKurbeln()?STUECKE[einst.kurbel.melodie+'-drehorgel']:STUECKE[einst.stueck];
  $('menue').hidden=true;$('ergebnis').hidden=true;
  const w=imKurbeln()?{katalog:KATALOG.melodien[st.katalog],kreuze:st.kreuze}:stueckWahl(st),fas=imKurbeln()?'einfach':(einst.fassung||'einfach');
  kern.starten(Object.assign({},einst,{stueck:{id:st.katalog,datei:st.datei,katalog:w.katalog,kreuze:w.kreuze},o:einstellungen(),fassung:fas,begleitung:einst.stufe==='mitspielen'?einst.begleitung:'aus'},imKurbeln()?{kurbel:Object.assign({},einst.kurbel,{stufe:einst.schwer})}:{}),probe)}

function speicherLesen(){return kern.speicherLesen()}
function speicherSchreiben(j){kern.speicherSchreiben(j)}
function zeigeErgebnis(erg,k){
  const box=$('ergebnis'),t=[];
  box.replaceChildren();box.hidden=false;
  if(k.probe){
    t.push(knoten('h2',{text:'Probe geschafft'}),knoten('p',{text:'Das war die Proberunde, sie wird nicht gewertet. Jetzt geht es richtig los.'}))}
  else{
    const sp=speicherLesen();
    const neu=bestAktualisieren(sp,bestKey(k.instr,k.tempo,k.schwer),erg.wert);speicherSchreiben(sp);
    t.push(knoten('h2',{text:erg.geschafft?'Geschafft! Der Saal klatscht.':erg.getroffen===0?'Noch einmal? Der Saal wartet.':'Das war schon ein schöner Applaus.'}),
      knoten('p',{class:'satz',text:ergebnisSatz(erg.getroffen,erg.gesamt,erg.serie)}),
      balken(erg.durchschnitt,k.o.schwelle,'ergebnisbalken'),
      knoten('p',{class:'best',text:`Bestwert (${INSTRUMENTE[k.instr].name}, ${TEMPI[k.tempo].name}${k.schwer>1?', Stufe '+k.schwer+' '+STUFEN[k.schwer-1].name:''}): ${neu.best}`+(neu.neu?'. Neuer Bestwert!':'')}));
    if(erg.geschafft)t.push(knoten('p',{class:'herausf',text:(hatTonhoehen(k.instr)&&naechsteStufe(k.schwer))?stufeFrage(k.schwer):herausforderung(k.stufe,k.tempo)}));
    t.push(knoten('p',{class:'notiz',text:'Mit deinen Noten im Notizbuch kannst du jederzeit üben.'}))}
  const noch=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:k.probe?'Jetzt richtig spielen':'Noch einmal'}),
    anders=knoten('button',{type:'button',class:'knopf',text:'Anders wählen'});
  noch.addEventListener('click',()=>{box.hidden=true;starten(false)});
  anders.addEventListener('click',()=>{box.hidden=true;menueAn(true)});
  t.push(knoten('div',{class:'reihe'},noch,anders));box.append(...t);noch.focus()}
/* Ergebnis der Drehorgel: nur Gutes (Takte im Takt, längste Reihe, Bestwert) */
function zeigeKurbel(k){
  const box=$('ergebnis'),e=k.erg,t=[];box.replaceChildren();box.hidden=false;
  t.push(knoten('h2',{text:k.probe?'Probe geschafft':'Geschafft! Die Drehorgel hat zu Ende gespielt.'}));
  const l=knoten('div',{class:'lichterreihe','aria-hidden':'true'});for(let i=0;i<e.nTakte;i++)l.append(knoten('span',{class:'licht'+(i<e.beste?' an':'')}));t.push(l);
  t.push(knoten('p',{class:'satz',text:e.beste>0?`${e.beste} ${e.beste===1?'Takt':'Takte'} am Stück im Takt.`:'Die Drehorgel hat gespielt.'}));
  if(e.sauber>0)t.push(knoten('p',{class:'notiz',text:`${e.sauber} saubere ${e.sauber===1?'Takt':'Takte'} insgesamt.`}));
  if(!k.probe&&e.best!==null)t.push(knoten('p',{class:'best',text:`Bestwert (${k.stueck.datei.indexOf('trepak')===0?'Trepak':'Marsch'}, Tempo ${TEMPI[k.tempo].name}, ${k.kurbel.art==='folgt'?'Musik folgt dem Kurbeln':'Musik im festen Tempo'}, Stufe ${k.stufe}): ${e.best}`+(e.neuerBest?'. Neuer Bestwert!':'')}));
  if(e.beste>=e.nTakte&&!k.probe)t.push(knoten('p',{class:'herausf',text:k.stufe<KURBEL_STUFEN.length?'Schaffst du es auch mit weniger Hilfe?':'Schaffst du es auch im nächsten Tempo?'}));
  const noch=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:k.probe?'Jetzt richtig kurbeln':'Noch einmal'}),anders=knoten('button',{type:'button',class:'knopf',text:'Anders wählen'});
  noch.addEventListener('click',()=>{box.hidden=true;starten(false)});anders.addEventListener('click',()=>{box.hidden=true;menueAn(true)});
  t.push(knoten('div',{class:'reihe'},noch,anders));box.append(...t);noch.focus()}
function zeigeDurchgaenge(liste,k){
  const box=$('ergebnis'),t=[],gut=liste.filter(x=>x.geschafft).length,beste=liste.reduce((m,x)=>Math.max(m,x.wert),0);
  box.replaceChildren();box.hidden=false;
  t.push(knoten('h2',{text:gut?'Geschafft! Der Saal klatscht.':'Das war schon ein schöner Applaus.'}),
    knoten('p',{class:'satz',text:`${liste.length} ${liste.length===1?'Durchgang':'Durchgänge'}, bester: ${beste} Punkte.`}),
    balken(beste,k.o.schwelle,'ergebnisbalken'));
  const ul=knoten('ul',{class:'durchgaenge'});
  for(const x of liste)ul.append(knoten('li',{text:`Durchgang ${x.dg+1}, Tempo ${Math.round(x.rate*100)} %: ${x.wert} Punkte`+(x.neuerBest?' (neuer Bestwert)':'')}));
  t.push(ul);
  const noch=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:'Noch einmal'}),anders=knoten('button',{type:'button',class:'knopf',text:'Anders wählen'});
  noch.addEventListener('click',()=>{box.hidden=true;starten(false)});anders.addEventListener('click',()=>{box.hidden=true;menueAn(true)});
  t.push(knoten('div',{class:'reihe'},noch,anders));box.append(...t);noch.focus()}
function balken(wert,schwelle,klasse){
  const max=schwelle*1.5,f=Math.min(1,Math.max(0,wert/max));
  const b=knoten('div',{class:'balken '+(klasse||''),role:'img','aria-label':`Applaus ${Math.round(wert)}, Marke bei ${schwelle}`});
  const fuell=knoten('div',{class:'fuell'}),marke=knoten('div',{class:'marke'});fuell.style.width=(f*100)+'%';marke.style.left=(schwelle/max*100)+'%';
  b.append(fuell,marke);return b}

/* ---------- Aufbau ---------- */
/* Starttempo: nur Voreinstellung, solange das Kind für dieses Instrument noch kein Tempo gewählt hat */
function empfehlungAnwenden(){
  const st=STUECKE[einst.stueck],hilfe=$('tempo-hilfe'),w=stueckWahl(st);let r=kern.tempoFuer(einst.instrument,{datei:st.datei,katalog:w.katalog,kreuze:w.kreuze});
  if(!r)return;
  if(imKurbeln())r={tempo:r.wahl||'spaziergang',empf:'spaziergang',wahl:r.wahl};   // beim Kurbeln gibt es keine Notendichte: ruhig anfangen
  einst.tempo=r.tempo;      // eine eigene Wahl für dieses Instrument gilt, sonst die Empfehlung
  const box=$('w-tempo');TEMPO_FOLGE.forEach((k,i)=>{if(box.children[i])box.children[i].setAttribute('aria-pressed',String(k===einst.tempo))})
  if(hilfe)hilfe.textContent=`Empfohlen für ${INSTRUMENTE[einst.instrument].name}: ${TEMPI[r.empf].name}`+(r.wahl?` (du hast ${TEMPI[r.wahl].name} gewählt)`:'')}
/* Stufen der Flöte mit Tonhöhen: die Wahl erscheint nur bei Instrumenten, die welche haben, und wird je Instrument gemerkt */
function stufenAuswahl(){
  const zeile=$('zeile-schwer'),kb=imKurbeln(),an=hatTonhoehen(einst.instrument)||kb;zeile.hidden=!an;
  if(!an){einst.schwer=1;return}
  einst.schwer=kb?kern.stufeFuer(einst.instrument):kern.stufeFuer(einst.instrument);
  const box=$('w-schwer');box.replaceChildren();
  for(const s of(kb?KURBEL_STUFEN:STUFEN)){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.schwer===s.nr)},`${s.nr} ${s.name}`);
    b.addEventListener('click',()=>{einst.schwer=s.nr;kern.stufeMerken(einst.instrument,s.nr);for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));$('schwer-hilfe').textContent=s.hilfe});
    box.append(b)}
  $('schwer-hilfe').textContent=(kb?KURBEL_STUFEN:STUFEN)[einst.schwer-1].hilfe}
/* Die Zeilen für die Drehorgel: sichtbar, wenn die Drehorgel gewählt ist und „Kurbeln im Takt“ an ist; die Wahl wird gemerkt (Schlüssel kurbel) */
function kurbelSpeichern(){const j=speicherLesen();j.kurbel=Object.assign({},einst.kurbel);j.kurbelAn=einst.kurbelAn;speicherSchreiben(j)}
function kurbelZeigen(){
  const an=imKurbeln();fassungWahlZeile();zaehlenZeile();$('zeile-platz').hidden=an;$('kurbel-zeilen').hidden=!an;$('erw-kurbel').hidden=!an;
  for(const id of['zeile-spielen','zeile-hilfe'])$(id).hidden=an;
  {const k=[...$('w-dazu').children];k.forEach((c,i)=>{if(i===1)c.hidden=an||einst.uebung;else if(i>1)c.hidden=an});$('dazu-hinweis').hidden=an}
  $('erw-noten').hidden=an;$('zeile-trepak').hidden=einst.kurbel.melodie!=='trepak';$('zeile-kurbel-an').hidden=einst.instrument!=='drehorgel';
  if(!an)return;
  const st=$('e-stueck-zeile');if(st)st.hidden=true}
function kurbelAufbauen(){
  const sp=speicherLesen();if(sp.kurbel)Object.assign(einst.kurbel,sp.kurbel);if(typeof sp.kurbelAn==='boolean'&&PARAM.get('kurbel')===null)einst.kurbelAn=sp.kurbelAn;
  const chips=(ziel,liste,feld,hilfe)=>{const box=$(ziel);box.replaceChildren();
    for(const[k,v]of liste){const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.kurbel[feld]===k)},v);
      b.addEventListener('click',()=>{einst.kurbel[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));kurbelSpeichern();kurbelZeigen();if(hilfe)$(hilfe).textContent=hilfe&&TEXTE[feld+':'+k]||''});
      box.append(b)}};
  const TEXTE={'art:folgt':'Wie bei einer echten Drehorgel: Die Musik läuft nur, solange gekurbelt wird, und folgt deinem Tempo (die Tonhöhe geht mit)','art:fest':'Die Musik läuft im festen Tempo, du kurbelst dazu',
    'trepak:halb':'Eine halbe Umdrehung je Schlag: EINS oben, zwei unten (zwei Knöpfe)','trepak:zwei':'Zwei Takte je Umdrehung: alle vier Knöpfe, die zweite Eins liegt unten'};
  chips('k-art',[['folgt','Musik folgt dem Kurbeln'],['fest','Musik im festen Tempo']],'art','k-art-hilfe');$('k-art-hilfe').textContent=TEXTE['art:'+einst.kurbel.art];
  chips('k-stueck',[['marsch','Marsch (4/4)'],['trepak','Trepak (2/4)']],'melodie');
  chips('k-richtung',Object.entries(KURBEL_RICHTUNG).map(([k,v])=>[k,v.name]),'richtung');
  chips('k-anordnung',[['ecken','Vier Ecken'],['kreuz','Kreuz']],'anordnung');
  chips('k-hilfe',[['punkt','Wandernder Punkt'],['ring','Schließender Ring']],'hilfe');
  chips('k-trepak',[['halb','Halbe Umdrehung je Schlag'],['zwei','Zwei Takte je Umdrehung']],'trepak','k-trepak-hilfe');$('k-trepak-hilfe').textContent=TEXTE['trepak:'+einst.kurbel.trepak];
  const l=$('k-leiern'),lw=$('k-leiern-w'),fl=()=>{const v=Number(l.value);lw.textContent=v<.25?'sanft':v>.75?'stark':'mittel'};
  l.value=String(einst.kurbel.leiern);fl();l.addEventListener('input',()=>{einst.kurbel.leiern=Number(l.value);fl();kurbelSpeichern()});
  const tol=$('e-tol');tol.value=String(einst.kurbel.toleranz);tol.addEventListener('change',()=>{einst.kurbel.toleranz=Number(tol.value);kurbelSpeichern()});
  const an=$('k-an'),za=()=>{an.setAttribute('aria-pressed',String(einst.kurbelAn))};za();
  an.addEventListener('click',()=>{einst.kurbelAn=!einst.kurbelAn;za();kurbelSpeichern();stufenAuswahl();kurbelZeigen()})}
function auswahl(ziel,eintraege,feld,beschr){
  const box=$(ziel);box.replaceChildren();
  for(const[k,v]of eintraege){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst[feld]===k)},v);
    b.addEventListener('click',()=>{einst[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));if(feld==='instrument'){$('inst-hilfe').textContent=INSTRUMENTE[k].hilfe;kern.knoepfeBauen(k);stufenAuswahl();kurbelZeigen();empfehlungAnwenden();zaehlenZeile()}
      if(feld==='tempo'){kern.tempoMerken(einst.instrument,k);empfehlungAnwenden()}
      if(feld==='stufe')begleitungZeigen()});
    box.append(b)}}
/* Die Wahl der Fassung (Einfach, Profi); Voreinstellung: einfach, ?fassung=profi in der Adresse */
function fassungWahlZeile(){
  const st=STUECKE[einst.stueck],f=fassungenVon(st),zeile=$('zeile-fassung'),box=$('w-fassung'),hilfe=$('fassung-hilfe');
  const hat=!!(f&&f.profi);zeile.hidden=imKurbeln()||!hat;
  if(!hat){einst.fassung='einfach';return}
  if(!einst.fassung||einst.fassung==='heute')einst.fassung='einfach';
  box.replaceChildren();
  const text=()=>{hilfe.textContent=einst.fassung==='profi'?FASSUNGEN.profi.hilfe+'. Schnelle Töne unter einem Bogen spielen sich selbst.':FASSUNGEN.einfach.hilfe+'.'};
  for(const k of Takt.FASSUNG_FOLGE){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.fassung===k),'data-fassung':k},FASSUNGEN[k].name);
    b.addEventListener('click',()=>{einst.fassung=k;einst.zaehlen=undefined;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));text();empfehlungAnwenden();zaehlenZeile();adresseAktualisieren()});
    box.append(b)}
  text()}
/* Zählen anzeigen (Unterteilung der Zählzeiten: „1 te und te 2 …“): Voreinstellung an in der Profi-Fassung, in der einfachen aus; ?zaehlen=1 oder 0 in der Adresse setzt es fest. Der Satz sagt, wie die Fassung gezählt wird. */
function zaehlenWert(){return typeof einst.zaehlen==='boolean'?einst.zaehlen:(einst.fassung||'einfach')==='profi'}
function zaehlenZeile(){
  const box=$('w-zaehlen'),hilfe=$('zaehlen-hilfe'),zeile=$('zeile-zaehlen');
  zeile.hidden=imKurbeln()||!melodisch(einst.instrument);box.replaceChildren();if(zeile.hidden)return;
  const k=stueckWahl(STUECKE[einst.stueck]).katalog,z=zaehlSatz(k),text=()=>{hilfe.textContent=(zaehlenWert()?z.text:'Aus: nur die Hauptzählzeiten, wie bisher.')};
  const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(zaehlenWert()),'data-zaehlen':'an'},ZAEHLEN_NAME);
  b.addEventListener('click',()=>{einst.zaehlen=!zaehlenWert();b.setAttribute('aria-pressed',String(einst.zaehlen));text();adresseAktualisieren()});
  box.append(b);text()}
/* Platz je kürzester Note in Kreisdurchmessern (0,8 bis 2) zum Ausprobieren: Wie weit stehen zwei Köpfe, die man drückt, auseinander? Der Wert steht in der Adresse (?platz=1.5); ohne ihn gilt die Regel des Spiels (Kreisdurchmesser plus Rand). */
function platzAufbauen(){
  const r=$('e-platz'),w=$('e-platz-w'),h=$('platz-hilfe'),std=(2*kreisRadiusA(1)+KREIS_RAND)/(2*kreisRadiusA(1));
  const zeigen=()=>{const v=einst.platz!==null?einst.platz:std;r.value=String(Math.round(v*100)/100);w.textContent=String(Math.round(v*100)/100).replace('.',',')+' Kreisdurchmesser'+(einst.platz===null?' (Standard)':'');
    h.textContent='Der Zielkreis ist '+(2*kreisRadiusA(1)).toString().replace('.',',')+' Zeilenabstände breit; der Standard lässt '+String(Math.round(std*100)/100).replace('.',',')+' Kreisdurchmesser (mit Rand) zwischen zwei Drücken. Gilt für die kürzeste Note der Fassung; die Breite der Takte folgt ihr.'};
  r.addEventListener('input',()=>{einst.platz=Math.round(Number(r.value)*100)/100;zeigen();adresseAktualisieren()});
  $('e-platz-std').addEventListener('click',()=>{einst.platz=null;zeigen();adresseAktualisieren()});
  zeigen()}
/* Adresse mit den Werten zum Ausprobieren (Abstand der Begleitung, Klang des Tippens, Metronom): ?abstand=7&klang=holz&metronom=1; sie steht in der Adressleiste und im Text unter den Reglern */
function adresseAktualisieren(){
  try{
    const q=new URLSearchParams(location.search);
    if(einst.abstand!==null)q.set('abstand',String(einst.abstand));else q.delete('abstand');
    if(einst.platz!==null)q.set('platz',String(einst.platz));else q.delete('platz');
    if(typeof einst.zaehlen==='boolean')q.set('zaehlen',einst.zaehlen?'1':'0');else q.delete('zaehlen');
    q.set('klang',einst.klickklang);
    if(einst.metronom)q.set('metronom','1');else q.delete('metronom');
    const t=location.pathname.replace(/^.*\//,'')+'?'+q.toString();
    history.replaceState(null,'',t);
    const a=$('werte');if(a)a.textContent='Adresse mit diesen Werten: '+location.href}catch(e){}}
/* Abstand der Begleitung in dB (3 bis 15): ersetzt nur hier die Stufe „leise“ (9 dB) und „mittel“ (5 dB); der Wert steht in der Adresse */
function abstandAufbauen(){
  const r=$('e-abstand'),w=$('e-abstand-w');
  const zeigen=()=>{const v=einst.abstand!==null?einst.abstand:-BEGLEITUNG[einst.begleitung];r.value=String(v);w.textContent=v+' dB'+(einst.abstand!==null?' (statt der Stufe)':' (die Stufe)')};
  r.addEventListener('input',()=>{einst.abstand=abstandWert(r.value);zeigen();adresseAktualisieren()});
  zeigen();return zeigen}
let abstandZeigen=null;
/* Begleitung (leise 9 dB, mittel 5 dB unter den eigenen Tönen, nie lauter): nur wenn mitgespielt wird; die Stärke wird gemerkt (begleitungsstufe) */
function begleitungZeigen(){
  const zeile=$('zeile-begleitung'),box=$('w-begleitung');
  zeile.hidden=einst.stufe!=='mitspielen'||imKurbeln();$('zeile-abstand').hidden=zeile.hidden;
  if(box.children.length)return;
  einst.begleitung=begleitungsStufe(speicherLesen());abstandZeigen=abstandAufbauen();
  for(const k of BEGLEIT_FOLGE.filter(x=>x!=='aus')){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.begleitung===k),'data-begleitung':k},BEGLEIT_NAME[k]);
    b.addEventListener('click',()=>{einst.begleitung=k;einst.abstand=null;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));const j=speicherLesen();j.begleitungsstufe=k;speicherSchreiben(j);abstandZeigen();adresseAktualisieren()});
    box.append(b)}}
/* Klangvarianten des Tippens im Takt: drei zum Umschalten und Anhören; die Zahlen stehen im Text, die Wahl in der Adresse (?klang=) */
function klangText(v){
  const z=e=>{const f=klickForm(v,e);return (f.f1!==f.f0?f.f0+' auf '+f.f1:f.f0)+' Hz'},f=klickForm(v,false);
  return `${KLICK_VARIANTEN[v].name}: ${z(false)} (Eins ${z(true)}), ${Math.round(f.dauer*1000)} ms, ${f.form==='hann'?'Anstieg und Abklingen je '+Math.round(f.anstieg*1000)+' ms':'Anstieg '+Math.round(f.anstieg*1000)+' ms, Abklingen '+Math.round(f.tau*1000)+' ms'}; Pegel beim Spielen 12 dB, beim Einzählen 3 dB unter den eigenen Tönen`}
function klangAufbauen(){
  const box=$('w-klang'),hilfe=$('klang-hilfe'),text=()=>{hilfe.textContent=klangText(einst.klickklang)};
  for(const v of KLICK_FOLGE){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.klickklang===v),'data-klang':v},KLICK_VARIANTEN[v].name);
    b.addEventListener('click',()=>{einst.klickklang=v;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));text();adresseAktualisieren();kern.klickProbe('metronom',einst.instrument,v)});
    box.append(b)}
  text();
  $('klang-hoeren').addEventListener('click',()=>kern.klickProbe('metronom',einst.instrument,einst.klickklang));
  $('einzaehlen-hoeren').addEventListener('click',()=>kern.klickProbe('vor',einst.instrument,einst.klickklang))}
function aufbauen(){
  kern.knoepfeBauen(einst.instrument);
  auswahl('w-stufe',[['mitspielen','Mitspielen (Orchester)'],['selbst','Selbst spielen']],'stufe');begleitungZeigen();
  auswahl('w-tempo',Object.entries(TEMPI).map(([k,v])=>[k,`${v.name} ${Math.round(v.rate*100)} %`]),'tempo');
  einst.balken=speicherLesen().balken!==false;
  {const box=$('w-balken'),b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.balken)},'Längenbalken');
   b.addEventListener('click',()=>{einst.balken=!einst.balken;b.setAttribute('aria-pressed',String(einst.balken));const j=speicherLesen();j.balken=einst.balken;speicherSchreiben(j)});box.append(b)}
  {const sp=speicherLesen(),box=$('w-dazu');if(PARAM.get('metronom')===null)einst.metronom=metronomAn(sp);einst.mitzaehlen=sp.mitzaehlen!==false;   // das Metronom: nur auf Wunsch (Schlüssel metronom, Voreinstellung aus); der frühere Schlüssel klick zählt nicht
   const chip=(text,feld,vor,speichern)=>{const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(!!einst[feld]),'data-dazu':feld},text);
     b.addEventListener('click',()=>{einst[feld]=!einst[feld];b.setAttribute('aria-pressed',String(einst[feld]));if(speichern){const j=speicherLesen();j[feld]=einst[feld];speicherSchreiben(j)}if(feld==='metronom')adresseAktualisieren()});box.append(b)};
   chip('Einmessen','mitzaehlen',true,true);chip(METRONOM_NAME+' beim Spielen (Metronom)','metronom',false,true);chip('Tempo halten','halten',false,false);
   const mz=box.children[0],uebChip=knoten('button',{type:'button',class:'chip',id:'w-uebung','aria-pressed':String(einst.uebung)},'Kennenlernen und Einstimmen vorher');
   const zeige=()=>{mz.hidden=einst.uebung;mz.title='Das Einmessen misst die Verzögerung im zweiten Einzähl-Takt; mit Einstimmen übernimmt das Einstimmen diese Aufgabe'};
   uebChip.addEventListener('click',()=>{einst.uebung=!einst.uebung;uebChip.setAttribute('aria-pressed',String(einst.uebung));const j=speicherLesen();j.uebung=einst.uebung;speicherSchreiben(j);zeige()});box.prepend(uebChip);zeige()}
  klangAufbauen();platzAufbauen();adresseAktualisieren();
  auswahl('w-inst',Object.entries(INSTRUMENTE).map(([k,v])=>[k,v.name]),'instrument');
  kurbelAufbauen();
  $('inst-hilfe').textContent=INSTRUMENTE[einst.instrument].hilfe;stufenAuswahl();kurbelZeigen();
  const st=$('e-stueck');for(const[k,v]of Object.entries(STUECKE))if(!v.kurbel)st.append(knoten('option',{value:k,text:v.name}));
  st.value=einst.stueck;st.addEventListener('change',()=>{einst.stueck=st.value;fassungWahlZeile();empfehlungAnwenden();zaehlenZeile()});fassungWahlZeile();zaehlenZeile();
  for(const[id,fmt]of[['e-fenster',v=>'± '+String(v).replace('.',',')+' s'],['e-schwelle',v=>v],['e-schritt',v=>'+'+String(v).replace('.',',')]]){
    const inp=$(id),aus=$(id+'-w'),f=()=>{aus.textContent=fmt(inp.value)};inp.addEventListener('input',f);f()}
  $('e-versatz-neu').addEventListener('click',()=>{kern.versatzLoeschen();versatzAnzeigen()});versatzAnzeigen();
  $('e-vergessen').addEventListener('click',()=>{const j=Takt.alleVergessen(speicherLesen());speicherSchreiben(j);versatzAnzeigen();$('e-vergessen').textContent='Vergessen'});
  $('start').addEventListener('click',()=>{kern.kontext();starten(false)});
  $('probe').addEventListener('click',()=>{kern.kontext();starten(true)});
  empfehlungAnwenden();menueAn(true)}
function los(){
  kern=Notenspiel.erzeuge({host:$('kernhost'),wegSpiel:'../../audio/spiel/',wegStueck:'../../audio/stuecke/',instrument:einst.instrument,
    kurbel:()=>einst.kurbelAn,
    beiEnde:e=>{if(e.art==='kurbel')zeigeKurbel(e);else if(e.art==='kreis')zeigeDurchgaenge(e.liste,e);else zeigeErgebnis(e.erg,e)},
    beiAbbruch:()=>{menueAn(true);$('start').focus()},beiVersatz:versatzAnzeigen,
    beiMetronom:an=>{const b=document.querySelector('#w-dazu [data-dazu="metronom"]');if(b)b.setAttribute('aria-pressed',String(an));einst.metronom=an;adresseAktualisieren()},
    einstimmen:()=>einst.uebung,verzoegerung:()=>Number($('e-verz').value)||0,frageSekunden:()=>Number($('e-frage').value)||60,drueckeMin:()=>Number($('e-plaetze').value)||0});
  kern.laden().then(aufbauen).catch(err=>{const m=$('fehler');if(m){m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden.'}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})();
