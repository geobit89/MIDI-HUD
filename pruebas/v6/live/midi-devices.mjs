import {createBrowserMidiSession} from '../core/midi-session-browser.mjs';
import {connectBleMidi} from '../core/midi-ble-android.mjs';

export function installMidiDevices({root,storage,onMessage,native=globalThis.MidiHudNative}){
 const find=id=>root.querySelector('#hud-midi-'+id);
 const search=find('btn'), disconnect=find('disconnect'), choice=find('choice');
 const input=find('input'), connect=find('connect'), status=find('status');
 const webBle=!native&&typeof navigator.bluetooth?.requestDevice==='function';
 const preferBle=webBle&&(!/Windows|Macintosh|Linux x86/i.test(navigator.userAgent)||/Android/i.test(navigator.userAgent));
 const webMidi=!native&&typeof navigator.requestMIDIAccess==='function';
 const transport=find('transport'),bluetooth=find('bluetooth'),usb=find('usb');
 let mode=webBle&&(!webMidi||preferBle)?'bluetooth':'usb';
 const supports=next=>next==='bluetooth'?webBle:webMidi;
 function selectTransport(next){
  if(native||busy||!supports(next))return;
  mode=next;showing=false;render();
 }
 if(transport&&!native){
  transport.hidden=false;
  bluetooth.onclick=()=>selectTransport('bluetooth');usb.onclick=()=>selectTransport('usb');
 }
 let devices=[], showing=false, busy=false, ble=null, reconnectTimer=null, generation=0;
 let bleDevice=null,bleWanted=false,blePending=false,bleState='idle',retryCount=0;
 const delays=[1000,2000,5000];
 const diagnostics=[];
 function logBle(event,error){
  const item={time:new Date().toISOString(),event,attempt:retryCount,...(error?{error:error.name||'Error',message:String(error.message||error)}:{})};
  diagnostics.push(item);if(diagnostics.length>100)diagnostics.shift();
  if(error)console.warn('[MIDI HUD BLE]',item);else console.info('[MIDI HUD BLE]',item);
 }
 function signal(state,message){
  bleState=state;
  status.dataset.connection=state==='busy'?'connecting':state==='connected'?'connected':'disconnected';
  status.textContent=message;
  // Same HOME state semantics: idle grey, connected blue, busy blue pulsing.
  const icon=root.querySelector('#hud-midi-ble-indicator');
  if(icon){icon.dataset.state=state;icon.hidden=!bleWanted&&state==='idle';}
  window.dispatchEvent(new CustomEvent('hud-web-bluetooth',{detail:state}));
  render();
 }
 function render(){
  const ports=devices.filter(port=>native?port.transport!=='usb':mode==='usb'&&port.transport!=='bluetooth');
  if(transport&&!native){
   transport.dataset.mode=mode;
   bluetooth.setAttribute('aria-pressed',String(mode==='bluetooth'));
   usb.setAttribute('aria-pressed',String(mode==='usb'));
   bluetooth.disabled=busy||!webBle;usb.disabled=busy||!webMidi;
  }
  const previous=input.value;
  input.replaceChildren(new Option('Selecciona un dispositivo',''),...ports.map(port=>new Option(port.name,port.id)));
  input.value=ports.some(port=>port.id===previous)?previous:'';
  choice.hidden=connect.hidden=!showing||!ports.length;
  connect.disabled=busy||!input.value;
  search.disabled=busy||blePending||(!native&&!supports(mode));
  disconnect.hidden=!bleWanted&&!ble&&session.status==='disconnected'&&!reconnectTimer;
 }
 const session=createBrowserMidiSession({storage,onMessage,
  onDevices:ports=>{devices=ports;render();},
  onStatus:({status:state,deviceId})=>{
   if(bleWanted){render();return;}
   status.dataset.connection=state;
   const name=devices.find(port=>port.id===deviceId)?.name;
   status.textContent=state==='connected'?'Conectado'+(name?' · '+name:''):
    state==='connecting'?'Conectando…':'Sin conexión MIDI';
   render();
  }});
 function rememberBle(id){try{storage.setItem('hudMidiBleDevice',id);}catch{}}
 function preferredBle(){try{return storage.getItem('hudMidiBleDevice');}catch{return null;}}
 function stopBle(){
  ++generation;clearTimeout(reconnectTimer);reconnectTimer=null;
  bleWanted=false;bleDevice=null;retryCount=0;
  ble?.disconnect();ble=null;signal('idle','Sin conexión MIDI');
 }
 function retryBle(token=generation){
  if(!bleWanted||token!==generation||reconnectTimer||blePending)return;
  if(!bleDevice&&typeof navigator.bluetooth.getDevices!=='function'){
   bleWanted=false;signal('idle','Selecciona nuevamente el dispositivo Bluetooth.');return;
  }
  const delay=delays[Math.min(retryCount,delays.length-1)];
  signal('busy','Reconectando Bluetooth…');
  reconnectTimer=setTimeout(async()=>{
   reconnectTimer=null;
   if(!bleWanted||token!==generation)return;
   ++retryCount;
   await openBle(token,bleDevice,false);
  },delay);
 }
 async function openBle(token,device,interactive){
  if(blePending||token!==generation||!bleWanted)return;
  blePending=true;let recover=false;
  signal('busy',interactive?'Conectando Bluetooth…':'Reconectando Bluetooth…');
  logBle(interactive?'connect':'reconnect');
  try{
   if(!device&&!interactive){
    const known=await navigator.bluetooth.getDevices();
    if(token!==generation||!bleWanted)return;
    device=known.find(item=>item.id===preferredBle());
    if(!device){bleWanted=false;rememberBle('');signal('idle','Selecciona nuevamente el dispositivo Bluetooth.');logBle('permission-missing');return;}
   }
   const connection=await connectBleMidi(message=>{
    if(token===generation&&bleWanted&&bleState==='connected')onMessage(message);
   },{
    device,
    onDevice:async selected=>{
     if(token!==generation||!bleWanted)throw Error('Conexión cancelada');
     bleDevice=selected;rememberBle(selected.id);
     // Stop the competing Web MIDI input only after a device was selected.
     // Avoid parallel delivery from the same physical controller.
     if(interactive&&webMidi)await session.disconnect({manual:false});
     if(token!==generation||!bleWanted)throw Error('Conexión cancelada');
    },
    onDisconnected:()=>{
     if(token!==generation||!bleWanted)return;
     const previous=ble;ble=null;previous?.disconnect();
     logBle('disconnected');signal('busy','Reconectando Bluetooth…');
     if(!blePending)retryBle(token);
    }
   });
   if(token!==generation||!bleWanted){connection.disconnect();return;}
   ble=connection;retryCount=0;signal('connected','Conectado · '+connection.name);logBle('connected');
  }catch(error){
   if(token!==generation||!bleWanted)return;
   logBle('connection-failed',error);
   // A cancelled picker or revoked permission requires a user gesture.
   const terminal=!bleDevice&&interactive||['NotAllowedError','SecurityError','NotSupportedError'].includes(error.name)||error.bleStage==='service-missing';
   if(terminal){bleWanted=false;bleDevice=null;rememberBle('');signal('idle',error.message||'No se pudo conectar Bluetooth.');}
   else recover=true;
  }finally{
   blePending=false;render();
   if(token===generation&&bleWanted&&(recover||!ble&&bleState==='busy'))retryBle(token);
  }
 }
 async function run(action){
  if(busy)return;
  busy=true;render();
  try{await action();}
  catch(error){status.textContent=error.message;}
  finally{busy=false;render();}
 }
 input.onchange=render;
 connect.onclick=()=>run(async()=>{
  stopBle();rememberBle('');
  if(!await session.select(input.value))throw Error('No se pudo conectar el dispositivo.');
  showing=false;
 });
 disconnect.onclick=()=>run(async()=>{
  stopBle();rememberBle('');await session.disconnect();
  status.textContent='Sin conexión MIDI';
 });
 search.onclick=()=>run(async()=>{
  if(native){
   showing=false;
   await native.call('midi.bluetooth');
   if(native.platform==='windows')status.textContent='Después de emparejar en Windows, selecciona la entrada y pulsa Conectar.';
   else if(native.platform==='android')await session.resume();
   showing=true;await session.discover();
   return;
  }
  if(mode==='bluetooth'&&webBle){
   showing=false;stopBle();bleWanted=true;await openBle(generation,null,true);
   return;
  }
  if(mode==='usb'&&webMidi){
   showing=true;
   if(!(await session.discover()).length)status.textContent='No hay dispositivos MIDI disponibles.';
  }
 });
 if(native?.platform==='ios')window.addEventListener('hud-bluetooth-picker-closed',event=>run(async()=>{
  if(event.detail?.id)await session.select(event.detail.id);
  else {showing=true;await session.discover();}
 }));
 if(native?.platform==='windows')window.addEventListener('hud-foreground',()=>{void session.discover().catch(()=>{});});
 search.hidden=!native&&!webBle&&!webMidi;
 if(webBle){
  // Browser suspension can defer timers; check the existing GATT session when
  // returning to the tab, without opening a new pairing dialog.
  const wake=()=>{
   if(document.visibilityState==='hidden'||!bleWanted||blePending)return;
   if(bleDevice&&!bleDevice.gatt?.connected){
    const previous=ble;ble=null;previous?.disconnect();
    logBle('link-lost-on-resume');retryBle();
   }
  };
  document.addEventListener('visibilitychange',wake);window.addEventListener('focus',wake);
 }
 render();
 return {selectTransport,getBleDiagnostics:()=>diagnostics.map(item=>({...item})),async start(){
  if(webBle&&preferredBle()){
   mode='bluetooth';bleWanted=true;
   if(typeof navigator.bluetooth.getDevices==='function'){retryBle();return;}
   bleWanted=false;signal('idle','Selecciona nuevamente el dispositivo Bluetooth.');return;
  }
  if(!native&&!webMidi){status.textContent='Este navegador no ofrece una conexión MIDI compatible.';return;}
  try{if(!await session.start())status.textContent='Sin conexión MIDI';}
  catch{status.textContent='No se pudo abrir MIDI. Revisa los permisos del navegador o la conexión.';}
 }};
}
