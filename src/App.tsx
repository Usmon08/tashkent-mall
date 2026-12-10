import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { ArrowDown, ArrowUp, Compass, Coins, MapPin, MoveUpRight, Store as StoreIcon } from 'lucide-react'
import { Avatar, Mall } from './Mall'
import { floorHeight, stores } from './types'

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const update = (e: React.PointerEvent) => {
    if (!base.current) return
    const r = base.current.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const dx = e.clientX - cx, dy = e.clientY - cy, max = r.width * 0.32, len = Math.hypot(dx, dy), scale = len > max ? max / len : 1
    const x = dx * scale, y = dy * scale
    setKnob({ x, y }); onMove(x / max, -y / max)
  }
  return <div ref={base} className="joystick" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); update(e) }} onPointerMove={(e) => { if (e.buttons) update(e) }} onPointerUp={() => { setKnob({ x: 0, y: 0 }); onMove(0, 0) }}>
    <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
  </div>
}

export default function App() {
  const [move, setMove] = useState({ x: 0, y: 0 })
  const [yaw, setYaw] = useState(0)
  const [floor, setFloor] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [wallet] = useState(120)
  const touchX = useRef<number | null>(null)
  const dragX = useRef<number | null>(null)
  const activeStore = stores.find((store) => store.id === selected)

  useEffect(() => {
    const held: Record<string, boolean> = {}
    const down = (event: KeyboardEvent) => { held[event.code] = true; (window as any).__mallKeys = held; if (event.code === 'KeyE') setFloor((v) => (v + 1) % 5); if (event.code === 'KeyQ') setFloor((v) => (v + 4) % 5) }
    const up = (event: KeyboardEvent) => { held[event.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  return <main className="app-shell" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('.joystick-wrap')) dragX.current = e.clientX }} onPointerMove={(e) => {
    if (dragX.current != null && e.buttons) { setYaw((v) => v - (e.clientX - dragX.current!) * 0.005); dragX.current = e.clientX }
  }} onPointerUp={() => { dragX.current = null }} onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null }} onTouchMove={(e) => {
    const x = e.touches[0]?.clientX
    if (touchX.current != null && x != null && Math.abs(x - touchX.current) > 5) { setYaw((v) => v - (x - touchX.current!) * 0.004); touchX.current = x }
  }}>
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 4, 9], fov: 56 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      <Mall selectedStore={selected} onSelectStore={setSelected} />
      <Avatar input={move} yaw={yaw} floor={floor} />
      <Html fullscreen><div className="scene-help">Drag to look around <span>•</span> WASD to walk</div></Html>
    </Canvas>

    <header className="topbar">
      <a className="brand" href="#top"><span className="brand-mark">O</span><span>ORBIT<small>VIRTUAL MALL</small></span></a>
      <div className="location-pill"><span className="live-dot" /> <MapPin size={15} /> Toshkent, O‘zbekiston</div>
      <div className="wallet"><Coins size={17} /><b>{wallet}</b><span>COIN</span><button aria-label="Coin olish">+</button></div>
    </header>

    <aside className="left-panel">
      <div className="eyebrow">SAVDO MARKAZI</div><h1>O‘zingizga<br/>yo‘l toping.</h1>
      <p>360° atrofga qarang va sevimli do‘koningizga tashrif buyuring.</p>
      <div className="floor-label"><span>QAVAT</span><b>{String(floor + 1).padStart(2, '0')}</b><i>/ 05</i></div>
      <div className="floor-buttons">
        <button onClick={() => setFloor((v) => Math.max(0, v - 1))} disabled={floor === 0} aria-label="Pastki qavat"><ArrowDown size={16}/></button>
        <button onClick={() => setFloor((v) => Math.min(4, v + 1))} disabled={floor === 4} aria-label="Yuqori qavat"><ArrowUp size={16}/></button>
      </div>
      <div className="floor-note"><MoveUpRight size={14}/> Lift va eskalatorlar markaziy atrium yonida</div>
    </aside>

    <div className="map-chip"><Compass size={15}/><span>ATRiUM</span><i /></div>
    <div className="store-count"><StoreIcon size={15}/><b>12</b><span>DO‘KON OCHIQ</span></div>

    <section className="bottom-panel">
      <div className="section-heading"><div><span className="eyebrow">BIRINCHI QAVAT</span><h2>Do‘konlar</h2></div><button className="text-button">Barchasi <MoveUpRight size={14}/></button></div>
      <div className="store-list">{stores.slice(0, 5).map((store) => <button key={store.id} className={`store-card ${selected === store.id ? 'selected' : ''}`} onClick={() => setSelected(store.id)}>
        <span className="store-swatch" style={{ background: store.color }} /><span className="store-copy"><b>{store.name}</b><small>{store.category}</small></span><MoveUpRight size={14}/>
      </button>)}</div>
    </section>

    <div className="joystick-wrap"><Joystick onMove={(x, y) => setMove({ x, y })}/><span>HARAKAT</span></div>
    <div className="control-hint"><span>W</span><span>A</span><span>S</span><span>D</span><small>yurish</small></div>

    {activeStore && <div className="store-toast"><span className="store-swatch" style={{ background: activeStore.color }} /><div><b>{activeStore.name}</b><small>{activeStore.category} · 1-qavat</small></div><button onClick={() => setSelected(null)}>×</button></div>}
    <div className="floor-status">QAVAT {floor + 1} <span>·</span> {Math.round(floor * floorHeight)} M</div>
  </main>
}

