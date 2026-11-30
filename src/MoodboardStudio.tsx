import { useEffect, useState } from 'react'
import { Plus, ImagePlus, Type, Palette as PaletteIcon, Trash2, Download, FolderOpen, Save, X } from 'lucide-react'
import { getMoodboards, saveMoodboard, deleteMoodboard, type Moodboard, type MoodboardItem, type Palette } from './db'
import './MoodboardStudio.css'

type Props = { palettes: Palette[]; onNotify?: (message: string) => void }
const uid = () => crypto.randomUUID()

export default function MoodboardStudio({ palettes, onNotify }: Props) {
  const [boards, setBoards] = useState<Moodboard[]>([])
  const [active, setActive] = useState<Moodboard | null>(null)
  const [busy, setBusy] = useState(true)
  const notify = (s: string) => onNotify?.(s)

  const refresh = async () => { const all = await getMoodboards(); setBoards(all); setBusy(false) }
  useEffect(() => { void refresh() }, [])

  const persist = async (next: Moodboard) => {
    const updated = { ...next, updatedAt: new Date().toISOString() }
    await saveMoodboard(updated)
    setActive(updated)
    await refresh()
  }
  const create = async () => {
    const title = window.prompt('Name this moodboard or artwork project:')
    if (!title?.trim()) return
    const board: Moodboard = { id: uid(), title: title.trim(), description: '', updatedAt: new Date().toISOString(), items: [] }
    await persist(board); notify('Moodboard created')
  }
  const addPalette = async () => {
    if (!active) return
    if (!palettes.length) { notify('Save a palette in Palette Studio first'); return }
    const choices = palettes.map((p,i) => `${i+1}. ${p.name}`).join('\n')
    const answer = window.prompt(`Choose a saved palette by number:\n${choices}`)
    const index = Number(answer) - 1
    if (!Number.isInteger(index) || index < 0 || index >= palettes.length) return
    const p = palettes[index]
    const item: MoodboardItem = { id: uid(), type: 'palette', title: p.name, colours: p.colours, note: p.note }
    await persist({ ...active, items: [...active.items, item] }); notify('Palette added to moodboard')
  }
  const addNote = async () => {
    if (!active) return
    const title = window.prompt('Note heading:', 'Creative direction')
    if (!title?.trim()) return
    const text = window.prompt('Write your thought, mood, material idea or visual intention:')
    if (!text?.trim()) return
    const item: MoodboardItem = { id: uid(), type: 'note', title: title.trim(), text: text.trim() }
    await persist({ ...active, items: [...active.items, item] }); notify('Note added')
  }
  const addImage = async (file?: File) => {
    if (!active || !file) return
    if (!file.type.startsWith('image/')) { notify('Please choose an image file'); return }
    if (file.size > 8 * 1024 * 1024) { notify('Please choose an image smaller than 8 MB'); return }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    const item: MoodboardItem = { id: uid(), type: 'image', title: file.name, dataUrl }
    await persist({ ...active, items: [...active.items, item] }); notify('Reference image added')
  }
  const removeItem = async (id: string) => {
    if (!active) return
    await persist({ ...active, items: active.items.filter(i => i.id !== id) })
  }
  const rename = async () => {
    if (!active) return
    const title = window.prompt('Moodboard title:', active.title)
    if (!title?.trim()) return
    const description = window.prompt('Project description:', active.description) ?? active.description
    await persist({ ...active, title: title.trim(), description: description.trim() })
  }
  const removeBoard = async (board: Moodboard) => {
    if (!window.confirm(`Delete moodboard "${board.title}"?`)) return
    await deleteMoodboard(board.id); if (active?.id === board.id) setActive(null)
    await refresh(); notify('Moodboard deleted')
  }
  const exportBoard = () => {
    if (!active) return
    const blob = new Blob([JSON.stringify(active, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = `${active.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-moodboard.json`; a.click(); URL.revokeObjectURL(url)
    notify('Moodboard exported as JSON')
  }

  if (busy) return <div className="mb-empty">Loading your creative boards…</div>
  return <div className="moodboard-studio">
    <div className="mb-toolbar">
      <div><div className="eyebrow">VISUAL DEVELOPMENT / PROJECT SPACE</div><h2>{active?.title ?? 'Your moodboards'}</h2><p>{active?.description || 'Bring palettes, reference imagery and creative thinking together.'}</p></div>
      <div className="mb-toolbar-actions">
        <button className="primary-btn" onClick={() => void create()}><Plus size={15}/> New moodboard</button>
        {active && <><button className="outline-btn" onClick={() => void rename()}>Edit details</button><button className="outline-btn" onClick={exportBoard}><Download size={14}/> Export</button></>}
      </div>
    </div>
    {!active ? <div className="mb-board-list">
      {boards.length === 0 ? <div className="mb-empty"><FolderOpen size={28}/><strong>Your visual archive starts here.</strong><span>Create a board for an artwork, series or colour experiment.</span></div> :
      boards.map(b => <button className="mb-board-tile" key={b.id} onClick={() => setActive(b)}><span className="mb-tile-preview">{b.items.slice(0,4).map((item,i) => item.type === 'palette' ? <i key={item.id} style={{background:item.colours[0]}}/> : item.type === 'image' ? <img key={item.id} src={item.dataUrl} /> : <i key={item.id} className="mb-note-preview"/>)}</span><strong>{b.title}</strong><small>{b.items.length} elements · Updated {new Date(b.updatedAt).toLocaleDateString()}</small><span className="mb-tile-delete" onClick={e=>{e.stopPropagation();void removeBoard(b)}}><Trash2 size={14}/></span></button>)}
    </div> : <>
      <div className="mb-actions">
        <button className="outline-btn" onClick={addPalette}><PaletteIcon size={14}/> Add saved palette</button>
        <label className="outline-btn"><ImagePlus size={14}/> Add reference image<input hidden type="file" accept="image/*" onChange={e=>{void addImage(e.target.files?.[0]);e.currentTarget.value=''}}/></label>
        <button className="outline-btn" onClick={addNote}><Type size={14}/> Add creative note</button>
        <button className="text-btn" onClick={() => setActive(null)}><FolderOpen size={14}/> All boards</button>
      </div>
      {active.items.length === 0 ? <div className="mb-empty"><ImagePlus size={27}/><strong>This board is ready for ideas.</strong><span>Add palettes, reference images and notes to develop the visual direction.</span></div> :
      <div className="mb-canvas">{active.items.map(item => <article className={`mb-item mb-${item.type}`} key={item.id}>
        <button className="mb-remove" title="Remove item" onClick={() => void removeItem(item.id)}><X size={14}/></button>
        {item.type === 'palette' ? <><h3>{item.title}</h3><div className="mb-swatches">{item.colours.map((c,i)=><div key={i} style={{background:c}}><span>{c}</span></div>)}</div>{item.note && <p>{item.note}</p>}</> :
        item.type === 'image' ? <><img src={item.dataUrl} alt={item.title}/><h3>{item.title}</h3></> :
        <><div className="mb-note-kicker">CREATIVE NOTE</div><h3>{item.title}</h3><p>{item.text}</p></>}
      </article>)}</div>}
    </>}
  </div>
}
