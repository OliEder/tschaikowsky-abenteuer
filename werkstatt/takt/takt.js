"use strict";
/* Notenspiel, Werkstattseite: Menü, Einstellungen zum Ausprobieren und Ergebnisse. Das Spiel selbst (Uhr, Töne, Zeichnen, Runde, Eingaben)
   steckt im Kern ansicht/notenspiel/kern.js, die reinen Rechenfunktionen in ansicht/notenspiel/rein.js; das Spiel im Spiel benutzt dieselben beiden Dateien.
   Alle Zeiten der Noten sind Spielzeit in Sekunden (siehe rein.js). Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement. */
(function(){
const{STUECKE,TEMPI,TEMPO_FOLGE,INSTRUMENTE,STUFEN,KURBEL_STUFEN,KURBEL_RICHTUNG,FASSUNGEN,ergebnisSatz,herausforderung,bestAktualisieren,bestKey,hatTonhoehen,naechsteStufe,stufeFrage,melodisch,orchesterLaut,PIP_LAUF}=Takt;
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
const OHNE=/[?&]ohne=1/.test(location.search);   // ?ohne=1: ohne Kennenlernen und Einstimmen (für die Tests des Spiels der Runde)
const PARAM=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams()}})();
/* Kurbeln im Takt (Drehorgel): die Voreinstellungen sind die Wünsche des Auftraggebers (Reihenfolge oben, links, unten, rechts; die Musik folgt dem Kurbeln) */
const kurbelVor={art:'folgt',richtung:'gegen',anordnung:'ecken',hilfe:'punkt',leiern:.5,toleranz:.25,trepak:'halb',melodie:'marsch'};
const einst={uebung:!OHNE,schwer:1,stufe:PARAM.get('spielart')==='selbst'?'selbst':'mitspielen',tempo:'schnecke',instrument:INSTRUMENTE[PARAM.get('instrument')]?PARAM.get('instrument'):'floete',stueck:STUECKE[PARAM.get('stueck')]&&!STUECKE[PARAM.get('stueck')].kurbel?PARAM.get('stueck'):'marsch-klavier',fassung:['profi','einfach','heute'].includes(PARAM.get('fassung'))?PARAM.get('fassung'):null,   // null: Voreinstellung nach dem Katalog (einfach, solange der Katalog die Fassungen hat, sonst heute)
  balken:true,klick:true,halten:false,mitzaehlen:true,kurbelAn:PARAM.get('kurbel')!=='0',kurbel:Object.assign({},kurbelVor)};
const imKurbeln=()=>einst.instrument==='drehorgel'&&einst.kurbelAn;
let kern=null;

function menueAn(an){$('menue').hidden=!an;$('ergebnis').hidden=true}
function einstellungen(){
  const v=id=>Number($(id).value);
  return{fenster:v('e-fenster'),schwelle:v('e-schwelle'),schritt:v('e-schritt'),takte:v('e-takte')}}
function versatzAnzeigen(){const a=$('e-versatz');if(a)a.textContent=kern.versatzText()}
/* Die Fassungen eines Stücks: hat der Katalog sie (takte, profi), nimmt die Werkstatt sie von dort; sonst baut sie die Seite „Fassungen“ aus der Partitur (werkstatt/fassungen/rein.js, werkstatt/puzzle/noten.js),
   bis der Katalog sie hat. 'heute' ist die Melodie des Katalogs, wie sie das Spiel ohne Fassungen spielt. Rückgabe {heute,einfach,profi,quelle} (jedes {takt,noten,takte?,tonart?,name}) oder null. */
const fassungenCache={};
function fassungenVon(st){const k=st.katalog;return fassungenCache[k]||(fassungenCache[k]=fassungenBauen(st))}
function fassungenBauen(st){
  const m=KATALOG.melodien[st.katalog];if(!m)return null;
  if(m.takte&&m.profi)return{heute:m,einfach:Takt.katalogFassung(m,'einfach'),profi:Takt.katalogFassung(m,'profi'),quelle:'Katalog'};
  const F=window.Fassungen,L=typeof NOTEN_LANG!=='undefined'?NOTEN_LANG:null,def=F&&F.STUECK[st.katalog];
  if(!F||!L||!def||!L[st.katalog]||!kern.zeiten())return{heute:m,einfach:null,profi:null,quelle:''};
  try{
    const b=F.bauen(def,{KATALOG,LANG:L,ZEITEN:kern.zeiten()},'lang'),mk=f=>({name:m.name,takt:f.takt,noten:f.noten,takte:f.takte,tonart:f.tonart});
    return{heute:m,einfach:mk(b.einfach||b.original),profi:mk(b.original),quelle:'Partitur (Seite Fassungen)'}}
  catch(e){return{heute:m,einfach:null,profi:null,quelle:''}}}
/* die Melodie in der gewählten Fassung samt der Zahl der Kreuze am Schlüssel (nur Kreuze; Be-Tonarten bleiben bei 0, die Vorzeichen stehen dann an den Noten) */
function stueckWahl(st){
  const f=fassungenVon(st),w=f&&f[einst.fassung||'heute']||(f&&f.heute)||KATALOG.melodien[st.katalog];
  return{katalog:w,kreuze:w&&w.tonart!==undefined?Math.max(0,w.tonart):st.kreuze,fassungen:f}}
function starten(probe){
  const st=imKurbeln()?STUECKE[einst.kurbel.melodie+'-drehorgel']:STUECKE[einst.stueck];
  $('menue').hidden=true;$('ergebnis').hidden=true;
  const w=imKurbeln()?{katalog:KATALOG.melodien[st.katalog],kreuze:st.kreuze}:stueckWahl(st),fas=imKurbeln()?'heute':(einst.fassung||'heute');
  kern.starten(Object.assign({},einst,{stueck:{id:st.katalog,datei:st.datei,katalog:w.katalog,kreuze:w.kreuze},o:einstellungen(),fassung:fas,orchLaut:orchesterLaut(einst.instrument,fas==='profi'?'profi':'einfach',false)},imKurbeln()?{kurbel:Object.assign({},einst.kurbel,{stufe:einst.schwer})}:{}),probe)}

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
  const an=imKurbeln();fassungWahlZeile();$('kurbel-zeilen').hidden=!an;$('erw-kurbel').hidden=!an;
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
    b.addEventListener('click',()=>{einst[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));if(feld==='instrument'){$('inst-hilfe').textContent=INSTRUMENTE[k].hilfe;kern.knoepfeBauen(k);stufenAuswahl();kurbelZeigen();empfehlungAnwenden()}
      if(feld==='tempo'){kern.tempoMerken(einst.instrument,k);empfehlungAnwenden()}});
    box.append(b)}}
/* Die Wahl der Fassung (Einfach, Profi; 'Heute' nur zum Vergleich, solange der Katalog die Fassungen nicht hat); Voreinstellung: einfach */
function fassungWahlZeile(){
  const st=STUECKE[einst.stueck],f=fassungenVon(st),zeile=$('zeile-fassung'),box=$('w-fassung'),hilfe=$('fassung-hilfe');
  const hat=!!(f&&f.profi);zeile.hidden=imKurbeln()||!hat;
  if(!hat){einst.fassung='heute';return}
  if(!einst.fassung||(einst.fassung==='heute'&&f.quelle==='Katalog'))einst.fassung=f.quelle==='Katalog'?'einfach':'heute';
  box.replaceChildren();
  const liste=[['einfach',FASSUNGEN.einfach.name],['profi',FASSUNGEN.profi.name]];if(f.quelle!=='Katalog')liste.push(['heute','Heute im Spiel (alter Katalog)']);
  if(!liste.some(q=>q[0]===einst.fassung))einst.fassung='einfach';
  const text=()=>{hilfe.textContent=einst.fassung==='heute'?'Wie das Spiel bisher: kurze Fassung, Werte und Taktart des alten Katalogs':(einst.fassung==='profi'?FASSUNGEN.profi.hilfe+'. Schnelle Töne unter einem Bogen spielen sich selbst.':FASSUNGEN.einfach.hilfe+'. Quelle: '+f.quelle)};
  for(const[k,v]of liste){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.fassung===k),'data-fassung':k},v);
    b.addEventListener('click',()=>{einst.fassung=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));text();empfehlungAnwenden()});
    box.append(b)}
  text()}
function aufbauen(){
  kern.knoepfeBauen(einst.instrument);
  auswahl('w-stufe',[['mitspielen','Mitspielen (Orchester)'],['selbst','Selbst spielen']],'stufe');
  auswahl('w-tempo',Object.entries(TEMPI).map(([k,v])=>[k,`${v.name} ${Math.round(v.rate*100)} %`]),'tempo');
  einst.balken=speicherLesen().balken!==false;
  {const box=$('w-balken'),b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.balken)},'Längenbalken');
   b.addEventListener('click',()=>{einst.balken=!einst.balken;b.setAttribute('aria-pressed',String(einst.balken));const j=speicherLesen();j.balken=einst.balken;speicherSchreiben(j)});box.append(b)}
  {const sp=speicherLesen(),box=$('w-dazu');einst.klick=sp.klick!==false;einst.mitzaehlen=sp.mitzaehlen!==false;
   const chip=(text,feld,vor,speichern)=>{const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(!!einst[feld])},text);
     b.addEventListener('click',()=>{einst[feld]=!einst[feld];b.setAttribute('aria-pressed',String(einst[feld]));if(speichern){const j=speicherLesen();j[feld]=einst[feld];speicherSchreiben(j)}});box.append(b)};
   chip('Mitzählen','mitzaehlen',true,true);chip('Klick auf die Zählzeiten','klick',true,true);chip('Tempo halten','halten',false,false);
   const mz=box.children[0],uebChip=knoten('button',{type:'button',class:'chip',id:'w-uebung','aria-pressed':String(einst.uebung)},'Kennenlernen und Einstimmen vorher');
   const zeige=()=>{mz.hidden=einst.uebung;mz.title='Das Mitzählen misst die Verzögerung; mit Einstimmen übernimmt das Einstimmen diese Aufgabe'};
   uebChip.addEventListener('click',()=>{einst.uebung=!einst.uebung;uebChip.setAttribute('aria-pressed',String(einst.uebung));const j=speicherLesen();j.uebung=einst.uebung;speicherSchreiben(j);zeige()});box.prepend(uebChip);zeige()}
  auswahl('w-inst',Object.entries(INSTRUMENTE).map(([k,v])=>[k,v.name]),'instrument');
  kurbelAufbauen();
  $('inst-hilfe').textContent=INSTRUMENTE[einst.instrument].hilfe;stufenAuswahl();kurbelZeigen();
  const st=$('e-stueck');for(const[k,v]of Object.entries(STUECKE))if(!v.kurbel)st.append(knoten('option',{value:k,text:v.name}));
  st.value=einst.stueck;st.addEventListener('change',()=>{einst.stueck=st.value;fassungWahlZeile();empfehlungAnwenden()});fassungWahlZeile();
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
    einstimmen:()=>einst.uebung,verzoegerung:()=>Number($('e-verz').value)||0,frageSekunden:()=>Number($('e-frage').value)||60,drueckeMin:()=>Number($('e-plaetze').value)||0});
  kern.laden().then(aufbauen).catch(err=>{const m=$('fehler');if(m){m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden.'}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})();
