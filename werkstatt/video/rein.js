"use strict";
/* Reine Rechenteile der Videowerkstatt (laufen in Node und im Browser) */
const Video=(()=>{
  /* Nummer des Bildes einer Folge nach ms Spielzeit; bleibt auf dem letzten Bild stehen */
  const bildNr=(ms,fps,n)=>Math.max(0,Math.min(n-1,Math.floor(ms*fps/1000)));
  const dauer=(fps,n)=>n*1000/fps;
  const fertig=(ms,fps,n)=>ms>=dauer(fps,n);
  const kb=b=>b>=1048576?(b/1048576).toFixed(2).replace('.',',')+' MB':Math.round(b/1024)+' KB';
  const bitrate=(bytes,sek)=>Math.round(bytes*8/sek/1000);
  /* Bildrate aus Zeitstempeln (ms) der gezeigten Bilder */
  const rate=t=>t.length<2?0:(t.length-1)*1000/(t[t.length-1]-t[0]);
  /* Entpackter Speicher einer Bildfolge (RGBA) in Bytes */
  const speicher=(b,h,n)=>b*h*4*n;
  /* Abbildung Video -> Szene aus der Messung (Ähnlichkeitsabbildung in Pixeln der Szene 1280x714) als Prozentwerte für CSS */
  const ausgleich=(s,tx,ty,sb=1280,sh=714)=>`translate(${(tx/sb*100).toFixed(3)}%,${(ty/sh*100).toFixed(3)}%) scale(${s})`;
  return{bildNr,dauer,fertig,kb,bitrate,rate,speicher,ausgleich};
})();
if(typeof module!=='undefined')module.exports=Video;
