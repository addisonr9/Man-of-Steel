const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {extractExerciseAssets}=require('../scripts/build-static.cjs');
const {validateExerciseAssets}=require('../scripts/validate-exercise-assets.cjs');
const root=path.resolve(__dirname,'..');

test('extracts every approved guide image into clean publish output',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'forge-photos-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'src/exercise-images'),{recursive:true});
  for(const file of ['sw.js','src/exercise-library.js','src/exercise-images/forge-exercise-images-bundle.zip']){
    fs.copyFileSync(path.join(root,file),path.join(dir,file));
  }
  for(const file of fs.readdirSync(path.join(root,'src/exercise-images')).filter(x=>x.endsWith('-sheet.jpg')))fs.copyFileSync(path.join(root,'src/exercise-images',file),path.join(dir,'src/exercise-images',file));
  const count=extractExerciseAssets(dir);
  assert.equal(count,10);
  const {photos}=validateExerciseAssets(dir);
  assert.equal(photos.length,34);
  assert.equal(fs.readdirSync(path.join(dir,'src/exercise-images')).length,photos.length);
  fs.unlinkSync(path.join(dir,photos[0]));
  assert.throws(()=>validateExerciseAssets(dir),/ENOENT/);
});

function setupWorker(){
  const origin='https://example.invalid';
  const scope=origin+'/forge/';
  const handlers={},entries=new Map(),requested=[];
  let network=true,skipped=false;
  const missing='shoulder-press-sheet.jpg';
  const image='bench-press-sheet.jpg';
  const cache={
    addAll:async files=>{for(const url of files)entries.set(new URL(url,scope).href,new Response('shell'));},
    put:async(request,response)=>{entries.set(new URL(request.url||request,scope).href,response);},
    match:async request=>entries.get(new URL(request.url||request,scope).href)?.clone()
  };
  const ctx=vm.createContext({
    URL,Request,Response,location:{origin},
    caches:{open:async()=>cache},
    fetch:async request=>{
      requested.push(request.url);
      if(!network)throw Error('offline');
      if(request.url.endsWith(missing))return new Response('<html>',{headers:{'Content-Type':'text/html'}});
      return new Response('jpeg fixture',{headers:{'Content-Type':'image/jpeg'}});
    },
    self:{registration:{scope},addEventListener:(name,fn)=>{handlers[name]=fn;},skipWaiting:async()=>{skipped=true;}}
  });
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),ctx);
  const install=()=>{let promise;handlers.install({waitUntil:p=>{promise=p;}});return promise;};
  const request=(file,options)=>{let promise;handlers.fetch({request:new Request(new URL(file,scope),options),respondWith:p=>{promise=p;}});return promise;};
  return {entries,requested,install,request,missing,image,setOffline:()=>{network=false;},skipped:()=>skipped};
}

test('preloads fresh approved photos, and a missing photo does not prevent offline use',async()=>{
  const worker=setupWorker();
  await worker.install();
  assert.equal(worker.requested.length,34);
  assert.ok(worker.skipped());
  worker.setOffline();
  const res=await worker.request('src/exercise-images/'+worker.image);
  assert.equal(res.headers.get('Content-Type'),'image/jpeg');
  assert.equal(await res.text(),'jpeg fixture');
  assert.equal(worker.requested.length,34,'cached photo must not cause a network request');
  assert.equal((await worker.request('src/exercise-images/'+worker.missing)).type,'error');
  assert.equal(await (await worker.request('index.html')).text(),'shell');
});

test('the service worker ignores requests outside the deployment scope',()=>{
  const worker=setupWorker();
  assert.equal(worker.request('https://example.invalid/other/src/exercise-images/'+worker.image),undefined);
  assert.equal(worker.request('https://external.invalid/forge/src/exercise-images/'+worker.image),undefined);
});
