"use strict";
/* Tonarbeit mit ffmpeg: messen (Lautheit, Spitze, Stille), Format und Zielpegel der vorhandenen Aufnahmen, Nachbearbeitung eines heruntergeladenen Stücks. */
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const{ffmpeg,ffprobe,liesJson,schreibeJson}=require('./gemeinsam.js');

/* Lautheit (integriert, LUFS), Lautheitsumfang, echte Spitze (dBTP) */
function messeLautheit(datei){
  const r=ffmpeg(['-nostats','-i',datei,'-af','ebur128=peak=true','-f','null','-'],{fehlerOk:true});
  const s=String(r.stderr),teil=s.slice(s.lastIndexOf('Summary:'));
  const zahl=re=>{const m=re.exec(teil);return m?parseFloat(m[1]):null};
  return{lufs:zahl(/I:\s+(-?[\d.]+|-inf)\s+LUFS/),lra:zahl(/LRA:\s+(-?[\d.]+)\s+LU/),spitze:zahl(/Peak:\s+(-?[\d.]+|-inf)\s+dBFS/)}}

/* Stille: Folgen unter dem Schwellwert; vorn, hinten und in der Mitte getrennt */
function messeStille(datei,dauer,schwelle=-40,mind=0.5){
  const r=ffmpeg(['-nostats','-i',datei,'-af','silencedetect=n='+schwelle+'dB:d='+mind,'-f','null','-'],{fehlerOk:true});
  const s=String(r.stderr),starts=[...s.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map(m=>+m[1]),ends=[...s.matchAll(/silence_end:\s*(-?[\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({ende:+m[1],dauer:+m[2]}));
  const folgen=starts.map((a,i)=>({von:Math.max(0,a),bis:ends[i]?ends[i].ende:dauer,dauer:ends[i]?ends[i].dauer:dauer-a}));
  const vorn=folgen.find(f=>f.von<0.05),hinten=folgen.find(f=>f.bis>=dauer-0.05&&f.von>0.05);
  const mitte=folgen.filter(f=>f!==vorn&&f!==hinten);
  return{vorn:vorn?vorn.dauer:0,hinten:hinten?hinten.dauer:0,mitte}}

/* Format und Zielpegel der vorhandenen Aufnahmen unter audio/vo: häufigstes Format, mittlere Lautheit. Ergebnis wird gemerkt (ziel-lautheit.json). */
function zielwerte(p,neu=false){
  const dateien=fs.existsSync(p.vo)?fs.readdirSync(p.vo).filter(f=>f.endsWith('.mp3')).sort():[];
  const z=liesJson(p.ziel,null);
  if(!neu&&z&&z.anzahl===dateien.length&&z.vo===p.vo)return z;
  const formate={},lufs=[],spitzen=[];
  for(const f of dateien){
    const d=path.join(p.vo,f),i=ffprobe(d),k=[Math.round(i.kbit/8)*8,i.hz,i.kanaele].join('|');
    formate[k]=(formate[k]||0)+1;
    if(i.dauer>=0.6){const m=messeLautheit(d);if(m.lufs!==null&&isFinite(m.lufs)&&m.lufs>-60){lufs.push(m.lufs);if(m.spitze!==null&&isFinite(m.spitze))spitzen.push(m.spitze)}}}
  const haeufig=Object.entries(formate).sort((a,b)=>b[1]-a[1])[0];
  if(!haeufig)throw new Error('Keine Aufnahmen unter '+p.vo+': Zielpegel und Format nicht messbar.');
  const[kbit,hz,kan]=haeufig[0].split('|').map(Number);
  const mittel=lufs.reduce((a,b)=>a+b,0)/lufs.length,sortiert=[...lufs].sort((a,b)=>a-b);
  const ergebnis={vo:p.vo,anzahl:dateien.length,gemessen:lufs.length,format:{kbit:kbit||64,hz,kanaele:kan,verteilung:formate},
    lufs:Math.round(mittel*10)/10,lufsMedian:Math.round(sortiert[Math.floor(sortiert.length/2)]*10)/10,lufsStreuung:Math.round((sortiert[sortiert.length-1]-sortiert[0])*10)/10,
    spitzeMittel:spitzen.length?Math.round(spitzen.reduce((a,b)=>a+b,0)/spitzen.length*10)/10:null};
  schreibeJson(p.ziel,ergebnis);
  return ergebnis}

/* Python mit den nötigen Paketen finden (VERTONUNG_PYTHON, sonst python3); null, wenn nichts passt */
function python(pakete){
  const kandidaten=[process.env.VERTONUNG_PYTHON,'python3'].filter(Boolean);
  for(const py of kandidaten){
    const r=cp.spawnSync(py,['-I','-c',pakete.map(x=>'import '+x).join(';')],{encoding:'utf8',cwd:os.tmpdir()});
    if(!r.error&&r.status===0)return py}
  return null}

/* Nachbearbeitung nach Besetzung: Formanten/Tonhöhe (Python, WORLD), Tempo (atempo), Stille kürzen, Lautheit angleichen, kodieren wie die vorhandenen Dateien */
function bearbeite(eingang,aus,nachbearbeitung,ziel,opt={}){
  const nb=nachbearbeitung||{},tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vertonung-')),log={};
  try{
    let quelle=eingang;
    if(nb.formanten||nb.halbtoene){
      const py=python(['numpy','soundfile','pyworld']);
      if(!py)throw new Error('Diese Rolle braucht Formanten- oder Tonhöhenverschiebung (nachbearbeitung in der Besetzung): Python mit numpy, soundfile und pyworld fehlt (VERTONUNG_PYTHON setzen, siehe docs/vertonung/README.md).');
      const roh=path.join(tmp,'roh.wav'),welt=path.join(tmp,'welt.wav');
      ffmpeg(['-i',eingang,'-ac','1','-ar','44100',roh]);
      const r=cp.spawnSync(py,['-I',path.join(__dirname,'formanten.py'),roh,welt,String(nb.halbtoene||0),String(nb.formanten||0)],{encoding:'utf8',cwd:os.tmpdir()});
      if(r.status!==0)throw new Error('formanten.py: '+(r.stderr||'').trim().split('\n').slice(-3).join(' '));
      quelle=welt;log.formanten=nb.formanten||0;log.halbtoene=nb.halbtoene||0}
    const filter=[];
    if(nb.tempo&&nb.tempo!==1){filter.push('atempo='+nb.tempo);log.tempo=nb.tempo}
    const vorn=opt.vornMs||90,hinten=opt.hintenMs||150,s=opt.schwelle||-50;
    filter.push('silenceremove=start_periods=1:start_threshold='+s+'dB:start_silence='+vorn/1000+':start_duration=0.02',
      'areverse','silenceremove=start_periods=1:start_threshold='+s+'dB:start_silence='+hinten/1000+':start_duration=0.02','areverse');
    const stufe1=path.join(tmp,'stufe1.wav');
    ffmpeg(['-i',quelle,'-ac','1','-af',filter.join(','),'-c:a','pcm_f32le',stufe1]);
    const m1=messeLautheit(stufe1);
    let gain=0;
    if(m1.lufs!==null&&isFinite(m1.lufs)&&m1.lufs>-60&&ziel.lufs!==undefined){gain=Math.max(-20,Math.min(20,ziel.lufs-m1.lufs))}
    else log.lautheit='zu leise oder zu kurz zum Messen: nicht angeglichen';
    log.gain=Math.round(gain*10)/10;log.lufsVorher=m1.lufs;
    const f=ziel.format;
    ffmpeg(['-i',stufe1,'-af','volume='+gain+'dB,alimiter=limit=0.944:attack=3:release=40:level=0','-ac',String(f.kanaele||1),'-ar',String(f.hz||44100),'-c:a','libmp3lame','-b:a',(f.kbit||64)+'k','-map_metadata','-1',aus]);
    return log}
  finally{fs.rmSync(tmp,{recursive:true,force:true})}}

module.exports={messeLautheit,messeStille,zielwerte,bearbeite,python};
