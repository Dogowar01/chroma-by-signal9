export const clamp=(n:number,min=0,max=255)=>Math.max(min,Math.min(max,Math.round(n)))
export function hexToRgb(hex:string){const h=hex.replace('#','');return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16)}}
export function rgbToHex(r:number,g:number,b:number){return '#'+[r,g,b].map(v=>clamp(v).toString(16).padStart(2,'0')).join('').toUpperCase()}
export function rotateHue(hex:string,deg:number){const {r,g,b}=hexToRgb(hex);let rr=r/255,gg=g/255,bb=b/255;const max=Math.max(rr,gg,bb),min=Math.min(rr,gg,bb),d=max-min;let h=0,s=max===0?0:d/max,v=max;if(d){switch(max){case rr:h=(gg-bb)/d+(gg<bb?6:0);break;case gg:h=(bb-rr)/d+2;break;default:h=(rr-gg)/d+4;}h*=60}h=(h+deg+360)%360;const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let out:[number,number,number]=[0,0,0];if(h<60)out=[c,x,0];else if(h<120)out=[x,c,0];else if(h<180)out=[0,c,x];else if(h<240)out=[0,x,c];else if(h<300)out=[x,0,c];else out=[c,0,x];return rgbToHex((out[0]+m)*255,(out[1]+m)*255,(out[2]+m)*255)}
export function makePalette(seed:string,mode:string,count=5){
  const angleSets:Record<string,number[]>={
    'Analogous':[-40,-20,0,20,40],
    'Complementary':[0,180,180,0,180],
    'Split complementary':[0,150,210,0,150],
    'Triadic':[0,120,240,120,240],
    'Monochromatic':[0,0,0,0,0],
    'Balanced exploration':[0,28,180,208,330]
  }
  const angles=angleSets[mode]||angleSets['Balanced exploration']
  const base=hexToRgb(seed)
  return Array.from({length:count},(_,i)=>{
    if(mode==='Monochromatic'){
      const {r,g,b}=base
      const stops=[.38,.56,.74,.88,1]
      const f=stops[i%stops.length]
      return rgbToHex(r*f,g*f,b*f)
    }
    return rotateHue(seed,angles[i%angles.length])
  })
}
export function extractColours(canvas:HTMLCanvasElement,count=6){const ctx=canvas.getContext('2d');if(!ctx) return [];const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);const buckets=new Map<string,number>();for(let i=0;i<data.length;i+=16){if(data[i+3]<180)continue;const r=Math.round(data[i]/32)*32,g=Math.round(data[i+1]/32)*32,b=Math.round(data[i+2]/32)*32;const key=rgbToHex(r,g,b);buckets.set(key,(buckets.get(key)||0)+1)}return [...buckets.entries()].sort((a,b)=>b[1]-a[1]).slice(0,count).map(x=>x[0])}
