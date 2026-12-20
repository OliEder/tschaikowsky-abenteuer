"use strict";
/* Die Besetzung (docs/vertonung/besetzung.json): welcher Sprecher mit welcher Stimme, welchem Dienst und welcher Nachbearbeitung vertont wird. */
const{liesJson}=require('./gemeinsam.js');

function lade(p){
  const b=liesJson(p.besetzung);
  return{dienste:b.dienste,sprecher:b.sprecher,stand:b.stand}}

const eintrag=(b,sp)=>b.sprecher[sp]||null;
const dienstVon=(b,sp)=>{const e=eintrag(b,sp);return e&&e.dienst||null};
const kostenJeZeichen=(b,sp)=>{const e=eintrag(b,sp);if(!e)return 0;if(typeof e.kostenJeZeichen==='number')return e.kostenJeZeichen;const d=e.dienst&&b.dienste[e.dienst];return d?d.kostenJeZeichen:0};
/* Was eine Aufnahme über ihre Herstellung festhält: ändert sich das, ist die Aufnahme veraltet (Stimme der Rolle, Dienst, Modell, Nachbearbeitung) */
function einstellung(b,sp){
  const e=eintrag(b,sp);
  if(!e)return null;
  return{dienst:e.dienst,stimme:(e.stimme&&(e.stimme.kennung||e.stimme.name))||null,stimmeName:(e.stimme&&e.stimme.name)||null,modell:e.modell||null,nachbearbeitung:e.nachbearbeitung||{}}}
const gleicheEinstellung=(a,c)=>!!a&&!!c&&a.dienst===c.dienst&&a.stimme===c.stimme&&a.modell===c.modell&&JSON.stringify(a.nachbearbeitung||{})===JSON.stringify(c.nachbearbeitung||{});

module.exports={lade,eintrag,dienstVon,kostenJeZeichen,einstellung,gleicheEinstellung};
