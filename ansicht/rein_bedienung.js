"use strict";
/* Reine Hilfen der Bedienung. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Doppelklick-Schutz, Rätsel „Welches Stück passt?“ (Optionen, Mischen), Reiter, Bilder der Gegenstände, Raster der Tasche, Seiten des Notizbuchs.
   Enthält auf oberster Ebene: KLICK_MS, klickDurchgeklickt, mischen, PASST_MIN, passtOptionen, zeigtAnhoeren, reiterWeiter, gegenstandBild, taschenRaster, seitenAufteilen, seitenAusgleichen, teilWorte.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Doppelklick-Schutz (rein, in Node testbar) ---------- */
/* Schließt ein Klick ein Fenster oder tauscht er eine Ansicht aus (Spielerwahl, Karte, Zurück, Gespräch beenden), trifft der zweite Klick eines Doppelklicks
   die Szene dahinter und löst dort einen Ort aus. Verworfen wird deshalb ein Klick auf die Szene oder in ein Fenster (.ov2), wenn der Klick davor höchstens 400 ms zurückliegt,
   fast an derselben Stelle war (24 px), nicht auf der Szene lag und sein Ziel inzwischen aus dem Dokument verschwunden oder gesperrt (inert) ist
   (Notizbuch-Knopf: Das Fenster öffnet sich über der Stelle, der Knopf darunter ist gesperrt, der zweite Klick träfe „Schließen“ oder einen Reiter).
   Spätere oder entferntere Klicks (auch die schnellen Klicks der Tests) und Klicks innerhalb der Szene bleiben unberührt. */
const KLICK_MS=400,KLICK_PX=24;
function klickDurchgeklickt(vorher,jetzt){
  return!!vorher&&!vorher.inSzene&&(!vorher.verbunden||!!vorher.inert)&&jetzt.t-vorher.t>=0&&jetzt.t-vorher.t<KLICK_MS&&Math.hypot(jetzt.x-vorher.x,jetzt.y-vorher.y)<KLICK_PX}

/* ---------- Rätsel „Welches Stück passt?“ (rein, in Node testbar) ---------- */
/* Mischen nach Fisher-Yates; zufall liefert Zahlen in [0,1) und ist in Tests fest vorgegeben. Die Eingabe bleibt unverändert. */
function mischen(liste,zufall=Math.random){
  const a=liste.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a}
/* Welche Klänge das Rätsel anbietet, gemischt: die richtige Melodie (q.passt) und zwei bis drei andere, ähnliche zuerst (aehnlich im Katalog).
   Unbekannte und doppelte Einträge fallen weg; fehlen Klänge, füllt der Katalog auf, aber nur mit Stücken, die das Kind gehört hat (gehoert: Kennung → wahr oder falsch,
   ohne Angabe gilt jedes). Gibt die Kennungen zurück. */
const PASST_MIN=3,PASST_MAX=4;
function passtOptionen(q,melodien,zufall=Math.random,gehoert=()=>true){
  const da=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(melodien,id);
  if(!q||!da(q.passt))throw new Error('Unbekannte Melodie: '+(q&&q.passt));
  const aehnlich=Array.isArray(melodien[q.passt].aehnlich)?melodien[q.passt].aehnlich:[];
  const vorne=l=>[...l.filter(id=>aehnlich.includes(id)),...l.filter(id=>!aehnlich.includes(id))];
  const eigene=[...new Set((Array.isArray(q.optionen)?q.optionen:[]).filter(da))].filter(id=>id!==q.passt);
  let falsch=vorne(eigene);
  if(falsch.length<PASST_MIN-1)falsch=[...falsch,...vorne(Object.keys(melodien).filter(id=>id!==q.passt&&!falsch.includes(id)&&gehoert(id)))].slice(0,PASST_MIN-1);
  falsch=falsch.slice(0,PASST_MAX-1);
  if(!falsch.length)throw new Error('Zu wenige Klänge für das Rätsel');
  return mischen([q.passt,...falsch],zufall)}

/* Zeigt das Notizbuch bei einer Melodie den Anhören-Knopf? Nicht im offenen Rätsel (dort wäre der Klang ohne Notenlesen zu erraten), sonst, wenn es einen Ausschnitt gibt. */
const zeigtAnhoeren=(m,raetselOffen)=>!!m&&!!m.ausschnitt&&!raetselOffen;

/* ---------- Reiter (rein, in Node testbar) ---------- */
/* Pfeiltasten wechseln den Reiter im Kreis, Home und End springen an den Rand; jede andere Taste oder ein unbekannter Reiter ergibt null */
function reiterWeiter(ids,aktuell,taste){
  const n=ids.length,i=ids.indexOf(aktuell);
  if(i<0)return null;
  switch(taste){
    case 'ArrowRight':return ids[(i+1)%n];
    case 'ArrowLeft':return ids[(i-1+n)%n];
    case 'Home':return ids[0];
    case 'End':return ids[n-1];
    default:return null}}

/* ---------- Bilder der Gegenstände, Raster der Tasche, Seiten des Notizbuchs (rein, in Node testbar) ---------- */
/* Bild eines Gegenstands: ein eigenes Feld bild gilt; sonst das Bild des Instruments aus dem Katalog (GEGENSTAENDE[id].instrument → KATALOG.instrumente[…].bild);
   sonst null (der Gegenstand zeigt dann sein Zeichen auf einer Münze). alt ist der Name des Gegenstands. */
function gegenstandBild(G,KAT,id){
  const g=G&&Object.prototype.hasOwnProperty.call(G,id)?G[id]:null;if(!g)return null;
  if(typeof g.bild==='string'&&g.bild)return{src:g.bild,alt:g.name||id};
  const k=g.instrument&&KAT&&KAT.instrumente&&Object.prototype.hasOwnProperty.call(KAT.instrumente,g.instrument)?KAT.instrumente[g.instrument]:null;
  return k&&typeof k.bild==='string'&&k.bild?{src:k.bild,alt:g.name||k.name||id}:null}
/* Raster der Tasche für n Gegenstände auf einer Fläche von b mal h Pixeln: Spalten, Zeilen und Kantenlänge einer Zelle (höchstens max). Wird die Zelle kleiner
   als min, wird nicht weiter verkleinert, sondern in der Fläche gerollt (scrollt). */
function taschenRaster(n,b,h,opt){
  const min=(opt&&opt.min)||92,max=(opt&&opt.max)||150;
  if(!(n>0)||!(b>0)||!(h>0))return{spalten:1,zeilen:0,zelle:max,scrollt:false};
  let best=null;
  for(let c=1;c<=n;c++){const z=Math.ceil(n/c),k=Math.min(b/c,h/z,max);if(!best||k>=best.zelle-1e-9)best={spalten:c,zeilen:z,zelle:k}} // bei Gleichstand mehr Spalten
  if(best.zelle>=min)return{...best,zelle:Math.floor(best.zelle),scrollt:false};
  const c=Math.max(1,Math.min(n,Math.floor(b/min)));
  return{spalten:c,zeilen:Math.ceil(n/c),zelle:Math.floor(Math.min(max,b/c)),scrollt:Math.ceil(n/c)*Math.min(max,b/c)>h+1}}
/* Einträge auf Seiten verteilen: Ein Eintrag kommt auf die Seite, solange passt(teile,erste) „ja“ sagt (erste: es ist noch keine Seite voll). Ein Eintrag,
   der allein nicht passt, bekommt eine eigene Seite; ohne Einträge gibt es eine leere Seite. */
function seitenAufteilen(eintraege,passt){
  if(!eintraege.length)return[[]];
  const out=[];let teile=[];
  for(const x of eintraege){if(teile.length&&!passt([...teile,x],out.length===0)){out.push(teile);teile=[]}teile.push(x)}
  out.push(teile);return out}

/* Die letzte Doppelseite eines Abschnitts gleichmäßig füllen: Die Einträge der letzten d Seiten (S: Seiten, jede eine Liste von Einträgen) werden zur Hälfte
   auf die linke, zur Hälfte auf die rechte Seite gelegt, statt links alles und rechts wenig oder nichts. ok(teile,i) sagt, ob die Einträge auf Seite i passen;
   passt es nicht, bleibt alles, wie es war. d=1 (eine Seite) ändert nichts. (rein) */
function seitenAusgleichen(S,ok,d=2){
  const n=S.length;if(d!==2||n<1)return S;
  const von=n-((n-1)%2+1),alle=S.slice(von).flat();if(alle.length<2)return S;
  const k=Math.ceil(alle.length/2),neu=[alle.slice(0,k),alle.slice(k)];
  if(ok&&!(ok(neu[0],von)&&ok(neu[1],von+1)))return S;
  return[...S.slice(0,von),...neu]}
/* Wie viele Wörter (1 bis n) passen noch? Größtes k mit passt(k), 0 wenn schon eines nicht passt (Halbieren, passt wächst nicht mit k). (rein) */
function teilWorte(n,passt){let a=0,b=n;while(a<b){const m=Math.ceil((a+b)/2);if(passt(m))a=m;else b=m-1}return a}

