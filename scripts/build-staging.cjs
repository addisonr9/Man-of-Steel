// Build an isolated static preview; never publish this over production.
const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve('staging-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const p of ['index.html','sw.js','manifest.webmanifest','version.json','icon.svg','apple-touch-icon.png','icon-192.png','icon-512.png','forge-touch-180.png','forge-icon-192.png','forge-icon-512.png','apple-touch-icon-precomposed.png','src'])fs.cpSync(p,path.join(out,p),{recursive:true});

// Unpack only reviewed exercise JPEG assets from the uploaded bundle into preview.
// Use Node's built-in inflate implementation; never extract arbitrary ZIP paths.
const archive=path.join(out,'src/exercise-images/forge-exercise-images-bundle.zip');
if(fs.existsSync(archive)){
 const zlib=require('node:zlib'),zip=fs.readFileSync(archive),dir=path.dirname(archive);
 const slugs=['bench-press','shoulder-press','bicep-curl','goblet-squat','romanian-deadlift','split-squat','lateral-raise','bent-over-row','chest-fly','skull-crusher'];
 const expected=new Set(slugs.flatMap(slug=>['1','2','3','sheet'].map(n=>slug+'-'+n+'.jpg'))),seen=new Set();
 let end=zip.length-22;
 while(end>=Math.max(0,zip.length-65557)&&zip.readUInt32LE(end)!==0x06054b50)end--;
 if(end<0)throw Error('Exercise archive lacks central directory');
 let p=zip.readUInt32LE(end+16);const count=zip.readUInt16LE(end+10);
 if(count>100)throw Error('Unexpected exercise archive entry count');
 for(let i=0;i<count;i++){
  if(zip.readUInt32LE(p)!==0x02014b50)throw Error('Invalid exercise archive directory');
  const method=zip.readUInt16LE(p+10),compressed=zip.readUInt32LE(p+20),size=zip.readUInt32LE(p+24),n=zip.readUInt16LE(p+28),extra=zip.readUInt16LE(p+30),comment=zip.readUInt16LE(p+32),offset=zip.readUInt32LE(p+42),name=zip.toString('utf8',p+46,p+46+n);p+=46+n+extra+comment;
  if(!expected.has(name))continue;
  if(seen.has(name)||size>2*1024*1024||!size||zip.readUInt32LE(offset)!==0x04034b50)throw Error('Invalid exercise asset '+name);
  const start=offset+30+zip.readUInt16LE(offset+26)+zip.readUInt16LE(offset+28),raw=zip.subarray(start,start+compressed);
  const jpg=method===8?zlib.inflateRawSync(raw,{maxOutputLength:2*1024*1024}):method===0?raw:null;
  if(!jpg||jpg.length!==size||jpg[0]!==255||jpg[1]!==216||jpg[jpg.length-2]!==255||jpg[jpg.length-1]!==217)throw Error('Invalid JPEG '+name);
  fs.writeFileSync(path.join(dir,name),jpg);seen.add(name);
 }
 if(seen.size!==expected.size)throw Error('Missing exercise images: '+[...expected].filter(n=>!seen.has(n)).join(', '));
 fs.unlinkSync(archive);
 console.log('Exercise image bundle: '+seen.size+' JPEG assets extracted');
}

function edit(p,fn){const f=path.join(out,p);fs.writeFileSync(f,fn(fs.readFileSync(f,'utf8')));}
edit('src/app.js',s=>s.replaceAll('man-of-steel-profiles-v1','mos-preview-profiles-v1').replaceAll('bowflex-web-v1','mos-preview-legacy-v1'));
edit('sw.js',s=>s.replaceAll('man-of-steel-','mos-preview-'));
edit('index.html',s=>s.replace('<title>The Forge</title>','<title>The Forge STAGING</title>').replace('content="The Forge"','content="Forge Staging"').replace('<section id="updateNotice"','<div style="position:relative;z-index:100;background:#ad6500;color:white;padding:8px;text-align:center;font-weight:bold">STAGING — TEST DATA ONLY</div><section id="updateNotice"'));
edit('manifest.webmanifest',s=>{const m=JSON.parse(s);m.name='The Forge Staging';m.short_name='Forge Staging';return JSON.stringify(m,null,2);});
// Installation artwork is copied unchanged from the reviewed source assets.
// Validate every manifest and offline-cache asset before publishing.
const manifest=JSON.parse(fs.readFileSync(path.join(out,'manifest.webmanifest'),'utf8'));
const sw=fs.readFileSync(path.join(out,'sw.js'),'utf8');
const shell=sw.match(/const SHELL=(\[[^\]]*\])/);
if(!shell)throw Error('Missing offline asset list');
const assets=[...manifest.icons.map(i=>i.src),...JSON.parse(shell[1].replaceAll("'",'"'))];
for(const asset of assets){if(!fs.existsSync(path.join(out,asset.split('?')[0])))throw Error('Missing staging asset: '+asset)}
console.log('Preview built in staging-dist; use a separate origin from production.');
