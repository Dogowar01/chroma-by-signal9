import { Shuffle, Sparkles, Copy } from 'lucide-react'
import './QuickPaletteBar.css'

type Preset = { name: string; seed: string; mode: string; note: string }

const presets: Preset[] = [
  { name: 'Tasmanian dusk', seed: '#596A72', mode: 'Analogous', note: 'Misty blue-grey' },
  { name: 'Botanical shadow', seed: '#365447', mode: 'Analogous', note: 'Deep natural greens' },
  { name: 'Desert bloom', seed: '#C56B4D', mode: 'Complementary', note: 'Warm earth and tension' },
  { name: 'Blue hour', seed: '#304F72', mode: 'Split complementary', note: 'Cool, atmospheric depth' },
  { name: 'Paper & pigment', seed: '#C6A78A', mode: 'Complementary', note: 'Soft neutral foundation' },
  { name: 'Electric tension', seed: '#633B79', mode: 'Triadic', note: 'Expressive colour contrast' },
  { name: 'Salt & stone', seed: '#A6A49A', mode: 'Monochromatic', note: 'Quiet tonal structure' },
  { name: 'Signal flare', seed: '#D84D2F', mode: 'Triadic', note: 'A confident focal accent' },
]

type Props = {
  onPick: (seed: string, mode: string) => void
  onCopyAll: () => void
}

export default function QuickPaletteBar({ onPick, onCopyAll }: Props) {
  const surprise = () => {
    const choice = presets[Math.floor(Math.random() * presets.length)]
    onPick(choice.seed, choice.mode)
  }

  return (
    <section className="quick-palette">
      <div className="quick-palette-head">
        <div>
          <div className="quick-palette-kicker">QUICK START / SIGNAL9 DIRECTIONS</div>
          <p>Jump straight into a considered colour direction.</p>
        </div>
        <button className="quick-surprise" onClick={surprise}><Shuffle size={13}/> Surprise me</button>
      </div>
      <div className="quick-preset-grid">
        {presets.map(preset => (
          <button className="quick-preset" key={preset.name} onClick={() => onPick(preset.seed, preset.mode)}>
            <span className="quick-preset-chip" style={{ background: preset.seed }} />
            <span className="quick-preset-copy"><strong>{preset.name}</strong><small>{preset.note}</small></span>
            <Sparkles size={13} className="quick-preset-icon"/>
          </button>
        ))}
      </div>
      <button className="quick-copy-all" onClick={onCopyAll}><Copy size={13}/> Copy all palette HEX values</button>
    </section>
  )
}
