"use strict";
/* Instrumente spielen (A23, K26/K27). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Tonumrechnung (noteMidi, tonFuer), Audio-Kontext und Einzeltöne (tonSpielen, toeneStill). Das Notenspiel (früher Mittippen mit Zielkreis) steht in ansicht/notenspiel/ und ansicht/raetsel/mittippen.js.
   Enthält auf oberster Ebene: NOTE_PC, noteMidi, spielInstrument, tonFuer, SPIEL, spielIndex, ktx, tonPuffer, tonSpielen, TOENE_AN, toeneStill.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Instrumente spielen (A23, K26/K27) ----------
   Einzeltöne und Schläge je Instrument liegen unter audio/spiel/ (index.json: je Ton Datei, midi, vorlauf_ms). Sie klingen über Web Audio (mehrere zugleich,
   kleine Verzögerung); fehlt eine Datei oder Web Audio, bleibt es still und nichts bricht. Ton aus: kein Klang, ein Hinweis.
   Melodie spielen (Flöte, Klavier): geführt (die nächste Note leuchtet, ein Tipp oder die Leertaste spielt sie, das Kind bestimmt den Rhythmus) oder frei
   (die Töne der Melodie als Tasten von tief nach hoch, die nächste richtige leuchtet). Danach „Anhören“: das Gespielte noch einmal in derselben Zeit.
   Schlagwerk (Triangel, Tamburin, Kleine Trommel, Becken, Drehorgel): das Notenspiel (notenspielFenster), ohne Scheitern. */
const NOTE_PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11,h:11};
/* MIDI-Nummer einer Note wie 'f#5', 'bb4', 'c5' (rein, in Node testbar) */
function noteMidi(n){const m=/^([a-h])(#|b|is|es)?(-?\d)$/i.exec(String(n||''));if(!m)return null;const a=m[2]==='#'||m[2]==='is'?1:m[2]==='b'||m[2]==='es'?-1:0;return 12*(+m[3]+1)+NOTE_PC[m[1].toLowerCase()]+a}
/* Ton eines Instruments für eine Katalognote: Note plus 12·lage Halbtöne, im Index nach midi gesucht (rein) */
/* Töne eines Instruments im Index: unter seiner id oder in einer Spielart (kontrabass-gezupft, kontrabass-gestrichen); art wird bevorzugt (rein) */
function spielInstrument(I,id,art){const A=I&&I.instrumente;if(!A||!id)return null;if(A[id])return A[id];if(art&&A[id+'-'+art])return A[id+'-'+art];const k=Object.keys(A).find(x=>x.startsWith(id+'-'));return k?A[k]:null}
function tonFuer(ins,note,lage=0){const t=noteMidi(note);if(t==null||!ins||!ins.toene)return null;const ziel=t+12*(lage||0);return Object.values(ins.toene).find(x=>x.midi===ziel)||null}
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
