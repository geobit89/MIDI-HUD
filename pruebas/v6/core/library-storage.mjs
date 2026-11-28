import {normalizeLibrary,validateLibrary} from './engine-v1.mjs';

// La beta lee la biblioteca anterior como punto de partida; nunca la sobrescribe.
export const LIBRARY_KEY='hudLibraryV34';
export const BACKUP_KEY='hudLibraryV34Backup';
export const LEGACY_KEY='hudLibraryV1';
export function readLibrarySource(storage){
 return storage.getItem(LIBRARY_KEY)??storage.getItem(LEGACY_KEY)??storage.getItem('hudLibrary')??storage.getItem('hudEditorLibrary');
}
export function replaceLibrary(storage,next,previous){
 validateLibrary(next);
 const written=normalizeLibrary(next);
 const serialized=JSON.stringify(written);
 // Immutable originals precede the first unified write; quota failure aborts.
 for(const key of [LIBRARY_KEY,LEGACY_KEY,'hudLibrary','hudEditorLibrary']){
  const raw=storage.getItem(key),backup='midiHudOriginal20261019:'+key;
  if(raw!==null&&!storage.getItem(backup)){
   JSON.parse(raw);storage.setItem(backup,raw);
   if(storage.getItem(backup)!==raw)throw Error('No se pudo verificar la copia original.');
  }
 }

 const priorBackup=storage.getItem(BACKUP_KEY);
 storage.setItem(BACKUP_KEY,JSON.stringify(previous));
 try{storage.setItem(LIBRARY_KEY,serialized);}
 catch(error){
  // Si la escritura principal falla, intentar conservar también el Deshacer.
  try{
   if(priorBackup===null)storage.removeItem(BACKUP_KEY);
   else storage.setItem(BACKUP_KEY,priorBackup);
  }catch{}
  throw error;
 }
 return written;
}
export function saveLibrary(storage,next,previous){
 const written=normalizeLibrary(next);
 written.revision=(Number.isInteger(written.revision)?written.revision:0)+1;
 written.updatedAt=new Date().toISOString();
 return replaceLibrary(storage,written,previous);
}

/** Cutover to official module MIDI. A copy is returned; originals/backups remain untouched. */
export function stripLegacyMidiBindings(library){
 if(library==null)return library;
 const next=JSON.parse(JSON.stringify(library));
 if(Array.isArray(next.bindings))next.bindings=[];
 const cleanSong=song=>{
  if(!song)return;
  if(Array.isArray(song.midiBindings))song.midiBindings=[];
  for(const entry of song.catalog?.history||[])if(entry.snapshot?.song)cleanSong(entry.snapshot.song);
 };
 for(const song of next.songs||[])cleanSong(song);
 return next;
}
