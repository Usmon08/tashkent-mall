import { useSamsungCatalog } from './useSamsungCatalog'
import { rotationFor } from './navigation'
import { modelLink, orderLink, productImages, productPrice } from './productMedia'
import UserAccess from './UserAccess'
import { ErrorBoundary } from './ErrorBoundary'
import type { SceneQuality } from './MallCanvas'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { MessageCircle, Menu, BadgeCheck, Coins, ExternalLink, MapPin, MoveUpRight, Plus, Search, Share2, ShoppingBag, Sparkles, Store as StoreIcon, Trash2, UserRound, X } from 'lucide-react'
import { cosmetics, Product, tasks } from './catalog'
import { MallProvider, useMallStore, useMallStores } from './MallStore'
import { supabase, telegramChannelUrl } from './lib/supabase'
import { floorHeight, stores } from './types'
import { useMallPresence } from './useMallPresence'

type ModalName = 'store' | 'tasks' | 'admin' | 'cosmetics' | 'profile' | 'search' | 'stats' | null
const AdminAccess = lazy(() => import('./AdminAccess'))
const CharacterPicker = lazy(() => import('./CharacterPicker'))
const ProductViewer = lazy(() => import('./ProductViewer'))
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
  return <div ref={base} className="joystick" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); update(e) }} onPointerMove={(e) => { if (e.buttons) update(e) }} onPointerCancel={() => { setKnob({x:0,y:0}); onMove(0,0) }} onPointerUp={() => { setKnob({ x: 0, y: 0 }); onMove(0, 0) }}><div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}/></div>
}

function StoreModal({ storeId, currentFloor, onClose, onManage, onEnter, onInspect }: { storeId: string; currentFloor:number; onClose: () => void; onManage: () => void; onEnter:()=>void; onInspect:(product:Product)=>void }) {
  const stores=useMallStores()
  const mall = useMallStore(), { products, ownedStoreIds, claimedStoreIds } = mall
  const [contact, setContact] = useState(''), [feedback, setFeedback] = useState(''), [busy, setBusy] = useState(false)
  const store = stores.find((item) => item.id === storeId)
  const storefront = mall.storefronts[storeId]
  const request = mall.paymentRequests.find((item) => item.target_id === storeId && item.status === 'pending')
  const realProducts = products.filter(product => product.storeId === storeId && !product.isDemo)
  const catalog=useSamsungCatalog(store?.brandId==='samsung')
  const [query,setQuery]=useState(''), [category,setCategory]=useState(''), [page,setPage]=useState(0)
  const list=store?.brandId==='samsung'?(catalog.snapshot?.products??[]):realProducts
  const categories=[...new Set(list.map(p=>p.catalogSource?.category).filter((c):c is string=>!!c))]
  const filtered=list.filter(p=>(!category||p.catalogSource?.category===category)&&
    (p.name+' '+p.description).toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  const pageCount=Math.max(1,Math.ceil(filtered.length/24)), currentPage=Math.min(page,pageCount-1)
  if (!store) return null
  const share = async () => { const url = `${location.origin}${location.pathname}?store=${encodeURIComponent(storeId)}`; const text = `${store.name} — ORBIT Virtual Mall'dagi do‘kon`; if (navigator.share) await navigator.share({ title: store.name, text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); setFeedback('Do‘kon havolasi nusxalandi.') } }
  return <Modal onClose={onClose} className="store-modal">
    <div className="modal-kicker"><span className="store-swatch" style={{ background: storefront?.bannerColor ?? store.color }}/>{store.category} · {store.floor}-QAVAT</div>
    <div className="modal-title-row"><div><h2>{store.name}</h2><p>{store.brandId ? 'Mustaqil virtual ko‘rgazma · Rasmiy vakolatxona emas' : claimedStoreIds.includes(storeId) ? 'Band qilingan do‘kon' : storefront?.listingStatus === 'rent' ? 'IJARAGA BERILADI' : storefront?.listingStatus === 'unlisted' ? 'Hozir taklif qilinmaydi' : 'SOTILADI · Do‘kon vitrinasidagi mahsulotlar'}</p></div><div className="modal-actions"><button className="soft-button" onClick={() => void share()}><Share2 size={13}/> Ulashish</button>{ownedStoreIds.includes(storeId) && <button className="soft-button" onClick={onManage}>Boshqarish</button>}</div></div>
    <button className="primary-button enter-store-button" disabled={store.floor!==currentFloor+1} onClick={onEnter}>{store.floor===currentFloor+1?'Do‘kon ichiga 3D kirish':`Avval eskalator orqali ${store.floor}-qavatga o‘ting`}</button>
    {storefront?.description && <p className="store-description">{storefront.description}</p>}
    {!claimedStoreIds.includes(storeId) && storefront?.listingStatus !== 'unlisted' && <details className="virtual-slot-offer"><summary>ORBIT ichida virtual joy band qilish</summary><div className="listing-panel"><b>{storefront?.listingStatus === 'rent' ? 'ORBIT virtual joyi ijarasi' : 'ORBIT virtual joyi sotiladi'}</b><small>Virtual joyni band qilish brend vakolatxonasi yoki brendga egalik huquqini bermaydi.</small><span>{storefront?.listingPrice != null ? `${Number(storefront.listingPrice).toLocaleString('uz-UZ')} ${storefront.listingCurrency}` : 'Narx kelishiladi'} · {store.floor}-qavat</span><label>Aloqa uchun Telegram / telefon<input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="@username yoki +998..."/></label><button disabled={busy || !!request || mall.syncMode !== 'online'} className="primary-button" onClick={async () => { setBusy(true); try { await mall.requestPayment('store', storeId, storefront?.listingPrice ?? 80, storefront?.listingPrice != null ? (storefront.listingCurrency ?? 'UZS') : 'COIN', 'manual', contact); setFeedback('So‘rovingiz pending holatida saqlandi. Admin bilan bog‘lanish uchun aloqa ma’lumotingiz yuborildi.') } catch (error) { setFeedback(error instanceof Error ? error.message : 'So‘rov yuborilmadi.') } finally { setBusy(false) } }}>{request ? 'So‘rov pending' : 'Sotib olish / ijaraga so‘rash'}</button>{feedback && <small>{feedback}</small>}</div></details>}
    {(storefront?.socialLink || storefront?.contactLink) && <div className="store-links">{storefront.socialLink && <a href={storefront.socialLink} target="_blank" rel="noreferrer">Ijtimoiy tarmoq <ExternalLink size={12}/></a>}{storefront.contactLink && <a href={storefront.contactLink} target="_blank" rel="noreferrer">Bog‘lanish <ExternalLink size={12}/></a>}</div>}
    {store.brandId==='samsung' && <div className="brand-catalog-info"><b>Samsung · O‘zbekiston katalogi</b><p>{catalog.snapshot?`${list.length} model varianti · ${catalog.snapshot.categories.length} bo‘lim · Yangilangan: ${new Date(catalog.snapshot.fetchedAt).toLocaleDateString('uz-UZ')}`:'Rasmiy katalog yuklanmoqda…'}</p><p>Bu katalog nusxasi. Narx, mavjudlik va sotuv shartlarini Samsung saytida tekshiring.</p><a href="https://www.samsung.com/uz_uz/" target="_blank" rel="noreferrer">Samsung O‘zbekiston saytini ochish ↗</a>{catalog.error&&<p role="alert">{catalog.error} <button className="soft-button" onClick={catalog.retry}>Qayta urinish</button></p>}</div>}
    {list.length>0&&<div className="catalog-controls"><label>Mahsulot qidirish<input value={query} placeholder="Nom yoki model kodi" onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label><label>Bo‘lim<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="">Barcha bo‘limlar</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><span>{filtered.length} natija</span></div>}
    {list.length ? <div className="product-grid">{filtered.slice(currentPage*24,(currentPage+1)*24).map((product) => <ProductCard key={product.id} product={product} onInspect={()=>onInspect(product)}/>)}</div> : <div className="empty-state"><ShoppingBag size={22}/><b>Hozircha mahsulot yo‘q</b><span>{store.brandId==='samsung'?(catalog.loading?'Katalog yuklanmoqda…':catalog.error||'Katalogda mahsulot topilmadi.'):store.brandId?'Bu brend katalogi hali ulanmagan.':'Do‘kon egasi mahsulot qo‘shishi mumkin.'}</span></div>}
    {filtered.length===0&&list.length>0&&<p className="quiet-text">Mos mahsulot topilmadi.</p>}
    {pageCount>1&&<nav className="catalog-pagination" aria-label="Katalog sahifalari"><button className="soft-button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Oldingi</button><span>{currentPage+1} / {pageCount}</span><button className="soft-button" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>Keyingi</button></nav>}
  </Modal>
}

function ProductCard({ product, onInspect }: { product: Product; onInspect?:()=>void }) {
  const mall = useMallStore()
  const [image, setImage] = useState(0)
  const [failedImage,setFailedImage]=useState<string|null>(null)
  const gallery = productImages(product), currentImage=gallery.length?gallery[image%gallery.length]:undefined
  const discount = product.priceKnown===false?0:product.discountPercent ?? 0
  const href = orderLink(product)
  return <article className="product-card"><div className="product-image">{currentImage&&failedImage!==currentImage?<img src={currentImage} alt={product.name} loading="lazy" onError={()=>setFailedImage(currentImage)}/>:<div className="product-image-empty">{currentImage?'Rasm ochilmadi':'Rasm kiritilmagan'}</div>}{discount > 0 && <span className="discount-tag">-{discount}%</span>}<span>{product.catalogSource?'SAMSUNG':product.currency === 'COIN' ? 'COIN' : 'SO‘M'}</span>{gallery.length > 1 && <button className="gallery-next" onClick={() => setImage((image + 1) % gallery.length)} aria-label="Keyingi rasm">›</button>}</div>
    <div className="product-info"><h3>{product.name}</h3><p>{product.description}</p><strong>{discount > 0 && <del>{product.price.toLocaleString('uz-UZ')}</del>} {productPrice(product)}</strong>{onInspect && <button className="soft-button" onClick={onInspect}>{modelLink(product)?'3D ko‘rish':'Rasmni ko‘rish'}</button>}{!href ? <span className="demo-note">{product.isDemo?'DEMO · Buyurtma qabul qilinmaydi':'Sotuvchi buyurtma havolasini hali kiritmagan'}</span> : <a className="primary-button order-button" href={href} target="_blank" rel="noreferrer" onClick={() => { void mall.trackEvent(product.storeId, 'product_click', product.catalogSource?undefined:product.id); void mall.trackEvent(product.storeId, 'order_click', product.catalogSource?undefined:product.id) }}>{product.catalogSource?'Samsung’da ko‘rish':'Buyurtma berish'} <ExternalLink size={14}/></a>}</div>
  </article>
}

function TasksModal({ onClose }: { onClose: () => void }) {
  const mall = useMallStore()
  const [feedback, setFeedback] = useState(''), [busy, setBusy] = useState(false)
  return <Modal onClose={onClose}><div className="modal-kicker"><Coins size={15}/> COIN TOPISH</div><h2>Vazifalar</h2><p className="modal-subtitle">Vazifalarni bajaring va balansingizga Coin qo‘shing.</p>
    <div className="daily-reward"><div><b>Kunlik bonus</b><span>Har UTC kunida bir marta · +10 Coin</span></div><button disabled={busy || mall.syncMode !== 'online'} onClick={async () => { setBusy(true); try { const earned = await mall.claimDailyReward(); setFeedback(earned ? `+${earned} Coin kunlik bonus olindi.` : 'Bugungi bonus avval olingan.') } catch (error) { setFeedback(error instanceof Error ? error.message : 'Bonus olinmadi.') } finally { setBusy(false) } }}>Bonusni olish</button></div>
    <div className="checkin-calendar"><div><b>7 kunlik streak</b><span>Hozirgi qator: {mall.checkinStreak}/7 kun</span></div><div className="checkin-days">{Array.from({ length: 7 }, (_, index) => <span key={index} className={index < mall.checkinStreak ? 'checked' : ''}>{index < mall.checkinStreak ? '✓' : index + 1}<small>{index === 6 ? '+50' : '+5'}</small></span>)}</div><button disabled={busy || mall.syncMode !== 'online'} onClick={async () => { setBusy(true); try { const result = await mall.claimCheckin(); setFeedback(result.already ? 'Bugungi check-in avval bajarilgan.' : `${result.streak}-kun! +${result.reward} Coin`)} catch (error) { setFeedback(error instanceof Error ? error.message : 'Check-in bajarilmadi.')} finally { setBusy(false) } }}>Bugun check-in qilish</button></div>
    <div className="task-list">{tasks.map((task) => {
      const done = mall.completedTaskIds.includes(task.id), ready = (task.kind !== 'stores' || mall.visitedStoreIds.length >= 2) && (task.kind !== 'coin' || mall.foundCoinIds.length > 0)
      return <article className="task-card" key={task.id}><div className="task-reward">+{task.reward}<small>COIN</small></div><div className="task-text"><b>{task.title}</b><span>{task.description}</span>{task.kind === 'demo' && mall.syncMode !== 'online' && <small className="demo-note">Local rejimida tasdiq demo hisoblanadi.</small>}</div>
        {done ? <span className="done-label"><BadgeCheck size={15}/> Bajarildi</span> : task.kind === 'demo' ? <div className="task-actions"><a className="soft-button" href={telegramChannelUrl} target="_blank" rel="noreferrer">Kanalni ochish</a><button className="primary-button" onClick={async () => {
          if (mall.syncMode === 'online') { const result = await mall.verifySubscription(); setFeedback(result.message) }
          else if (supabase) setFeedback('Avval hisobingizga kiring va internetga ulaning. Mukofot berilmadi.')
          else { await mall.completeTask(task.id); setFeedback('DEMO: sinov Coini berildi. Haqiqiy mukofot emas.') }
        }}>{mall.syncMode === 'online' ? 'Obunani tekshirish' : supabase ? 'Kirish kerak' : 'Demo: tasdiqlash'}</button></div> : <button className="soft-button" disabled={!ready} onClick={() => void mall.completeTask(task.id)}>{ready ? 'Mukofotni olish' : 'Avval bajaring'}</button>}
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
  return <Modal onClose={onClose}><div className="modal-kicker"><UserRound size={15}/> PROFIL</div><h2>{mall.userId ? 'Mening profilim' : 'Mehmon profili'}</h2>
    <p className="modal-subtitle">{window.Telegram?.WebApp?.initDataUnsafe?.user?.username ? `@${window.Telegram.WebApp.initDataUnsafe.user.username} · ` : ''}Profil ID: {mall.userId ? mall.userId.slice(0, 8) : 'local-demo'} · {mall.syncMode === 'online' ? 'Supabase bilan sinxron' : mall.syncMode === 'local' ? 'Faqat shu qurilmada' : 'Ulanish kutilmoqda'}</p>
    <label className="profile-name-label">Ko‘rinadigan ism<input maxLength={32} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ismingiz"/></label>
    <button className="primary-button profile-save" onClick={async () => { await mall.setUsername(name); setSaved(true) }}>Ismni saqlash</button>{saved && <div className="action-feedback">Profil yangilandi.</div>}
    {mall.referralCode && <div className="referral-card"><div><b>Do‘stingizni taklif qiling</b><span>Do‘stingiz kirsa, ikkalangizga +25 Coin beriladi.</span></div><button className="soft-button" onClick={async () => { const url = `${location.origin}${location.pathname}?ref=${mall.referralCode}`; if (navigator.share) await navigator.share({ title: 'ORBIT Virtual Mall', text: 'Mallga birga kiramiz! Taklif orqali +25 Coin oling.', url }); else await navigator.clipboard.writeText(url) }}><Share2 size={13}/> Taklif havolasi</button></div>}
    {mall.paymentRequests.length > 0 && <div className="request-history"><b>So‘rovlar tarixi</b>{mall.paymentRequests.slice(0, 5).map((item) => <span key={item.id}>{item.target_id} · {item.amount} {item.currency} · <em>{item.status}</em></span>)}</div>}
  </Modal>
}

function SearchModal({ onClose, onOpenStore, floor }: { onClose: () => void; onOpenStore: (id: string) => void; floor: number }) {
  const stores=useMallStores()
  const mall = useMallStore(), [query, setQuery] = useState(''), [mineOnly, setMineOnly] = useState(false)
  const samsung=useSamsungCatalog(stores.some(s=>s.brandId==='samsung'))
  const normalized = query.trim().toLocaleLowerCase()
  const floorStores = stores.filter((store) => store.floor === floor + 1 && (!mineOnly || mall.ownedStoreIds.includes(store.id)))
  const matchingStores = normalized ? stores.filter((store) => `${store.name} ${store.category}`.toLocaleLowerCase().includes(normalized)) : []
  const matchingProducts = normalized ? [...mall.products.filter(p=>!p.isDemo),...(stores.some(s=>s.brandId==='samsung')?samsung.snapshot?.products??[]:[])].filter((item) => `${item.name} ${item.description}`.toLocaleLowerCase().includes(normalized)).slice(0, 12) : []
  return <Modal onClose={onClose} className="search-modal"><div className="modal-kicker"><Search size={15}/> QIDIRUV VA TEZKOR NAVIGATSIYA</div><h2>Do‘kon yoki mahsulot toping</h2>
    <label className="search-input"><Search size={16}/><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Masalan, Samsung yoki Galaxy"/></label>
    <div className="search-filters"><button className={mineOnly ? 'active' : ''} onClick={() => setMineOnly((value) => !value)}>Mening do‘konlarim</button></div>
    {!normalized ? <div className="search-results"><b>{mineOnly ? 'Siz band qilgan do‘konlar' : `${floor + 1}-qavatdagi do‘konlar`}</b>{floorStores.map((store) => <button key={store.id} className="search-result" onClick={() => onOpenStore(store.id)}><span className="store-swatch" style={{ background: mall.storefronts[store.id]?.bannerColor ?? store.color }}/><span><b>{store.name}</b><small>{mall.claimedStoreIds.includes(store.id) ? 'Band qilingan' : store.category}</small></span><MoveUpRight size={14}/></button>)}</div> : <div className="search-results"><b>Do‘konlar</b>{matchingStores.map((store) => <button key={store.id} className="search-result" onClick={() => { onOpenStore(store.id) }}><span className="store-swatch" style={{ background: mall.storefronts[store.id]?.bannerColor ?? store.color }}/><span><b>{store.name}</b><small>{store.floor}-qavat · {store.category}</small></span><MoveUpRight size={14}/></button>)}<b>Mahsulotlar</b>{matchingProducts.map((product) => { const store = stores.find((item) => item.id === product.storeId); return store ? <button key={product.id} className="search-result" onClick={() => { onOpenStore(store.id) }}><span className="product-result-thumb">{product.imageUrl && <img src={product.imageUrl} alt=""/>}</span><span><b>{product.name}</b><small>{store.name} · {productPrice(product)}</small></span><MoveUpRight size={14}/></button> : null })}{matchingStores.length + matchingProducts.length === 0 && <p className="quiet-text">Mos natija topilmadi.</p>}</div>}
  </Modal>
}

function StatsModal({ onClose, storeId }: { onClose: () => void; storeId: string }) {
  const stores=useMallStores()
  const [rows, setRows] = useState<{ store_visits: number; product_clicks: number; order_clicks: number; product_title: string | null; clicks: number }[]>([]), [error, setError] = useState('')
  useEffect(() => { let live = true; if (supabase) void supabase.rpc('get_my_store_analytics', { p_store_id: storeId }).then(({ data, error: rpcError }) => { if (!live) return; if (rpcError) setError(rpcError.message); else setRows(data ?? []) }); return () => { live = false } }, [storeId])
  const total = rows[0]
  return <Modal onClose={onClose}><div className="modal-kicker">DO‘KON STATISTIKASI</div><h2>{stores.find((store) => store.id === storeId)?.name}</h2>{error && <p className="network-message">Statistika yuklanmadi: {error}</p>}<div className="stats-grid"><article><b>{total?.store_visits ?? 0}</b><span>Tashrif</span></article><article><b>{total?.product_clicks ?? 0}</b><span>Mahsulot bosilishi</span></article><article><b>{total?.order_clicks ?? 0}</b><span>Buyurtma havolasi</span></article></div><div className="stats-products"><b>Ko‘p bosilgan mahsulotlar</b>{rows.filter((row) => row.product_title).slice(0, 8).map((row) => <span key={row.product_title}>{row.product_title}<strong>{row.clicks}</strong></span>)}</div></Modal>
}

function ClaimCard({ store, onClaim }: { store: typeof stores[number]; onClaim: (id: string) => void }) {
  const mall = useMallStore(), claimed = mall.claimedStoreIds.includes(store.id)
  return <div className="claim-card"><span className="store-swatch" style={{ background: store.color }}/><div><b>{store.name}</b><small>{store.category} · {store.floor}-qavat</small></div>
    <button className="primary-button" disabled={claimed || mall.coins < 80 || (!!supabase && mall.syncMode !== 'online')} onClick={() => onClaim(store.id)}>{claimed ? 'Band qilingan' : supabase && !mall.userId ? 'Hisobga kirish kerak' : mall.coins < 80 ? '80 Coin kerak' : '80 Coin · Band qilish'}</button>
  </div>
}

function AdminModal({ onClose, initialStoreId }: { onClose: () => void; initialStoreId: string | null }) {
  const stores=useMallStores()
  const mall = useMallStore(), owned = stores.filter((store) => mall.ownedStoreIds.includes(store.id))
  const [storeId, setStoreId] = useState(initialStoreId && mall.ownedStoreIds.includes(initialStoreId) ? initialStoreId : owned[0]?.id ?? '')
  const [editing, setEditing] = useState<Product | null>(null)
  const [name, setName] = useState(''), [description, setDescription] = useState(''), [price, setPrice] = useState(''), [currency, setCurrency] = useState<'UZS'|'COIN'>('UZS'), [imageUrl, setImageUrl] = useState(''), [orderUrl, setOrderUrl] = useState('')
  const [modelUrl,setModelUrl]=useState('')
  const [galleryUrls, setGalleryUrls] = useState(''), [discount, setDiscount] = useState('0'), [storeDescription, setStoreDescription] = useState(''), [bannerColor, setBannerColor] = useState('#70d8c5'), [socialLink, setSocialLink] = useState(''), [contactLink, setContactLink] = useState(''), [listingStatus, setListingStatus] = useState<'sale'|'rent'|'unlisted'>('unlisted'), [listingPrice, setListingPrice] = useState(''), [listingCurrency, setListingCurrency] = useState<'UZS'|'COIN'>('UZS'), [storeSaved, setStoreSaved] = useState('')
  const [promoFeedback, setPromoFeedback] = useState('')
  useEffect(() => { const item = mall.storefronts[storeId]; if (!item) return; setStoreDescription(item.description); setBannerColor(item.bannerColor); setSocialLink(item.socialLink); setContactLink(item.contactLink); setListingStatus(item.listingStatus); setListingPrice(item.listingPrice ? String(item.listingPrice) : ''); setListingCurrency(item.listingCurrency) }, [storeId, mall.storefronts])
  const ownedProducts = mall.products.filter((product) => product.storeId === storeId && !product.isDemo)
  const available = stores.filter((store) => !mall.claimedStoreIds.includes(store.id))
  const reset = () => { setEditing(null); setName(''); setDescription(''); setPrice(''); setCurrency('UZS'); setImageUrl(''); setOrderUrl(''); setGalleryUrls(''); setModelUrl(''); setDiscount('0') }
  const edit = (product: Product) => { setEditing(product); setName(product.name); setDescription(product.description); setPrice(String(product.price)); setCurrency(product.currency); setImageUrl(product.imageUrl); setOrderUrl(product.orderUrl); setModelUrl(modelLink(product)??''); setGalleryUrls((product.galleryUrls ?? []).filter(url=>url!==modelLink(product)).join(', ')); setDiscount(String(product.discountPercent ?? 0)) }
  const submit = (event: FormEvent) => {
    event.preventDefault(); if (!name.trim() || !storeId || !price.trim()) return
    void mall.saveProduct({ id: editing?.id ?? crypto.randomUUID(), storeId, name: name.trim(), description: description.trim(), price: Number(price), currency, imageUrl: imageUrl.trim(), orderUrl: orderUrl.trim(), galleryUrls: [...galleryUrls.split(',').map((url) => url.trim()).filter(Boolean).slice(0, modelUrl.trim()?4:5), ...(modelUrl.trim()?[modelUrl.trim()]:[])], discountPercent: Math.min(90, Math.max(0, Number(discount) || 0)) }).then(reset).catch(() => undefined)
  }
  const claim = async (id: string) => { if (await mall.claimStore(id)) setStoreId(id) }
  return <Modal onClose={onClose} className="admin-modal"><div className="modal-kicker"><StoreIcon size={15}/> DO‘KON EGASI</div><h2>Do‘kon boshqaruvi</h2>
    <p className="modal-subtitle">{mall.syncMode === 'online' ? 'O‘zgarishlar server tasdig‘idan keyin barcha foydalanuvchilarga ko‘rinadi.' : supabase ? 'Do‘kon boshqaruvi uchun hisobingizga kiring va internetga ulaning.' : 'DEMO: bu rejim haqiqiy savdo qilmaydi.'} Do‘konni Coin bilan band qilish: 80 Coin.</p>
    {!owned.length ? <><div className="claim-banner"><b>O‘z do‘koningizni band qiling</b><span>Band qilingandan so‘ng egasi mahsulot qo‘sha oladi.</span></div><div className="claim-grid">{stores.map((store) => <ClaimCard key={store.id} store={store} onClaim={(id) => void claim(id)}/>)}</div></> : <>
      <div className="owned-tabs">{owned.map((store) => <button key={store.id} className={storeId === store.id ? 'active' : ''} onClick={() => { setStoreId(store.id); reset() }}>{store.name}</button>)}{available.length > 0 && <button className="claim-more" onClick={() => setStoreId('')}>+ Yana band qilish</button>}</div>
      {!storeId ? <div className="claim-grid">{available.map((store) => <ClaimCard key={store.id} store={store} onClaim={(id) => void claim(id)}/>)}</div> : <>
      <button className="soft-button stats-open" type="button" onClick={() => window.dispatchEvent(new CustomEvent('orbit:stats', { detail: storeId }))}>Statistikani ko‘rish</button>
      <div className="promo-booking"><b>Haftalik reklama joyi</b><span>Top joylashuv 7 kun turadi · narxi 200 Coin</span><div>{(['atrium','escalator'] as const).map((slot) => { const active=mall.promoSlots.find((item)=>item.slot_key===slot); const mine=active?.store_id===storeId; return <button key={slot} disabled={!!active || mall.coins<200 || mall.syncMode!=='online'} className="soft-button" onClick={async()=>{try{await mall.claimPromo(slot,storeId);setPromoFeedback('Reklama joyi 7 kunga band qilindi.')}catch(error){setPromoFeedback(error instanceof Error?error.message:'Band qilishda xato.')}}}>{mine?'Sizning reklamangiz':active?`${slot==='atrium'?'Atrium':'Eskalator'} band`:`${slot==='atrium'?'Atrium':'Eskalator'} · 200 Coin`}</button>})}</div>{promoFeedback&&<small>{promoFeedback}</small>}</div>
      <form className="store-brand-form" onSubmit={(e) => { e.preventDefault(); const item = { ownerId: mall.userId, bannerColor, description: storeDescription.trim(), socialLink: socialLink.trim(), contactLink: contactLink.trim(), listingStatus, listingPrice: listingPrice ? Number(listingPrice) : null, listingCurrency }; void mall.saveStorefront(storeId, item).then(() => setStoreSaved('Do‘kon ko‘rinishi saqlandi.')).catch((error) => setStoreSaved(error instanceof Error ? error.message : 'Saqlanmadi.')) }}>
        <div className="form-title"><b>Peshtoq va do‘kon e’loni</b></div><div className="form-inline"><label>Peshtoq rangi<input type="color" value={bannerColor} onChange={(e) => setBannerColor(e.target.value)}/></label><label>Holati<select value={listingStatus} onChange={(e) => setListingStatus(e.target.value as 'sale'|'rent'|'unlisted')}><option value="unlisted">E’lon yo‘q</option><option value="sale">Sotiladi</option><option value="rent">Ijaraga</option></select></label></div>
        <label>Qisqa tavsif<textarea rows={2} maxLength={220} value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)}/></label><div className="form-inline"><label>Narx (ixtiyoriy)<input type="number" min="0" value={listingPrice} onChange={(e) => setListingPrice(e.target.value)}/></label><label>Valyuta<select value={listingCurrency} onChange={(e) => setListingCurrency(e.target.value as 'UZS'|'COIN')}><option value="UZS">So‘m</option><option value="COIN">Coin</option></select></label></div>
        <div className="form-inline"><label>Ijtimoiy / Telegram URL<input type="url" value={socialLink} onChange={(e) => setSocialLink(e.target.value)} placeholder="https://t.me/..."/></label><label>Bog‘lanish URL<input type="url" value={contactLink} onChange={(e) => setContactLink(e.target.value)} placeholder="https://..."/></label></div><button className="soft-button" type="submit">Vitrinani saqlash</button>{storeSaved && <small>{storeSaved}</small>}
      </form>
      <div className="admin-layout">
        <form className="product-form" onSubmit={submit}><div className="form-title"><b>{editing ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}</b>{editing && <button type="button" className="text-button" onClick={reset}>Bekor qilish</button>}</div>
          <label>Nomi<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Classic sneakers"/></label><label>Tavsifi<textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Qisqa mahsulot tavsifi" rows={2}/></label>
          <div className="form-inline"><label>Narxi<input required type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="250000"/></label><label>Valyuta<select value={currency} onChange={(e) => setCurrency(e.target.value as 'UZS'|'COIN')}><option value="UZS">So‘m</option><option value="COIN">Coin</option></select></label></div>
          <label>Mahsulot 3D modeli (.glb URL)<input type="url" value={modelUrl} onChange={event=>setModelUrl(event.target.value)} placeholder="https://.../product.glb"/></label>
          <label>Asosiy rasm URL<input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..."/></label><label>Qo‘shimcha rasmlar URL (vergul bilan)<input value={galleryUrls} onChange={(e) => setGalleryUrls(e.target.value)} placeholder="https://..., https://..."/></label><div className="form-inline"><label>Aksiya %<input type="number" min="0" max="90" value={discount} onChange={(e) => setDiscount(e.target.value)}/></label><label>Buyurtma havolasi<input value={orderUrl} onChange={(e) => setOrderUrl(e.target.value)} placeholder="Telegram yoki sayt URL"/></label></div>
          <button className="primary-button form-submit" type="submit"><Plus size={15}/>{editing ? 'Saqlash' : 'Mahsulot qo‘shish'}</button>
        </form>
        <div className="admin-products"><b>Mahsulotlar ({ownedProducts.length})</b>{ownedProducts.map((product) => <div className="admin-product" key={product.id}><div className="admin-product-thumb">{product.imageUrl && <img src={product.imageUrl} alt=""/>}</div><div><b>{product.name}</b><small>{product.price.toLocaleString('uz-UZ')} {product.currency}</small></div><button aria-label="Tahrirlash" onClick={() => edit(product)}>✎</button><button aria-label="O‘chirish" onClick={() => void mall.deleteProduct(product.id)}><Trash2 size={14}/></button></div>)}{ownedProducts.length === 0 && <p className="quiet-text">Hali mahsulot qo‘shilmagan.</p>}</div>
      </div></>}
    </>}
  </Modal>
}

function MallExperience() {
  const stores=useMallStores()
  const mall = useMallStore()
  const [pitch,setPitch]=useState(0)
  const [firstPerson,setFirstPerson]=useState(false)
  const [entry,setEntry]=useState<{id:string;exit:boolean;key:number}|null>(null)
  const [inspected,setInspected]=useState<Product|null>(null)
  const dragY=useRef<number|null>(null)
  const [move, setMove] = useState({ x: 0, y: 0 }), [yaw, setYaw] = useState(-.34), [floor, setFloor] = useState(0)
  const [travellingTo,setTravellingTo]=useState<number|null>(null)
  const [quality, setQuality] = useState<SceneQuality>(() => {
    const saved = localStorage.getItem('orbit.scene-quality')
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved
    return matchMedia('(pointer: coarse)').matches ? 'low' : 'medium'
  })
  const [catalogOnly, setCatalogOnly] = useState(false)
  const [adminAccess, setAdminAccess] = useState(false)
  const [showRules, setShowRules] = useState(false)
  const [selected, setSelected] = useState<string | null>(null), [modal, setModal] = useState<ModalName>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const dragX = useRef<number | null>(null)
  const deepLinkHandled = useRef(false)
  const referralHandled = useRef(false)
  const [chatOpen, setChatOpen] = useState(false), [chatDraft, setChatDraft] = useState('')
  const [statsStoreId, setStatsStoreId] = useState<string | null>(null)
  const [networkOnline, setNetworkOnline] = useState(navigator.onLine)
  const activeStore = stores.find((store) => store.id === selected)
  const { players, publishPosition, connected: realtimeConnected, messages, reactions, sendChat, sendReaction } = useMallPresence(floor, mall.userId, mall.username, mall.character, !!mall.character && mall.syncMode === 'online', mall.ownedStoreIds.length > 0, mall.ownedCosmeticIds.includes('gold-badge'))
  const [mineOnly, setMineOnly] = useState(false)
  const floorStores = stores.filter((store) => store.floor === floor + 1 && (!mineOnly || mall.ownedStoreIds.includes(store.id)))
  const enterStore=(id:string,exit=false)=>{
    const store=stores.find(item=>item.id===id)
    if(!store || store.floor!==floor+1) return
    setYaw(rotationFor(store))
    setPitch(0)
    setSelected(id)
    setEntry({id,exit,key:Date.now()})
    setModal(null)
    setInspected(null)
    setMove({x:0,y:0})
  }
  const openStore = (id: string) => { setSelected(id); void mall.visitStore(id); void mall.trackEvent(id, 'store_visit'); setModal('store') }
  useEffect(() => {
    const onOnline = () => setNetworkOnline(true), onOffline = () => setNetworkOnline(false)
    window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline)
    const webApp = window.Telegram?.WebApp
    webApp?.ready?.(); webApp?.expand?.(); webApp?.disableVerticalSwipes?.()
    if (webApp?.safeAreaInset) { document.documentElement.style.setProperty('--tg-safe-top', `${webApp.safeAreaInset.top}px`); document.documentElement.style.setProperty('--tg-safe-bottom', `${webApp.safeAreaInset.bottom}px`) }
    if (!deepLinkHandled.current) {
      const params = new URLSearchParams(location.search), linkedStore = params.get('store'), linkedProduct = params.get('product')
      const product = linkedProduct ? mall.products.find((item) => item.id === linkedProduct) : null
      const destination = linkedStore || product?.storeId
      if (destination && stores.some((store) => store.id === destination)) { deepLinkHandled.current = true; setSelected(destination); setModal('store'); if (product) void mall.trackEvent(product.storeId, 'product_click', product.catalogSource?undefined:product.id) }
    }
    if (!referralHandled.current && mall.userId && mall.syncMode === 'online') {
      const params = new URLSearchParams(location.search)
      const referral = params.get('ref') || window.Telegram?.WebApp?.initDataUnsafe?.start_param?.replace(/^ref_/, '')
      if (referral) { referralHandled.current = true; void mall.applyReferral(referral).then((reward) => { if (reward) setModal('profile') }).catch((error) => console.warn('Referral link was not applied', error)) }
    }
    const onStats = (event: Event) => { const id = (event as CustomEvent<string>).detail; if (id) { setStatsStoreId(id); setModal('stats') } }
    window.addEventListener('orbit:stats', onStats)
    const back = () => { if (modal) setModal(null); else if (selected) setSelected(null) }
    webApp?.BackButton?.onClick(back); if (modal || selected) webApp?.BackButton?.show(); else webApp?.BackButton?.hide()
    return () => { window.removeEventListener('orbit:stats', onStats); window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); webApp?.BackButton?.offClick(back) }
  }, [modal, selected, mall.products])
  useEffect(() => {
    const held: Record<string, boolean> = {}
    const down = (event: KeyboardEvent) => { if (modal || inspected) return; if ((event.target as HTMLElement)?.closest('input, textarea, select, [role=dialog]')) return; held[event.code] = true; (window as any).__mallKeys = held }
    const clear = () => { for (const key of Object.keys(held)) held[key]=false; setMove({x:0,y:0}) }
    window.addEventListener('blur',clear)
    clear()
    const up = (event: KeyboardEvent) => { held[event.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { clear(); window.removeEventListener('blur',clear); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [modal,inspected])
  return <main className="app-shell" onPointerDown={e => {
    if (e.target instanceof HTMLCanvasElement && !e.target.closest('.modal-backdrop')) {
      dragY.current = e.clientY
      dragX.current = e.clientX
      e.target.setPointerCapture(e.pointerId)
    }
  }} onPointerMove={e => {
    if (dragX.current === null) return
    const vertical=e.clientY-(dragY.current??e.clientY)
    dragY.current=e.clientY
    setPitch(value=>Math.max(-.65,Math.min(.65,value-vertical*.004)))
    const delta = e.clientX - dragX.current
    dragX.current = e.clientX
    setYaw(value => value - delta * .005)
  }} onPointerUp={() => { dragX.current = null }} onPointerCancel={() => { dragX.current = null }}>
    {!catalogOnly && <ErrorBoundary key={quality} fallback={<div className="scene-loading" role="status">3D ochilmadi. Pastdagi katalog orqali do‘konlarni ko‘ring.</div>}><Suspense fallback={<div className="scene-loading"><span className="brand-mark">O</span><b>3D mall yuklanmoqda</b></div>}><MallCanvas onTravel={setTravellingTo} pitch={pitch} firstPerson={firstPerson} entry={entry} onProduct={setInspected} onFloor={setFloor} quality={quality} character={mall.character} selectedStore={selected} onSelectStore={openStore} collectedCoinIds={mall.foundCoinIds} onCollectCoin={(id) => void mall.collectCoin(id)} input={modal || inspected ? {x:0,y:0} : move} yaw={yaw} floor={floor} onNearStore={setSelected} onPosition={publishPosition} players={players} storefronts={mall.storefronts} products={mall.products} promoSlots={mall.promoSlots} reactions={reactions}/></Suspense></ErrorBoundary>}
    <div className="camera-actions"><button onClick={()=>setFirstPerson(value=>!value)}>{firstPerson?'Orqadan ko‘rinish':'Birinchi shaxs'}</button>{selected&&<button onClick={()=>enterStore(selected,true)}>Do‘kondan chiqish</button>}</div>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">O</span><span>ORBIT<small>VIRTUAL MALL</small></span></a><div className="location-pill"><span className="live-dot"/><MapPin size={15}/> Toshkent, O‘zbekiston</div>
      <button className="search-trigger" aria-label="Do‘kon qidirish" onClick={() => setModal('search')}><Search size={15}/> <span>Do‘kon qidirish</span></button><div className={`sync-pill sync-${mall.syncMode}`}><i/>{mall.syncMode === 'online' ? realtimeConnected ? `JONLI ${players.length + 1}` : 'CLOUD' : mall.syncMode === 'connecting' ? 'ULANMOQDA' : mall.syncMode === 'offline' ? 'OFFLINE' : 'LOCAL'}</div>
      <button className="profile-chip" onClick={() => setModal('profile')}><UserRound size={14}/>{window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name || mall.username}</button><button className="wallet" onClick={() => setModal('tasks')}><Coins size={17}/><b>{mall.coins}</b><span>COIN</span><span className="wallet-add">+</span></button>
    </header>
    {!networkOnline && <div className="network-banner">Internet aloqasi uzildi. Ayrim ma’lumotlar yangilanmasligi mumkin.</div>}
    <aside className="gallery-nav" aria-label="Mall navigatsiyasi">
      <button className="service-toggle" aria-expanded={menuOpen} aria-controls="mall-services" onClick={() => setMenuOpen(v=>!v)}><Menu size={18}/> Menyu</button>
      {menuOpen && <div id="mall-services" onClick={()=>setMenuOpen(false)}><div className="quick-actions"><button onClick={() => setAdminAccess(true)}>Super-Admin</button><button onClick={() => setCatalogOnly(value => !value)}>{catalogOnly ? '3D sahnani ochish' : 'Faqat katalog'}</button><button onClick={() => setShowRules(true)}>Savdo qoidalari</button><button onClick={() => setModal('tasks')}><Coins size={14}/> Vazifalar <span>+coin</span></button><button onClick={() => setModal('cosmetics')}><Sparkles size={14}/> Coin do‘koni</button><button onClick={() => { setSelected(null); setModal('admin') }}><StoreIcon size={14}/> Egalar uchun</button></div>
      </div>}
    </aside>
    {travellingTo!==null && <div className="escalator-status" role="status">Eskalator · {travellingTo+1}-qavatga <small>Tik turganingizda ham pog‘onalar olib boradi</small></div>}
    <section className="bottom-panel">
      <label className="orbit-quality">3D sifat <select value={quality} onChange={event => {
        const next = event.target.value as SceneQuality
        setQuality(next)
        localStorage.setItem('orbit.scene-quality', next)
      }}><option value="low">Past</option><option value="medium">O‘rta</option><option value="high">Yuqori</option></select></label><div className="section-heading"><div><span className="eyebrow">{floor + 1}-QAVAT · {floorStores.length} DO‘KON</span><h2>Do‘konlar galereyasi</h2></div><div className="section-actions"><button className={mineOnly ? 'active' : ''} onClick={() => setMineOnly((value) => !value)}>Mening do‘konlarim</button></div></div>
      <div className="store-list">{floorStores.map((store) => <button key={store.id} className={`store-card ${selected === store.id ? 'selected' : ''}`} onClick={() => openStore(store.id)}><span className="store-swatch" style={{ background: mall.storefronts[store.id]?.bannerColor ?? store.color }}/><span className="store-copy"><b>{store.name}</b><small>{mall.claimedStoreIds.includes(store.id) ? 'Band qilingan' : mall.storefronts[store.id]?.listingStatus === 'rent' ? 'Ijaraga' : mall.storefronts[store.id]?.listingStatus === 'sale' ? 'Sotiladi' : store.category}</small></span><span className="enter-icon"><MoveUpRight size={14}/></span></button>)}{floorStores.length === 0 && <span className="quiet-text">Bu qavatda sizga tegishli do‘kon topilmadi.</span>}</div>
    </section>
    {!catalogOnly && <div className="joystick-wrap"><Joystick onMove={(x, y) => setMove({ x, y })}/><span>HARAKAT</span></div>}<div className="control-hint"><span>W</span><span>A</span><span>S</span><span>D</span><small>yurish</small></div>
    {activeStore && <button className="store-toast" onClick={() => setModal('store')}><span className="store-swatch" style={{ background: activeStore.color }}/><div><b>{activeStore.name}</b><small>{activeStore.category} · {activeStore.floor}-qavat</small></div><ShoppingBag size={16}/></button>}
    <div className="floor-status">QAVAT {floor + 1} <span>·</span> {Math.round(floor * floorHeight)} M</div>
    <div className="social-controls">{chatOpen && <div className="quick-reactions">{['👋','🔥','❤️','💰'].map((emoji) => <button key={emoji} onClick={() => sendReaction(emoji)}>{emoji}</button>)}</div>}<button className="chat-toggle" onClick={() => setChatOpen((open) => !open)}><MessageCircle size={16}/> Suhbat {messages.length > 0 && <b>{messages.length}</b>}</button></div>
    {chatOpen && <section className="live-chat"><header><b>{floor + 1}-qavat suhbati</b><button onClick={() => setChatOpen(false)} aria-label="Chatni yopish">×</button></header><div className="chat-messages">{messages.map((item) => <article key={item.id}><b>{item.username}</b><span>{item.text}</span></article>)}{!messages.length && <small>Hozircha xabar yo‘q. Salom bering!</small>}</div><form onSubmit={(event) => { event.preventDefault(); if (sendChat(chatDraft)) setChatDraft('') }}><input value={chatDraft} onChange={(event) => setChatDraft(event.target.value.slice(0, 180))} maxLength={180} placeholder="Xabar yozing…"/><button disabled={!realtimeConnected}>Yuborish</button></form></section>}
    {mall.syncError && <button className="sync-error" onClick={mall.clearSyncError}>{mall.syncError}<X size={14}/></button>}
    {adminAccess && <Suspense fallback={null}><AdminAccess onClose={() => setAdminAccess(false)}/></Suspense>}
    {showRules && <Modal onClose={() => setShowRules(false)}><h2>Savdo qoidalari</h2><p>Mahsulot narxi, tavsifi va buyurtma havolasini do‘kon egasi joylaydi. Buyurtma berishdan oldin yetkazish va qaytarish shartlarini sotuvchi bilan aniqlashtiring.</p><h3>Do‘kon egalari uchun</h3><p>Haqiqiy mahsulot ma’lumotlarini kiriting va foydalanish huquqingiz bo‘lgan rasmlarni joylang.</p></Modal>}
    {inspected && <Modal className="product-detail-modal" onClose={()=>setInspected(null)}><h2>{inspected.name}</h2><Suspense fallback={<p>3D yuklanmoqda…</p>}><ProductViewer product={inspected} category={stores.find(store=>store.id===inspected.storeId)?.category??'Uy uchun'}/></Suspense><p className="viewer-instruction">{modelLink(inspected)?'Barmoq yoki sichqoncha bilan aylantiring, masshtabni o‘zgartiring.':'Bu mahsulotning asl rasmi. Hajmli ko‘rish uchun sotuvchi mos 3D model biriktirishi kerak.'}</p><ProductCard product={inspected}/></Modal>}
    {modal === 'store'   && selected && <StoreModal currentFloor={floor} onEnter={()=>enterStore(selected)} onInspect={product=>{setModal(null);setInspected(product)}} storeId={selected} onClose={() => setModal(null)} onManage={() => setModal('admin')}/>}{modal === 'search' && <SearchModal onClose={() => setModal(null)} onOpenStore={openStore} floor={floor}/>}
    {modal === 'tasks' && <TasksModal onClose={() => setModal(null)}/>}{modal === 'cosmetics' && <CosmeticsModal onClose={() => setModal(null)}/>}{modal === 'profile' && <ProfileModal onClose={() => setModal(null)}/>}{modal === 'admin' && <AdminModal onClose={() => setModal(null)} initialStoreId={selected}/>}{modal === 'stats' && statsStoreId && <StatsModal storeId={statsStoreId} onClose={() => setModal('admin')}/>}
  </main>
}

function MallEntry() {
  const mall = useMallStore()
  const loading = <main className="character-entry" role="status">Profil yuklanmoqda…</main>
  if (mall.syncMode === 'connecting') return loading
  if (!mall.character) return <Suspense fallback={loading}><CharacterPicker onChoose={mall.chooseCharacter}/></Suspense>
  return <MallExperience/>
}

export default function App() {
  const [identity,setIdentity]=useState<string | null>(null)
  const [email,setEmail]=useState('')
  const [ready,setReady]=useState(!supabase)
  const [accessOpen,setAccessOpen]=useState(false)
  const [error,setError]=useState('')
  const [leaving,setLeaving]=useState(false)
  useEffect(()=>{
    if(!supabase) return
    let disposed=false
    let received=false
    const accept=(session: {user:{id:string;email?:string;is_anonymous?:boolean}} | null)=>{
      if(disposed) return
      setIdentity(session?.user.id ?? null)
      setEmail(session && !session.user.is_anonymous ? session.user.email ?? 'Foydalanuvchi' : '')
      setReady(true)
      setAccessOpen(false)
    }
    const {data}=supabase.auth.onAuthStateChange((_event,session)=>{received=true;accept(session)})
    void supabase.auth.getSession().then(result=>{
      if(disposed) return
      const url=new URL(location.href)
      const hash=new URLSearchParams(url.hash.slice(1))
      if(result.error || url.searchParams.has('error') || hash.has('error')) {
        setError('Akkauntni tasdiqlash yakunlanmadi. Kirish oynasidan qayta urining.')
      }
      if(!received) accept(result.data.session)
      for(const key of ['code','error','error_code','error_description']) url.searchParams.delete(key)
      if(hash.has('error')||hash.has('access_token')) url.hash=''
      history.replaceState(history.state,'',url.pathname+url.search+url.hash)
    })
    return ()=>{disposed=true;data.subscription.unsubscribe()}
  },[])
  return <>
    <div className="user-session-actions">
      {email ? <><span>{email}</span><button disabled={leaving} onClick={async()=>{
        if(!supabase || leaving) return
        setLeaving(true)
        setError('')
        const result=await supabase.auth.signOut({scope:'local'})
        if(result.error) setError('Chiqish amalga oshmadi. Qayta urining.')
        setLeaving(false)
      }}>{leaving?'Chiqilmoqda…':'Chiqish'}</button></> :
      <button onClick={()=>setAccessOpen(true)}>Kirish</button>}
      {error && <span role="alert">{error}</span>}
    </div>
    {ready ? <MallProvider key={identity ?? 'guest'}><MallEntry/></MallProvider> : <main className="character-entry" role="status">Sessiya tekshirilmoqda…</main>}
    {accessOpen && <UserAccess onClose={()=>setAccessOpen(false)}/>}
  </>
}

