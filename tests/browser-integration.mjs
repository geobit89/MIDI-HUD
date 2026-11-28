import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HUD_PLAYWRIGHT||'playwright');
const server=spawn(process.env.HUD_PYTHON||(process.platform==='win32'?'python':'python3'),['-m','http.server','8766'],{stdio:'ignore'});
let serverError;server.on('error',error=>{serverError=error;});
let browser;
try{
 for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:8766/');break;}catch{await new Promise(r=>setTimeout(r,100));}}
 if(serverError)throw serverError;
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.HUD_CHROMIUM?{executablePath:process.env.HUD_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**',route=>route.abort());
 // All navigation actions now live inside the global Editor menu.
 async function editorMenuAction(selector){
  const menu=page.locator('#editorMenu');
  if(!await menu.evaluate(el=>el.open))await menu.locator('summary').click();
  assert.equal(await menu.evaluate(el=>el.open),true);
  const action=menu.locator(selector);
  await action.waitFor({state:'visible'});
  await action.click();
 }
 await page.goto('http://127.0.0.1:8766/editor/v3.html');
 await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 assert.equal(await page.locator('#cloudSync').isVisible(),false);
 assert.equal(await page.locator('#midiLinkBtn').count(),0);
 await editorMenuAction('#editorHistoryOpen');
 assert.equal(await page.locator('#editorHistory').isVisible(),true);
 await page.locator('#editorHistoryClose').click();
 await editorMenuAction('#settingsLink');
 await page.waitForFunction(()=>!!window.MIDIHUD_LIVE);
 await page.getByRole('dialog',{name:'AJUSTES'}).waitFor({state:'visible'});
 await page.goto('http://127.0.0.1:8766/editor/v3.html');await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 await page.locator('#songHeading').click();await page.locator('#songTitle').fill('Borrador recuperable');
 await page.locator('#songTitle').press('Enter');assert.equal(await page.locator('#songHeading').innerText(),'Borrador recuperable');
 assert.equal(await page.locator('[data-tab]').count(),3);
 assert.equal(await page.locator('#editorNotice').isVisible(),false);
 assert.equal(await page.locator('#saveAll').getAttribute('data-state'),'pending');
 for(const tab of ['states','sheet','midi'])await page.locator('[data-tab="'+tab+'"]').click();
 assert.equal(await page.locator('#songTitle').inputValue(),'Borrador recuperable');
 assert.equal(await page.evaluate(()=>MIDIHUD_EDITOR.getLibrary().songs.some(s=>s.title==='Borrador recuperable')),false);
 await page.reload();await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 assert.equal(await page.locator('#songTitle').inputValue(),'Borrador recuperable');
 await editorMenuAction('#liveLink');
 await page.getByRole('button',{name:'Seguir editando',exact:true}).click();
 assert.equal(await page.locator('dialog[open]').count(),0);
 await page.locator('#songHeading').click();await page.locator('#songTitle').fill('Prueba integrada iPhone');await page.locator('#saveAll').click();
 await page.waitForFunction(()=>!window.MIDIHUD_EDITOR.hasDraft());
 await page.reload();await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 assert.equal(await page.locator('#songTitle').inputValue(),'Prueba integrada iPhone');
 await page.locator('#songHeading').click();await page.locator('#songTitle').fill('Salida sin publicar');
 await editorMenuAction('#liveLink');
 await page.getByRole('button',{name:'Salir sin confirmar',exact:true}).click();
 await page.waitForURL(/\/v03\.html(?:\?|$)/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('hudLibraryV34')).songs.some(s=>s.title==='Salida sin publicar')),false);
 await page.goto('http://127.0.0.1:8766/editor/v3.html');await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 assert.equal(await page.locator('#songTitle').inputValue(),'Salida sin publicar');
 await editorMenuAction('#liveLink');
 await page.getByRole('button',{name:'Guardar y salir',exact:true}).click();
 await page.waitForURL(/\/v03\.html(?:\?|$)/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('hudLibraryV34')).songs.some(s=>s.title==='Salida sin publicar')),true);
 await page.goto('http://127.0.0.1:8766/editor/v3.html');await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 await page.locator('#libraryToggle').click();await page.locator('#repAdd').click();await page.locator('#repNameInput').fill('Domingo');await page.locator('#repFormSubmit').click();
 await page.locator('#startAddSongs').click();
 await page.locator('#pickerResults .lib-picker-row:not(:disabled)').nth(1).click();
 await page.locator('#pickerResults .lib-picker-row:not(:disabled)').first().click();
 assert.equal(await page.locator('#confirmAddSongs').innerText(),'Añadir (2)');
 await page.locator('#pickerSearch').fill('zzz sin resultados');assert.equal(await page.locator('#confirmAddSongs').innerText(),'Añadir (2)');
 await page.locator('#pickerSearch').fill('');await page.locator('#confirmAddSongs').click();
 assert.equal(await page.locator('#songList .song-row').count(),2);
 await page.locator('#libraryClose').click();
 await page.locator('[data-tab="sheet"]').click();
 await page.locator('#songToneSummaryEdit').click();await page.locator('#songTone').fill('G');await page.locator('#songTone').press('Enter');
 await page.locator('#leadText').fill('A - Intro\n| I | V | vi | IV |');await page.locator('#sheetNewOpen').click();await page.locator('#newVariantName').fill('Grados');await page.locator('#leadNotation').selectOption('grados');await page.locator('#versionNew').click();await page.locator('#saveAll').click();
 await page.waitForFunction(()=>window.MIDIHUD_EDITOR.getLibrary().songs.some(s=>s.leadSheets?.some(v=>v.name==='Grados')));
 await mkdir('build/browser',{recursive:true});await page.screenshot({path:'build/browser/editor-portrait.png',fullPage:true});
 await editorMenuAction('#liveLink');await page.waitForFunction(()=>!!window.MIDIHUD_LIVE);
 assert.equal(await page.locator('.topbar .key').innerText(),'G');
 const before=await page.evaluate(()=>MIDIHUD_LIVE.getEngine().getViewModel());
 await page.evaluate(()=>{const library=JSON.parse(localStorage.getItem('hudLibraryV34'));library.songs[0].title='Cambio remoto';localStorage.setItem('hudLibraryV34',JSON.stringify(library));window.dispatchEvent(new Event('storage'));});
 assert.deepEqual(await page.evaluate(()=>MIDIHUD_LIVE.getEngine().getViewModel()),before);
 await page.screenshot({path:'build/browser/live-portrait.png',fullPage:true});
 await page.setViewportSize({width:844,height:390});await page.screenshot({path:'build/browser/live-landscape.png',fullPage:true});
 // Exercise the real catalogue menu and native confirmation in the browser.
 await page.goto('http://127.0.0.1:8766/editor/v3.html');await page.waitForFunction(()=>!!window.MIDIHUD_EDITOR);
 await page.setViewportSize({width:390,height:844});
 await page.locator('#libraryToggle').click();await page.locator('#libraryRepertoire').click();
 const row=page.locator('#masterResults .song-row').first();
 const name=await row.locator(':scope > button').innerText();
 await row.locator('summary').click();
 for(const action of ['Editar','Historial','Archivar','Eliminar']){
  const control=row.getByRole('button',{name:action,exact:true});
  assert.equal(await control.locator('svg').count(),1);
  assert.equal(await control.locator('svg').getAttribute('aria-hidden'),'true');
  assert.equal(await control.locator('svg').isVisible(),true);
 }
 await row.getByRole('button',{name:'Editar',exact:true}).click();
 assert.equal(await page.locator('#songHeading').innerText(),name);
 await page.locator('#libraryToggle').click();
 const item=page.locator('#masterResults .song-row').filter({has:page.getByRole('button',{name,exact:true})}).first();
 await item.locator('summary').click();await item.getByRole('button',{name:'Eliminar',exact:true}).click();
 assert.equal(await page.locator('#deleteSongDialog').isVisible(),true);
 await page.locator('#deleteSongCancel').click();
 assert.equal(await item.count(),1);
 const beforeDelete=await page.evaluate(()=>MIDIHUD_EDITOR.getLibrary().songs.length);
 await item.locator('summary').click();await item.getByRole('button',{name:'Eliminar',exact:true}).click();
 await page.locator('#deleteSongConfirm').click();
 assert.equal(await page.locator('#deleteSongDialog').isVisible(),false);
 assert.equal(await page.evaluate(()=>MIDIHUD_EDITOR.getLibrary().songs.length),beforeDelete);
 await page.locator('#saveAll').click();await page.waitForFunction(()=>!MIDIHUD_EDITOR.hasDraft());
 assert.equal(await page.evaluate(()=>MIDIHUD_EDITOR.getLibrary().songs.length),beforeDelete-1);
 // Visual States: exclusive selection and contextual actions.
 await page.locator('[data-tab="states"]').click();
 const stateGrid=page.locator('#moduleGrid');
 assert.equal(await page.title(),'MIDI HUD · Editor');
 const assertStatesWidth=async()=>{
  const sizes=await page.evaluate(()=>({workspace:document.querySelector('.workspace').getBoundingClientRect().width,main:document.querySelector('.workspace>.main').getBoundingClientRect().width}));
  assert.ok(Math.abs(sizes.workspace-sizes.main)<=1,JSON.stringify(sizes));
 };
 await page.setViewportSize({width:737,height:893});
 await assertStatesWidth();
 await page.screenshot({path:'build/browser/states-editor-width737.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 await assertStatesWidth();
 await stateGrid.locator('.module-select-tile:visible').first().click();
 assert.equal(await stateGrid.locator('[data-activity="active"]').count(),1);
 assert.equal(await page.locator('#moduleEditOpen').isVisible(),true);
 assert.equal(await page.locator('#moduleEditOpen + #moduleAddOpen').count(),1);
 assert.equal(await page.locator('#moduleEditOpen svg').count(),1);
 await page.locator('#moduleEditOpen').click();
 assert.equal(await page.locator('#moduleSettingsDialog').isVisible(),true);
 assert.equal(await page.locator('#modulePalette button').count(),10);
 assert.equal(await page.locator('#stateAdvanced').isVisible(),false);
 const visibleSwitch=page.locator('#moduleVisible');
 const initialSwitch=page.locator('#stateMakeInitial');
 for(const [width,height] of [[320,568],[390,844],[535,837],[844,390]]){
  await page.setViewportSize({width,height});
  const bounds=await page.locator('#moduleSettingsDialog').evaluate(dialog=>{
   const track=dialog.querySelector('#moduleVisible'),initial=dialog.querySelector('#stateMakeInitial');
   const css=getComputedStyle(track),knob=getComputedStyle(track,'::after'),a=track.getBoundingClientRect(),b=initial.getBoundingClientRect();
   return {width:a.width,height:a.height,initialWidth:b.width,initialHeight:b.height,left:parseFloat(knob.left),knobWidth:parseFloat(knob.width),fits:dialog.scrollWidth<=dialog.clientWidth+1,appearance:css.appearance};
  });
  assert.equal(bounds.width,44,JSON.stringify(bounds));assert.equal(bounds.height,25,JSON.stringify(bounds));
  assert.equal(bounds.width,bounds.initialWidth);assert.equal(bounds.height,bounds.initialHeight);
  assert.ok(bounds.left>=0&&bounds.left+bounds.knobWidth<=bounds.width,JSON.stringify(bounds));
  assert.ok(bounds.fits,JSON.stringify({width,height,bounds}));
 }
 await page.setViewportSize({width:390,height:844});
 const wasVisible=await visibleSwitch.isChecked();
 await visibleSwitch.click();assert.equal(await visibleSwitch.isChecked(),!wasVisible);
 await visibleSwitch.click();assert.equal(await visibleSwitch.isChecked(),wasVisible);
 assert.equal(await initialSwitch.getAttribute('role'),'switch');
 await page.locator('#modulePalette button').last().click();
 assert.equal(await page.locator('#customColorDialog').isVisible(),true);
 await page.locator('#customHex').fill('#1a2b3c');await page.locator('#customColorCancel').click();
 assert.equal(await page.locator('#customColorDialog').isVisible(),false);
 await page.locator('#moduleSettingsClose').click();
 const second=stateGrid.locator('.module-select-tile:visible').nth(1);
 if(await second.count()){
  await second.click();
  assert.equal(await stateGrid.locator('[data-activity="active"]').count(),1);
  assert.equal(await second.getAttribute('aria-pressed'),'true');
  assert.equal(await second.locator('.tile-symbol').count(),0);
 }
 await page.locator('#moduleAddOpen').click();
 assert.equal(await page.locator('#moduleAddDialog .type-icon svg').count(),4);
 assert.equal(await page.locator('#moduleActionAdd').isVisible(),true);
 await page.screenshot({path:'build/browser/states-add-dialog.png',fullPage:true});
 await page.locator('#moduleEffectAdd').click();
 assert.equal(await page.locator('#moduleSettingsDialog').isVisible(),true);
 await page.locator('#moduleName').fill('Delay de prueba');
 for(const [width,height] of [[620,897],[390,844],[320,568],[844,390]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(()=>{const d=document.querySelector('#moduleSettingsDialog'),r=d.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1;});
  assert.equal(await page.locator('#moduleActivation').isVisible(),true);
  const frame=await page.locator('#moduleSettingsDialog').evaluate(d=>{const r=d.getBoundingClientRect(),head=d.querySelector('.dialog-heading').getBoundingClientRect(),body=d.querySelector('#moduleSettingsBody'),foot=d.querySelector('.dialog-actions').getBoundingClientRect(),b=body.getBoundingClientRect();return {outer:r.bottom<=innerHeight+1&&r.top>=0,head:head.top>=r.top&&head.bottom<=b.top+1,foot:foot.bottom<=r.bottom+1&&foot.top>=b.bottom-1,scroll:getComputedStyle(body).overflowY,outerScroll:d.scrollHeight<=d.clientHeight+1};});
  assert.ok(frame.outer&&frame.head&&frame.foot&&frame.outerScroll&&frame.scroll==='auto',JSON.stringify(frame));
  assert.equal(await page.locator('#moduleIconField').isVisible(),true);
  assert.deepEqual(await page.locator('#moduleIconGrid button').evaluateAll(buttons=>buttons.map(b=>b.dataset.icon)),['blank','ctl1','down','up','volume','eq']);
 }
 await page.locator('#kindExpression').click();
 assert.equal(await page.locator('#moduleIconGrid').isVisible(),true);
 await page.locator('#moduleSettingsBody').evaluate(b=>{b.scrollTop=b.scrollHeight;});
 assert.ok(await page.locator('#moduleSettingsClose').evaluate(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1;}));
 await page.locator('#moduleSettingsBody').evaluate(b=>{b.scrollTop=0;});
 assert.equal(await page.locator('#moduleIconGrid [data-icon="blank"]').getAttribute('aria-pressed'),'true');
 await page.locator('#moduleIconGrid [data-icon="up"]').click();assert.equal(await page.locator('#settingsGlyph').textContent(),'▲');
 await page.locator('#moduleIconGrid [data-icon="volume"]').click();assert.equal(await page.locator('#settingsGlyph svg').count(),1);
 await page.locator('#moduleIconGrid [data-icon="blank"]').click();assert.equal(await page.locator('#settingsGlyph').isHidden(),true);
 await page.locator('#kindEffect').click();await page.setViewportSize({width:390,height:844});
 await page.locator('#moduleSettingsClose').click();
 assert.equal(await stateGrid.locator('[data-activity="active"]').count(),1);
 await page.locator('#moduleDeleteSelected').click();
 assert.doesNotMatch(await page.locator('#moduleDeleteDialog').innerText(),/disquete global/i);
 await page.locator('#moduleDeleteConfirm').click();
 assert.equal(await stateGrid.locator('[data-activity="active"]').count(),0);
 assert.equal(await page.locator('#moduleDeleteSelected').isVisible(),false);
 assert.equal(await page.locator('#moduleEditOpen').isVisible(),false);
 await page.locator('#moduleLayoutOpen').click();assert.equal(await page.locator('#moduleLayoutDialog').isVisible(),true);
 assert.ok(await page.locator('#layoutPreview .layout-tile').count()>0);
 await page.screenshot({path:'build/browser/states-layout-dialog.png',fullPage:true});
 await page.locator('#moduleLayoutClose').click();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),true);
 await page.screenshot({path:'build/browser/states-editor-portrait.png',fullPage:true});
 await page.setViewportSize({width:844,height:390});
 // Validate actual panel and controls, not merely an overflow:hidden document.
 const geometry=await page.evaluate(()=>{
  const box=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight};};
  return {viewport:innerHeight,root:document.documentElement.scrollHeight,body:box('body'),container:box('.container'),main:box('.main'),panel:box('[data-panel="states"]'),grid:box('#moduleGrid'),toolbar:box('[data-panel="states"] .module-toolbar')};
 });
 console.log('Landscape geometry:',JSON.stringify(geometry));
 assert.ok(geometry.root<=geometry.viewport+1&&geometry.main.bottom<=geometry.viewport+1&&geometry.panel.bottom<=geometry.main.bottom+1&&geometry.grid.height>0&&geometry.grid.bottom<=geometry.panel.bottom+1,JSON.stringify(geometry));
 await assertStatesWidth();
 await page.screenshot({path:'build/browser/states-editor-landscape.png',fullPage:true});
 // Lead Sheet must fit the real viewport; long text and preview scroll inside.
 await page.locator('[data-tab="sheet"]').click();
 for(const [width,height] of [[1600,900],[1366,768],[1024,600],[844,390]]){
  await page.setViewportSize({width,height});
  const layout=await page.evaluate(()=>{
   const box=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,overflow:getComputedStyle(el).overflowY};};
   return {root:document.documentElement.scrollHeight,viewport:innerHeight,main:box('.main'),panel:box('[data-panel="sheet"]'),workspace:box('#sheetWorkspace'),left:box('#sheetWorkspace>.sheet-card:first-child'),right:box('#sheetWorkspace>.sheet-card:last-child'),text:box('#leadText'),preview:box('#leadPreview')};
  });
  console.log('Lead Sheet geometry:',JSON.stringify({width,height,layout}));
  assert.ok(layout.root<=height+1&&layout.main.bottom<=height+1&&layout.panel.bottom<=layout.main.bottom+1&&layout.workspace.bottom<=layout.panel.bottom+1,JSON.stringify(layout));
  assert.ok(layout.left.right<=layout.right.left&&layout.left.height>0&&Math.abs(layout.left.height-layout.right.height)<2&&layout.preview.height>0,JSON.stringify(layout));
  assert.ok(['auto','scroll'].includes(layout.text.overflow)&&['auto','scroll'].includes(layout.preview.overflow),JSON.stringify(layout));
  if(height>=600)assert.ok(layout.text.bottom<=layout.left.bottom+1&&layout.preview.bottom<=layout.right.bottom+1&&layout.text.height>=80,JSON.stringify(layout));
  if(width===1366)await page.screenshot({path:'build/browser/lead-sheet-desktop.png',fullPage:true});
 }
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('#sheetTextTab').isVisible(),true);
 await page.locator('#sheetPreviewTab').click();
 assert.equal(await page.locator('#leadPreview').isVisible(),true);
 assert.equal(await page.locator('#leadText').isVisible(),false);
 await page.locator('#sheetTextTab').click();
 assert.equal(await page.locator('#leadText').isVisible(),true);
 for(const [width,height] of [[390,844],[390,650],[320,568]]){
  await page.setViewportSize({width,height});
  const mobile=await page.evaluate(()=>{const root=document.documentElement,card=document.querySelector('#sheetWorkspace>.sheet-card'),text=document.querySelector('#leadText');return {root:root.scrollHeight,card:card.getBoundingClientRect().bottom,text:text.getBoundingClientRect().height};});
  assert.ok(mobile.root<=height+1&&mobile.card<=height+1&&mobile.text>=80,JSON.stringify({width,height,mobile}));
 }
 await page.setViewportSize({width:390,height:650});
 await page.locator('[data-tab="states"]').click();
 const stateCount=await page.locator('#moduleGrid .module-select-tile:visible').count();
 await page.locator('[data-tab="midi"]').click();
 assert.equal(await page.locator('#midiAdvancedOpen,#midiAdvancedDialog').count(),0);
 assert.equal(await page.locator('#legacyMidiCompatibility').isHidden(),true);
 assert.equal(await page.locator('#legacyMidiCompatibility').getAttribute('inert'),'');
 assert.equal(await page.getByText('Rompecabezas MIDI',{exact:true}).count(),0);
 const preset=await page.locator('.preset-card').evaluate(p=>{const r=p.getBoundingClientRect(),label=p.querySelector('strong').getBoundingClientRect(),v=p.querySelector('.preset-values').getBoundingClientRect();return {height:r.height,inline:Math.abs(label.top+label.height/2-v.top-v.height/2)<3,overflow:p.scrollWidth>p.clientWidth+1};});
 assert.ok(preset.height<=44&&preset.inline&&!preset.overflow,JSON.stringify(preset));
 const midiCount=await page.locator('#midiModuleSelection .module-select-tile:visible').count();
 assert.ok(midiCount>=Math.min(2,stateCount),JSON.stringify({stateCount,midiCount}));
 await page.setViewportSize({width:390,height:844});
 await page.locator('#midiModuleSelection .module-select-tile:visible').first().click();
 await page.locator('#midiModuleEdit').click();
 for(const [width,height] of [[1366,768],[390,844],[320,568],[844,390],[390,320]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(()=>{const d=document.querySelector('#midiModuleDialog'),r=d.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&d.scrollWidth<=d.clientWidth+1;});
  assert.equal(await page.locator('#midiModuleX').isVisible(),true);
  await page.locator('#midiCCDisplay').click();
  await page.waitForFunction(()=>{const d=document.querySelector('#midiModuleDialog').getBoundingClientRect(),r=document.activeElement.getBoundingClientRect();return r.top>=d.top&&r.bottom<=d.bottom+1&&r.left>=d.left&&r.right<=d.right+1;});
  await page.locator('#midiDraftCC').press('Enter');
 }
 await page.locator('#midiModuleX').click();

 assert.deepEqual(errors,[]);
 console.log('Browser integration passed: global menu (LIVE, Ajustes, Historial), song identification, three tabs, draft reload, three exit choices, global save/reload, empty playlist, shared song, degree variant/key, LIVE snapshot, portrait/landscape, no JavaScript errors.');
}finally{await browser?.close();server.kill();}
