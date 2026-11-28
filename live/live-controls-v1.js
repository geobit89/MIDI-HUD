/* LIVE controls v0.3.1 — visual rehearsal only, no MIDI output.
   Plain browser script: makes clicks visibly respond even when the motor is unavailable. */
(()=>{
  "use strict";
  function context(){
    const api=window.MIDIHUD_LIVE;
    const engine=api?.getEngine?.();
    const library=api?.getLibrary?.();
    if(!engine||!library)return null;
    return {engine,library};
  }
  function previewSong(delta){
    const ctx=context();if(!ctx)return;
    const {engine,library}=ctx;
    const vm=engine.getViewModel();
    const repertoire=library.repertoires.find(x=>x.id===vm.active.repertoireId);
    if(!repertoire?.songIds?.length)return;
    const i=repertoire.songIds.indexOf(vm.song.id);
    const next=repertoire.songIds[i<0?(delta>0?0:repertoire.songIds.length-1):(i+delta+repertoire.songIds.length)%repertoire.songIds.length];
    if(next===vm.active.songId)engine.dispatch({type:"RETURN_TO_ACTIVE"});
    else if(next!==vm.song.id)engine.dispatch({type:"PREVIEW_SONG",songId:next});
  }
  const screen=document.querySelector(".screen");
  const stepView=delta=>screen?.dispatchEvent(new CustomEvent("hud-live-view-step",{detail:delta}));
  let gesture=null,suppressClick=false;
  function blocked(target){return target?.closest?.(".settings,button,input,textarea,select,a,dialog,[contenteditable=true]")||document.querySelector("dialog[open]");}
  screen?.addEventListener("pointerdown",event=>{
    if(gesture&&gesture.id!==event.pointerId){gesture=null;suppressClick=true;return;}
    suppressClick=false;
    if(!event.isPrimary||event.button!==0||blocked(event.target))return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  window.addEventListener("pointermove",event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>18)suppressClick=true;
  });
  window.addEventListener("pointercancel",event=>{if(gesture?.id===event.pointerId){gesture=null;suppressClick=true;}});
  window.addEventListener("pointerup",event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    gesture=null;
    const horizontal=Math.abs(dx),vertical=Math.abs(dy);
    if(Math.max(horizontal,vertical)<48||Math.max(horizontal,vertical)<1.35*Math.min(horizontal,vertical))return;
    suppressClick=true;
    if(document.querySelector("dialog[open]"))return;
    if(horizontal>vertical)previewSong(dx<0?1:-1);
    else stepView(dy<0?1:-1);
  });
  screen?.addEventListener("click",event=>{
    if(suppressClick&&event.detail!==0){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}
  },true);
  window.addEventListener("blur",()=>{gesture=null;suppressClick=false;});
  // Delegación: el motor conserva los módulos al actualizar su estado.
  const grid=document.querySelector(".switch-grid");
  function inspectNode(node){
    const ctx=context();if(!ctx)return;
    const {engine,library}=ctx;
    const vm=engine.getViewModel();
    if(vm.song.id!==vm.active.songId)return;
    if(node.dataset.momentary)return;
    const song=library.songs.find(s=>s.id===vm.song.id);
    const index=Number(node.dataset.hudIndex);
    if(!song||!Number.isInteger(index)||index<0||index>=song.displaySlots.length)return;
    const slot=song.displaySlots[index];
    if(slot.stateMode==='effect'&&slot.kind!=='expression'){engine.dispatch({type:"PREVIEW_EFFECT",index});return;}
    const state=slot.kind==='expression'||slot.stateMode==='manual'?null:library.states.find(s=>s.songId===song.id&&s.displayIndex===index);
    engine.dispatch(state?{type:"PREVIEW_STATE",stateId:state.id}:{type:"PREVIEW_MODULE",index});
  }
  grid?.addEventListener("click",event=>{
    const tile=event.target.closest("[data-hud-index]");
    if(tile&&grid.contains(tile))inspectNode(tile);
  });
  grid?.addEventListener("keydown",event=>{
    if(event.key!=="Enter"&&event.key!==" ")return;
    const tile=event.target.closest("[data-hud-index]");
    if(tile&&grid.contains(tile)){event.preventDefault();inspectNode(tile);}
  });
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
    if(blocked(event.target))return;
    if(event.key==="ArrowLeft"){event.preventDefault();previewSong(-1);}
    else if(event.key==="ArrowRight"){event.preventDefault();previewSong(1);}
    else if(event.key==="ArrowUp"){event.preventDefault();stepView(1);}
    else if(event.key==="ArrowDown"){event.preventDefault();stepView(-1);}
    else if(/^[1-9]$/.test(event.key)){
      const module=grid?.hidden?null:grid?.querySelectorAll("[data-hud-index]")[Number(event.key)-1];
      module?.click();
    }
  });
})();
