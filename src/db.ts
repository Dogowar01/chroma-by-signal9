export type Palette = { id:string; name:string; source:string; createdAt:string; colours:string[]; note?:string }
const DB_NAME = 'chroma-signal9'
const STORE = 'palettes'
function openDB():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,1)
    req.onupgradeneeded=()=>{ if(!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE,{keyPath:'id'}) }
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error)
  })
}
export async function getPalettes():Promise<Palette[]> {
  const db=await openDB(); return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve((r.result as Palette[]).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));r.onerror=()=>reject(r.error)})
}
export async function savePalette(p:Palette):Promise<void> {
  const db=await openDB(); return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(p);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})
}
export async function deletePalette(id:string):Promise<void> {
  const db=await openDB(); return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(id);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})
}
