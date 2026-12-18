"use strict";
/* Aus einer Fassung dieser Seite (rein.js) einen Notentext der Klangwerkstatt machen (Format 1, eine Stimme „Flöte 1“, Rolle Melodie), damit `klang/render.py` mit dem Profil „floete“
   eine gerenderte Aufnahme „Melodie vereinfacht“ erzeugen kann. Die Klangwerkstatt wird nur gelesen (ihr Notentext des Stücks liefert Kopf, Tempo und Agogik); geschrieben wird nach stdout.
   Aufruf (aus dem Arbeitsordner):
     node werkstatt/fassungen/pruefen/notentext.js marsch einfach lang [KLANGWERKSTATT_KLANG_ORDNER] > marsch-einfach.json
   Dann (Ausgabe außerhalb der Klangwerkstatt):
     python3 -I <klang>/render.py <ort>/marsch-einfach.json floete 1 8 --mp3 --ziel <ort>/marsch-einfach-floete-1-8.wav
   Die Zeitachse (Tempo, Agogik, Zufallsfolge) ist die des Stücks: Die Taktanfänge der Aufnahme liegen damit an denselben Stellen wie bei der Orchesteraufnahme. */
const fs=require('node:fs'),path=require('node:path');
const wurzel=path.join(__dirname,'..','..','..');
const F=require('../rein.js');
const{KATALOG:KAT}=require(path.join(wurzel,'raeume.js'));
const LANG=require(path.join(wurzel,'werkstatt','puzzle','noten.js'));
const ZEITEN=JSON.parse(fs.readFileSync(path.join(wurzel,'audio','stuecke','zeiten.json'),'utf8')).dateien;
const[id,art,laenge,klang]=[process.argv[2],process.argv[3]||'einfach',process.argv[4]||'lang',process.argv[5]||'/Users/oliver-marcuseder/craft-out/klangwerkstatt/klang'];
const def=F.STUECK[id];if(!def)throw new Error('Stück unbekannt: '+id);
const b=F.bauen(def,{KATALOG:KAT,LANG,ZEITEN},laenge),f=b[art];if(!f)throw new Error('Keine Fassung '+art+' für '+id);
const kopf=JSON.parse(fs.readFileSync(path.join(klang,'stuecke',id+'.json'),'utf8'));
const V=kopf.viertel_je_takt,bar=F.taktInfo(f.real).achtel,oktave=LANG[id].oktave||0;
const von=f.takte[0],bis=f.takte[1];
const ereignisse=F.toeneKlingend(f.noten).map(x=>{
  const r=f.start.achtel+x.pos,k=Math.floor(r/bar+1e-9),takt=von+k,pos=(r-k*bar)/2;       // Achtel -> Viertel
  const e={takt,beginn:Math.round(((takt-1)*V+pos)*1e5)/1e5,laenge:Math.round(x.wert/2*1e5)/1e5,midi:F.midiVon(x.ton)-oktave,dynamik:76};
  if(x.zeichen.includes('s'))e.art='stacc';return e});
const st=Object.assign({},kopf,{id:id+'-'+art,titel:kopf.titel+' (vereinfacht, nur Melodie)',erster_takt:von,letzter_takt:bis,taktzahl:bis-von+1,
  form:kopf.form.filter(a=>a.bis<=bis&&a.von>=von),unsicher:[],ausschnitte:[{von,bis,grund:'Fassung aus werkstatt/fassungen (Regel '+def.regel+')'}],
  stimmen:[{id:'Flöte 1',instrument:'Flöte 1',rolle:'melodie',ereignisse}]});
delete st.angaben;delete st.katalog;
st.auffuehrung=Object.assign({},kopf.auffuehrung,{pegel:{'Flöte 1':0}});
process.stdout.write(JSON.stringify(st,null,1)+'\n');
