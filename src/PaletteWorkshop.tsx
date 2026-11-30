import { useState } from 'react'
import { Lock, RefreshCw, Unlock, WandSparkles } from 'lucide-react'
import './PaletteWorkshop.css'

type Props = {
  colours: string[]
  onChange: (colours: string[]) => void
  onCopy: (hex: string) => void
}

function hexToHsl(hex: string) {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16) / 255
  const g = parseInt(value.slice(2, 4), 16) / 255
  const b = parseInt(value.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min
  let h = 0
  const l = (max + min) / 2
  let s = 0
  if (delta) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s, l }
}

function hslToHex(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs((h / 60) % 2 - 1))
  const m = l - c
  let rgb: number[]
  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  return '#' + rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function vary(hex: string, step: number, pass: number) {
  const { h, s, l } = hexToHsl(hex)
  const hueOffsets = [17, -23, 31, -13, 47, -37, 9, -51]
  const lightOffsets = [0.055, -0.045, 0.09, -0.075, 0.025, -0.02]
  const hue = h + hueOffsets[(step + pass) % hueOffsets.length] * (pass % 2 ? -1 : 1)
  const light = Math.max(0.16, Math.min(0.86, l + lightOffsets[(step * 2 + pass) % lightOffsets.length]))
  const saturation = Math.max(0.18, Math.min(0.92, s * (pass % 2 ? 0.9 : 1.08)))
  return hslToHex(hue, saturation, light)
}

export default function PaletteWorkshop({ colours, onChange, onCopy }: Props) {
  const [locked, setLocked] = useState<number[]>([])
  const [pass, setPass] = useState(0)

  const toggleLock = (index: number) => {
    setLocked(current => current.includes(index) ? current.filter(i => i !== index) : [...current, index])
  }

  const regenerateOne = (index: number) => {
    if (locked.includes(index)) return
    const next = [...colours]
    next[index] = vary(colours[index], index, pass + 1)
    onChange(next)
    setPass(value => value + 1)
  }

  const regenerateUnlocked = () => {
    const next = colours.map((colour, index) =>
      locked.includes(index) ? colour : vary(colour, index, pass + 1)
    )
    onChange(next)
    setPass(value => value + 1)
  }

  const resetLocks = () => setLocked([])

  return (
    <div className="palette-workshop">
      <div className="workshop-toolbar">
        <div>
          <div className="workshop-title">REFINE YOUR PALETTE</div>
          <div className="workshop-hint">
            Lock colours you love. Regenerate the others until the balance feels right.
          </div>
        </div>
        <button className="workshop-variation" onClick={regenerateUnlocked} disabled={locked.length === colours.length}>
          <WandSparkles size={14} /> Explore variation
        </button>
      </div>

      <div className="workshop-swatches">
        {colours.map((colour, index) => {
          const isLocked = locked.includes(index)
          return (
            <div className={`workshop-swatch-wrap ${isLocked ? 'is-locked' : ''}`} key={`${index}-${colour}`}>
              <button className="workshop-swatch" style={{ background: colour }} onClick={() => onCopy(colour)} title={`${colour} — copy HEX`}>
                <span>{colour}</span>
              </button>
              <div className="workshop-swatch-actions">
                <button onClick={() => toggleLock(index)} title={isLocked ? 'Unlock colour' : 'Lock colour'} aria-label={isLocked ? 'Unlock colour' : 'Lock colour'}>
                  {isLocked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                <button onClick={() => regenerateOne(index)} disabled={isLocked} title="Regenerate this colour" aria-label="Regenerate this colour">
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="workshop-footer">
        <span>{locked.length} of {colours.length} colours locked</span>
        {locked.length > 0 && <button onClick={resetLocks}>Unlock all</button>}
      </div>
    </div>
  )
}
