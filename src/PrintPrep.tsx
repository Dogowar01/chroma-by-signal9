import { useMemo, useState } from 'react'
import { Printer, Download, Info } from 'lucide-react'
import type { Palette } from './db'
import './PrintPrep.css'

type Props = { palettes: Palette[]; onNotify?: (message: string) => void }
function rgb(hex: string) { const n=parseInt(hex.replace('#',''),16); return [(n>>16)&255,(n>>8)&255,n&255] }
function cmykEstimate(hex: string) {
  const [r,g,b]=rgb(hex).map(v=>v/255)
  const k=1-Math.max(r,g,b)
  if(k>=0.999) return [0,0,0,100]
  return [Math.round((1-r-k)/(1-k)*100),Math.round((1-g-k)/(1-k)*100),Math.round((1-b-k)/(1-k)*100),Math.round(k*100)]
}
export default function PrintPrep({palettes,onNotify}:Props){
 const [selected,setSelected]=useState(palettes[0]?.id??'')
 const [size,setSize]=useState<'A4'|'A3'>('A4')
 const [orientation,setOrientation]=useState<'portrait'|'landscape'>('portrait')
 const [showValues,setShowValues]=useState(true)
 const palette=useMemo(()=>palettes.find(p=>p.id===selected),[palettes,selected])
 const print=()=>{if(!palette){onNotify?.('Save a palette before preparing a print sheet');return}window.print()}
 const download=()=>{if(!palette)return;const data={app:'CHROMA by Signal9',palette,printSheet:{size,orientation,generatedAt:new Date().toISOString()},notice:'CMYK values are mathematical estimates only. Confirm conversion using your print provider’s ICC profile.'};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${palette.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-print-sheet.json`;a.click();URL.revokeObjectURL(url)}
 return <div className="print-prep">
  <div className="pp-controls">
   <div><div className="eyebrow">OUTPUT WORKSPACE / PRINT REFERENCE</div><h2>Prepare a colour sheet.</h2><p>Build a clean reference sheet for studio use, artwork planning or a print conversation.</p></div>
   <div className="pp-control-grid">
    <label>PALETTE<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a saved palette</option>{palettes.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>PAGE SIZE<select value={size} onChange={e=>setSize(e.target.value as 'A4'|'A3')}><option>A4</option><option>A3</option></select></label>
    <label>ORIENTATION<select value={orientation} onChange={e=>setOrientation(e.target.value as 'portrait'|'landscape')}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
    <label className="pp-check"><input type="checkbox" checked={showValues} onChange={e=>setShowValues(e.target.checked)}/> Show colour values</label>
   </div>
   <div className="pp-actions"><button className="primary-btn" onClick={print} disabled={!palette}><Printer size={15}/> Print / Save PDF</button><button className="outline-btn" onClick={download} disabled={!palette}><Download size={14}/> Export data</button></div>
   <div className="pp-warning"><Info size={15}/><span>CMYK values are approximate mathematical conversions, not printer-profile conversions. Always use your print provider’s ICC profile for final production.</span></div>
  </div>
  {palette ? <div className={`pp-paper pp-${size.toLowerCase()} pp-${orientation}`}>
    <header><div className="pp-brand">CHROMA <span>BY SIGNAL9</span></div><div className="pp-doc-type">COLOUR REFERENCE SHEET</div></header>
    <div className="pp-title"><h1>{palette.name}</h1><p>{palette.source} · {new Date(palette.createdAt).toLocaleDateString()}</p>{palette.note&&<p>{palette.note}</p>}</div>
    <div className="pp-swatches">{palette.colours.map((c,i)=>{const [r,g,b]=rgb(c),[cc,mm,yy,kk]=cmykEstimate(c);return <article key={`${c}-${i}`}><div className="pp-chip" style={{background:c}}/><strong>{`Colour ${String(i+1).padStart(2,'0')}`}</strong>{showValues&&<div className="pp-values"><span>{c.toUpperCase()}</span><span>RGB {r} / {g} / {b}</span><span>CMYK* {cc} / {mm} / {yy} / {kk}</span></div>}</article>})}</div>
    <footer><span>* CMYK values are estimates only; verify with the intended printer and ICC profile.</span><span>CHROMA BY SIGNAL9 · {size}</span></footer>
  </div> : <div className="pp-empty">Save a palette in Palette Studio, then select it here to prepare a print reference.</div>}
 </div>
}
