const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.ORBIT_PLAYWRIGHT_PATH||'playwright-core');
const id='11111111-1111-4111-8111-111111111111';
function session(anonymous=false){return {access_token:['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'signature'].join('.'),refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:{id,email:'fixture@example.test',is_anonymous:anonymous,app_metadata:{},user_metadata:{mall_character:'Otabek'}}}}
(async()=>{const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});try{
for(const width of [1280,390]){
 const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage();let fail=true,verified=0,privateReads=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='auth.orbit.test'){
   if(u.pathname.endsWith('/token'))return fail?r.fulfill({status:400,json:{code:'invalid_credentials',message:'Invalid login credentials'}}):r.fulfill({json:session()});
   if(u.pathname.endsWith('/user')){verified++;assert(r.request().headers().authorization?.startsWith('Bearer '));return r.fulfill({json:session().user})}
   if(u.pathname.endsWith('/logout'))return r.fulfill({status:204,body:''});
   if(u.pathname.endsWith('/profiles')){privateReads++;return r.fulfill({json:{id,username:'Fixture',coins:0,avatar_items:[],referral_code:''}})}
   if(u.pathname.endsWith('/user_checkins'))return r.fulfill({json:null});
   return r.fulfill({json:[]});
  }
  if(u.hostname!=='mall.test')return r.abort();
  const file=path.join('dist-auth-test',u.pathname==='/'?'index.html':u.pathname);
  return r.fulfill({path:file,contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.woff':'font/woff'})[path.extname(file)]});
 });
 await page.goto('https://mall.test/?store=store-1');const dialog=page.getByRole('dialog',{name:'Foydalanuvchi kirishi'});await dialog.waitFor();
 assert.equal(await page.locator('.store-card,canvas,.character-entry').count(),0);assert.equal(privateReads,0);assert.equal(await dialog.getByRole('button',{name:'Yopish'}).count(),0);await page.keyboard.press('Escape');await page.mouse.click(2,2);assert(await dialog.isVisible());
 await dialog.getByLabel('Email',{exact:true}).fill('fixture@example.test');await dialog.getByLabel('Parol',{exact:true}).fill('synthetic-password-123');await dialog.getByRole('button',{name:'Kirish',exact:true}).click();await dialog.getByRole('alert').waitFor();assert.equal(await page.locator('.store-card').count(),0);
 await page.screenshot({path:`.vercel/required-login-${width}.png`});fail=false;await dialog.getByRole('button',{name:'Kirish',exact:true}).click();await page.getByRole('button',{name:'Chiqish',exact:true}).waitFor();assert(verified>0);await page.locator('.store-card').first().waitFor();
 await page.reload();await page.getByRole('button',{name:'Chiqish',exact:true}).waitFor();await page.locator('.store-card').first().waitFor();
 const other=await context.newPage();await other.goto('https://mall.test');await other.getByRole('button',{name:'Chiqish',exact:true}).waitFor();
 if(await page.locator('.store-modal').count())await page.getByRole('button',{name:'Yopish',exact:true}).click();
 await page.getByRole('button',{name:'Chiqish',exact:true}).click();await dialog.waitFor();await other.getByRole('dialog',{name:'Foydalanuvchi kirishi'}).waitFor();assert.equal(await page.locator('.store-card,canvas').count(),0);assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('synthetic-password-123')));assert.deepEqual(errors,[]);
 console.log('PASS',width,'mandatory login/deep-link block, no close/guest escape, bad password, server validation, login, restore, cross-tab logout, no password persistence');await context.close();
}
for(const mode of ['unconfigured','anonymous','rejected-cache']){
 const p=await browser.newPage({viewport:{width:390,height:844}});let protectedReads=0;
 if(mode!=='unconfigured')await p.addInitScript(s=>localStorage.setItem('orbit-user-session',JSON.stringify(s)),session(mode==='anonymous'));
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='auth.orbit.test'){if(u.pathname.endsWith('/user'))return r.fulfill({status:401,json:{message:'Rejected synthetic session'}});if(u.pathname.includes('/rest/'))protectedReads++;return r.fulfill({json:[]})}if(u.hostname!=='mall.test')return r.abort();const f=path.join(mode==='unconfigured'?'dist':'dist-auth-test',u.pathname==='/'?'index.html':u.pathname);return r.fulfill({path:f,contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff':'font/woff'})[path.extname(f)]})});
 await p.goto('https://mall.test');const d=p.getByRole('dialog',{name:'Foydalanuvchi kirishi'});await d.waitFor();assert.equal(await p.locator('.store-card,canvas,.character-entry').count(),0);assert.equal(protectedReads,0);if(mode==='unconfigured')assert(await d.getByRole('button',{name:'Kirish',exact:true}).isDisabled());if(mode==='rejected-cache')await p.getByRole('button',{name:'Sessiyani qayta tekshirish'}).waitFor();console.log('PASS fail closed:',mode);await p.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
