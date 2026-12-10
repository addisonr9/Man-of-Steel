// Validate the exact source tree or static output to be published; no bundling is required.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function assetManifest(root){
  const read=p=>fs.readFileSync(path.join(root,p),'utf8');
  const sw=vm.createContext({
    URL,
    self:{registration:{scope:'https://example.invalid/forge/'},addEventListener(){}}
  });
  vm.runInContext(read('sw.js'),sw,{filename:'sw.js'});
  const shell=[...vm.runInContext('SHELL',sw)];
  const photos=[...vm.runInContext('GUIDE_FILES',sw)];
  const guides=vm.createContext({});
  vm.runInContext(read('src/exercise-library.js'),guides,{filename:'src/exercise-library.js'});
  const slugs=new Set(vm.runInContext('Object.values(GUIDE_PHOTOS).map(guide=>guide[0])',guides));
  if(!slugs.size)throw Error('No reviewed exercise photo guides found.');
  const expected=new Set();
  for(const slug of slugs){
    if(!/^[a-z]+(?:-[a-z]+)*$/.test(slug))throw Error('Invalid exercise guide slug: '+slug);
    for(const frame of ['1','2','3','sheet'])expected.add('./src/exercise-images/'+slug+'-'+frame+'.jpg');
  }
  if(photos.length!==expected.size||new Set(photos).size!==expected.size||photos.some(photo=>!expected.has(photo))){
    throw Error('Exercise library photo files and service worker cache list do not match.');
  }
  return {shell,photos};
}

function validateExerciseAssets(root){
  const {shell,photos}=assetManifest(root);
  for(const photo of photos){
    const bytes=fs.readFileSync(path.join(root,photo));
    if(bytes.length<4||bytes.length>2*1024*1024||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217){
      throw Error('Invalid or oversized exercise JPEG: '+photo);
    }
  }
  if(fs.existsSync(path.join(root,'src/exercise-images/forge-exercise-images-bundle.zip'))){
    throw Error('Publish reviewed exercise JPEGs directly, not the original ZIP bundle.');
  }
  return {shell,photos};
}

if(require.main===module){
  const root=path.resolve(process.argv[2]||'.');
  const {photos}=validateExerciseAssets(root);
  console.log('Verified '+photos.length+' cacheable exercise photos.');
}
module.exports={assetManifest,validateExerciseAssets};
