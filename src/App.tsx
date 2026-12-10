import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDown, ArrowUp, BadgeCheck, Coins, Compass, ExternalLink, MapPin, MoveUpRight, Plus, ShoppingBag, Sparkles, Store as StoreIcon, Trash2, UserRound, X } from 'lucide-react'
import { cosmetics, Product, tasks } from './catalog'
import { MallProvider, useMallStore } from './MallStore'
import { telegramChannelUrl } from './lib/supabase'
import { floorHeight, stores } from './types'

type ModalName = 'store' | 'tasks' | 'admin' | 'cosmetics' | 'profile' | null
const MallCanvas = lazy(() => import('./MallCanvas'))

function Modal({ children, onClose, className = '' }: { children: React.ReactNode; onClose: () => void; className?: string }) {
  return <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}><section className={`modal-card ${className}`} role="dialog" aria-modal="true"><button className="modal-close" onClick={onClose} aria-label="Yopish"><X size={19}/></button>{children}</section></div>
}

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
  return <div ref={base} className="joystick" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); update(e) }} onPointerMove={(e) => { if (e.buttons) update(e) }} onPointerUp={() => { setKnob({ x: 0, y: 0 }); onMove(0, 0) }}><div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}/></div>
}

function StoreModal({ storeId, onClose, onManage }: { storeId: string; onClose: () => void; onManage: () => void }) {
  const { products, ownedStoreIds, claimedStoreIds } = useMallStore()
  const store = stores.find((item) => item.id === storeId)
  const list = products.filter((product) => product.storeId === storeId)
  if (!store) return null
  return <Modal onClose={onClose} className="store-modal">
    <div className="modal-kicker"><span className="store-swatch" style={{ background: store.color }}/>{store.category} · {store.floor}-QAVAT</div>
    <div className="modal-title-row"><div><h2>{store.name}</h2><p>{claimedStoreIds.includes(storeId) ? 'Bu do‘kon band qilingan' : 'Do‘kon vitrinasidagi mahsulotlar'}</p></div>{ownedStoreIds.includes(storeId) && <button className="soft-button" onClick={onManage}>Boshqarish</button>}</div>
    {list.length ? <div className="product-grid">{list.map((product) => <ProductCard key={product.id} product={product}/>)}</div> : <div className="empty-state"><ShoppingBag size={22}/><b>Hozircha mahsulot yo‘q</b><span>Do‘kon egasi mahsulot qo‘shishi mumkin.</span></div>}
  </Modal>
}

function ProductCard({ product }: { product: Product }) {
  const href = product.orderUrl || `https://t.me/share/url?url=${encodeURIComponent(location.origin)}&text=${encodeURIComponent(`${product.name} — ${product.price.toLocaleString('uz-UZ')} ${product.currency}. Buyurtma bermoqchiman.`)}`
  return <article className="product-card"><div className="product-image"><img src={product.imageUrl || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80'} alt={product.name} loading="lazy"/><span>{product.currency === 'COIN' ? 'COIN' : 'SO‘M'}</span></div>
    <div className="product-info"><h3>{product.name}</h3><p>{product.description}</p><strong>{product.price.toLocaleString('uz-UZ')} {product.currency === 'COIN' ? 'COIN' : 'so‘m'}</strong><a className="primary-button order-button" href={href} target="_blank" rel="noreferrer">Buyurtma berish <ExternalLink size={14}/></a></div>
  </article>
}

function TasksModal({ onClose }: { onClose: () => void }) {
  const mall = useMallStore()
  const [feedback, setFeedback] = useState('')
  return <Modal onClose={onClose}><div className="modal-kicker"><Coins size={15}/> COIN TOPISH</div><h2>Vazifalar</h2><p className="modal-subtitle">Vazifalarni bajaring va balansingizga Coin qo‘shing.</p>
    <div className="task-list">{tasks.map((task) => {
      const done = mall.completedTaskIds.includes(task.id), ready = (task.kind !== 'stores' || mall.visitedStoreIds.length >= 2) && (task.kind !== 'coin' || mall.foundCoinIds.length > 0)
      return <article className="task-card" key={task.id}><div className="task-reward">+{task.reward}<small>COIN</small></div><div className="task-text"><b>{task.title}</b><span>{task.description}</span>{task.kind === 'demo' && mall.syncMode !== 'online' && <small className="demo-note">Local rejimida tasdiq demo hisoblanadi.</small>}</div>
        {done ? <span className="done-label"><BadgeCheck size={15}/> Bajarildi</span> : task.kind === 'demo' ? <div className="task-actions"><a className="soft-button" href={telegramChannelUrl} target="_blank" rel="noreferrer">Kanalni ochish</a><button className="primary-button" onClick={async () => {
          if (mall.syncMode === 'online') { const result = await mall.verifySubscription(); setFeedback(result.message) }
          else { await mall.completeTask(task.id); setFeedback('Local demo mukofoti berildi. Haqiqiy tekshiruv uchun Telegram Mini App va server maxfiy kalitlari kerak.') }
        }}>{mall.syncMode === 'online' ? 'Obunani tekshirish' : 'Demo: tasdiqlash'}</button></div> : <button className="soft-button" disabled={!ready} onClick={() => void mall.completeTask(task.id)}>{ready ? 'Mukofotni olish' : 'Avval bajaring'}</button>}
      </article>
    })}</div>
    {feedback && <div className="action-feedback">{feedback}</div>}
    <div className="coin-hint"><span className="coin-mini">C</span> Mall ichidagi oltin belgilarni bossangiz, har biri <b>+10 Coin</b> beradi.</div>
  </Modal>
}

function CosmeticsModal({ onClose }: { onClose: () => void }) {
  const mall = useMallStore()
  return <Modal onClose={onClose}><div className="modal-kicker"><Sparkles size={15}/> COIN DO‘KONI</div><h2>Avatar bezaklari</h2><p className="modal-subtitle">Olingan buyumlar profilingizga biriktiriladi.</p>
    <div className="cosmetic-list">{cosmetics.map((item) => { const owned = mall.ownedCosmeticIds.includes(item.id)
      return <article className="cosmetic-card" key={item.id}><div className="cosmetic-mark">{item.mark}</div><div className="cosmetic-copy"><b>{item.name}</b><span>{item.description}</span><small><Coins size={12}/>{item.cost} COIN</small></div><button className={owned ? 'soft-button' : 'primary-button'} disabled={owned || mall.coins < item.cost} onClick={() => void mall.buyCosmetic(item.id, item.cost)}>{owned ? 'Olingan' : mall.coins < item.cost ? 'Coin yetarli emas' : 'Sotib olish'}</button></article>
    })}</div>
  </Modal>
}

function ProfileModal({ onClose }: { onClose: () => void }) {
  const mall = useMallStore(), [name, setName] = useState(mall.username), [saved, setSaved] = useState(false)
  return <Modal onClose={onClose}><div className="modal-kicker"><UserRound size={15}/> PROFIL</div><h2>Mehmon profili</h2>
    <p className="modal-subtitle">Profil ID: {mall.userId ? mall.userId.slice(0, 8) : 'local-demo'} · {mall.syncMode === 'online' ? 'Supabase bilan sinxron' : mall.syncMode === 'local' ? 'Faqat shu qurilmada' : 'Ulanish kutilmoqda'}</p>
    <label className="profile-name-label">Ko‘rinadigan ism<input maxLength={32} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ismingiz"/></label>
    <button className="primary-button profile-save" onClick={async () => { await mall.setUsername(name); setSaved(true) }}>Ismni saqlash</button>{saved && <div className="action-feedback">Profil yangilandi.</div>}
  </Modal>
}

function ClaimCard({ store, onClaim }: { store: typeof stores[number]; onClaim: (id: string) => void }) {
  const mall = useMallStore(), claimed = mall.claimedStoreIds.includes(store.id)
  return <div className="claim-card"><span className="store-swatch" style={{ background: store.color }}/><div><b>{store.name}</b><small>{store.category} · {store.floor}-qavat</small></div>
    <button className="primary-button" disabled={claimed || mall.coins < 80} onClick={() => onClaim(store.id)}>{claimed ? 'Band qilingan' : mall.coins < 80 ? '80 Coin kerak' : '80 Coin · Band qilish'}</button>
  </div>
}

function AdminModal({ onClose, initialStoreId }: { onClose: () => void; initialStoreId: string | null }) {
  const mall = useMallStore(), owned = stores.filter((store) => mall.ownedStoreIds.includes(store.id))
  const [storeId, setStoreId] = useState(initialStoreId && mall.ownedStoreIds.includes(initialStoreId) ? initialStoreId : owned[0]?.id ?? '')
  const [editing, setEditing] = useState<Product | null>(null)
  const [name, setName] = useState(''), [description, setDescription] = useState(''), [price, setPrice] = useState(''), [currency, setCurrency] = useState<'UZS'|'COIN'>('UZS'), [imageUrl, setImageUrl] = useState(''), [orderUrl, setOrderUrl] = useState('')
  const ownedProducts = mall.products.filter((product) => product.storeId === storeId && !product.isDemo)
  const available = stores.filter((store) => !mall.claimedStoreIds.includes(store.id))
  const reset = () => { setEditing(null); setName(''); setDescription(''); setPrice(''); setCurrency('UZS'); setImageUrl(''); setOrderUrl('') }
  const edit = (product: Product) => { setEditing(product); setName(product.name); setDescription(product.description); setPrice(String(product.price)); setCurrency(product.currency); setImageUrl(product.imageUrl); setOrderUrl(product.orderUrl) }
  const submit = (event: FormEvent) => {
    event.preventDefault(); if (!name.trim() || !storeId || !Number(price)) return
    void mall.saveProduct({ id: editing?.id ?? crypto.randomUUID(), storeId, name: name.trim(), description: description.trim(), price: Number(price), currency, imageUrl: imageUrl.trim(), orderUrl: orderUrl.trim() }).then(reset).catch(() => undefined)
  }
  const claim = async (id: string) => { if (await mall.claimStore(id)) setStoreId(id) }
  return <Modal onClose={onClose} className="admin-modal"><div className="modal-kicker"><StoreIcon size={15}/> DO‘KON EGASI</div><h2>Do‘kon boshqaruvi</h2>
    <p className="modal-subtitle">{mall.syncMode === 'online' ? 'O‘zgarishlar barcha foydalanuvchilarga ko‘rinadi.' : 'Demo rejimida o‘zgarishlar shu brauzerda saqlanadi.'} Do‘kon narxi 80 Coin.</p>
    {!owned.length ? <><div className="claim-banner"><b>O‘z do‘koningizni band qiling</b><span>Band qilingandan so‘ng egasi mahsulot qo‘sha oladi.</span></div><div className="claim-grid">{stores.map((store) => <ClaimCard key={store.id} store={store} onClaim={(id) => void claim(id)}/>)}</div></> : <>
      <div className="owned-tabs">{owned.map((store) => <button key={store.id} className={storeId === store.id ? 'active' : ''} onClick={() => { setStoreId(store.id); reset() }}>{store.name}</button>)}{available.length > 0 && <button className="claim-more" onClick={() => setStoreId('')}>+ Yana band qilish</button>}</div>
      {!storeId ? <div className="claim-grid">{available.map((store) => <ClaimCard key={store.id} store={store} onClaim={(id) => void claim(id)}/>)}</div> : <div className="admin-layout">
        <form className="product-form" onSubmit={submit}><div className="form-title"><b>{editing ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}</b>{editing && <button type="button" className="text-button" onClick={reset}>Bekor qilish</button>}</div>
          <label>Nomi<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Classic sneakers"/></label><label>Tavsifi<textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Qisqa mahsulot tavsifi" rows={2}/></label>
          <div className="form-inline"><label>Narxi<input required type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="250000"/></label><label>Valyuta<select value={currency} onChange={(e) => setCurrency(e.target.value as 'UZS'|'COIN')}><option value="UZS">So‘m</option><option value="COIN">Coin</option></select></label></div>
          <label>Rasm URL<input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..."/></label><label>Buyurtma havolasi<input value={orderUrl} onChange={(e) => setOrderUrl(e.target.value)} placeholder="Telegram yoki sayt URL"/></label>
          <button className="primary-button form-submit" type="submit"><Plus size={15}/>{editing ? 'Saqlash' : 'Mahsulot qo‘shish'}</button>
        </form>
        <div className="admin-products"><b>Mahsulotlar ({ownedProducts.length})</b>{ownedProducts.map((product) => <div className="admin-product" key={product.id}><div className="admin-product-thumb">{product.imageUrl && <img src={product.imageUrl} alt=""/>}</div><div><b>{product.name}</b><small>{product.price.toLocaleString('uz-UZ')} {product.currency}</small></div><button aria-label="Tahrirlash" onClick={() => edit(product)}>✎</button><button aria-label="O‘chirish" onClick={() => void mall.deleteProduct(product.id)}><Trash2 size={14}/></button></div>)}{ownedProducts.length === 0 && <p className="quiet-text">Hali mahsulot qo‘shilmagan.</p>}</div>
      </div>}
    </>}
  </Modal>
}

function MallExperience() {
  const mall = useMallStore()
  const [move, setMove] = useState({ x: 0, y: 0 }), [yaw, setYaw] = useState(0), [floor, setFloor] = useState(0)
  const [selected, setSelected] = useState<string | null>(null), [modal, setModal] = useState<ModalName>(null)
  const touchX = useRef<number | null>(null), dragX = useRef<number | null>(null)
  const activeStore = stores.find((store) => store.id === selected)
  const openStore = (id: string) => { setSelected(id); void mall.visitStore(id); setModal('store') }
  useEffect(() => {
    const held: Record<string, boolean> = {}
    const down = (event: KeyboardEvent) => { held[event.code] = true; (window as any).__mallKeys = held; if (event.code === 'KeyE') setFloor((v) => (v + 1) % 5); if (event.code === 'KeyQ') setFloor((v) => (v + 4) % 5) }
    const up = (event: KeyboardEvent) => { held[event.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])
  return <main className="app-shell" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('.joystick-wrap')) dragX.current = e.clientX }} onPointerMove={(e) => { if (dragX.current != null && e.buttons) { setYaw((v) => v - (e.clientX - dragX.current!) * 0.005); dragX.current = e.clientX } }} onPointerUp={() => { dragX.current = null }} onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null }} onTouchMove={(e) => { const x = e.touches[0]?.clientX; if (touchX.current != null && x != null && Math.abs(x - touchX.current) > 5) { setYaw((v) => v - (x - touchX.current!) * 0.004); touchX.current = x } }}>
    <Suspense fallback={<div className="scene-loading"><span className="brand-mark">O</span><b>3D mall yuklanmoqda</b></div>}><MallCanvas selectedStore={selected} onSelectStore={openStore} collectedCoinIds={mall.foundCoinIds} onCollectCoin={(id) => void mall.collectCoin(id)} input={move} yaw={yaw} floor={floor} onNearStore={openStore}/></Suspense>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">O</span><span>ORBIT<small>VIRTUAL MALL</small></span></a><div className="location-pill"><span className="live-dot"/><MapPin size={15}/> Toshkent, O‘zbekiston</div>
      <div className={`sync-pill sync-${mall.syncMode}`}><i/>{mall.syncMode === 'online' ? 'CLOUD' : mall.syncMode === 'connecting' ? 'ULANMOQDA' : mall.syncMode === 'offline' ? 'OFFLINE' : 'LOCAL'}</div>
      <button className="profile-chip" onClick={() => setModal('profile')}><UserRound size={14}/>{mall.username}</button><button className="wallet" onClick={() => setModal('tasks')}><Coins size={17}/><b>{mall.coins}</b><span>COIN</span><span className="wallet-add">+</span></button>
    </header>
    <aside className="left-panel"><div className="eyebrow">SAVDO MARKAZI</div><h1>O‘zingizga<br/>yo‘l toping.</h1><p>360° atrofga qarang va sevimli do‘koningizga tashrif buyuring.</p>
      <div className="floor-label"><span>QAVAT</span><b>{String(floor + 1).padStart(2, '0')}</b><i>/ 05</i></div><div className="floor-buttons"><button onClick={() => setFloor((v) => Math.max(0, v - 1))} disabled={floor === 0} aria-label="Pastki qavat"><ArrowDown size={16}/></button><button onClick={() => setFloor((v) => Math.min(4, v + 1))} disabled={floor === 4} aria-label="Yuqori qavat"><ArrowUp size={16}/></button></div>
      <div className="floor-note"><MoveUpRight size={14}/> Lift va eskalatorlar markaziy atrium yonida</div><div className="quick-actions"><button onClick={() => setModal('tasks')}><Coins size={14}/> Vazifalar <span>+coin</span></button><button onClick={() => setModal('cosmetics')}><Sparkles size={14}/> Coin do‘koni</button><button onClick={() => { setSelected(null); setModal('admin') }}><StoreIcon size={14}/> Egalar uchun</button></div>
    </aside>
    <div className="map-chip"><Compass size={15}/><span>ATRIUM</span><i/></div><div className="store-count"><StoreIcon size={15}/><b>{stores.length}</b><span>DO‘KON</span></div>
    <section className="bottom-panel"><div className="section-heading"><div><span className="eyebrow">BIRINCHI QAVAT</span><h2>Do‘konlar</h2></div><span className="scroll-label">Tanlang · Kirish</span></div>
      <div className="store-list">{stores.map((store) => <button key={store.id} className={`store-card ${selected === store.id ? 'selected' : ''}`} onClick={() => openStore(store.id)}><span className="store-swatch" style={{ background: store.color }}/><span className="store-copy"><b>{store.name}</b><small>{mall.claimedStoreIds.includes(store.id) ? 'Band qilingan' : store.category}</small></span><span className="enter-icon"><MoveUpRight size={14}/></span></button>)}</div>
    </section>
    <div className="joystick-wrap"><Joystick onMove={(x, y) => setMove({ x, y })}/><span>HARAKAT</span></div><div className="control-hint"><span>W</span><span>A</span><span>S</span><span>D</span><small>yurish</small></div>
    {activeStore && <button className="store-toast" onClick={() => setModal('store')}><span className="store-swatch" style={{ background: activeStore.color }}/><div><b>{activeStore.name}</b><small>{activeStore.category} · {activeStore.floor}-qavat</small></div><ShoppingBag size={16}/></button>}
    <div className="floor-status">QAVAT {floor + 1} <span>·</span> {Math.round(floor * floorHeight)} M</div>
    {mall.syncError && <button className="sync-error" onClick={mall.clearSyncError}>{mall.syncError}<X size={14}/></button>}
    {modal === 'store' && selected && <StoreModal storeId={selected} onClose={() => setModal(null)} onManage={() => setModal('admin')}/>}
    {modal === 'tasks' && <TasksModal onClose={() => setModal(null)}/>}{modal === 'cosmetics' && <CosmeticsModal onClose={() => setModal(null)}/>}{modal === 'profile' && <ProfileModal onClose={() => setModal(null)}/>}{modal === 'admin' && <AdminModal onClose={() => setModal(null)} initialStoreId={selected}/>}
  </main>
}

export default function App() { return <MallProvider><MallExperience/></MallProvider> }
