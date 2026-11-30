import { hexToRgb } from './colour'

export type ColourMetrics = { hex:string; hue:number; saturation:number; lightness:number; luminance:number; lab:[number,number,number]; temperature:'Warm'|'Cool'|'Neutral'; role:string }
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n))
const round=(n:number,d=0)=>Number(n.toFixed(d))

export function rgbToHsl(r:number,g:number,b:number){
  r/=255;g/=255;b/=255
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min
  let h=0,s=0;const l=(max+min)/2
  if(delta){s=delta/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/delta)%6;break;case g:h=(b-r)/delta+2;break;default:h=(r-g)/delta+4}h*=60;if(h<0)h+=360}
  return {h,s:s*100,l:l*100}
}
function linear(v:number){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
export function relativeLuminance(hex:string){const {r,g,b}=hexToRgb(hex);return .2126*linear(r)+.7152*linear(g)+.0722*linear(b)}
export function contrastRatio(a:string,b:string){const x=relativeLuminance(a),y=relativeLuminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function rgbToLab(hex:string):[number,number,number]{
  const {r,g,b}=hexToRgb(hex);let x=linear(r)*.4124564+linear(g)*.3575761+linear(b)*.1804375;let y=linear(r)*.2126729+linear(g)*.7151522+linear(b)*.072175;let z=linear(r)*.0193339+linear(g)*.119192+linear(b)*.9503041
  x/= .95047;y/=1;z/=1.08883
  const f=(t:number)=>t>.008856?Math.cbrt(t):7.787*t+16/116
  const fx=f(x),fy=f(y),fz=f(z)
  return [116*fy-16,500*(fx-fy),200*(fy-fz)]
}
function deltaE(a:[number,number,number],b:[number,number,number]){return Math.sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2)}
function hueDistance(a:number,b:number){const d=Math.abs(a-b)%360;return Math.min(d,360-d)}
function temperature(h:number,s:number):'Warm'|'Cool'|'Neutral'{if(s<12)return 'Neutral';return h<70||h>=330?'Warm':h>=160&&h<290?'Cool':'Neutral'}
function roleFor(index:number,metrics:{hue:number;saturation:number;lightness:number}[],averageL:number){
  if(index===0)return 'Starting colour'
  const m=metrics[index]
  if(m.saturation>=Math.max(...metrics.map(x=>x.saturation))*.92)return 'High-chroma accent'
  if(m.lightness<averageL-14)return 'Shadow / anchor'
  if(m.lightness>averageL+14)return 'Highlight'
  return 'Supporting colour'
}
export function analysePalette(colours:string[]):ColourMetrics[]{
  const raw=colours.map(hex=>{const hsl=rgbToHsl(...Object.values(hexToRgb(hex)) as [number,number,number]);return {hex:hex.toUpperCase(),hue:hsl.h,saturation:hsl.s,lightness:hsl.l,luminance:relativeLuminance(hex),lab:rgbToLab(hex),temperature:temperature(hsl.h,hsl.s)}})
  const avg=raw.reduce((s,x)=>s+x.lightness,0)/(raw.length||1)
  return raw.map((m,i)=>({...m,role:roleFor(i,raw,avg)}))
}
export function paletteInsights(colours:string[]){
  const metrics=analysePalette(colours);if(!metrics.length)return null
  const avgSat=metrics.reduce((s,m)=>s+m.saturation,0)/metrics.length
  const avgLight=metrics.reduce((s,m)=>s+m.lightness,0)/metrics.length
  const warm=metrics.filter(m=>m.temperature==='Warm').length,cool=metrics.filter(m=>m.temperature==='Cool').length
  const active=metrics.filter(m=>m.saturation>=35).length
  const huePairs:number[]=[]
  for(let i=0;i<metrics.length;i++)for(let j=i+1;j<metrics.length;j++)huePairs.push(hueDistance(metrics[i].hue,metrics[j].hue))
  const hueSpread=huePairs.length?huePairs.reduce((a,b)=>a+b,0)/huePairs.length:0
  const sorted=[...metrics].sort((a,b)=>a.lightness-b.lightness)
  let minContrast=Infinity,weakPair:[string,string]|null=null
  for(let i=0;i<colours.length;i++)for(let j=i+1;j<colours.length;j++){const c=contrastRatio(colours[i],colours[j]);if(c<minContrast){minContrast=c;weakPair=[colours[i],colours[j]]}}
  const mood=avgSat<22?'Quiet · restrained':avgSat<48?'Measured · balanced':'Expressive · energetic'
  const temperatureRead=warm>cool?'Warm-leaning':cool>warm?'Cool-leaning':'Temperature-balanced'
  const contrastRead=sorted[sorted.length-1].lightness-sorted[0].lightness
  const contrastNote=contrastRead>48?'Strong light-to-dark range gives the palette clear visual hierarchy.':contrastRead>25?'Moderate tonal range; enough separation for layered compositions.':'Compressed tonal range; consider adding a much lighter or darker value for stronger structure.'
  const saturationNote=avgSat>62?'High saturation carries energy. Use the brightest colours selectively so the image can breathe.':avgSat<25?'Low saturation creates a quiet foundation. A small, deliberate accent could add focus.':'A moderate saturation level gives you room to balance focal and supporting colours.'
  const harmonyNote=hueSpread<28?'The hues sit close together, creating cohesion and a unified atmosphere.':hueSpread<68?'There is a gentle spread of hue, offering variety without strong colour tension.':hueSpread<112?'The palette has noticeable hue contrast; use area and saturation to control the visual competition.':'The hues are widely separated. Establish one dominant colour and let the others play supporting roles.'
  return {metrics,avgSat:round(avgSat),avgLight:round(avgLight),warm,cool,temperatureRead,mood,hueSpread:round(hueSpread),contrastRead:round(contrastRead),contrastNote,saturationNote,harmonyNote,minContrast:Number.isFinite(minContrast)?round(minContrast,2):null,weakPair}
}
export function textColourFor(hex:string){return contrastRatio(hex,'#FFFFFF')>=contrastRatio(hex,'#171A16')?'#FFFFFF':'#171A16'}
export function describeColour(hex:string){const m=analysePalette([hex])[0];const light=m.lightness<30?'deep':m.lightness<68?'mid-value':'light';const chroma=m.saturation<18?'muted':m.saturation<55?'moderately saturated':'highly saturated';return `${light}, ${chroma} ${m.temperature.toLowerCase()} colour`}
