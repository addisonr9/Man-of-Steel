// Run against the actual staged build, never against personal or production data.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve('staging-dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))throw Error();const data=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}});
async function run(engine,name,url){
 const browser=await engine.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(name+' page error: '+e.message);});
 page.on('dialog',d=>d.type()==='prompt'?d.accept('Browser Test'):d.accept());
 const visible=async sel=>page.locator(sel).waitFor({state:'visible'});
 const heading=async title=>{await page.waitForFunction(t=>document.querySelector('#pageTitle')?.textContent===t,title);};
 const tab=async (key,title=key)=>{if(key==='History'){await page.locator('[data-tab="Progress"]').click();await heading('Progress');await page.locator('[data-tab-jump="History"]').click();}else if(key==='Profile'){await page.locator('.header-avatar').click();}else await page.locator('[data-tab="'+key+'"]').click();await heading(title);console.log(name+': '+key+' -> '+title);};
 try{
  await page.goto(url);await visible('#entryCreate');assert.equal(await page.locator('[data-enter]').count(),0);
  await page.locator('#entryCreate').click();await visible('#createProfileForm');await page.locator('#createName').fill('Browser Test');await page.locator('#createProfileForm button[type=submit]').click();await heading('Library');
  await tab('Workout','Library');assert.equal(await page.locator('#finish').count(),0);assert.equal(await page.locator('[data-tab="Library"]').getAttribute('aria-current'),'page');console.log(name+': new profile correctly redirects Workout to Library');
  await tab('History');assert.match(await page.locator('#app').innerText(),/No workouts yet/);
  await tab('Progress');assert.match(await page.locator('#app').innerText(),/Your journey starts here/);
  await tab('Coach','ForgeForm');await visible('#coachExercise');
  await tab('Profile');await tab('Library');
  await page.locator('[data-preset]').first().click();await heading('Workout');
  await page.locator('[data-day="0"]').click();await page.locator('[data-focus-exercise="0"]').first().click();await visible('.focus-photo');await page.waitForFunction(()=>{const img=document.querySelector('.focus-photo');return img?.complete&&img.naturalWidth>0;});assert.match(await page.locator('.focus-photo').getAttribute('src'),/bench-press-sheet\.jpg$/);assert.equal(await page.locator('.focus-photo-tabs').count(),0);await page.locator('#exitExerciseFocus').click();await visible('[data-input="0,0,w"]');
  await page.locator('[data-input="0,0,w"]').fill('25');
  await page.locator('[data-input="0,0,r"]').fill('8');
  await page.locator('[data-check="0,0"]').click();
  await page.locator('#finish').click();await tab('History');
  assert.match(await page.locator('#app summary').first().innerText(),/1 sets?/);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mos-preview-profiles-v1')));
  let p=await read();assert.equal(p.schemaVersion,1);assert.equal(p.items[0].data.history.length,1);
  assert.equal(p.items[0].data.history[0].exercises[0].sets[0].w,25);
  assert.equal(p.items[0].data.history[0].exercises[0].sets[0].r,8);
  assert.equal(await page.evaluate(()=>localStorage.getItem('man-of-steel-profiles-v1')),null);
  const downloadPromise=page.waitForEvent('download');await page.locator('#backup').click();const download=await downloadPromise;const backup=await fs.readFile(await download.path(),'utf8');
  assert.equal(JSON.parse(backup).history.length,1);
  await page.reload();await visible('[data-enter]');await page.locator('[data-enter]').first().click();await tab('History');
  assert.match(await page.locator('#app summary').first().innerText(),/1 sets?/);
  await tab('Profile');await page.locator('#signOut').click();await visible('#entryImport');
  await page.locator('#entryImportFile').setInputFiles({name:'test-backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await page.waitForFunction(()=>document.querySelectorAll('[data-enter]').length===2);
  p=await read();assert.equal(p.items.length,2);assert.ok(p.items.every(x=>x.data.history.length===1));
  await page.locator('[data-enter]').first().click();await tab('Library');
  await page.locator('#buildPlan').click();await heading('Profile');
  p=await read();assert.ok(p.items[0].plans.some(x=>x.name==='Browser Test'));
  if(name==='chromium'){
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await context.setOffline(true);await page.reload();await visible('[data-enter="0"]');await visible('[data-enter="1"]');assert.equal(await page.locator('[data-enter]').count(),2);console.log(name+': both profiles restored offline');
   await context.setOffline(false);
  }
  assert.deepEqual(errors,[]);console.log(name+': onboarding, navigation, workout, backup/import, reload and custom plan passed');
 }catch(e){await page.screenshot({path:'browser-failure-'+name+'.png',fullPage:true}).catch(()=>{});throw e;}finally{await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+server.address().port+'/';const results=await Promise.allSettled([run(chromium,'chromium',url),run(webkit,'webkit',url)]);const failed=results.filter(r=>r.status==='rejected');if(failed.length)throw new AggregateError(failed.map(r=>r.reason),'Browser acceptance failures');}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
