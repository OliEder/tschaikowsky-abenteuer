"use strict";
/* Instrumente spielen (A23, K26/K27). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Tonumrechnung (noteMidi, tonFuer), Takt-Rechnung (taktPlan, tippZiel, taktFazit, zielSchlaege, taktBewertung), Audio-Kontext und Einzeltöne (tonSpielen, toeneStill).
   Enthält auf oberster Ebene: NOTE_PC, noteMidi, spielInstrument, tonFuer, zielSchlaege, taktBewertung, taktPlan, tippZiel, taktFazit, SPIEL, spielIndex, ktx, tonPuffer, tonSpielen, TOENE_AN, toeneStill.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Instrumente spielen (A23, K26/K27) ----------
   Einzeltöne und Schläge je Instrument liegen unter audio/spiel/ (index.json: je Ton Datei, midi, vorlauf_ms). Sie klingen über Web Audio (mehrere zugleich,
   kleine Verzögerung); fehlt eine Datei oder Web Audio, bleibt es still und nichts bricht. Ton aus: kein Klang, ein Hinweis.
   Melodie spielen (Flöte, Klavier): geführt (die nächste Note leuchtet, ein Tipp oder die Leertaste spielt sie, das Kind bestimmt den Rhythmus) oder frei
   (die Töne der Melodie als Tasten von tief nach hoch, die nächste richtige leuchtet). Danach „Anhören“: das Gespielte noch einmal in derselben Zeit.
   Mittippen (Triangel, Tamburin): die Summen-Fassung läuft, im Takt tippen; die Zählzeiten leuchten, wenn der Tipp sitzt (ohne Scheitern). */
const NOTE_PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11,h:11};
/* MIDI-Nummer einer Note wie 'f#5', 'bb4', 'c5' (rein, in Node testbar) */
function noteMidi(n){const m=/^([a-h])(#|b|is|es)?(-?\d)$/i.exec(String(n||''));if(!m)return null;const a=m[2]==='#'||m[2]==='is'?1:m[2]==='b'||m[2]==='es'?-1:0;return 12*(+m[3]+1)+NOTE_PC[m[1].toLowerCase()]+a}
/* Ton eines Instruments für eine Katalognote: Note plus 12·lage Halbtöne, im Index nach midi gesucht (rein) */
/* Töne eines Instruments im Index: unter seiner id oder in einer Spielart (kontrabass-gezupft, kontrabass-gestrichen); art wird bevorzugt (rein) */
function spielInstrument(I,id,art){const A=I&&I.instrumente;if(!A||!id)return null;if(A[id])return A[id];if(art&&A[id+'-'+art])return A[id+'-'+art];const k=Object.keys(A).find(x=>x.startsWith(id+'-'));return k?A[k]:null}
function tonFuer(ins,note,lage=0){const t=noteMidi(note);if(t==null||!ins||!ins.toene)return null;const ziel=t+12*(lage||0);return Object.values(ins.toene).find(x=>x.midi===ziel)||null}
/* Zielschläge zum Mittippen aus den Takten der Zeiten (rein): Marsch und 2/2 auf eins und zwei (halbe Takte), Walzer (3/4) auf eins */
function zielSchlaege(takte,takt,dauer){
  const z=+(String(takt||'4/4').split('/')[0])||4,teile=z===3?1:2,aus=[];
  (takte||[]).forEach(([,t],i)=>{const ende=i+1<takte.length?takte[i+1][1]:(dauer||t+2),l=(ende-t)/teile;for(let k=0;k<teile;k++)aus.push(+(t+k*l).toFixed(3))});
  return aus}
/* Wie gut sitzt ein Tipp zur Zeit t? genau (≤ 0,12 s), fast (≤ 0,25 s), sonst nichts (rein) */
function taktBewertung(t,ziele){if(!ziele||!ziele.length)return{art:'nichts',i:-1};let i=0;for(let k=1;k<ziele.length;k++)if(Math.abs(ziele[k]-t)<Math.abs(ziele[i]-t))i=k;const d=Math.abs(ziele[i]-t);return{art:d<=.12?'genau':d<=.25?'fast':'nichts',i}}
/* Mittippen mit Zielkreis (B18). Plan der ersten Takte aus den Zeiten einer Klangdatei (rein): Zählzeiten mit Gewicht (stark = die Eins, mittel, leicht),
   z Zählzeiten je Takt, p Sekunden je Zählzeit, tEnde = Ende des letzten Takts. Ohne Zählzeiten in den Daten null (dann wird Mittippen nicht angeboten). */
function taktPlan(e,takt,maxTakte){
  if(!e||!Array.isArray(e.zaehlzeiten)||e.zaehlzeiten.length<2)return null;
  const zz=e.zaehlzeiten,z0=zz[0][0],z=Math.max(...zz.filter(x=>x[0]===z0).map(x=>x[1])),n=maxTakte||(z===2?8:4),bet=e.betont||{1:'stark'};
  const beats=zz.filter(x=>x[0]<z0+n&&Number.isFinite(x[2])).map(([tk,k,t])=>({takt:tk,zz:k,t,gewicht:bet[k]==='stark'||bet[k]==='mittel'?bet[k]:'leicht'}));
  if(beats.length<2||z<2)return null;
  const p=(beats[beats.length-1].t-beats[0].t)/(beats.length-1);
  return{z,p,beats,t0:beats[0].t,tEnde:beats[beats.length-1].t+p,takt:takt||e.takt||null}}
/* Welche Zählzeit trifft ein Tipp zur Zeit t? Die nächste noch nicht getroffene (im Modus „eins“ nur die Eins): genau (≤ 0,12 s), fast (≤ 0,25 s), sonst nichts (rein) */
function tippZiel(t,beats,benutzt,modus){
  let b=-1,d=Infinity;
  (beats||[]).forEach((x,i)=>{if((benutzt&&benutzt.has(i))||(modus==='eins'&&x.gewicht!=='stark'))return;const a=Math.abs(x.t-t);if(a<d){d=a;b=i}});
  return{art:b<0||d>.25?'nichts':d<=.12?'genau':'fast',i:b<0||d>.25?-1:b,d}}
/* Zusammenfassung einer Runde, freundlich und ohne Note (rein) */
function taktFazit(genau,fast,ziele){
  const g=genau+fast;
  if(!ziele)return 'Tipp beim nächsten Mal mit!';
  if(g>=ziele)return `Wunderbar! Alle ${ziele} getroffen, ${genau} davon ganz genau.`;
  if(g*2>=ziele)return `Schön! ${g} von ${ziele} getroffen, ${genau} davon ganz genau.`;
  return `${g} von ${ziele} getroffen. Beim nächsten Mal wird es noch besser!`}
let SPIEL=null,spielLaden=null,audioKtx=null;const spielPuffer={};
function spielIndex(){if(spielLaden)return spielLaden;spielLaden=typeof fetch!=='function'?Promise.resolve(null):fetch('audio/spiel/index.json').then(x=>x.ok?x.json():null).then(j=>{SPIEL=j&&j.instrumente?j:null;return SPIEL}).catch(()=>null);return spielLaden}
function ktx(){try{if(!audioKtx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;audioKtx=new A()}if(audioKtx.state==='suspended')audioKtx.resume();return audioKtx}catch(e){return null}}
function tonPuffer(datei){
  if(spielPuffer[datei])return spielPuffer[datei];
  const c=ktx();if(!c)return Promise.resolve(null);
  return spielPuffer[datei]=fetch('audio/spiel/'+datei).then(x=>x.ok?x.arrayBuffer():null).then(b=>b?new Promise(res=>c.decodeAudioData(b,res,()=>res(null))):null).catch(()=>null)}
/* einen Ton spielen; gibt die Datei zurück (für Tests sichtbar in window.__toene) */
function tonSpielen(ton){
  if(!ton)return null;
  (window.__toene=window.__toene||[]).push(ton.datei);
  if(P.mute)return ton.datei;
  tonPuffer(ton.datei).then(buf=>{const c=ktx();if(!buf||!c)return;const q=c.createBufferSource();q.buffer=buf;q.connect(c.destination);q.start(0,Math.max(0,(ton.vorlauf_ms||0)/1000));
    TOENE_AN.add(q);q.onended=()=>TOENE_AN.delete(q)});
  return ton.datei}
/* die gerade klingenden Einzeltöne (für Stopp) */
const TOENE_AN=new Set();
function toeneStill(){TOENE_AN.forEach(q=>{try{q.stop()}catch(e){}});TOENE_AN.clear()}
