import { useEffect, useMemo, useState } from 'react'
import { Archive, Download, FolderPlus, Heart, MoreHorizontal, Pencil, Plus, Search, Star, Trash2, Copy, Folder, Palette as PaletteIcon } from 'lucide-react'
import {
  deleteCollection, deletePalette, getCollections, getPalettes, saveCollection, savePalette,
  type Palette, type PaletteCollection
} from './db'
import './CollectionsManager.css'

type Props = {
  onOpenPalette: (palette: Palette) => void
  onChanged?: (palettes: Palette[]) => void
  onNotify?: (message: string) => void
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function CollectionsManager({ onOpenPalette, onChanged, onNotify }: Props) {
  const [palettes, setPalettes] = useState<Palette[]>([])
  const [collections, setCollections] = useState<PaletteCollection[]>([])
  const [active, setActive] = useState('all')
  const [query, setQuery] = useState('')
  const [showFavourites, setShowFavourites] = useState(false)
  const [busy, setBusy] = useState(true)

  const refresh = async () => {
    const [nextPalettes, nextCollections] = await Promise.all([getPalettes(), getCollections()])
    setPalettes(nextPalettes)
    setCollections(nextCollections)
    onChanged?.(nextPalettes)
    setBusy(false)
  }

  useEffect(() => { void refresh() }, [])

  const notify = (message: string) => onNotify?.(message)

  const createCollection = async () => {
    const name = window.prompt('Name this collection or project:')
    if (!name?.trim()) return
    const description = window.prompt('Add a short description (optional):') ?? ''
    await saveCollection({
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      createdAt: new Date().toISOString()
    })
    await refresh()
    setActive('all')
    notify('Collection created')
  }

  const renameCollection = async (collection: PaletteCollection) => {
    const name = window.prompt('Collection name:', collection.name)
    if (!name?.trim()) return
    const description = window.prompt('Collection description:', collection.description) ?? collection.description
    await saveCollection({ ...collection, name: name.trim(), description: description.trim() })
    await refresh()
    notify('Collection updated')
  }

  const removeCollection = async (collection: PaletteCollection) => {
    if (!window.confirm(`Delete "${collection.name}"? Its palettes will remain safely saved in Unsorted.`)) return
    await deleteCollection(collection.id)
    setActive('all')
    await refresh()
    notify('Collection deleted; its palettes are still saved')
  }

  const updatePalette = async (palette: Palette, changes: Partial<Palette>) => {
    await savePalette({ ...palette, ...changes })
    await refresh()
  }

  const renamePalette = async (palette: Palette) => {
    const name = window.prompt('Palette name:', palette.name)
    if (!name?.trim()) return
    const note = window.prompt('Creative note or intention:', palette.note ?? '') ?? palette.note ?? ''
    await updatePalette(palette, { name: name.trim(), note: note.trim() })
    notify('Palette details updated')
  }

  const duplicatePalette = async (palette: Palette) => {
    await savePalette({
      ...palette,
      id: crypto.randomUUID(),
      name: `${palette.name} copy`,
      createdAt: new Date().toISOString(),
      favourite: false
    })
    await refresh()
    notify('Palette duplicated')
  }

  const removePalette = async (palette: Palette) => {
    if (!window.confirm(`Delete the palette "${palette.name}"? This cannot be undone.`)) return
    await deletePalette(palette.id)
    await refresh()
    notify('Palette deleted')
  }

  const filtered = useMemo(() => palettes.filter(p => {
    const matchesCollection = active === 'all' || (active === 'unsorted' ? !p.collectionId : p.collectionId === active)
    const matchesFavourite = !showFavourites || p.favourite
    const q = query.trim().toLowerCase()
    const matchesQuery = !q || `${p.name} ${p.source} ${p.note ?? ''} ${p.colours.join(' ')}`.toLowerCase().includes(q)
    return matchesCollection && matchesFavourite && matchesQuery
  }), [palettes, active, showFavourites, query])

  const exportCollection = () => {
    const selected = active === 'all' ? palettes : active === 'unsorted'
      ? palettes.filter(p => !p.collectionId)
      : palettes.filter(p => p.collectionId === active)
    const collection = collections.find(c => c.id === active)
    downloadJson(`chroma-${(collection?.name ?? active).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, {
      app: 'CHROMA by Signal9',
      exportedAt: new Date().toISOString(),
      collection: collection ?? (active === 'all' ? 'All collections' : 'Unsorted'),
      palettes: selected
    })
    notify('Collection backup exported')
  }

  if (busy) return <div className="cm-empty">Opening your local colour archive…</div>

  return <div className="collections-manager">
    <div className="cm-toolbar">
      <div className="cm-search"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search palettes, notes or HEX values…" /></div>
      <button className={`cm-filter ${showFavourites ? 'selected' : ''}`} onClick={() => setShowFavourites(v => !v)}><Heart size={14} fill={showFavourites ? 'currentColor' : 'none'}/> Favourites</button>
      <button className="primary-btn" onClick={createCollection}><FolderPlus size={15}/> New collection</button>
    </div>

    <div className="cm-layout">
      <aside className="cm-collections">
        <div className="cm-section-label">YOUR LIBRARY</div>
        <button className={`cm-collection-row ${active === 'all' ? 'active' : ''}`} onClick={() => setActive('all')}>
          <Archive size={15}/><span>All palettes</span><b>{palettes.length}</b>
        </button>
        <button className={`cm-collection-row ${active === 'unsorted' ? 'active' : ''}`} onClick={() => setActive('unsorted')}>
          <PaletteIcon size={15}/><span>Unsorted</span><b>{palettes.filter(p => !p.collectionId).length}</b>
        </button>
        <div className="cm-section-label cm-project-label">COLLECTIONS & PROJECTS</div>
        {collections.map(c => <div className="cm-collection-wrap" key={c.id}>
          <button className={`cm-collection-row ${active === c.id ? 'active' : ''}`} onClick={() => setActive(c.id)}>
            <Folder size={15}/><span>{c.name}</span><b>{palettes.filter(p => p.collectionId === c.id).length}</b>
          </button>
          <div className="cm-collection-actions">
            <button title="Rename collection" aria-label={`Rename ${c.name}`} onClick={() => void renameCollection(c)}><Pencil size={12}/></button>
            <button title="Delete collection" aria-label={`Delete ${c.name}`} onClick={() => void removeCollection(c)}><Trash2 size={12}/></button>
          </div>
        </div>)}
        {collections.length === 0 && <p className="cm-hint">Create a collection for an artwork, series or colour study.</p>}
      </aside>

      <section className="cm-results">
        <div className="cm-results-head">
          <div><div className="eyebrow">PALETTE ARCHIVE</div><h2>{active === 'all' ? 'All palettes' : active === 'unsorted' ? 'Unsorted palettes' : collections.find(c => c.id === active)?.name ?? 'Collection'}</h2>
          {active !== 'all' && active !== 'unsorted' && <p>{collections.find(c => c.id === active)?.description}</p>}</div>
          <button className="outline-btn" onClick={exportCollection} disabled={!filtered.length}><Download size={14}/> Export</button>
        </div>

        {filtered.length === 0 ? <div className="cm-empty"><PaletteIcon size={27}/><strong>No palettes here yet.</strong><span>Save a palette from the studio, then assign it to a collection here.</span></div> :
          <div className="cm-grid">{filtered.map(p => <article className="panel cm-card" key={p.id}>
            <div className="cm-swatches">{p.colours.map((colour, i) => <button key={`${colour}-${i}`} style={{ background: colour }} title={`${colour} — copy HEX`} onClick={() => navigator.clipboard?.writeText(colour)}/>)}</div>
            <div className="cm-card-title"><div><h3>{p.name}</h3><small>{p.source} · {new Date(p.createdAt).toLocaleDateString()}</small></div>
              <button className={`cm-favourite ${p.favourite ? 'on' : ''}`} title={p.favourite ? 'Remove favourite' : 'Add favourite'} onClick={() => void updatePalette(p, { favourite: !p.favourite })}><Star size={16} fill={p.favourite ? 'currentColor' : 'none'}/></button>
            </div>
            {p.note && <p className="cm-note">{p.note}</p>}
            <label className="cm-move-label">COLLECTION</label>
            <select value={p.collectionId ?? ''} onChange={e => void updatePalette(p, { collectionId: e.target.value || undefined })}>
              <option value="">Unsorted</option>{collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="cm-card-actions">
              <button className="text-btn" onClick={() => onOpenPalette(p)}>Open in studio</button>
              <button title="Rename and edit note" aria-label={`Edit ${p.name}`} onClick={() => void renamePalette(p)}><Pencil size={14}/></button>
              <button title="Duplicate palette" aria-label={`Duplicate ${p.name}`} onClick={() => void duplicatePalette(p)}><Copy size={14}/></button>
              <button title="Delete palette" aria-label={`Delete ${p.name}`} onClick={() => void removePalette(p)}><Trash2 size={14}/></button>
            </div>
          </article>)}</div>
        }
      </section>
    </div>
  </div>
}
