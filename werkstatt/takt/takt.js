"use strict";
/* Notenspiel, Werkstattseite: Menü, Einstellungen zum Ausprobieren und Ergebnisse. Das Spiel selbst (Uhr, Töne, Zeichnen, Runde, Eingaben)
   steckt im Kern ansicht/notenspiel/kern.js, die reinen Rechenfunktionen in ansicht/notenspiel/rein.js; das Spiel im Spiel benutzt dieselben beiden Dateien.
   Alle Zeiten der Noten sind Spielzeit in Sekunden (siehe rein.js). Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement. */
(function(){
const{STUECKE,TEMPI,TEMPO_FOLGE,INSTRUMENTE,STUFEN,ergebnisSatz,herausforderung,bestAktualisieren,bestKey,hatTonhoehen,naechsteStufe,stufeFrage}=Takt;
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
const OHNE=/[?&]ohne=1/.test(location.search);   // ?ohne=1: ohne Kennenlernen und Einstimmen (für die Tests des Spiels der Runde)
const einst={uebung:!OHNE,schwer:1,stufe:'mitspielen',tempo:'schnecke',instrument:'floete',stueck:'marsch-klavier',balken:true,klick:true,halten:false,mitzaehlen:true};
let kern=null;

function menueAn(an){$('menue').hidden=!an;$('ergebnis').hidden=true}
function einstellungen(){
  const v=id=>Number($(id).value);
  return{fenster:v('e-fenster'),schwelle:v('e-schwelle'),schritt:v('e-schritt'),takte:v('e-takte')}}
function versatzAnzeigen(){const a=$('e-versatz');if(a)a.textContent=kern.versatzText()}
function starten(probe){
  const st=STUECKE[einst.stueck];
  $('menue').hidden=true;$('ergebnis').hidden=true;
  kern.starten(Object.assign({},einst,{stueck:{datei:st.datei,katalog:KATALOG.melodien[st.katalog],kreuze:st.kreuze},o:einstellungen()}),probe)}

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
  const st=STUECKE[einst.stueck],hilfe=$('tempo-hilfe'),r=kern.tempoFuer(einst.instrument,{datei:st.datei,katalog:KATALOG.melodien[st.katalog],kreuze:st.kreuze});
  if(!r)return;
  einst.tempo=r.tempo;      // eine eigene Wahl für dieses Instrument gilt, sonst die Empfehlung
  const box=$('w-tempo');TEMPO_FOLGE.forEach((k,i)=>{if(box.children[i])box.children[i].setAttribute('aria-pressed',String(k===einst.tempo))})
  if(hilfe)hilfe.textContent=`Empfohlen für ${INSTRUMENTE[einst.instrument].name}: ${TEMPI[r.empf].name}`+(r.wahl?` (du hast ${TEMPI[r.wahl].name} gewählt)`:'')}
/* Stufen der Flöte mit Tonhöhen: die Wahl erscheint nur bei Instrumenten, die welche haben, und wird je Instrument gemerkt */
function stufenAuswahl(){
  const zeile=$('zeile-schwer'),an=hatTonhoehen(einst.instrument);zeile.hidden=!an;
  if(!an){einst.schwer=1;return}
  einst.schwer=kern.stufeFuer(einst.instrument);
  const box=$('w-schwer');box.replaceChildren();
  for(const s of STUFEN){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.schwer===s.nr)},`${s.nr} ${s.name}`);
    b.addEventListener('click',()=>{einst.schwer=s.nr;kern.stufeMerken(einst.instrument,s.nr);for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));$('schwer-hilfe').textContent=s.hilfe});
    box.append(b)}
  $('schwer-hilfe').textContent=STUFEN[einst.schwer-1].hilfe}
function auswahl(ziel,eintraege,feld,beschr){
  const box=$(ziel);box.replaceChildren();
  for(const[k,v]of eintraege){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst[feld]===k)},v);
    b.addEventListener('click',()=>{einst[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));if(feld==='instrument'){$('inst-hilfe').textContent=INSTRUMENTE[k].hilfe;kern.knoepfeBauen(k);stufenAuswahl();empfehlungAnwenden()}
      if(feld==='tempo'){kern.tempoMerken(einst.instrument,k);empfehlungAnwenden()}});
    box.append(b)}}
function aufbauen(){
  kern.knoepfeBauen(einst.instrument);
  auswahl('w-stufe',[['mitspielen','Mitspielen'],['selbst','Selbst spielen']],'stufe');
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
  $('inst-hilfe').textContent=INSTRUMENTE[einst.instrument].hilfe;stufenAuswahl();
  const st=$('e-stueck');for(const[k,v]of Object.entries(STUECKE))st.append(knoten('option',{value:k,text:v.name}));
  st.addEventListener('change',()=>{einst.stueck=st.value;empfehlungAnwenden()});
  for(const[id,fmt]of[['e-fenster',v=>'± '+String(v).replace('.',',')+' s'],['e-schwelle',v=>v],['e-schritt',v=>'+'+String(v).replace('.',',')]]){
    const inp=$(id),aus=$(id+'-w'),f=()=>{aus.textContent=fmt(inp.value)};inp.addEventListener('input',f);f()}
  $('e-versatz-neu').addEventListener('click',()=>{kern.versatzLoeschen();versatzAnzeigen()});versatzAnzeigen();
  $('e-vergessen').addEventListener('click',()=>{const j=Takt.alleVergessen(speicherLesen());speicherSchreiben(j);versatzAnzeigen();$('e-vergessen').textContent='Vergessen'});
  $('start').addEventListener('click',()=>{kern.kontext();starten(false)});
  $('probe').addEventListener('click',()=>{kern.kontext();starten(true)});
  empfehlungAnwenden();menueAn(true)}
function los(){
  kern=Notenspiel.erzeuge({host:$('kernhost'),wegSpiel:'../../audio/spiel/',wegStueck:'../../audio/stuecke/',instrument:einst.instrument,
    beiEnde:e=>{if(e.art==='kreis')zeigeDurchgaenge(e.liste,e);else zeigeErgebnis(e.erg,e)},
    beiAbbruch:()=>{menueAn(true);$('start').focus()},beiVersatz:versatzAnzeigen,
    einstimmen:()=>einst.uebung,verzoegerung:()=>Number($('e-verz').value)||0,frageSekunden:()=>Number($('e-frage').value)||60,drueckeMin:()=>Number($('e-plaetze').value)||0});
  kern.laden().then(aufbauen).catch(err=>{const m=$('fehler');if(m){m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden.'}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})();
