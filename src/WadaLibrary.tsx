import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Search, RefreshCw, Copy, Check, Palette, Library, Info } from 'lucide-react'
import './WadaLibrary.css'

type WadaColor = {
  index: number; name: string; slug: string; ja?: string; romaji?: string; meaning?: string
  hex: string; rgb: number[]; cmyk?: number[]; lab?: number[]
  swatchGroupName?: string; vol1Combos?: number[]; vol2Combos?: number[]
}
type WadaCombination = {
  id: string; number: number; volume: 1 | 2; subType?: 'seasons' | 'applied'
  month?: string; monthJa?: string; season?: string; seasonJa?: string
  category?: string; categoryJa?: string; section?: string; title?: string; titleJa?: string
  note?: string; colors: string[]
}
type Archive = { colors: WadaColor[]; combinations: WadaCombination[]; loadedAt: string }
type Filter = 'all' | 'classic' | 'additional' | 'seasonal' | 'applied'

const SOURCE_URL = 'https://raw.githubusercontent.com/arron21/dictionary-of-color-combinations/master/src/data/wadaData.ts'
const DB_NAME = 'chroma-wada-library'
const STORE = 'archive'
const ARCHIVE_ID = 'wada-archive-v1'

function extractArray(source: string, exportName: string) {
  const marker = `export const ${exportName}`
  const markerAt = source.indexOf(marker)
  if (markerAt < 0) throw new Error(`The source archive is missing ${exportName}.`)
  const start = source.indexOf('= [', markerAt) + 2
  if (start < 2) throw new Error(`Could not locate ${exportName}.`)
  let depth = 0, inString = false, escaped = false
  for (let i = start; i < source.length; i++) {
    const ch = source[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') inString = true
    else if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) return JSON.parse(source.slice(start, i + 1))
    }
  }
  throw new Error(`Could not read the ${exportName} data array.`)
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function readCache(): Promise<Archive | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(ARCHIVE_ID)
    request.onsuccess = () => resolve(request.result?.data ?? null)
    request.onerror = () => reject(request.error)
  })
}
async function writeCache(data: Archive) {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put({ id: ARCHIVE_ID, data })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
async function loadArchive(): Promise<Archive> {
  const response = await fetch(SOURCE_URL, { cache: 'no-cache' })
  if (!response.ok) throw new Error(`The Wada source could not be reached (${response.status}).`)
  const source = await response.text()
  const colors = extractArray(source, 'WADA_COLORS') as WadaColor[]
  const volume1 = extractArray(source, 'VOL1_COMBINATIONS') as WadaCombination[]
  const volume2 = extractArray(source, 'VOL2_COMBINATIONS') as WadaCombination[]
  if (colors.length !== 171 || volume1.length !== 360 || volume2.length !== 90) {
    throw new Error('The downloaded archive did not pass its expected record-count check.')
  }
  const known = new Set(colors.map(c => c.slug))
  if ([...volume1, ...volume2].some(p => p.colors.some(slug => !known.has(slug)))) {
    throw new Error('The archive contains palette colours that do not match its colour index.')
  }
  const archive: Archive = { colors, combinations: [...volume1, ...volume2], loadedAt: new Date().toISOString() }
  await writeCache(archive)
  return archive
}

export default function WadaLibrary({ onUsePalette }: { onUsePalette: (hexes: string[]) => void }) {
  const [archive, setArchive] = useState<Archive | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<'palettes' | 'colours'>('palettes')
  const [copied, setCopied] = useState('')
  const [showSource, setShowSource] = useState(false)

  const initialise = async (force = false) => {
    setError('')
    try {
      if (!force) {
        const cached = await readCache()
        if (cached) { setArchive(cached); setLoading(false); return }
      }
      setRefreshing(true)
      const data = await loadArchive()
      setArchive(data)
    } catch (e) {
      const cached = archive ?? await readCache().catch(() => null)
      if (cached) setArchive(cached)
      setError(e instanceof Error ? e.message : 'The Wada archive could not be loaded.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }
  useEffect(() => { void initialise() }, [])

  const colourBySlug = useMemo(() => new Map((archive?.colors ?? []).map(c => [c.slug, c])), [archive])
  const visiblePalettes = useMemo(() => {
    if (!archive) return []
    const q = query.trim().toLowerCase()
    return archive.combinations.filter(p => {
      const isSeason = p.subType === 'seasons'
      const isApplied = p.subType === 'applied'
      const matchesFilter =
        filter === 'all' ||
        (filter === 'classic' && p.volume === 1 && p.number <= 348) ||
        (filter === 'additional' && p.volume === 1 && p.number > 348) ||
        (filter === 'seasonal' && isSeason) ||
        (filter === 'applied' && isApplied)
      if (!matchesFilter) return false
      if (!q) return true
      const names = p.colors.map(slug => {
        const c = colourBySlug.get(slug)
        return c ? `${c.name} ${c.ja ?? ''} ${c.romaji ?? ''} ${c.hex}` : slug
      }).join(' ')
      return `${p.number} ${p.title ?? ''} ${p.titleJa ?? ''} ${p.section ?? ''} ${p.month ?? ''} ${p.category ?? ''} ${names}`.toLowerCase().includes(q)
    })
  }, [archive, colourBySlug, filter, query])

  const visibleColours = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (archive?.colors ?? []).filter(c =>
      !q || `${c.name} ${c.ja ?? ''} ${c.romaji ?? ''} ${c.meaning ?? ''} ${c.hex} ${c.swatchGroupName ?? ''}`.toLowerCase().includes(q)
    )
  }, [archive, query])

  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(value); window.setTimeout(() => setCopied(''), 1400) }
    catch { setCopied('') }
  }

  if (loading) return <div className="wada-loading"><div className="wada-spinner"/><strong>Preparing the Wada archive…</strong><span>Checking the local collection first.</span></div>

  if (!archive) return <div className="wada-panel wada-empty"><BookOpen size={28}/><h2>Wada archive not yet loaded</h2><p>{error || 'Connect once to retrieve the reference collection. It will then be saved on this device for offline browsing.'}</p><button className="wada-primary" onClick={() => void initialise(true)}><RefreshCw size={15}/> Load archive</button><small>Requires an internet connection for the first import.</small></div>

  return <div className="wada-library">
    <div className="wada-hero">
      <div><div className="wada-kicker">HISTORICAL COLOUR REFERENCE / RESEARCH ARCHIVE</div><h2>Sanzo Wada <em>colour archive.</em></h2><p>A searchable working transcription of the 1930s colour studies, with source status kept visible.</p></div>
      <div className="wada-hero-mark">和</div>
    </div>
    <div className="wada-stats">
      <div><strong>{archive.colors.length}</strong><span>indexed colours</span></div>
      <div><strong>360</strong><span>Volume I plates*</span></div>
      <div><strong>72</strong><span>seasonal palettes*</span></div>
      <div><strong>18</strong><span>applied examples*</span></div>
    </div>
    <div className="wada-status"><Info size={16}/><span><strong>Research status: provisional transcription.</strong> This is a community-digitised dataset, not a verified scan-by-scan transcription of the original books. We preserve its numbering and mark it for source checking.</span><button onClick={() => setShowSource(v => !v)}>{showSource ? 'Hide sources' : 'Sources & method'}</button></div>
    {showSource && <div className="wada-source-box"><strong>Primary data source</strong><p>arron21/dictionary-of-color-combinations, file <code>src/data/wadaData.ts</code>, branch <code>master</code>. The repository describes 360 Volume I entries (348 core plates plus 12 additional archival plates), 72 seasonal entries and 18 applied-design examples. Its dataset is distributed under the repository's MIT licence and includes third-party attribution to Matt DesLauriers and Dain M. Blodorn Kim.</p><p>Historical publication references: <em>Haishoku Sōkan</em> (1933–34); <em>Haishoku Sōkan B-hen</em> and <em>Shinsaku Zuanshū</em> (1935–37). The 18 applied examples are not represented as the complete 500-design book.</p><a href="https://github.com/arron21/dictionary-of-color-combinations" target="_blank" rel="noreferrer">Open dataset repository</a><span> · </span><a href="https://github.com/arron21/dictionary-of-color-combinations/blob/master/LICENSE" target="_blank" rel="noreferrer">Licence and attribution</a><p className="wada-tiny">Colour coordinates are digital references, not guaranteed matches to original ink, paper, printing conditions or physical pigments. CMYK and LAB values retain the source dataset's stated values.</p></div>}
    <div className="wada-toolbar">
      <div className="wada-view-switch"><button className={view === 'palettes' ? 'selected' : ''} onClick={() => setView('palettes')}><Palette size={15}/> Combinations</button><button className={view === 'colours' ? 'selected' : ''} onClick={() => setView('colours')}><Library size={15}/> Colour index</button></div>
      <label className="wada-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder={view === 'palettes' ? 'Search number, colour, HEX or season…' : 'Search colour name, Japanese, HEX…'}/></label>
      <button className="wada-refresh" onClick={() => void initialise(true)} disabled={refreshing} title="Refresh archive"><RefreshCw size={15}/></button>
    </div>
    {view === 'palettes' ? <>
      <div className="wada-filters">
        {([['all','All records'],['classic','Classic 1–348'],['additional','Additional 349–360'],['seasonal','Seasonal 72'],['applied','Applied examples 18']] as [Filter,string][]).map(([id,label]) => <button key={id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}</button>)}
        <span>{visiblePalettes.length} records</span>
      </div>
      <div className="wada-grid">{visiblePalettes.map(p => {
        const colours = p.colors.map(slug => colourBySlug.get(slug)).filter(Boolean) as WadaColor[]
        const label = p.volume === 1 ? (p.number <= 348 ? 'VOLUME I · CLASSIC' : 'VOLUME I · ADDITIONAL PLATE') : p.subType === 'seasons' ? `VOLUME II · ${p.month ?? 'SEASONAL'} · ${p.season ?? ''}` : `VOLUME II · APPLIED DESIGN`
        return <article className="wada-card" key={p.id}>
          <div className="wada-card-top"><span>{label}</span><b>#{String(p.number).padStart(3,'0')}</b></div>
          <h3>{p.title || p.section || `Combination ${p.number}`}</h3>
          {p.titleJa && <div className="wada-japanese">{p.titleJa}</div>}
          {p.note && <p className="wada-note">{p.note}</p>}
          <div className="wada-stripe">{colours.map(c => <button key={c.slug} style={{background:c.hex}} title={`${c.name} ${c.hex}`} onClick={() => void copy(c.hex)}><span>{c.hex}</span></button>)}</div>
          <div className="wada-card-colours">{colours.map(c => <div key={c.slug}><i style={{background:c.hex}}/><span>{c.name}</span></div>)}</div>
          <div className="wada-card-bottom"><span>{colours.length} colours · {p.section || p.category || p.season || 'Combination'}</span><button onClick={() => onUsePalette(colours.map(c => c.hex))}>Use palette <span>↗</span></button></div>
        </article>
      })}</div>
      {visiblePalettes.length === 0 && <div className="wada-no-results">No combinations match that search.</div>}
    </> : <>
      <div className="wada-colour-count">{visibleColours.length} of {archive.colors.length} named colours</div>
      <div className="wada-colour-grid">{visibleColours.map(c => <article className="wada-colour-card" key={c.slug}><button className="wada-colour-chip" style={{background:c.hex}} onClick={() => void copy(c.hex)} title={`Copy ${c.hex}`}>{copied === c.hex ? <Check size={15}/> : <Copy size={14}/>}</button><div className="wada-colour-info"><strong>{c.name}</strong><span>{c.ja || 'Japanese name not listed'} {c.romaji ? `· ${c.romaji}` : ''}</span><code>{c.hex}</code><small>{c.swatchGroupName || 'Unclassified'}</small></div><button className="wada-use-one" onClick={() => onUsePalette([c.hex])}>Use</button></article>)}</div>
      {visibleColours.length === 0 && <div className="wada-no-results">No colours match that search.</div>}
    </>}
    <div className="wada-footnote">*Counts reflect this community transcription: 360 Volume I records, including 12 additional plates; 72 seasonal records; 18 applied-design examples. The 18 examples are not the complete 500-design publication. Cached locally after first successful load. Last imported: {new Date(archive.loadedAt).toLocaleString()}.</div>
  </div>
}
