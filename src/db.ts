export type Palette = {
  id: string
  name: string
  source: string
  createdAt: string
  colours: string[]
  note?: string
  collectionId?: string
  favourite?: boolean
}

export type PaletteCollection = {
  id: string
  name: string
  description: string
  createdAt: string
}

const DB_NAME = 'chroma-signal9'
const DB_VERSION = 2
const PALETTE_STORE = 'palettes'
const COLLECTION_STORE = 'collections'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(PALETTE_STORE)) db.createObjectStore(PALETTE_STORE, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(COLLECTION_STORE)) db.createObjectStore(COLLECTION_STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function getPalettes(): Promise<Palette[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const r = db.transaction(PALETTE_STORE, 'readonly').objectStore(PALETTE_STORE).getAll()
    r.onsuccess = () => resolve((r.result as Palette[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    r.onerror = () => reject(r.error)
  })
}

export async function savePalette(p: Palette): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PALETTE_STORE, 'readwrite')
    tx.objectStore(PALETTE_STORE).put(p)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deletePalette(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PALETTE_STORE, 'readwrite')
    tx.objectStore(PALETTE_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getCollections(): Promise<PaletteCollection[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const r = db.transaction(COLLECTION_STORE, 'readonly').objectStore(COLLECTION_STORE).getAll()
    r.onsuccess = () => resolve((r.result as PaletteCollection[]).sort((a, b) => a.name.localeCompare(b.name)))
    r.onerror = () => reject(r.error)
  })
}

export async function saveCollection(collection: PaletteCollection): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(COLLECTION_STORE, 'readwrite')
    tx.objectStore(COLLECTION_STORE).put(collection)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteCollection(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction([PALETTE_STORE, COLLECTION_STORE], 'readwrite')
    const paletteStore = tx.objectStore(PALETTE_STORE)
    const request = paletteStore.getAll()
    request.onsuccess = () => {
      ;(request.result as Palette[]).filter(p => p.collectionId === id).forEach(p => {
        p.collectionId = undefined
        paletteStore.put(p)
      })
      tx.objectStore(COLLECTION_STORE).delete(id)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
