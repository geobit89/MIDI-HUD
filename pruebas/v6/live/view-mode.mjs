const modes = ['sheet','full','states'];
const preference = 'hudLiveViewMode';

export function installLiveViewMode(screen, storage, refitSheet) {
  const sheet=screen.querySelector('.lead-sheet'),modules=screen.querySelector('.switch-grid');
  let index=1;
  try { const saved=modes.indexOf(storage.getItem(preference));if(saved>=0)index=saved; } catch {}
  function render(){
    const mode=modes[index];
    screen.dataset.viewMode=mode;
    sheet.hidden=mode==='states';modules.hidden=mode==='sheet';
    if(!sheet.hidden)refitSheet();
  }
  function move(delta){
    const next=Math.max(0,Math.min(modes.length-1,index+delta));
    if(next===index)return;
    index=next;render();
    try{storage.setItem(preference,modes[index]);}catch{}
  }
  // One preference for all songs. No engine action changes the view mode.
  screen.addEventListener('hud-live-view-step',event=>move(event.detail));
  render();
}
