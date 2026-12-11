const fs=require('fs'),assert=require('assert/strict');
require('esbuild').buildSync({stdin:{contents:"export { stores } from './src/types'; export { presentStores } from './src/brands'; export { productPrice } from './src/productMedia'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',outfile:'.vercel/brands-test.cjs'});
const {stores,presentStores,productPrice}=require('../.vercel/brands-test.cjs');
assert.equal(stores.length,60);assert.equal(new Set(stores.map(s=>s.name)).size,60);assert.equal(stores[0].name,'Samsung');
for(let i=0;i<60;i++){assert.equal(stores[i].id,`store-${i+1}`);assert.equal(stores[i].floor,Math.floor(i/12)+1)}
const resolved=presentStores(stores,{'store-1':{ownerId:'real-seller',name:'Existing Seller',category:'Seller Category'}},[]);assert.equal(resolved[0].name,'Existing Seller');assert.equal(resolved[0].category,'Seller Category');assert.equal(resolved[0].brandId,undefined);
assert.equal(presentStores(stores,{},[{storeId:'store-1',isDemo:false}])[0].brandId,undefined);
const snapshot=JSON.parse(fs.readFileSync('public/catalog/samsung-uz.json','utf8'));assert.equal(snapshot.region,'uz_uz');assert(snapshot.categories.length>=17);assert(snapshot.categories.every(c=>c.total===c.families));assert.equal(new Set(snapshot.products.map(p=>p.id)).size,snapshot.products.length);
for(const p of snapshot.products){assert(p.orderUrl.startsWith('https://www.samsung.com/uz_uz/'));assert(new URL(p.imageUrl).hostname==='images.samsung.com');assert(!p.isDemo);if(!p.priceKnown)assert.equal(productPrice(p),'Narx Samsung saytida')}
console.log('PASS unique brands, stable slots, existing seller protection, complete category pagination, unique variants, unknown prices');
