// Fully local app test. Presence is synthetic; every external request is blocked.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.ORBIT_PLAYWRIGHT_PATH || 'playwright-core');
(async()=>{
 fs.mkdirSync('.vercel',{recursive:true});
 await require('esbuild').build({stdin:{contents:"import React from 'react';import{createRoot}from'react-dom/client';import App from '../src/App';import '../src/styles.css';createRoot(document.getElementById('root')).render(<App/>);",resolveDir:path.resolve('.vercel'),loader:'tsx'},outfile:'.vercel/escalator-app.js',bundle:true,minify:true,external:['/fonts/*'],format:'esm',jsx:'automatic',define:{'import.meta.env':'{"PROD":true}','process.env.NODE_ENV':'"production"'},plugins:[{name:'synthetic-presence',setup(build){build.onResolve({filter:/useMallPresence$/},args=>args.importer.endsWith('App.tsx')?{path:'fixture-presence',namespace:'fixture'}:undefined);build.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:"export function useMallPresence(floor){window.__fixtureFloor=floor;return{players:[],messages:[],reactions:[],connected:false,publishPosition:(x,z)=>window.__fixturePosition={x,z},sendChat:()=>false,sendReaction:()=>false}}",loader:'js'}))}}]});
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:{width:mobile?390:1280,height:844},isMobile:mobile,hasTouch:mobile});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('orbit-candidate-guest-v1',JSON.stringify({character:'Jamshid'}));localStorage.setItem('orbit.scene-quality','low')});
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='mall.test')return route.abort();if(u.pathname.startsWith('/fonts/'))return route.fulfill({path:path.join('public',u.pathname)});if(u.pathname.endsWith('.js'))return route.fulfill({path:'.vercel/escalator-app.js',contentType:'application/javascript'});if(u.pathname.endsWith('.css'))return route.fulfill({path:'.vercel/escalator-app.css',contentType:'text/css'});return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script>'})});
  await page.goto('http://mall.test');await page.waitForFunction(()=>window.__fixturePosition);
  assert.equal(await page.locator('.level-rail,.floor-jump').count(),0);
  await page.keyboard.press('KeyE');await page.keyboard.press('KeyQ');assert.equal(await page.evaluate(()=>window.__fixtureFloor),0);
  await page.locator('.service-toggle').click();const menu=await page.locator('#mall-services').boundingBox();assert(menu&&menu.y>=0&&menu.y+menu.height<844,'menu clipped after floor rail removal');await page.locator('.service-toggle').click();
  if(process.env.ORBIT_MENU_ONLY==='1'){assert.deepEqual(errors,[]);console.log('PASS',mobile?'mobile':'desktop','menu opens on screen without floor rail');await page.close();continue;}
  // Use the real camera drag to align yaw with the escalator, no teleport hook.
  const cx=mobile?195:640;await page.mouse.move(cx,400);await page.mouse.down();await page.mouse.move(cx-68,400,{steps:10});await page.mouse.up();
  const cdp=mobile?await page.context().newCDPSession(page):null;
  async function move(x,y,key,predicate){
   if(mobile){const b=await page.locator('.joystick').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+x*b.width*.32,y:cy-y*b.width*.32,id:1}]});}
   else await page.keyboard.down(key);
   await page.waitForFunction(predicate,{},{timeout:60000});
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(key);
  }
  await move(-.3,0,'KeyA',()=>window.__fixturePosition.x< -1.85);
  await move(0,-1,'KeyS',()=>!!document.querySelector('.escalator-status'));
  const boarded=await page.evaluate(()=>window.__fixturePosition);
  await page.waitForFunction(()=>window.__fixturePosition.z>6,{},{timeout:30000});
  assert.equal(await page.evaluate(()=>window.__fixtureFloor),0,'floor switched before arrival');
  await page.screenshot({path:`escalator-ride-${mobile?'mobile':'desktop'}.png`});
  await page.waitForFunction(()=>window.__fixtureFloor===1,{},{timeout:60000});
  const upper=await page.evaluate(()=>window.__fixturePosition);assert(Math.abs(upper.x-boarded.x)<.3);assert(Math.abs(upper.z-14.1)<.2);
  await move(.3,0,'KeyD',()=>window.__fixturePosition.x>.85);
  await move(0,1,'KeyW',()=>!!document.querySelector('.escalator-status'));
  await page.waitForFunction(()=>window.__fixtureFloor===0,{},{timeout:60000});
  const lower=await page.evaluate(()=>window.__fixturePosition);assert(Math.abs(lower.z-3.9)<.2);
  assert.deepEqual(errors,[]);console.log('PASS',mobile?'mobile touch joystick':'desktop WASD','standing ascent/descent, continuous boarding, open exit, no floor controls or Q/E jump, no page errors');
  await page.close();
 }}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exit(1)});

