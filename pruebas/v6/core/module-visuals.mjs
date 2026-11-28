/**
 * MIDI HUD: catálogo de apariencia de los módulos adaptativos de LIVE.
 * Se guarda en song.displaySlots[] para mantener compatibilidad con v2;
 * la sección unificada "Estados y módulos" lo edita en conjunto.
 */
export const MODULE_COLORS=Object.freeze([
  {id:"azul",label:"Azul",hex:"#075eff"},
  {id:"turquesa",label:"Turquesa",hex:"#08b7ae"},
  {id:"naranja",label:"Naranja",hex:"#ff8300"},
  {id:"rojo",label:"Rojo",hex:"#ff071b"},
  {id:"amarillo",label:"Amarillo",hex:"#eac400"},
  {id:"acero",label:"Azul acero",hex:"#536d8a"},
  {id:"oliva",label:"Oliva",hex:"#aaab00"},
  {id:"violeta",label:"Violeta",hex:"#8500ef"},
  {id:"grafito",label:"Grafito",hex:"#4b5056"}
]);
const svg=(body)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+body+'</svg>';
export const MODULE_ICONS=Object.freeze([
  {id:"blank",label:"Sin icono",glyph:"",editorSvg:svg('<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>')},
  {id:"ctl1",label:"CTL1",glyph:"CTL1"},
  {id:"down",label:"Abajo",glyph:"▼"},
  {id:"up",label:"Arriba",glyph:"▲"},
  {id:"volume",label:"Volumen",glyph:"",svg:svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>')},
  {id:"eq",label:"EQ",glyph:"",svg:svg('<path d="M4 3v8m0 4v6M12 3v3m0 4v11M20 3v12m0 4v2M1 11h6m2-5h6m2 9h6"/>')}
]);
// Legacy values are valid for existing libraries only, not selectable.
const LEGACY_ICONS=Object.freeze([
  {id:"sparkle",label:"Brillo",glyph:"✦"},
  {id:"ambient",label:"Ondas",glyph:"≋"},
  {id:"drive",label:"Drive",glyph:"∿"},
  {id:"target",label:"Objetivo",glyph:"◎"},
  {id:"delay",label:"Delay",glyph:"⠿"},
  {id:"boost",label:"Boost",glyph:"▂▅▇"},
  {id:"music",label:"Música",glyph:"♫"},
  {id:"heart",label:"Corazón",glyph:"♥"},
  {id:"power",label:"Encendido",glyph:"⏻"},
  {id:"star",label:"Estrella",glyph:"★"},
  {id:"circle",label:"Círculo",glyph:"●"}
]);
export function moduleIconDefinition(id){return MODULE_ICONS.find(x=>x.id===id)||LEGACY_ICONS.find(x=>x.id===id);}
export function paintModuleIcon(el,id,{editor=false}={}){
 const item=moduleIconDefinition(id);
 const markup=editor?(item?.editorSvg||item?.svg):item?.svg;
 el.textContent=item?.glyph||"";
 if(markup)el.innerHTML=markup;
 el.hidden=!(markup||item?.glyph);
 return !el.hidden;
}
const HEX=/^#[0-9a-fA-F]{6}$/;
function adjust(hex,factor){
 const value=hex.slice(1);
 const channels=[0,2,4].map(n=>parseInt(value.slice(n,n+2),16));
 return "#"+channels.map(c=>Math.max(0,Math.min(255,Math.round(c*factor))).toString(16).padStart(2,"0")).join("");
}
function lighten(hex){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 return "#"+rgb.map(c=>Math.min(255,Math.round(c+(255-c)*.25)).toString(16).padStart(2,"0")).join("");
}
export function validModuleColor(value){return typeof value==="string"&&HEX.test(value);}
export function validModuleIcon(value){return !!moduleIconDefinition(value);}
export function moduleDefaults(index){
 const safe=Number.isInteger(index)&&index>=0?index%MODULE_COLORS.length:0;
 return {color:MODULE_COLORS[safe].hex,icon:"blank"};
}
/** Same chromatic attenuation and contrast as LIVE. */
export function moduleActivityColor(color,muted=false){
 const rgb=color.slice(1).match(/../g).map(channel=>parseInt(channel,16));
 const background=muted?rgb.map(channel=>Math.round(channel*.17+41)):rgb;
 const luminance=background.reduce((sum,channel,i)=>{
  const s=channel/255;
  return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
 },0);
 return {background:'#'+background.map(channel=>channel.toString(16).padStart(2,'0')).join(''),
 foreground:luminance>=Math.sqrt(.05*1.05)-.05?'#000':'#fff'};
}
export function resolveModuleVisual(slot,index){
 const fallback=moduleDefaults(index);
 const color=validModuleColor(slot?.color)?slot.color:fallback.color;
 const icon=validModuleIcon(slot?.icon)?slot.icon:fallback.icon;
 const item=moduleIconDefinition(icon);
 return {color,icon,glyph:item?.glyph??"",hasIcon:!!(item?.glyph||item?.svg),
   light:color,dark:adjust(color,.48),meter:lighten(color),active:moduleActivityColor(color),inactive:moduleActivityColor(color,true)};
}
/** Explicit action category, plus compatibility for existing Tap Tempo modules. */
export function isActionModule(slot){
 return !!slot&&slot.kind!=='expression'&&(slot.stateMode==='action'||slot.action!==false&&
  (slot.action==='tap'||slot.action==='momentary'||/^tap[\s_-]+tempo$/i.test(String(slot.name||'').trim())));
}
export function normalizeSlot(slot,index){
 const style=resolveModuleVisual(slot,index);
 return {...slot,name:typeof slot?.name==="string"?slot.name:"—",
   sub:slot?.deviceTag==null&&slot?.sub==="GT"?"":typeof slot?.sub==="string"?slot.sub:"Sin asignar",
   deviceTag:typeof slot?.deviceTag==="string"?slot.deviceTag:slot?.sub==="GT"?"GT":"",
   kind:slot?.kind==="expression"?"expression":"control",
   ...(slot?.stateMode==null?{}:{stateMode:slot.stateMode}),
   ...(slot?.indicatorId==null?{}:{indicatorId:slot.indicatorId}),
   hidden:slot?.hidden===true,
   rowBreakBefore:slot?.rowBreakBefore===true,
   color:style.color,icon:style.icon};
}
