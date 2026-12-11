// Public Samsung Uzbekistan catalogue snapshot. No authentication or customer data.
import { mkdir, writeFile, rename } from 'node:fs/promises'
const origin = 'https://www.samsung.com'
async function get(url, json=false) {
  const response=await fetch(url,{signal:AbortSignal.timeout(45000)})
  if(!response.ok) throw new Error(`${response.status}: ${url}`)
  return json?response.json():response.text()
}
const html=await get(`${origin}/uz_uz/smartphones/all-smartphones/`)
const paths=[...new Set([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(s=>s.startsWith('/uz_uz/')&&/\/all-[^/]+\/$/.test(s)))]
const categories=[], models=new Map(), seen=new Set()
for(const path of paths) {
  const page=path.includes('/smartphones/')?html:await get(origin+path)
  const type=page.match(/id="pfCategoryTypeCode"[^>]*value="([^"]+)"/)?.[1]
    ??page.match(/value="([^"]+)"[^>]*id="pfCategoryTypeCode"/)?.[1]
  if(!type) throw new Error(`Category code missing: ${path}`)
  if(seen.has(type))continue
  seen.add(type)
  let start=1,total=0,families=0
  do {
    const url=new URL('https://searchapi.samsung.com/v6/front/b2c/product/finder/global')
    url.search=new URLSearchParams({type,siteCode:'uz_uz',start:String(start),num:'11',sort:'newest',onlyFilterInfoYN:'N',keySummaryYN:'Y'}).toString()
    const data=(await get(url,true)).response?.resultData
    if(!data?.common||!Array.isArray(data.productList))throw new Error(`Invalid catalogue: ${path}`)
    total=Number(data.common.totalRecord); const end=Number(data.common.toRecord)
    for(const family of data.productList) {
      families++
      for(const model of family.modelList??[]) {
        if(!model.modelCode||!model.pdpUrl)continue
        const sourceUrl=new URL(model.pdpUrl,origin).href
        if(!sourceUrl.startsWith(origin+'/uz_uz/'))throw new Error('Unexpected product host')
        const image=(value)=>value?new URL(value,origin).href:''
        const chips=(model.fmyChipList??[]).map(c=>c.fmyChipLocalName||c.fmyChipName).filter(Boolean)
        const price=model.priceCurrency==='UZS'?Number(model.price):NaN
        models.set(model.modelCode,{
          id:`samsung-${model.modelCode}`,storeId:'store-1',name:model.displayName||family.fmyMarketingName||model.modelCode,
          description:[model.modelCode,...chips].join(' · '),imageUrl:image(model.largeUrl||model.thumbUrl),
          galleryUrls:(model.galleryImage??[]).map(image).slice(0,8),price:Number.isFinite(price)&&price>0?price:0,
          priceKnown:Number.isFinite(price)&&price>0,currency:'UZS',orderUrl:sourceUrl,isDemo:false,
          catalogSource:{brandId:'samsung',category:family.categorySubTypeName||path.split('/')[2],url:sourceUrl}
        })
      }
    }
    if(total>0&&end<start)throw new Error(`Pagination stalled: ${path}`)
    start=end+1
  }while(start<=total)
  categories.push({path,type,families,total})
  console.log(`${path}: ${families}/${total} families`)
}
const snapshot={region:'uz_uz',sourceUrl:origin+'/uz_uz/',fetchedAt:new Date().toISOString(),categories,products:[...models.values()]}
if(!snapshot.products.length)throw new Error('Empty catalogue; keeping existing snapshot')
await mkdir('public/catalog',{recursive:true})
await writeFile('public/catalog/samsung-uz.json.tmp',JSON.stringify(snapshot))
await rename('public/catalog/samsung-uz.json.tmp','public/catalog/samsung-uz.json')
console.log(`${categories.length} categories, ${snapshot.products.length} model variants written`)
