// Build an isolated static preview; never publish this over production.
const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve('staging-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const p of ['index.html','sw.js','manifest.webmanifest','version.json','icon.svg','apple-touch-icon.png','icon-192.png','icon-512.png','forge-touch-180.png','forge-icon-192.png','forge-icon-512.png','apple-touch-icon-precomposed.png','src'])fs.cpSync(p,path.join(out,p),{recursive:true});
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
