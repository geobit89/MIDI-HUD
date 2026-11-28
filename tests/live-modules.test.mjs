import test from 'node:test';
import assert from 'node:assert/strict';
import {MODULE_ICONS,moduleDefaults,resolveModuleVisual} from '../core/module-visuals.mjs';
import {renderLiveModules} from '../live/modules-v34.mjs';

// Doble DOM mínimo: comprueba identidad y contenido, no geometría de un navegador.
class Element {
 constructor(doc){this.ownerDocument=doc;this.children=[];this.dataset={};this.attributes={};this.style={setProperty(k,v){this[k]=v;}};}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(k,v){this.attributes[k]=v;}
 querySelector(selector){return this.children.flatMap(x=>typeof x==='object'?[x,x.querySelector(selector)]:[]).find(x=>x?.className?.split(' ').includes(selector.slice(1)))||null;}
 querySelectorAll(){return this.children.flatMap(x=>typeof x==='object'?[...(x.dataset.hudIndex!=null?[x]:[]),...x.querySelectorAll()]:[]);}
}
const document={createElement(){return new Element(document);}};
function view(){return {song:{id:'song',displaySlots:[{name:'Clean',sub:'Twin',kind:'control'},{name:'Morph',sub:'Solo',kind:'expression'},{name:'Oculto',sub:'',hidden:true}]},state:{displayIndex:0,indicators:[]},previewModuleIndex:null};}
test('cambiar estado conserva los nodos y las filas durante LIVE',()=>{
 const grid=new Element(document),vm=view();renderLiveModules(grid,vm);
 const rows=[...grid.children],tiles=grid.querySelectorAll();
 assert.equal(tiles.length,2);assert.equal(tiles[0].attributes['aria-pressed'],'true');
 vm.state.displayIndex=1;renderLiveModules(grid,vm);
 assert.deepEqual(grid.children,rows);assert.equal(grid.querySelectorAll()[0],tiles[0]);
 assert.equal(grid.querySelectorAll()[1],tiles[1]);assert.equal(tiles[1].attributes['aria-pressed'],'false');
 vm.state.indicators=[{displayIndex:1,active:true}];renderLiveModules(grid,vm);assert.equal(tiles[1].attributes['aria-pressed'],'true');
 assert.equal(tiles[1].className,'expression adaptive-expression');
});
test('cambiar de canción reconstruye con los índices originales y sin huecos ocultos',()=>{
 const grid=new Element(document),vm=view();renderLiveModules(grid,vm);const old=grid.children[0];
 vm.song.id='other';vm.song.displaySlots[0].hidden=true;renderLiveModules(grid,vm);
 assert.notEqual(grid.children[0],old);
 assert.deepEqual(grid.querySelectorAll().map(x=>x.dataset.hudIndex),['1']);
 vm.song.displaySlots=[];renderLiveModules(grid,vm);
 assert.equal(grid.children[0].className,'modules-empty');assert.equal(grid.querySelectorAll().length,0);
});
test('Morph sin telemetría no muestra guion ni barra vacía; conserva dos filas 3+2',()=>{
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=Array.from({length:5},(_,i)=>({name:i===4?'Morph':'Estado '+i,sub:'Descripción',kind:i===4?'expression':'control',icon:'blank'}));
 renderLiveModules(grid,vm);
 assert.equal(grid.style.display,'flex');assert.equal(grid.style.flexDirection,'column');
 assert.equal(grid.style.gridTemplateColumns,'none');assert.equal(grid.style.gridTemplateRows,'none');
 assert.deepEqual(grid.children.map(row=>row.children.length),[3,2]);
 assert.ok(grid.children.every(row=>row.style.flex==='1 1 0'&&row.style.minHeight==='0'));
 const morph=grid.querySelectorAll().find(tile=>tile.dataset.hudIndex==='4');
 const details=morph.querySelector('.details'),value=morph.querySelector('.value'),meter=morph.querySelector('.exmeter');
 assert.equal(details.children[0].textContent,'Morph');
 assert.equal(value.hidden,true);assert.equal(value.textContent,'');assert.equal(meter.hidden,true);
 assert.equal(morph.style['--module-width-ratio'],String(2/3));
});
test('Intro y tres expresiones pueden iluminarse juntas conservando las filas y sin porcentaje ficticio',()=>{
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=['Intro','Coro','Morph','Wah','Whammy'].map((name,i)=>({name,sub:'',kind:i>1?'expression':'control'}));
 renderLiveModules(grid,vm);const rows=[...grid.children],tiles=grid.querySelectorAll();
 vm.state.indicators=[2,3,4].map(displayIndex=>({id:'fx-'+displayIndex,active:true,displayIndex}));
 renderLiveModules(grid,vm);
 assert.deepEqual(grid.children,rows);assert.deepEqual(grid.children.map(row=>row.children.length),[3,2]);
 assert.deepEqual(tiles.map(tile=>tile.attributes['aria-pressed']),['true','false','true','true','true']);
 for(const tile of tiles.slice(2)){
  assert.equal(tile.querySelector('.value').hidden,true);assert.equal(tile.querySelector('.exmeter').hidden,true);
 }
 vm.state.indicators[1].active=false;renderLiveModules(grid,vm);
 assert.deepEqual(tiles.map(tile=>tile.attributes['aria-pressed']),['true','false','true','false','true']);
 vm.song.moduleLayout='manual';vm.song.displaySlots[2].rowBreakBefore=true;
 renderLiveModules(grid,vm);assert.deepEqual(grid.children.map(row=>row.children.length),[2,3]);
});
test('capa activa y estado exclusivo mantienen el color; Tap es neutral y el contraste usa cada fondo',()=>{
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=[
  {name:'Clean',color:'#075eff'},
  {name:'Tremolo',color:'#eac400',stateMode:'effect'},
  {name:'Tap Tempo',color:'#ff071b'},
  {name:'Morph',color:'#ffffff',kind:'expression',expressionCC:91}
 ];
 vm.state.indicators=[{id:'tremolo',displayIndex:1,active:true}];
 vm.expressions={91:64};
 renderLiveModules(grid,vm);
 const [clean,effect,tap,expression]=grid.querySelectorAll();
 assert.deepEqual([clean,effect,expression].map(tile=>tile.dataset.activity),['active','active','active']);
 assert.equal(clean.style['--module-bg'],'#075eff');
 assert.equal(clean.style['--module-fg'],'#fff');
 assert.equal(effect.style['--module-fg'],'#000');
 assert.equal(tap.style['--module-bg'],'#ff071b');assert.equal(tap.dataset.activity,'inactive');assert.equal(tap.style['--module-muted-bg'],'#542a2e');
 assert.equal(tap.attributes['aria-pressed'],undefined);
 assert.equal(expression.querySelector('.value').textContent,'50%');
 vm.state.indicators[0].active=false;
 vm.expressions[91]=0;
 renderLiveModules(grid,vm);
 assert.equal(clean.dataset.activity,'active');
 assert.equal(effect.dataset.activity,'inactive');
 assert.equal(effect.style['--module-muted-fg'],'#fff');
 assert.equal(expression.dataset.activity,'inactive');
 assert.equal(expression.querySelector('.value').textContent,'0%');
});

test('LIVE centers device badges and preserves complete GT control glyph',()=>{
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=[{name:'Tremolo',deviceTag:'GT',icon:'ctl1',sub:'GT'},{name:'Clean',deviceTag:'Chocolate Plus',icon:'sparkle',sub:'Twin Clean'}];
 renderLiveModules(grid,vm);
 const [gt,cp]=grid.querySelectorAll();
 assert.equal(gt.querySelector('.module-device').textContent,'GT');
 assert.equal(gt.querySelector('.module-secondary').children[0].textContent,'CTL1');
 assert.equal(cp.querySelector('.module-device').textContent,'CP');
 assert.equal(cp.querySelector('.sub').textContent,'Twin Clean');
 assert.equal(vm.song.displaySlots[1].deviceTag,'Chocolate Plus');
});

test('consulted song mutes every module and hides operational expression values',()=>{
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=[{name:'Clean'},{name:'Morph',kind:'expression',expressionCC:91},{name:'Tap Tempo'}];
 vm.expressions={91:64};vm.state.indicators=[{displayIndex:1,active:true}];vm.active={songId:'active'};vm.isPreview=true;
 renderLiveModules(grid,vm);
 const tiles=grid.querySelectorAll();
 assert.deepEqual(tiles.map(t=>t.dataset.activity),['inactive','inactive','inactive']);
 assert.equal(tiles[1].querySelector('.value').hidden,true);
 vm.active.songId=vm.song.id;vm.isPreview=false;renderLiveModules(grid,vm);
 assert.equal(tiles[0].dataset.activity,'active');assert.equal(tiles[1].querySelector('.value').textContent,'50%');
 assert.equal(tiles[2].dataset.activity,'inactive');
});

test('explicit action remains attenuated even when linked legacy indicator is active',()=>{
 const grid=new Element(document),vm=view();vm.song.displaySlots=[{name:'Reset',kind:'control',stateMode:'action',color:'#075eff'}];vm.state.indicators=[{displayIndex:0,active:true}];renderLiveModules(grid,vm);const tile=grid.querySelectorAll()[0];assert.equal(tile.dataset.momentary,'true');assert.equal(tile.dataset.activity,'inactive');assert.equal(tile.style['--module-muted-bg'],'#2a3954');assert.equal(tile.attributes['aria-pressed'],undefined);
});

test('expression glyph is optional and explicit blank removes it without modifying label or device',()=>{
 const grid=new Element(document),vm=view();vm.song.displaySlots=[{name:'EP-2',sub:'Volumen',kind:'expression',deviceTag:'EXP',expressionCC:7}];renderLiveModules(grid,vm);
 let tile=grid.querySelectorAll()[0];assert.equal(tile.dataset.hasGlyph,'false');
 vm.song.displaySlots[0].icon='up';renderLiveModules(grid,vm);tile=grid.querySelectorAll()[0];assert.equal(tile.querySelector('.exicon').textContent,'▲');
 vm.song.displaySlots[0].icon='blank';renderLiveModules(grid,vm);tile=grid.querySelectorAll()[0];assert.equal(tile.dataset.hasGlyph,'false');assert.equal(tile.querySelector('.exsub').textContent,'Volumen');
});

test('approved icon catalog is universal, blank first and default, legacy explicit preserved',()=>{
 assert.deepEqual(MODULE_ICONS.map(x=>x.id),['blank','ctl1','down','up','volume','eq']);
 for(let i=0;i<12;i++)assert.equal(moduleDefaults(i).icon,'blank');
 for(const kind of ['control','expression'])assert.equal(resolveModuleVisual({kind},0).hasIcon,false);
 assert.equal(resolveModuleVisual({icon:'sparkle'},0).glyph,'✦');
 assert.equal(resolveModuleVisual({icon:'volume'},0).hasIcon,true);
 assert.equal(resolveModuleVisual({icon:'eq'},0).hasIcon,true);
 const grid=new Element(document),vm=view();
 vm.song.displaySlots=[{name:'Estado',icon:'blank'},{name:'Efecto',stateMode:'effect',icon:'blank'},{name:'Expresión',kind:'expression',icon:'blank'}];
 renderLiveModules(grid,vm);
 for(const tile of grid.querySelectorAll()){assert.equal(tile.dataset.hasGlyph,'false');assert.equal(tile.querySelector('.icon-wrap'),null);assert.equal(tile.querySelector('.exicon'),null);}
});
