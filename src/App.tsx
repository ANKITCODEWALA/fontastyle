// src/App.tsx — Ultra Pro Build (All Planned Features)
// - 50+ Fonts gallery + Favorites/Recent + Templates
// - Text (per-line styling), Auto-fit to width
// - Stickers: Text/Emoji + Image (PNG/WebP) with layer order
// - Colors: gradient (3 stops), outline, glow
// - Export: PNG, SVG, Copy SVG, BG image support
// - Import/Export JSON (full scene)
// - Font cache (offline feel via localStorage link re-attach)
// - Undo/Redo

import React, { useEffect, useMemo, useRef, useState } from 'react'

/* ================== THEME / GLOBAL ================== */
const T = { bg1:'#0B0F2B', bg2:'#1A2C4F', card:'#0f1b35', border:'#2b3f63', txt:'#EAF2FF', sub:'#BFD2FF', accent:'#2F4B80' }
const Global = () => (
  <style>{`
    *{box-sizing:border-box} html,body,#root{height:100%}
    body{margin:0;background:linear-gradient(180deg, ${T.bg1}, ${T.bg2}); color:${T.txt}; font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,'Noto Sans',sans-serif;}
    .wrap{max-width:1120px;margin:0 auto;padding:16px 16px 104px}
    .h{margin:0 0 12px;font-size:20px}
    .card{background:${T.card}; border:1px solid ${T.border}; border-radius:16px; padding:12px}
    .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .btn{background:${T.accent};color:#fff;border:1px solid ${T.border};border-radius:12px;padding:10px 12px;cursor:pointer}
    .btn.ghost{background:transparent}
    .btn.small{padding:7px 10px;border-radius:10px}
    .btn.icon{display:inline-flex;align-items:center;gap:6px}
    .btn.toggle.on{outline:2px solid #78c0ff}
    .chip{border:1px solid ${T.border}; background:#0d1a31; color:#cfe1ff; padding:6px 10px; border-radius:999px; cursor:pointer; user-select:none}
    .chip.on{outline:2px solid #78c0ff}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
    .fCard{background:#0d1a31;border:1px solid ${T.border};border-radius:14px;padding:12px;cursor:pointer; position:relative}
    .fav{position:absolute;right:10px;top:8px;font-size:18px}
    .fName{font-size:12px;opacity:.85;margin-top:8px}
    .search{width:100%;border-radius:12px;padding:10px 12px;border:1px solid ${T.border};background:#0e1a33;color:#fff}
    .ta{width:100%;min-height:100px;border-radius:12px;padding:10px 12px;border:1px solid ${T.border};background:#0e1a33;color:#fff}
    .canvasShell{border:1px dashed ${T.border};border-radius:14px;overflow:hidden;background:#0b1530;position:relative}
    .sRow{display:flex;gap:8px;flex-wrap:wrap}
    .bottomNav{position:fixed;left:0;right:0;bottom:0;background:#0d162a;border-top:1px solid ${T.border};display:grid;grid-template-columns:repeat(5,1fr)}
    .tabBtn{padding:12px 8px;color:#dbe9ff;text-align:center;cursor:pointer}
    .tabBtn.on{background:#0c1a34;color:#fff;font-weight:600}
    .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
    .themeCard{border:1px solid ${T.border};border-radius:14px;overflow:hidden;cursor:pointer}
    .tSwatch{height:80px}
    .tMeta{padding:8px 10px;font-size:13px}
    .phoneFrame{max-width:390px;margin-left:auto;margin-right:auto}
    .layersList{display:flex;flex-direction:column;gap:6px;max-height:200px;overflow:auto}
    .layerItem{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;background:#0e1a33;border:1px solid ${T.border};border-radius:10px;padding:6px 8px}
    .lineList{display:flex;flex-direction:column;gap:8px}
    .lineItem{display:grid;grid-template-columns:1fr 110px 90px 36px;gap:8px;align-items:center}
    .bgThumb{position:absolute;inset:0;object-fit:cover;width:100%;height:100%}
    @media (max-width:780px){ .row{grid-template-columns:1fr} }
  `}</style>
)

/* ================== HELPERS ================== */
function splitGraphemes(text:string, locale='hi'){
  const anyIntl:any = Intl as any
  if (anyIntl?.Segmenter){
    const seg = new anyIntl.Segmenter(locale, { granularity:'grapheme' })
    return Array.from(seg.segment(text), (s:any)=> s.segment as string)
  }
  return Array.from(text)
}
function smartTruncate(input:string, charLimit:number, suffix='… Read more'){
  if(!input) return ''
  if(input.length<=charLimit) return input
  const clusters = splitGraphemes(input)
  let acc=''
  for(const g of clusters){ if((acc+g+suffix).length>charLimit) break; acc+=g }
  return acc+suffix
}
function ensureFontLink(family: string){
  const id = 'gf_'+encodeURIComponent(family)
  if(document.getElementById(id)) return
  const q = family.replace(/'/g,'').trim().replace(/\s+/g,'+')
  const link = document.createElement('link')
  link.id = id; link.rel='stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${q}:wght@400;700&display=swap`
  document.head.appendChild(link)
  // cache the href
  const cache = JSON.parse(localStorage.getItem('fa_font_links')||'[]') as string[]
  if(!cache.includes(link.href)){ cache.push(link.href); localStorage.setItem('fa_font_links', JSON.stringify(cache)) }
}
function restoreFontLinksFromCache(){
  try{
    const cache = JSON.parse(localStorage.getItem('fa_font_links')||'[]') as string[]
    cache.forEach(href=>{
      if(!Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(l=> (l as HTMLLinkElement).href===href)){
        const link = document.createElement('link'); link.rel='stylesheet'; (link as HTMLLinkElement).href=href; document.head.appendChild(link)
      }
    })
  }catch{}
}

/* ================== FONTS LIB (50+) ================== */
type FontItem = { name:string; family:string; tags:string[] }
const FONT_NAMES = [
  'Poppins','Inter','Rubik','Montserrat','Oswald','Playfair Display','Merriweather','Lora','Work Sans','Nunito','Quicksand','Raleway','Bebas Neue','DM Sans','Archivo','Cairo','Cabin','Urbanist','Kanit','Comfortaa',
  'Great Vibes','Dancing Script','Pacifico','Merienda','Satisfy','Shadows Into Light',
  // Hindi/Indic
  'Noto Sans Devanagari','Noto Serif Devanagari','Hind','Mukta','Teko','Rajdhani','Kalam','Laila','Baloo 2','Palanquin','Martel','Tiro Devanagari Hindi','Yantramanav',
  // Extras
  'Abril Fatface','Bitter','Heebo','Fira Sans','Exo 2','Josefin Sans','Overpass','Asap','Barlow','Source Sans 3','Source Serif 4','IBM Plex Sans','Manrope','Jost'
]
const FONTS: FontItem[] = FONT_NAMES.map(n=>({ name:n, family:`'${n}'`, tags:(
  /Noto|Hind|Mukta|Teko|Rajdhani|Kalam|Laila|Baloo|Palanquin|Martel|Tiro|Yantramanav/i.test(n) ? ['Hindi'] :
  /Script|Vibes|Pacifico|Merienda|Satisfy|Shadows/i.test(n) ? ['Handwritten','English'] :
  ['English']
)}))

/* ================== PRESETS & TEMPLATES ================== */
type ThemePreset = { name:string; c1:string; c2:string; c3:string; stroke:string; sw:number; glow:number; glowC:string; angle:number; bg:boolean }
const PRESETS: ThemePreset[] = [
  { name:'Sapphire Nightfall', c1:'#6078A4', c2:'#2F4B80', c3:'#F5F5F5', stroke:'#ffffff', sw:2, glow:12, glowC:'#00000088', angle:180, bg:false },
  { name:'Neon Mint',         c1:'#B7FFD8', c2:'#34D399', c3:'#065F46', stroke:'#001018', sw:2, glow:10, glowC:'#00ffcc66', angle:90,  bg:false },
  { name:'Rose Gold',         c1:'#FAD0C4', c2:'#FFD1FF', c3:'#F6A5C0', stroke:'#402B2B', sw:1, glow:8,  glowC:'#ffb6c155', angle:0,   bg:false },
  { name:'Steel Blue',        c1:'#D1E4F9', c2:'#6D9EEB', c3:'#1E3A8A', stroke:'#0B0F2B', sw:3, glow:16, glowC:'#1e3a8a66', angle:225, bg:true  },
  { name:'Sunset Punch',      c1:'#ffd89b', c2:'#ff7e5f', c3:'#5b2c83', stroke:'#2b103a', sw:2, glow:14, glowC:'#ff7e5f66', angle:200, bg:false },
  { name:'Aqua Wave',         c1:'#A1C4FD', c2:'#C2E9FB', c3:'#1E3A8A', stroke:'#0B0F2B', sw:2, glow:10, glowC:'#87cefa66', angle:270, bg:true  }
]
type TemplateScene = { name:string; textLines: LineItem[]; preset: ThemePreset; stickers?: Sticker[]; bg?: string|null }
const TEMPLATES: TemplateScene[] = [
  {
    name:'Quote Card',
    preset: PRESETS[2], // Rose Gold
    textLines: [
      { text:'“Sapne wahi sach hote', color:'#ffffff', font:"'Playfair Display'", sizeMul:1.1 },
      { text:'jo hum jagte hue dekhte hai.”', color:'#ffffff', font:"'Playfair Display'", sizeMul:1.1 },
      { text:'— A.P.J. Abdul Kalam', color:'#ffd6e7', font:"'Poppins'", sizeMul:.6 },
    ],
    stickers:[{ id:randId(), type:'text', text:'✨', x:40, y:40, size:40, font:"'Poppins'", color:'#fff', selected:false }]
  },
  {
    name:'YouTube Header',
    preset: PRESETS[0], // Sapphire
    textLines: [
      { text:'TECH UPDATES', color:'#ffffff', font:"'Oswald'", sizeMul:1.2 },
      { text:'Daily Shorts • Hindi', color:'#d3e6ff', font:"'Inter'", sizeMul:.7 }
    ],
  },
  {
    name:'Thumbnail Punch',
    preset: PRESETS[4], // Sunset Punch
    textLines: [
      { text:'FREE FONTS', color:'#ffffff', font:"'Bebas Neue'", sizeMul:1.4 },
      { text:'for Reels/Shorts', color:'#fff1e0', font:"'Montserrat'", sizeMul:.9 }
    ],
  }
]

/* ================== TYPES ================== */
type StickerText = { id:string; type:'text'; text:string; x:number; y:number; size:number; font:string; color:string; selected?:boolean }
type StickerImage = { id:string; type:'image'; src:string; x:number; y:number; w:number; h:number; selected?:boolean }
type Sticker = StickerText | StickerImage
type LineItem = { text:string; font:string; color:string; sizeMul:number }

/* ================== UTIL ================== */
const randId = ()=> Math.random().toString(36).slice(2)

/* ================== APP ================== */
export default function App(){
  const [tab, setTab] = useState<'fonts'|'style'|'stickers'|'templates'|'export'>('fonts')
  const [phone, setPhone] = useState(false)

  // Text – now per-line
  const [baseFontSize,setBaseFontSize] = useState(64)
  const [lines,setLines] = useState<LineItem[]>([
    { text:"नमस्ते! Font AStyle में स्वागत है ✨", font:"'Poppins'", color:'#ffffff', sizeMul:1 },
    { text:"Hindi + English demo.", font:"'Inter'", color:'#dbe9ff', sizeMul:.8 }
  ])
  const currentFonts = useMemo(()=> Array.from(new Set(lines.map(l=>l.font))), [lines])

  // Effects
  const [outline,setOutline] = useState(true)
  const [strokeWidth,setStrokeWidth] = useState(2)
  const [strokeColor,setStrokeColor] = useState('#ffffff')
  const [glow,setGlow] = useState(12)
  const [glowColor,setGlowColor] = useState('#00000099')
  const [gradient,setGradient] = useState(true)
  const [gradAngle,setGradAngle] = useState(180)
  const [col1,setCol1] = useState('#6078A4')
  const [col2,setCol2] = useState('#2F4B80')
  const [col3,setCol3] = useState('#F5F5F5')
  const [transparentBG,setTransparentBG] = useState(true)

  // Auto-fit
  const [autoFit,setAutoFit] = useState(true)
  const [fitPadding,setFitPadding] = useState(24)

  // Background image
  const [bgImage,setBgImage] = useState<string|null>(null)
  const [bgFit,setBgFit] = useState<'cover'|'contain'|'stretch'>('cover')

  // Fonts filter & collections
  const [q,setQ] = useState('')
  const [tag,setTag] = useState<'All'|'Hindi'|'English'|'Handwritten'>('All')
  const [favs,setFavs] = useState<string[]>(()=> JSON.parse(localStorage.getItem('fa_favs')||'[]'))
  const [recent,setRecent] = useState<string[]>(()=> JSON.parse(localStorage.getItem('fa_recent')||'[]'))

  // Stickers
  const [stickers,setStickers] = useState<Sticker[]>([])
  const [newSticker,setNewSticker] = useState('🔥 Sticker')
  const [dragId,setDragId] = useState<string|undefined>(undefined)

  // Read-More demo (for list or captions)
  const [charLimit,setCharLimit] = useState(140)
  const truncated = useMemo(()=> smartTruncate(lines.map(l=>l.text).join(' '), charLimit, '… Read more'), [lines,charLimit])

  // Canvas & export size
  const canvasRef = useRef<HTMLCanvasElement|null>(null)
  const [expW,setExpW] = useState(1200), [expH,setExpH] = useState(600)

  // Undo/Redo
  type Snapshot = ReturnType<typeof snapshot>
  const [undoStack,setUndoStack] = useState<Snapshot[]>([])
  const [redoStack,setRedoStack] = useState<Snapshot[]>([])
  const pushHistory = () => setUndoStack(s=>[snapshot(), ...s].slice(0,50)) // keep last 50
  const snapshot = ()=> ({
    baseFontSize, lines: JSON.parse(JSON.stringify(lines)) as LineItem[],
    outline, strokeWidth, strokeColor, glow, glowColor,
    gradient, gradAngle, col1, col2, col3, transparentBG,
    autoFit, fitPadding, bgImage, bgFit,
    stickers: JSON.parse(JSON.stringify(stickers)) as Sticker[],
    expW, expH
  })
  const restore = (snap:Snapshot)=>{
    setBaseFontSize(snap.baseFontSize); setLines(snap.lines)
    setOutline(snap.outline); setStrokeWidth(snap.strokeWidth); setStrokeColor(snap.strokeColor)
    setGlow(snap.glow); setGlowColor(snap.glowColor)
    setGradient(snap.gradient); setGradAngle(snap.gradAngle); setCol1(snap.col1); setCol2(snap.col2); setCol3(snap.col3); setTransparentBG(snap.transparentBG)
    setAutoFit(snap.autoFit); setFitPadding(snap.fitPadding)
    setBgImage(snap.bgImage); setBgFit(snap.bgFit)
    setStickers(snap.stickers); setExpW(snap.expW); setExpH(snap.expH)
  }
  const undo = ()=>{ if(undoStack.length){ setRedoStack(r=>[snapshot(),...r]); const [s,...rest]=undoStack; setUndoStack(rest); restore(s) } }
  const redo = ()=>{ if(redoStack.length){ setUndoStack(u=>[snapshot(),...u]); const [s,...rest]=redoStack; setRedoStack(rest); restore(s) } }
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='z'){ e.preventDefault(); undo() }
      if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='y'){ e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  })

  // Restore font links cache early
  useEffect(()=>{ restoreFontLinksFromCache(); ensureFontLink('Poppins'); ensureFontLink('Noto Sans Devanagari') },[])

  // Persist favs/recent
  useEffect(()=> localStorage.setItem('fa_favs', JSON.stringify(favs)), [favs])
  useEffect(()=> localStorage.setItem('fa_recent', JSON.stringify(recent)), [recent])

  // ===== draw =====
  useEffect(()=>{
    const c = canvasRef.current; if(!c) return
    const ctx = c.getContext('2d'); if(!ctx) return
    const DPR = window.devicePixelRatio||1
    const r = c.getBoundingClientRect()
    c.width = Math.max(320, r.width*DPR); c.height = Math.max(260, r.height*DPR); ctx.setTransform(DPR,0,0,DPR,0,0)
    const W = r.width, H = r.height

    // BG
    if(transparentBG){ ctx.clearRect(0,0,W,H) }
    else { const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,T.bg1); g.addColorStop(1,T.bg2); ctx.fillStyle=g; ctx.fillRect(0,0,W,H) }

    // BG image (if any)
    if(bgImage){
      const img = new Image(); img.src = bgImage
      img.onload = () => {
        const iw=img.width, ih=img.height
        let dx=0, dy=0, dw=W, dh=H
        if(bgFit==='cover'){
          const s=Math.max(W/iw, H/ih); dw=iw*s; dh=ih*s; dx=(W-dw)/2; dy=(H-dh)/2
        } else if(bgFit==='contain'){
          const s=Math.min(W/iw, H/ih); dw=iw*s; dh=ih*s; dx=(W-dw)/2; dy=(H-dh)/2
        } else { /* stretch */ }
        ctx.drawImage(img, dx, dy, dw, dh)
        drawForeground()
      }
    } else {
      drawForeground()
    }

    function measureMaxLineWidth(size:number){
      ctx.textAlign='left'; ctx.textBaseline='top'
      let max=0
      lines.forEach(l=>{ ctx.font = `${(size*l.sizeMul)|0}px ${l.font.split(',')[0]}`; const w = ctx.measureText(l.text).width; if(w>max) max=w })
      return max
    }

    function autoFitSize(size:number){
      if(!autoFit) return size
      const maxW = W - fitPadding*2
      let s=size
      // simple shrink-to-fit
      for(let i=0;i<40;i++){
        const mw = measureMaxLineWidth(s)
        if(mw<=maxW) break
        s = Math.max(8, s-2)
      }
      return s
    }

    function drawForeground(){
      ctx.save()
      const size = autoFitSize(baseFontSize)
      const rad=(gradAngle*Math.PI)/180
      const x1=W/2+Math.cos(rad)*W, y1=H/2+Math.sin(rad)*H
      const g = ctx.createLinearGradient(W/2-x1, H/2-y1, x1, y1)
      g.addColorStop(0,col1); g.addColorStop(0.5,col2); g.addColorStop(1,col3)

      // Base text (per line)
      let y = fitPadding
      lines.forEach(l=>{
        ctx.font = `${(size*l.sizeMul)|0}px ${l.font.split(',')[0]}`
        ctx.shadowBlur = glow; ctx.shadowColor = glowColor
        const fill = gradient ? g : l.color
        if(outline && strokeWidth>0){ ctx.lineWidth=strokeWidth; ctx.strokeStyle=strokeColor; ctx.strokeText(l.text, fitPadding, y) }
        ctx.fillStyle = fill; ctx.fillText(l.text, fitPadding, y)
        y += (size*l.sizeMul)*1.25
      })

      // Stickers (in order)
      stickers.forEach(s=>{
        if(s.type==='text'){
          ctx.save()
          ctx.shadowBlur=8; ctx.shadowColor='#0009'
          ctx.font = `${s.size}px ${s.font.split(',')[0]}`; ctx.fillStyle=s.color
          ctx.fillText(s.text, s.x, s.y)
          if(s.selected){ const w = ctx.measureText(s.text).width, h = s.size*1.15; ctx.strokeStyle='#7dd3fc'; ctx.lineWidth=1.5; ctx.strokeRect(s.x-4,s.y-2,w+8,h+6) }
          ctx.restore()
        } else {
          const img = new Image(); img.src = s.src
          ctx.save()
          img.onload = ()=>{ ctx.shadowBlur=8; ctx.shadowColor='#0009'; ctx.drawImage(img, s.x, s.y, s.w, s.h); if(s.selected){ ctx.strokeStyle='#7dd3fc'; ctx.lineWidth=1.5; ctx.strokeRect(s.x-2,s.y-2,s.w+4,s.h+4) } }
          ctx.restore()
        }
      })
      ctx.restore()
    }
  },[lines,baseFontSize,outline,strokeWidth,strokeColor,glow,glowColor,gradient,gradAngle,col1,col2,col3,transparentBG,autoFit,fitPadding,bgImage,bgFit,stickers])

  // ===== canvas interactions for stickers =====
  const onCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>)=>{
    const c = canvasRef.current!; const rect = c.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    const ctx = c.getContext('2d')!
    // pick top-most
    let hit: string|undefined
    for(let i=stickers.length-1;i>=0;i--){
      const s = stickers[i]
      if(s.type==='text'){
        ctx.font = `${s.size}px ${s.font.split(',')[0]}`
        const w = ctx.measureText(s.text).width, h = s.size*1.15
        if(x>=s.x-4 && x<=s.x+w+4 && y>=s.y-2 && y<=s.y+h+6){ hit=s.id; break }
      } else {
        if(x>=s.x && x<=s.x+s.w && y>=s.y && y<=s.y+s.h){ hit=s.id; break }
      }
    }
    setStickers(list=> list.map(it=> ({...it, selected: it.id===hit})))
    setDragId(hit)
    pushHistory()
  }
  const onCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>)=>{
    if(!dragId) return
    const c = canvasRef.current!; const rect = c.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    setStickers(list=> list.map(it=> it.id===dragId ? ('w' in it ? {...it, x, y} : {...it, x, y}) : it))
  }
  const onCanvasUp = ()=> setDragId(undefined)

  /* ===== Fonts filtering + actions ===== */
  const filtered = FONTS.filter(f=>{
    const hitQ = q.trim()? f.name.toLowerCase().includes(q.toLowerCase()) : true
    const hitTag = tag==='All' ? true : f.tags.includes(tag)
    return hitQ && hitTag
  })
  const favSet = new Set(favs)
  const toggleFav = (name:string)=> setFavs(prev => favSet.has(name) ? prev.filter(x=>x!==name) : [...prev, name])
  const useFont = (f: FontItem)=>{
    ensureFontLink(f.family.replace(/'/g,''))
    // apply to selected line if any, else all
    setLines(ls=>{
      if(document.getSelection()?.toString()){ return ls } // (keep simple)
      return ls.map((l,i)=> i===0 ? {...l, font:`${f.family}, 'Noto Sans Devanagari', system-ui, sans-serif`} : l)
    })
    setRecent(prev=>{
      const next = [f.name, ...prev.filter(x=>x!==f.name)].slice(0,12)
      return next
    })
  }

  /* ===== Import/Export JSON ===== */
  const buildJSON = ()=> JSON.stringify(snapshot(), null, 2)
  const copyJSON = async()=>{ try{ await navigator.clipboard.writeText(buildJSON()); alert('Settings copied!') }catch{ alert('Clipboard blocked') } }
  const importJSON = async(e: React.ChangeEvent<HTMLInputElement>)=>{
    const f = e.target.files?.[0]; if(!f) return
    try{
      const txt = await f.text()
      const data = JSON.parse(txt)
      restore(data); setUndoStack([]); setRedoStack([])
      alert('Imported successfully!')
    }catch{ alert('Invalid JSON') }
    e.target.value=''
  }

  /* ===== Exporters ===== */
  const buildSVG = ()=>{
    const width=expW, height=expH
    const angle=gradAngle; const r=(angle%360)*Math.PI/180; const x=Math.cos(r), y=Math.sin(r)
    const map=(v:number)=>(v+1)/2; const x1=map(-x), y1=map(-y), x2=map(x), y2=map(y)
    const gid='g_'+randId(), fid='f_'+randId()
    const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&apos;')

    // compute sizes similar to canvas auto-fit
    // rough measure using an offscreen canvas
    const oc = document.createElement('canvas'); const octx = oc.getContext('2d')!
    let size = baseFontSize
    if(autoFit){
      const maxW = width - fitPadding*2
      for(let i=0;i<60;i++){
        let mw = 0
        lines.forEach(l=>{ octx.font = `${(size*l.sizeMul)|0}px ${l.font.split(',')[0]}`; const w = octx.measureText(l.text).width; if(w>mw) mw=w })
        if(mw<=maxW) break
        size = Math.max(8,size-2)
      }
    }

    const textSVG = lines.map((l,idx)=>{
      const s = (size*l.sizeMul)|0
      const y = fitPadding + idx * s * 1.25
      return `<text x="${fitPadding}" y="${y}" font-family="${l.font}" font-size="${s}" stroke="${outline?strokeColor:'none'}" stroke-width="${outline?strokeWidth:0}" paint-order="stroke" filter="url(#${fid})" fill="${gradient?`url(#${gid})`:l.color}">${esc(l.text)}</text>`
    }).join('\n')

    const stickerSVG = stickers.map(s=>{
      if(s.type==='text'){
        return `<text x="${s.x}" y="${s.y}" font-family="${s.font}" font-size="${s.size}" fill="${'#ffffff'}" filter="url(#${fid})">${esc(s.text)}</text>`
      } else {
        return `<image href="${s.src}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" />`
      }
    }).join('\n')

    const bg = transparentBG ? '' : `<rect x="0" y="0" width="100%" height="100%" fill="url(#bg)"/>`
    const bgImg = bgImage ? `<image href="${bgImage}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${bgFit==='cover'?'xMidYMid slice': bgFit==='contain'?'xMidYMid meet':'none'}" />` : ''

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <linearGradient id="${gid}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
      <stop offset="0%" stop-color="${col1}"/><stop offset="50%" stop-color="${col2}"/><stop offset="100%" stop-color="${col3}"/>
    </linearGradient>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${T.bg1}"/><stop offset="100%" stop-color="${T.bg2}"/>
    </linearGradient>
    <filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="b"/><feFlood flood-color="${glowColor}"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  ${!transparentBG?bg:''}
  ${bgImg}
  ${textSVG}
  ${stickerSVG}
</svg>`
  }
  const exportSVG = ()=>{ const svg=buildSVG(); const blob=new Blob([svg],{type:'image/svg+xml'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`FontAStyle_${Date.now()}.svg`; a.click(); URL.revokeObjectURL(url) }
  const copySVG = async()=>{ try{ await navigator.clipboard.writeText(buildSVG()); alert('SVG copied!') }catch{ alert('Clipboard blocked') } }
  const exportPNG = ()=>{
    const cnv = document.createElement('canvas'); cnv.width=expW; cnv.height=expH
    const ctx = cnv.getContext('2d')!
    if(!transparentBG){ const g=ctx.createLinearGradient(0,0,0,expH); g.addColorStop(0,T.bg1); g.addColorStop(1,T.bg2); ctx.fillStyle=g; ctx.fillRect(0,0,expW,expH) } else ctx.clearRect(0,0,expW,expH)
    // BG image
    if(bgImage){
      const img = new Image(); img.src = bgImage
      img.onload = ()=>{
        const iw=img.width, ih=img.height
        let dx=0, dy=0, dw=expW, dh=expH
        if(bgFit==='cover'){ const s=Math.max(expW/iw, expH/ih); dw=iw*s; dh=ih*s; dx=(expW-dw)/2; dy=(expH-dh)/2 }
        else if(bgFit==='contain'){ const s=Math.min(expW/iw, expH/ih); dw=iw*s; dh=ih*s; dx=(expW-dw)/2; dy=(expH-dh)/2 }
        ctx.drawImage(img, dx, dy, dw, dh)
        drawFG()
      }
    } else drawFG()

    function drawFG(){
      ctx.textAlign='left'; ctx.textBaseline='top'
      // autofit compute
      const oc = document.createElement('canvas'); const octx = oc.getContext('2d')!
      let size = baseFontSize
      if(autoFit){
        const maxW = expW - fitPadding*2
        for(let i=0;i<60;i++){
          let mw=0; lines.forEach(l=>{ octx.font = `${(size*l.sizeMul)|0}px ${l.font.split(',')[0]}`; const w=octx.measureText(l.text).width; if(w>mw) mw=w })
          if(mw<=maxW) break; size = Math.max(8,size-2)
        }
      }
      const rad=(gradAngle*Math.PI)/180; const x1=expW/2+Math.cos(rad)*expW, y1=expH/2+Math.sin(rad)*expH
      const g = ctx.createLinearGradient(expW/2-x1, expH/2-y1, x1, y1); g.addColorStop(0,col1); g.addColorStop(0.5,col2); g.addColorStop(1,col3)

      let y=fitPadding
      lines.forEach(l=>{
        const fs = (size*l.sizeMul)|0
        ctx.font = `${fs}px ${l.font.split(',')[0]}`
        ctx.shadowBlur = glow; ctx.shadowColor = glowColor
        const fill:any = gradient ? g : l.color
        if(outline && strokeWidth>0){ ctx.lineWidth=strokeWidth; ctx.strokeStyle=strokeColor; ctx.strokeText(l.text, fitPadding, y) }
        ctx.fillStyle = fill; ctx.fillText(l.text, fitPadding, y)
        y += fs*1.25
      })
      stickers.forEach(s=>{
        if(s.type==='text'){ ctx.font=`${s.size}px ${s.font.split(',')[0]}`; ctx.shadowBlur=8; ctx.shadowColor='#0009'; ctx.fillStyle='#fff'; ctx.fillText(s.text,s.x,s.y) }
        else { const img=new Image(); img.src=s.src; img.onload=()=>{ ctx.shadowBlur=8; ctx.shadowColor='#0009'; ctx.drawImage(img,s.x,s.y,s.w,s.h) } }
      })
      const url = cnv.toDataURL('image/png'); const a=document.createElement('a'); a.href=url; a.download=`FontAStyle_${Date.now()}.png`; a.click()
    }
  }

  /* ===== UI HELPERS ===== */
  const addLine = ()=>{ pushHistory(); setLines(ls=>[...ls, { text:'New line', font: currentFonts[0] || "'Poppins'", color:'#ffffff', sizeMul:1 }]) }
  const removeLine = (i:number)=>{ pushHistory(); setLines(ls=> ls.filter((_,idx)=>idx!==i)) }
  const moveLine = (i:number, dir:-1|1)=>{ pushHistory(); setLines(ls=>{ const a=[...ls]; const j=i+dir; if(j<0||j>=a.length) return a; const t=a[i]; a[i]=a[j]; a[j]=t; return a }) }

  const addTextSticker = ()=>{ pushHistory(); setStickers(s=>[...s, { id:randId(), type:'text', text:newSticker||'🔥', x:40, y:40, size:36, font:"'Poppins'", color:'#ffffff' }]) }
  const addImageSticker = async(e:React.ChangeEvent<HTMLInputElement>)=>{
    const f = e.target.files?.[0]; if(!f) return
    const ok = /image\/(png|webp|jpeg|jpg)/i.test(f.type)
    if(!ok){ alert('PNG/WebP/JPEG allowed'); e.target.value=''; return }
    const url = URL.createObjectURL(f)
    pushHistory(); setStickers(s=>[...s, { id:randId(), type:'image', src:url, x:60, y:60, w:200, h:200 }])
    e.target.value=''
  }
  const layerUp = (id:string)=>{ pushHistory(); setStickers(s=>{ const a=[...s]; const i=a.findIndex(x=>x.id===id); if(i<0||i===a.length-1) return a; const t=a[i]; a[i]=a[i+1]; a[i+1]=t; return a }) }
  const layerDown = (id:string)=>{ pushHistory(); setStickers(s=>{ const a=[...s]; const i=a.findIndex(x=>x.id===id); if(i<=0) return a; const t=a[i]; a[i]=a[i-1]; a[i-1]=t; return a }) }
  const layerTop = (id:string)=>{ pushHistory(); setStickers(s=>{ const a=[...s]; const i=a.findIndex(x=>x.id===id); if(i<0) return a; const t=a.splice(i,1)[0]; a.push(t); return a }) }
  const layerBottom = (id:string)=>{ pushHistory(); setStickers(s=>{ const a=[...s]; const i=a.findIndex(x=>x.id===id); if(i<0) return a; const t=a.splice(i,1)[0]; a.unshift(t); return a }) }
  const deleteSelected = ()=>{ pushHistory(); setStickers(s=> s.filter(x=>!x.selected)) }

  const applyPreset = (p:ThemePreset)=>{ pushHistory(); setCol1(p.c1); setCol2(p.c2); setCol3(p.c3); setStrokeColor(p.stroke); setStrokeWidth(p.sw); setGlow(p.glow); setGlowColor(p.glowC); setGradAngle(p.angle); setTransparentBG(!p.bg); setGradient(true) }
  const applyTemplate = (t:TemplateScene)=>{ pushHistory(); applyPreset(t.preset); setLines(t.textLines); setStickers(t.stickers||[]); setBgImage(t.bg??null) }

  /* ===== Filtered fonts & favorites/recent ===== */
  const filtered = FONTS.filter(f=>{
    const hitQ = q.trim()? f.name.toLowerCase().includes(q.toLowerCase()) : true
    const hitTag = tag==='All' ? true : f.tags.includes(tag)
    return hitQ && hitTag
  })
  const favSet = new Set(favs)
  const toggleFav = (name:string)=> setFavs(prev => favSet.has(name) ? prev.filter(x=>x!==name) : [...prev, name])
  const useFontForLine = (lineIndex:number, f: FontItem)=>{
    ensureFontLink(f.family.replace(/'/g,''))
    setLines(ls=> ls.map((l,i)=> i===lineIndex ? {...l, font:`${f.family}, 'Noto Sans Devanagari', system-ui, sans-serif`} : l))
    setRecent(prev=> [f.name, ...prev.filter(x=>x!==f.name)].slice(0,12))
  }

  /* ===== UI ===== */
  return (
    <div className="wrap">
      <Global/>
      <h2 className="h">Font AStyle — Ultra Pro</h2>

      {/* Top quick actions */}
      <div className="card" style={{marginBottom:12}}>
        <div className="sRow">
          <button className={`btn small toggle ${phone?'on':''}`} onClick={()=>setPhone(v=>!v)}>{phone?'📱 Phone Preview ON':'📱 Phone Preview OFF'}</button>
          <button className={`btn small toggle ${autoFit?'on':''}`} onClick={()=>setAutoFit(v=>!v)}>↔️ Auto-fit</button>
          <button className="btn small" onClick={undo}>↩️ Undo</button>
          <button className="btn small" onClick={redo}>↪️ Redo</button>
          <button className="btn small ghost icon" onClick={copyJSON}>📋 Export JSON</button>
          <label className="btn small ghost icon" style={{cursor:'pointer'}}>
            📥 Import JSON
            <input type="file" accept=".json,application/json" onChange={importJSON} style={{display:'none'}}/>
          </label>
        </div>
      </div>

      {/* Preview & Controls header */}
      <div className={`card ${phone?'phoneFrame':''}`} style={{marginBottom:12}}>
        <div className="row">
          <div>
            <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Lines (per-line font/color/size)</div>
            <div className="lineList">
              {lines.map((l,idx)=>(
                <div className="lineItem" key={idx}>
                  <input className="search" value={l.text} onChange={e=>{ pushHistory(); setLines(ls=> ls.map((x,i)=> i===idx?{...x,text:e.target.value}:x)) }} />
                  <select className="search" value={l.font} onChange={e=>{ pushHistory(); ensureFontLink(e.target.value.replace(/'/g,'')); setLines(ls=> ls.map((x,i)=> i===idx?{...x,font:e.target.value}:x)) }}>
                    {[l.font, ...FONTS.map(f=>f.family)].filter((v,i,a)=>a.indexOf(v)===i).map(ff=><option key={ff} value={ff}>{ff.replace(/'/g,'')}</option>)}
                  </select>
                  <input type="number" className="search" value={l.sizeMul} step={0.1} onChange={e=>{ pushHistory(); setLines(ls=> ls.map((x,i)=> i===idx?{...x,sizeMul:parseFloat(e.target.value||'1')}:x)) }}/>
                  <input type="color" value={l.color} onChange={e=>{ pushHistory(); setLines(ls=> ls.map((x,i)=> i===idx?{...x,color:e.target.value}:x)) }}/>
                  <div style={{gridColumn:'1 / -1', display:'flex', gap:6, marginTop:6}}>
                    <button className="btn small ghost" onClick={()=>moveLine(idx,-1)}>⬆️</button>
                    <button className="btn small ghost" onClick={()=>moveLine(idx,1)}>⬇️</button>
                    <button className="btn small ghost" onClick={()=>removeLine(idx)}>🗑️ Remove</button>
                    <button className="btn small ghost" onClick={()=>useFontForLine(idx, {name:'Poppins', family:"'Poppins'", tags:['English']})}>Apply Poppins</button>
                  </div>
                </div>
              ))}
              <div className="sRow">
                <button className="btn small" onClick={addLine}>➕ Add line</button>
                <div className="sRow" style={{marginLeft:'auto'}}>
                  <div style={{fontSize:12,opacity:.8,alignSelf:'center'}}>Base Size</div>
                  <input className="search" style={{width:90}} type="number" value={baseFontSize} onChange={e=>{ pushHistory(); setBaseFontSize(parseInt(e.target.value||'64')) }}/>
                  <div style={{fontSize:12,opacity:.8,alignSelf:'center'}}>Fit Padding</div>
                  <input className="search" style={{width:90}} type="number" value={fitPadding} onChange={e=>{ pushHistory(); setFitPadding(parseInt(e.target.value||'24')) }}/>
                </div>
              </div>
            </div>

            <div style={{marginTop:10,fontSize:12,opacity:.8}}>Preview (char-limit):</div>
            <div className="card">{truncated}</div>
          </div>

          <div>
            <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Live Preview {phone ? '(Phone width 390px)' : ''}</div>
            <div className="canvasShell">
              {/* Optional background thumb (pure visual) */}
              <canvas
                ref={canvasRef}
                onMouseDown={onCanvasDown}
                onMouseMove={onCanvasMove}
                onMouseUp={onCanvasUp}
                style={{width:'100%',height: phone ? 380 : 320, display:'block'}}
              />
            </div>
            <div className="sRow" style={{marginTop:8}}>
              <label className="btn small ghost">🖼️ BG Image
                <input type="file" accept="image/*" onChange={async(e)=>{ const f=e.target.files?.[0]; if(!f) return; const url=URL.createObjectURL(f); pushHistory(); setBgImage(url) }} style={{display:'none'}}/>
              </label>
              <select className="search" value={bgFit} onChange={e=>{ pushHistory(); setBgFit(e.target.value as any) }} style={{width:140}}>
                <option value="cover">cover</option>
                <option value="contain">contain</option>
                <option value="stretch">stretch</option>
              </select>
              <button className="btn small ghost" onClick={()=>{ pushHistory(); setBgImage(null) }}>Clear BG</button>
            </div>
          </div>
        </div>
      </div>

      {/* TABS */}
      {tab==='fonts' && (
        <div className={`card ${phone?'phoneFrame':''}`}>
          <div className="row" style={{marginBottom:10}}>
            <input className="search" placeholder="Search fonts…" value={q} onChange={e=>setQ(e.target.value)} />
            <div className="sRow">
              {(['All','Hindi','English','Handwritten'] as const).map(t=>(
                <span key={t} className={`chip ${tag===t?'on':''}`} onClick={()=>setTag(t)}>{t}</span>
              ))}
              <span className="chip" onClick={()=>{ setQ(''); setTag('All') }}>Reset</span>
            </div>
          </div>

          {favs.length>0 && (<>
            <div style={{margin:'6px 0',opacity:.85}}>❤️ Favorites</div>
            <div className="grid" style={{marginBottom:12}}>
              {favs.map(name=>{
                const f = FONTS.find(x=>x.name===name)!; ensureFontLink(f.family.replace(/'/g,''))
                return (
                  <div key={name} className="fCard" onClick={()=>useFontForLine(0,f)}>
                    <div className="fav" onClick={(e)=>{e.stopPropagation(); toggleFav(name)}}>💔</div>
                    <div style={{fontFamily:f.family, fontSize:28, lineHeight:1.2}}>नमस्ते / Hello</div>
                    <div className="fName">{f.name}</div>
                  </div>
                )
              })}
            </div>
          </>)}

          {recent.length>0 && (<>
            <div style={{margin:'6px 0',opacity:.85}}>🕘 Recent</div>
            <div className="grid" style={{marginBottom:12}}>
              {recent.map(name=>{
                const f = FONTS.find(x=>x.name===name)!; ensureFontLink(f.family.replace(/'/g,''))
                return (
                  <div key={name} className="fCard" onClick={()=>useFontForLine(0,f)}>
                    <div style={{fontFamily:f.family, fontSize:28, lineHeight:1.2}}>नमस्ते / Hello</div>
                    <div className="fName">{f.name}</div>
                  </div>
                )
              })}
            </div>
          </>)}

          <div className="grid">
            {filtered.map(f=>{
              ensureFontLink(f.family.replace(/'/g,''))
              const isFav = favSet.has(f.name)
              return (
                <div key={f.name} className="fCard" onClick={()=>useFontForLine(0,f)}>
                  <div className="fav" title={isFav?'Unfavorite':'Favorite'} onClick={(e)=>{e.stopPropagation(); toggleFav(f.name)}}>{isFav?'❤️':'🤍'}</div>
                  <div style={{fontFamily:f.family, fontSize:28, lineHeight:1.2}}>नमस्ते / Hello</div>
                  <div className="fName">{f.name}</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab==='style' && (
        <div className={`card ${phone?'phoneFrame':''}`}>
          <div className="sRow" style={{marginBottom:10}}>
            <button className={`btn toggle ${outline?'on':''}`} onClick={()=>{ pushHistory(); setOutline(v=>!v) }}>✒️ Outline</button>
            <button className={`btn toggle ${glow>0?'on':''}`} onClick={()=>{ pushHistory(); setGlow(g=>g?0:12) }}>✨ Glow</button>
            <button className={`btn toggle ${gradient?'on':''}`} onClick={()=>{ pushHistory(); setGradient(v=>!v) }}>🎨 Gradient</button>
            <button className={`btn toggle ${transparentBG?'on':''}`} onClick={()=>{ pushHistory(); setTransparentBG(v=>!v) }}>🧊 Transparent BG</button>
          </div>

          <div className="row" style={{marginBottom:8}}>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Stroke Width: {strokeWidth}px</div>
              <input type="range" min={0} max={12} value={strokeWidth} onChange={e=>{ pushHistory(); setStrokeWidth(parseInt(e.target.value)) }} style={{width:'100%'}}/>
            </div>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Glow Blur: {glow}px</div>
              <input type="range" min={0} max={40} value={glow} onChange={e=>{ pushHistory(); setGlow(parseInt(e.target.value)) }} style={{width:'100%'}}/>
            </div>
          </div>

          <div className="row" style={{marginBottom:8}}>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Stroke Color</div>
              <input type="color" value={strokeColor} onChange={e=>{ pushHistory(); setStrokeColor(e.target.value) }} style={{width:'100%',height:40,borderRadius:10}}/>
            </div>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Glow Color</div>
              <input type="color" value={glowColor} onChange={e=>{ pushHistory(); setGlowColor(e.target.value) }} style={{width:'100%',height:40,borderRadius:10}}/>
            </div>
          </div>

          <div className="row" style={{marginBottom:8}}>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Gradient Angle: {gradAngle}°</div>
              <input type="range" min={0} max={360} value={gradAngle} onChange={e=>{ pushHistory(); setGradAngle(parseInt(e.target.value)) }} style={{width:'100%'}}/>
            </div>
            <div/>
          </div>

          <div className="row">
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Grad Stop 1</div>
              <input type="color" value={col1} onChange={e=>{ pushHistory(); setCol1(e.target.value) }} style={{width:'100%',height:40,borderRadius:10}}/>
            </div>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Grad Stop 2</div>
              <input type="color" value={col2} onChange={e=>{ pushHistory(); setCol2(e.target.value) }} style={{width:'100%',height:40,borderRadius:10}}/>
            </div>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Grad Stop 3</div>
              <input type="color" value={col3} onChange={e=>{ pushHistory(); setCol3(e.target.value) }} style={{width:'100%',height:40,borderRadius:10}}/>
            </div>
          </div>

          {/* Preset themes */}
          <div style={{marginTop:12, marginBottom:8, opacity:.9}}>🎴 Preset Themes</div>
          <div className="themes">
            {PRESETS.map(p=>(
              <div key={p.name} className="themeCard" onClick={()=>applyPreset(p)}>
                <div className="tSwatch" style={{background:`linear-gradient(${p.angle}deg, ${p.c1}, ${p.c2}, ${p.c3})`}}/>
                <div className="tMeta">{p.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab==='stickers' && (
        <div className={`card ${phone?'phoneFrame':''}`}>
          <div className="sRow" style={{marginBottom:8}}>
            <input className="search" style={{flex:1}} placeholder="Sticker text / emoji" value={newSticker} onChange={e=>setNewSticker(e.target.value)} />
            <button className="btn" onClick={addTextSticker}>➕ Add Text</button>
            <label className="btn ghost">🖼️ Add Image
              <input type="file" accept="image/png,image/webp,image/jpeg" onChange={addImageSticker} style={{display:'none'}}/>
            </label>
            <button className="btn ghost" onClick={deleteSelected}>🗑️ Delete Selected</button>
          </div>

          <div className="layersList">
            {stickers.map((s,idx)=>(
              <div key={s.id} className="layerItem">
                <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
                  {s.type==='text' ? (
                    <>
                      <input className="search" style={{width:180}} value={s.text} onChange={e=>setStickers(list=> list.map(it=> it.id===s.id?{...it, text:e.target.value}:it))}/>
                      <input className="search" type="number" style={{width:80}} value={s.size} onChange={e=>setStickers(list=> list.map(it=> it.id===s.id?{...it, size:parseInt(e.target.value||'36')}:it))}/>
                      <input type="color" value={s.color} onChange={e=>setStickers(list=> list.map(it=> it.id===s.id?{...it, color:e.target.value}:it))}/>
                    </>
                  ) : (
                    <>
                      <span style={{opacity:.85}}>IMG {Math.round(s.w)}×{Math.round(s.h)}</span>
                      <input className="search" type="number" style={{width:80}} value={s.w} onChange={e=>setStickers(list=> list.map(it=> it.id===s.id?{...it, w:parseInt(e.target.value||'200')}:it))}/>
                      <input className="search" type="number" style={{width:80}} value={s.h} onChange={e=>setStickers(list=> list.map(it=> it.id===s.id?{...it, h:parseInt(e.target.value||'200')}:it))}/>
                    </>
                  )}
                </div>
                <div className="sRow">
                  <button className={`btn small ${s.selected?'toggle on':''}`} onClick={()=>setStickers(list=> list.map(it=> it.id===s.id?{...it, selected:!it.selected}:it))}>{s.selected?'✅ Selected':'Select'}</button>
                  <button className="btn small ghost" onClick={()=>layerUp(s.id)}>⬆️</button>
                  <button className="btn small ghost" onClick={()=>layerDown(s.id)}>⬇️</button>
                  <button className="btn small ghost" onClick={()=>layerTop(s.id)}>⤴️ Top</button>
                  <button className="btn small ghost" onClick={()=>layerBottom(s.id)}>⤵️ Bottom</button>
                </div>
              </div>
            ))}
          </div>

          <div style={{marginTop:8, fontSize:12, opacity:.8}}>Tip: Sticker ko canvas par <b>drag</b> karo. Image add karte hi layer list me controls aa jayenge.</div>
        </div>
      )}

      {tab==='templates' && (
        <div className={`card ${phone?'phoneFrame':''}`}>
          <div style={{marginBottom:8, opacity:.9}}>🧩 Template Scenes</div>
          <div className="grid">
            {TEMPLATES.map(t=>(
              <div key={t.name} className="fCard" onClick={()=>applyTemplate(t)}>
                <div style={{height:64, borderRadius:10, background:`linear-gradient(${t.preset.angle}deg, ${t.preset.c1}, ${t.preset.c2}, ${t.preset.c3})`}}/>
                <div className="fName" style={{marginTop:8}}>{t.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab==='export' && (
        <div className={`card ${phone?'phoneFrame':''}`}>
          <div className="row" style={{marginBottom:10}}>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Export Width</div>
              <input className="search" type="number" value={expW} onChange={e=>setExpW(parseInt(e.target.value||'1200'))}/>
            </div>
            <div>
              <div style={{fontSize:12,opacity:.8,marginBottom:6}}>Export Height</div>
              <input className="search" type="number" value={expH} onChange={e=>setExpH(parseInt(e.target.value||'600'))}/>
            </div>
          </div>
          <div className="sRow">
            <button className="btn" onClick={exportPNG}>⬇️ Download PNG</button>
            <button className="btn" onClick={exportSVG}>⬇️ Download SVG</button>
            <button className="btn ghost" onClick={copySVG}>📋 Copy SVG</button>
          </div>
        </div>
      )}

      {/* Bottom Nav */}
      <div className="bottomNav">
        <div className={`tabBtn ${tab==='fonts'?'on':''}`} onClick={()=>setTab('fonts')}>🅵 Fonts</div>
        <div className={`tabBtn ${tab==='style'?'on':''}`} onClick={()=>setTab('style')}>🎛️ Style</div>
        <div className={`tabBtn ${tab==='stickers'?'on':''}`} onClick={()=>setTab('stickers')}>🧩 Stickers</div>
        <div className={`tabBtn ${tab==='templates'?'on':''}`} onClick={()=>setTab('templates')}>🎴 Templates</div>
        <div className={`tabBtn ${tab==='export'?'on':''}`} onClick={()=>setTab('export')}>⬇️ Export</div>
      </div>
    </div>
  )
}
