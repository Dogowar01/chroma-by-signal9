import { useMemo } from 'react'
import { Sparkles } from 'lucide-react'
import './ChromaticStage.css'

type Props = { colours: string[]; onGenerate: () => void }

export default function ChromaticStage({ colours, onGenerate }: Props) {
  const swatches = useMemo(() => {
    const fallback = ['#B66C56', '#D5B18A', '#718A7A', '#526A83', '#D1C8B7']
    return Array.from({ length: 5 }, (_, i) => colours[i] || fallback[i])
  }, [colours])

  return (
    <aside className="chromatic-stage" aria-label="Animated preview of the current colour palette">
      <div className="stage-orbit stage-orbit-one" />
      <div className="stage-orbit stage-orbit-two" />
      <div className="stage-orbit stage-orbit-three" />
      <div className="stage-core">
        <div className="stage-core-inner">
          <span className="stage-core-kicker">SIGNAL9</span>
          <strong>CHROMA</strong>
          <span className="stage-core-caption">COLOUR IN MOTION</span>
        </div>
      </div>
      {swatches.map((colour, i) => (
        <span key={`${colour}-${i}`} className={`stage-orb stage-orb-${i + 1}`} style={{ background: colour, ['--orb-colour' as string]: colour }} title={colour} />
      ))}
      <div className="stage-label"><span className="stage-live-dot" /> CURRENT PALETTE <b>{swatches.length.toString().padStart(2, '0')} TONES</b></div>
      <button className="stage-refresh" type="button" onClick={onGenerate}><Sparkles size={14} /> Regenerate spectrum</button>
    </aside>
  )
}
