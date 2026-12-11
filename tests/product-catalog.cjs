const path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.ORBIT_PLAYWRIGHT_PATH||'playwright-core');
(async()=>{const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});try{for(const width of [1280,390]){
 const p=await b.newPage({viewport:{width,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('orbit-candidate-guest-v1',JSON.stringify({character:'Jamshid'}));localStorage.setItem('orbit.scene-quality','low')});
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='images.unsplash.com')return r.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="240"><rect width="160" height="240" fill="#426e93"/></svg>'});if(u.hostname!=='mall.test')return r.abort();return r.fulfill({path:path.join('dist',u.pathname==='/'?'index.html':u.pathname),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff':'font/woff'})[path.extname(u.pathname)]||'text/html'})});
 await p.goto('http://mall.test');await p.locator('.store-card').first().waitFor();
 for(let index=0;index<12;index++){
  await p.locator('.store-card').first().click();const card=p.locator('.store-modal .product-card').nth(index),name=await card.locator('h3').textContent(),image=await card.locator('img').getAttribute('src');
  await card.getByRole('button',{name:'Rasmni ko‘rish',exact:true}).click();await p.locator('.product-photo-preview img').waitFor();
  assert.equal(await p.locator('.product-photo-preview img').getAttribute('src'),image);assert.equal(await p.locator('.product-photo-preview img').getAttribute('alt'),name);assert.equal(await p.locator('.product-viewer canvas').count(),0);assert.equal(await p.locator('a.order-button').count(),0);
  await p.getByRole('button',{name:'Yopish',exact:true}).click();
 }
 await p.locator('.store-card').first().click();await p.getByRole('button',{name:'Do‘kon ichiga 3D kirish'}).click();await p.waitForTimeout(500);assert.deepEqual(errors,[]);
 console.log('PASS',width,'all 12 catalog cards match enlarged image/name, no fake model canvas, demo orders blocked, 3D store entry intact');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
