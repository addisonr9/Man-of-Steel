// Build an isolated static preview; never publish this over production.
const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve('staging-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const p of ['index.html','sw.js','manifest.webmanifest','version.json','icon.svg','apple-touch-icon.png','icon-192.png','icon-512.png','src'])fs.cpSync(p,path.join(out,p),{recursive:true});
function edit(p,fn){const f=path.join(out,p);fs.writeFileSync(f,fn(fs.readFileSync(f,'utf8')));}
edit('src/app.js',s=>s.replaceAll('man-of-steel-profiles-v1','mos-preview-profiles-v1').replaceAll('bowflex-web-v1','mos-preview-legacy-v1'));
edit('sw.js',s=>s.replaceAll('man-of-steel-','mos-preview-'));
edit('index.html',s=>s.replace('<title>Man of Steel Training</title>','<title>Man of Steel STAGING</title>').replace('content="Man of Steel"','content="MOS Staging"').replace('<section id="updateNotice"','<div style="position:relative;z-index:100;background:#ad6500;color:white;padding:8px;text-align:center;font-weight:bold">STAGING — TEST DATA ONLY</div><section id="updateNotice"'));
edit('manifest.webmanifest',s=>{const m=JSON.parse(s);m.name='Man of Steel Staging';m.short_name='MOS Staging';return JSON.stringify(m,null,2);});
console.log('Preview built in staging-dist; use a separate origin from production.');
