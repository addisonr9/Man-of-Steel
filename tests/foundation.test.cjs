const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const ctx = vm.createContext({});
vm.runInContext(read('src/domain-utils.js'),ctx);
const {newerVersion,localDay,formatSetTime,validRIR,cleanMeasurements} = ctx;
test('versions compare numerically and reject malformed input',()=>{
  assert.equal(newerVersion('4.10.0','4.9.9'),true);
  assert.equal(newerVersion('4.4','4.4.0'),false);
  assert.equal(newerVersion('bad','4.4.0'),false);
});
test('timer formats elapsed seconds',()=>{
  assert.equal(formatSetTime(65.9),'1:05');
  assert.equal(formatSetTime(-2),'0:00');
});
test('RIR accepts only integers 0 through 5',()=>{
  for(const n of [0,1,2,3,4,5]) assert.equal(validRIR(n),true);
  for(const n of [-1,6,2.5,'3',null,undefined]) assert.equal(validRIR(n),false);
});
test('measurements are bounded and optional',()=>{
  assert.equal(JSON.stringify(cleanMeasurements({weightLb:185,heightIn:72})), '{"weightLb":185,"heightIn":72}');
  assert.equal(JSON.stringify(cleanMeasurements({weightLb:0,heightIn:200})), '{}');
});
test('local date is padded',()=>assert.equal(localDay(new Date(2026,0,2,12)), '2026-01-02'));
test('external scripts parse and appear in order and offline cache',()=>{
  const html=read('index.html'),sw=read('sw.js');
  let last=-1;
  for(const p of ['src/domain-utils.js','src/app.js','src/startup.js']){
    new vm.Script(read(p));
    const at=html.indexOf(p);
    assert.ok(at>last);last=at;
    assert.ok(sw.includes('./'+p));
  }
  new vm.Script(sw);
  assert.ok(sw.includes('./src/styles.css'));
  assert.ok(html.includes('./src/styles.css'));
});
test('storage keys and release metadata remain compatible',()=>{
  const app=read('src/app.js'),version=JSON.parse(read('version.json')).version;
  assert.ok(app.includes("'man-of-steel-profiles-v1'"));
  assert.ok(app.includes("'bowflex-web-v1'"));
  assert.ok(app.includes("APP_VERSION='"+version+"'"));
});
