export type Palette = {
  id: string; name: string; source: string; createdAt: string; colours: string[]
  note?: string; collectionId?: string; favourite?: boolean
}
export type PaletteCollection = { id: string; name: string; description: string; createdAt: string }
export type MoodboardItem =
  | { id: string; type: 'palette'; title: string; colours: string[]; note?: string }
  | { id: string; type: 'image'; title: string; dataUrl: string; note?: string }
  | { id: string; type: 'note'; title: string; text: string }
export type Moodboard = { id: string; title: string; description: string; updatedAt: string; items: MoodboardItem[] }

const DB_NAME = 'chroma-signal9'
const DB_VERSION = 3
const PALETTE_STORE = 'palettes'
const COLLECTION_STORE = 'collections'
const MOODBOARD_STORE = 'moodboards'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(PALETTE_STORE)) db.createObjectStore(PALETTE_STORE, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(COLLECTION_STORE)) db.createObjectStore(COLLECTION_STORE, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(MOODBOARD_STORE)) db.createObjectStore(MOODBOARD_STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
function getAll<T>(store: string): Promise<T[]> {
  return openDB().then(db => new Promise((resolve, reject) => {
    const r = db.transaction(store, 'readonly').objectStore(store).getAll()
    r.onsuccess = () => resolve(r.result as T[])
    r.onerror = () => reject(r.error)
  }))
}
function put<T>(store: string, value: T): Promise<void> {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    tx.objectStore(store).put(value)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  }))
}
function remove(store: string, id: string): Promise<void> {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    tx.objectStore(store).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  }))
}
export async function getPalettes(): Promise<Palette[]> {
  return (await getAll<Palette>(PALETTE_STORE)).sort((a,b) => b.createdAt.localeCompare(a.createdAt))
}
export const savePalette = (p: Palette) => put(PALETTE_STORE, p)
export const deletePalette = (id: string) => remove(PALETTE_STORE, id)
export async function getCollections(): Promise<PaletteCollection[]> {
  return (await getAll<PaletteCollection>(COLLECTION_STORE)).sort((a,b) => a.name.localeCompare(b.name))
}
export const saveCollection = (c: PaletteCollection) => put(COLLECTION_STORE, c)
export async function deleteCollection(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction([PALETTE_STORE, COLLECTION_STORE], 'readwrite')
    const store = tx.objectStore(PALETTE_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      ;(req.result as Palette[]).filter(p => p.collectionId === id).forEach(p => {
        p.collectionId = undefined
        store.put(p)
      })
      tx.objectStore(COLLECTION_STORE).delete(id)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
export async function getMoodboards(): Promise<Moodboard[]> {
  return (await getAll<Moodboard>(MOODBOARD_STORE)).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))
}
export const saveMoodboard = (b: Moodboard) => put(MOODBOARD_STORE, b)
export const deleteMoodboard = (id: string) => remove(MOODBOARD_STORE, id)
