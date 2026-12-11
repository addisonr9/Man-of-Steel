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
  for(const p of ['src/domain-utils.js','src/workout-domain.js','src/analytics-domain.js','src/profile-storage.js','src/form-coach.js','src/training-goals.js','src/timers.js','src/exercise-library.js','src/analytics-ui.js','src/app.js','src/forge-fire.js','src/startup.js']){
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

vm.runInContext(read('src/workout-domain.js'),ctx);
vm.runInContext(read('src/analytics-domain.js'),ctx);
const json = x => JSON.parse(JSON.stringify(x));
test('workout drafts preserve completed values without marking new sets complete',()=>{
 const ex=[['Bench Press',20,10,'8-12',2]];
 const h={exercises:[{name:'Bench Press',sets:[{w:25,r:12,c:true,rir:2},{w:30,r:11,c:false}]}]};
 assert.deepEqual(json(ctx.buildWorkoutDraft(ex,h)),[[{w:25,r:12,c:false},{w:20,r:10,c:false}]]);
 assert.deepEqual(json(ctx.buildWorkoutDraft(ex,h,true)),[[{w:25,r:12,c:true,rir:2},{w:30,r:11,c:false}]]);
});
test('last session selects matching plan and completed sets',()=>{
 const h=[{name:'A',planId:'p',exercises:[{sets:[{c:true}]}]},{name:'A',planId:'q',exercises:[{sets:[{c:true}]}]}];
 assert.equal(ctx.findLastWorkoutSession(h,{name:'A'},'p'),h[0]);
});
test('weekly summary counts completed sets and distinguishes seconds from volume',()=>{
 const now=new Date(2026,11,8,12);
 const h=[{date:now.toISOString(),exercises:[{name:'bench press',sets:[{w:20,r:10,c:true,rir:2},{w:99,r:99,c:false}]},{name:'plank',timed:true,sets:[{w:0,r:45,c:true}]}]}];
 const r=ctx.summarizeWorkoutWeek(h,0,now,e=>!!e.timed);
 assert.equal(r.count,2);assert.equal(r.reps,10);assert.equal(r.seconds,45);assert.equal(r.volume,200);assert.equal(r.days,1);assert.equal(r.muscles.Chest,1);
});
test('records ignore incomplete sets and recognize improvements',()=>{
 const h=[{date:'2026-12-01',exercises:[{name:'Bench Press',sets:[{w:20,r:10,c:true}]}]},{date:'2026-12-02',exercises:[{name:'Bench Press',sets:[{w:20,r:12,c:true},{w:100,r:100,c:false}]}]}];
 const r=ctx.computeWorkoutRecords(h,()=>false);
 assert.equal(r.events.length,1);assert.equal(r.events[0].value,12);assert.equal(r.events[0].previous,10);
});

vm.runInContext(read('src/profile-storage.js'),ctx);
function memoryStorage(initial={}){const m=new Map(Object.entries(initial));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)}}
const defaults=()=>({active:'original',items:[{id:'original',routine:[],data:{history:[],drafts:{}}}]});
test('legacy history migrates without deleting old key',()=>{
 const legacy=JSON.stringify({history:[{name:'A'}],drafts:{}});
 const store=memoryStorage({old:legacy}),adapter=ctx.createProfileStorage(()=>store,'current','old');
 const result=adapter.load(defaults());assert.equal(result.ok,true);assert.equal(result.profiles.items[0].data.history.length,1);
 adapter.write(result.profiles);assert.equal(store.getItem('old'),legacy);assert.ok(store.getItem('current'));
});
test('corrupt and unknown version profiles cannot be overwritten',()=>{
 for(const raw of ['{broken',JSON.stringify({...defaults(),schemaVersion:99})]){
 const store=memoryStorage({current:raw}),adapter=ctx.createProfileStorage(()=>store,'current','old');
 assert.equal(adapter.load(defaults()).ok,false);assert.throws(()=>adapter.write(defaults()));assert.equal(store.getItem('current'),raw);
 }
});
test('current data round trips and write failure propagates',()=>{
 const original=JSON.stringify(defaults()),store=memoryStorage({current:original}),adapter=ctx.createProfileStorage(()=>store,'current','old');
 const result=adapter.load(defaults());assert.equal(result.ok,true);adapter.write(result.profiles);assert.deepEqual(JSON.parse(store.getItem('current')),{...JSON.parse(original),schemaVersion:1});
 store.setItem=()=>{throw Error('quota')};assert.throws(()=>adapter.write(result.profiles),/quota/);
});

test('onboarding never treats fallback routine as an active program',()=>{
 const plan={id:'p',routine:[{name:'A'}]};
 assert.equal(ctx.hasActiveWorkoutProgram({needsPlan:true,plans:[plan],activePlan:'p'}),false);
 assert.equal(ctx.hasActiveWorkoutProgram({needsPlan:false,plans:[],activePlan:null}),false);
 assert.equal(ctx.hasActiveWorkoutProgram({needsPlan:false,plans:[plan],activePlan:'p'}),true);
});
test('statistics only appear on relevant pages',()=>{
 for(const tab of ['Workout','Library','History','Progress','Coach','Profile'])assert.equal(ctx.workoutPageStats(tab,false,0),'none');
 for(const tab of ['Library','Coach','Profile'])assert.equal(ctx.workoutPageStats(tab,true,10),'none');
 assert.equal(ctx.workoutPageStats('Workout',true,0),'weekly');
 assert.equal(ctx.workoutPageStats('History',true,10),'history');
 assert.equal(ctx.workoutPageStats('Progress',true,10),'full');
 assert.equal(ctx.workoutPageStats('Progress',false,10),'history');
});

test('fresh install starts with no profiles and persists empty state',()=>{
 const store=memoryStorage(),adapter=ctx.createProfileStorage(()=>store,'current','old');
 const empty={active:null,items:[]};
 const result=adapter.load(empty,()=>{throw Error('Unexpected migration')});
 assert.equal(result.ok,true);assert.deepEqual(json(result.profiles),empty);
 adapter.write(result.profiles);assert.deepEqual(json(adapter.load(empty).profiles),{...empty,schemaVersion:1});
});
test('legacy workouts still migrate when fresh defaults are empty',()=>{
 const old={history:[{name:'A'}],drafts:{}};
 const store=memoryStorage({old:JSON.stringify(old)}),adapter=ctx.createProfileStorage(()=>store,'current','old');
 const result=adapter.load({active:null,items:[]},data=>({id:'original',name:'My Profile',routine:[],data}));
 assert.equal(result.ok,true);assert.equal(result.profiles.active,'original');assert.deepEqual(json(result.profiles.items[0].data),old);
});
test('existing profiles survive new empty defaults',()=>{
 const existing=defaults(),store=memoryStorage({current:JSON.stringify(existing)}),adapter=ctx.createProfileStorage(()=>store,'current','old');
 assert.deepEqual(json(adapter.load({active:null,items:[]}).profiles),existing);
});

test('page titles match navigation including ForgeForm',()=>{for(const t of ['Workout','Library','History','Progress','Profile'])assert.equal(ctx.forgePageTitle(t),t);assert.equal(ctx.forgePageTitle('Coach'),'ForgeForm');});

test('schema tagging preserves every profile field and rejects future versions',()=>{const p={...defaults(),extra:'keep',items:[{...defaults().items[0],measurements:{weightLb:185},plans:[{id:'a'}]}]};assert.deepEqual(json(ctx.versionProfileEnvelope(p)),{...p,schemaVersion:1});assert.throws(()=>ctx.versionProfileEnvelope({...p,schemaVersion:2}));});
test('a future version written by another tab is not overwritten',()=>{const store=memoryStorage({current:JSON.stringify(defaults())}),adapter=ctx.createProfileStorage(()=>store,'current','old');adapter.load(defaults());const future=JSON.stringify({...defaults(),schemaVersion:2});store.setItem('current',future);assert.throws(()=>adapter.write(defaults()));assert.equal(store.getItem('current'),future);});


test('workout focus shows full exercise poster without position controls',()=>{
  const app=read('src/app.js');
  const fn=app.split('\n').find(line=>line.startsWith('function focusPhoto('));
  const scope=vm.createContext({guidePhotosFor:()=>['bench-press',['Start','Bottom','Finish']],guideFor:()=>null,esc:s=>s});
  vm.runInContext(fn,scope);
  const html=scope.focusPhoto('Bench press');
  assert.match(html,/bench-press-sheet\.jpg/);
  assert.doesNotMatch(html,/data-focus-image|focus-photo-tabs|bench-press-1\.jpg/);
  assert.match(html,/Start, Bottom, Finish/);
  scope.guidePhotosFor=()=>null;
  assert.match(scope.focusPhoto('Unknown'),/No illustration yet/);
});


test('home prioritizes weekly progress before the workout card',()=>{
 const app=read('src/app.js');
 const snapshot=app.indexOf('<section class="card home-snapshot">');
 const workout=app.indexOf('<section class="card home-next">');
 assert.ok(snapshot>=0 && workout>snapshot);
});
test('set completion controls opt out of double-tap zoom',()=>{
 assert.match(read('src/styles.css'),/button\[data-check\]\s*\{\s*touch-action:\s*manipulation\s*\}/);
});


test('compact header retains accessible page title and a single profile control',()=>{
 const html=read('index.html'),app=read('src/app.js'),css=read('src/styles.css');
 assert.match(html,/<h1 id="pageTitle" class="header-screen-title"/);
 assert.match(html,/<button type="button" id="headerProfile" class="header-avatar" aria-label="Open profile settings"/);
 assert.match(app,/getElementById\('headerProfile'\)\.onclick/);
 assert.doesNotMatch(app,/<div class="profile-strip">/);
 assert.match(css,/\.header-screen-title\{[^}]*clip-path:inset\(50%\)/);
});

test('profile avatars accept only bounded JPEG data or approved presets',()=>{
 const app=read('src/app.js');const scope=vm.createContext({});vm.runInContext(app.split('\n').find(l=>l.startsWith('function cleanAvatar(')),scope);
 assert.equal(scope.cleanAvatar('flame'),'flame');assert.equal(scope.cleanAvatar('https://example.com/photo.jpg'),null);assert.equal(scope.cleanAvatar('data:image/svg+xml;base64,AAAA'),null);assert.equal(scope.cleanAvatar('data:image/jpeg;base64,AAAA'),'data:image/jpeg;base64,AAAA');assert.equal(scope.cleanAvatar('data:image/jpeg;base64,'+'A'.repeat(100000)),null);assert.equal(scope.cleanAvatar(undefined),null);
 assert.match(app,/avatar:cleanAvatar\(x.avatar\)/);assert.match(app,/avatar:cleanAvatar\(p.avatar\)/);
});

test('profile settings have one header avatar and collapsed sections in preferred order',()=>{
 const app=read('src/app.js');const identity=app.slice(app.indexOf('<div class="profile-identity">'),app.indexOf('<h2>Manage profile</h2>'));
 assert.match(identity,/<div class="profile-identity"><div>/);assert.doesNotMatch(identity,/avatarMarkup/);assert.match(identity,/id="signOut"/);
 assert.match(app,/details\.open=opened\.has\(name\);/);
 const appearance=app.indexOf('<h2>Appearance</h2>',app.indexOf('<h2>Manage profile</h2>'));assert.ok(appearance>=0);assert.ok(app.indexOf('${releaseHistory()}${musicSettings()}',appearance)>appearance);
});

test('equipment inventory is optional, bounded and ranks substitutions',()=>{const scope=vm.createContext({});vm.runInContext(read('src/workout-domain.js'),scope);assert.equal(scope.cleanEquipment(undefined),null);assert.deepEqual(JSON.parse(JSON.stringify(scope.cleanEquipment(['dumbbells','bogus','dumbbells']))),['dumbbells']);const a=scope.exerciseAlternatives('Bench press',[]);assert.equal(a[0][0],'Push-up');assert.equal(scope.replacementTuple(a[0],4)[1],0);assert.equal(scope.replacementTuple(a[0],4)[4],4);});
test('seven day schedule preserves original routine indices and rest days',()=>{const scope=vm.createContext({});vm.runInContext(read('src/workout-domain.js'),scope);const r=[{day:'Thu'},{day:'Mon'},{day:'Mon'},{day:'Day 1'}];const slots=JSON.parse(JSON.stringify(scope.weekSlots(r)));assert.equal(slots.length,7);assert.deepEqual(slots[0].indices,[1,2]);assert.deepEqual(slots[3].indices,[0]);assert.deepEqual(slots[2].indices,[]);});


test('goal targets preserve timed exercises and saved program values',()=>{
 const scope=vm.createContext({});vm.runInContext(read('src/domain-utils.js'),scope);vm.runInContext(read('src/workout-domain.js'),scope);vm.runInContext(read('src/training-goals.js'),scope);
 const e=['Bench press',25,10,'8–12',3],timed=['Plank',0,30,'30 sec',3];
 assert.equal(scope.goalRepTarget(e,'strength'),5);assert.equal(scope.goalRepTarget(e,'muscle'),10);assert.equal(scope.goalRepTarget(e,'endurance'),16);assert.equal(scope.goalRepTarget(timed,'strength'),30);assert.equal(scope.goalRepTarget(e,'program'),10);
 const h={exercises:[{name:'Bench press',sets:[{w:35,r:15,c:true,rir:2}]}]};
 assert.equal(scope.buildWorkoutDraft(scope.goalDraftExercises([e],'strength'),h,false,'strength')[0][0].r,5);
 assert.equal(scope.buildWorkoutDraft(scope.goalDraftExercises([e],'strength'),h,false,'strength')[0][0].w,35);
 assert.equal(scope.buildWorkoutDraft([e],h,true)[0][0].r,15);assert.equal(scope.buildWorkoutDraft([e],h,true)[0][0].rir,2);assert.equal(e[2],10);
});
test('squat phase state machine distinguishes squat, hinge and tracking loss',()=>{
 const source=read('src/form-coach.js');const scope=vm.createContext({});vm.runInContext(source.slice(source.indexOf('function newSquatState()'),source.indexOf('let squatState=newSquatState()')),scope);
 const standing={torsoLean:5,hipY:.4,ankleY:.9,torsoScale:.25,ankleX:.5};
 const run=(drop,loss=false)=>{const state=scope.newSquatState();const g={...standing,hipY:.4+drop,torsoLean:35};let result=null;for(const [t,a,p] of [[0,170,standing],[.25,170,standing],[.4,140,g],[.8,100,g],[1.1,140,g],[1.4,170,standing],[1.65,170,standing]]){result=scope.stepSquat(state,loss&&t===.8?null:a,p,t)||result}return result};
 assert.equal(run(.12).depthTargetReached,true);assert.equal(run(0),null);assert.equal(run(.12,true),null);
});

test('focus mode uses edge-to-edge charcoal safe areas without blocking zoom',()=>{const html=read('index.html'),css=read('src/styles.css');assert.match(html,/initial-scale=1,viewport-fit=cover/);assert.match(html,/black-translucent/);assert.doesNotMatch(html,/user-scalable=no/);assert.match(css,/body\.exercise-fullscreen\{background:var\(--bg\)!important\}/);assert.match(css,/body\.exercise-fullscreen #profileBackdrop\{visibility:hidden\}/);assert.match(css,/body\.exercise-fullscreen \.focus-screen\{[^}]*env\(safe-area-inset-top\)/);});

test('focus pagination is stable across keyboard viewport changes',()=>{const source=read('src/app.js'),scope=vm.createContext({document:{documentElement:{clientHeight:760}},window:{visualViewport:{height:480},innerHeight:760}});vm.runInContext(source.split('\n').find(l=>l.startsWith('function focusPageSize(')),scope);assert.equal(scope.focusPageSize(),4);scope.window.visualViewport.height=760;assert.equal(scope.focusPageSize(),4);});
test('focus form shortcut saves draft and returns to same exercise without unsupported tracking',()=>{const source=read('src/app.js');let saves=0;const scope=vm.createContext({routine:[{ex:[['Bent-over row'],['Goblet squat']]}],data:{day:0},exerciseFocus:0,formReturn:null,coachExercise:'squat',tab:'Workout',save:()=>{saves++;return true},trainingContext:()=> 'profile|plan|0',exerciseDefaults:()=>{},render:()=>{},window:{scrollTo:()=>{}}});for(const name of ['openFocusForm','returnFromFocusForm'])vm.runInContext(source.split('\n').find(l=>l.startsWith('function '+name+'(')),scope);scope.openFocusForm();assert.equal(saves,1);assert.equal(scope.tab,'Coach');assert.equal(scope.coachExercise,'preview');scope.returnFromFocusForm();assert.equal(scope.tab,'Workout');assert.equal(scope.exerciseFocus,0);scope.exerciseFocus=1;scope.openFocusForm();assert.equal(scope.coachExercise,'squat');});

test('weekly calendar counts saved workouts once and isolates plans and weeks',()=>{const scope=vm.createContext({});vm.runInContext(read('src/workout-domain.js'),scope);const r=[{name:'Upper A',day:'Mon'},{name:'Lower A',day:'Tue'}];const h=(date,name,planId='p',c=true)=>({date:new Date(date).toISOString(),name,planId,exercises:[{sets:[{c}]}]});const now=new Date(2026,11,10,12);const history=[h(new Date(2026,11,7,9),'Upper A'),h(new Date(2026,11,8,9),'Upper A'),h(new Date(2026,11,8,9),'Lower A','other'),h(new Date(2026,11,1,9),'Lower A'),h(new Date(2026,11,9,9),'Lower A','p',false)];assert.deepEqual([...scope.weeklyCompletedIndices(r,history,'p',now)],[0]);});
test('numeric set replacement preserves empty and invalid entries and clamps bounds',()=>{const scope=vm.createContext({});vm.runInContext(read('src/workout-domain.js'),scope);for(const [raw,key,want] of [['','w',null],['abc','r',null],['20.5','w',20.5],['20,5','w',20.5],['0','r',1],['900','w',500],['900','r',600]])assert.equal(scope.parseLogNumber(raw,key),want);});
test('rest-day picker uses in-app forms and saved or preset library workouts',()=>{const s=read('src/app.js'),p=s.slice(s.indexOf('function restDayPopup('),s.indexOf('function swapPopup('));assert.doesNotMatch(p,/prompt\(/);assert.match(p,/Choose from library/);assert.match(p,/presets\.map/);assert.match(p,/id="restCustom"/);assert.match(p,/routine\.push/);assert.match(s,/focusin/);assert.match(s,/t\.select\(\)/);});

test('all thirty-four exercise posters use complete sheets and new files exist',()=>{const scope=vm.createContext({esc:s=>String(s)});vm.runInContext(read('src/exercise-library.js'),scope);const names=['hammer curl','incline press','single-arm row','reverse fly','tricep extension','push-up','plank','glute bridge','calf raise','dead bug','sumo squat','reverse lunge',"farmer's carry",'dumbbell floor press','resistance band row','resistance band overhead press','resistance band curl','resistance band lateral raise','bodyweight squat','bodyweight reverse lunge','kettlebell romanian deadlift','treadmill walk','stationary bike','walking'];for(const n of names){const p=scope.guidePhotosFor(n);assert.ok(p,n);const jpeg=fs.readFileSync(path.join(root,'src/exercise-images',p[0]+'-sheet.jpg'));assert.equal(jpeg[0],255);assert.equal(jpeg[1],216);assert.equal(jpeg[jpeg.length-2],255);assert.equal(jpeg[jpeg.length-1],217);}const all=vm.runInContext('Object.keys(GUIDE_PHOTOS)',scope);assert.equal(all.length,34);for(const n of all){assert.match(scope.guidePhotoPanel(n),/-sheet\.jpg/);assert.doesNotMatch(scope.guidePhotoPanel(n),/data-position|guide-slides/);assert.ok(scope.guideFor(n));}assert.equal(scope.guidePhotoPanel('Unknown exercise'),'');assert.ok(scope.guideFor('Sumo squat'));});

test('the full substitution catalog keeps uncropped exercise guidance',()=>{const scope=vm.createContext({esc:s=>String(s)});vm.runInContext(read('src/workout-domain.js'),scope);vm.runInContext(read('src/exercise-library.js'),scope);vm.runInContext(read('src/app.js').split('\n').find(l=>l.startsWith('function focusPhoto(')),scope);const names=vm.runInContext('SWAP_EXERCISES.map(x=>x[0])',scope);assert.equal(names.length,35);for(const n of names){const p=scope.guidePhotosFor(n),html=scope.focusPhoto(n);assert.ok(p,n);assert.ok(scope.guideFor(n),n);assert.match(html,/focus-sheet/);assert.ok(html.includes(p[0]+'-sheet.jpg'));assert.doesNotMatch(html,/motion-labels|motion-cue/);assert.ok(scope.guidePhotoPanel(n).includes(p[0]+'-sheet.jpg'));}});

test('curl cycle detector counts completed repetitions, rejects partial cycles and tracking loss',()=>{
 const source=read('src/form-coach.js'),scope=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function newAngleCycle()'),source.indexOf('let curlState=')),scope);
 const cfg=vm.runInContext('CURL_CONFIG',scope);
 const sequence=[[0,170],[.25,170],[.4,130],[.8,55],[1.1,100],[1.4,170],[1.65,170]];
 const run=seq=>{const st=scope.newAngleCycle();return seq.map(([t,a,d])=>scope.stepAngleCycle(st,a,d??0,t,cfg)).filter(Boolean)};
 const reps=run(sequence);assert.equal(reps.length,1);assert.equal(reps[0].minElbowAngle,55);assert.equal(reps[0].rangeTargetReached,true);
 assert.equal(run(sequence.map(([t,a])=>[t,a===55?90:a]))[0].rangeTargetReached,false);
 assert.equal(run(sequence.map(([t,a])=>[t,a===55||a===100?120:a])).length,0);
 assert.equal(run(sequence.map(([t,a])=>[t,t===.8?null:a])).length,0);
 assert.equal(run(sequence.map(([t,a])=>[t>=.8?t+1:t,a])).length,0);
 assert.equal(run(sequence.slice(0,5)).length,0);
 assert.equal(run(sequence.map(([t,a])=>[t,a,t===.8?30:0]))[0].maxUpperArmDrift,30);
});
test('curl integration exposes exercise-specific UI and local replay metrics',()=>{
 const coach=read('src/form-coach.js'),app=read('src/app.js');
 assert.match(coach,/value="curl"/);assert.match(coach,/evaluateCurl\(p,v\)/);assert.match(coach,/minElbowAngle/);assert.match(coach,/rangeTargetReps/);
 assert.match(app,/\['bench','squat','curl','press','raise','hinge','pushup','preview'\]/);
});

test('shoulder cycle detector counts complete cycles and distinguishes range targets',()=>{
 const source=read('src/form-coach.js'),scope=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function newAngleCycle()'),source.indexOf('function supportsPose()')),scope);
 const run=(mode,angles,loss=false)=>{const st=scope.newAngleCycle();return angles.map((a,i)=>scope.stepShoulderCycle(st,loss&&i===3?null:{angle:a,elevation:mode==='press'?90:a,torsoLean:8},i*.25,mode)).filter(Boolean)};
 const press=[85,85,110,170,130,85,85],raise=[10,10,50,90,50,10,10];
 for(const [mode,seq] of [['press',press],['raise',raise]]){const r=run(mode,seq);assert.equal(r.length,1);assert.equal(r[0].rangeTargetReached,true);assert.equal(r[0].peakAngle,Math.max(...seq));assert.equal(run(mode,seq,true).length,0);assert.equal(run(mode,seq.slice(0,5)).length,0)}
 assert.equal(run('press',[85,85,110,145,130,85,85])[0].rangeTargetReached,false);
 assert.equal(run('raise',[10,10,50,70,50,10,10])[0].rangeTargetReached,false);
});
test('shoulder modes use dedicated angle labels and workout routes',()=>{const coach=read('src/form-coach.js'),app=read('src/app.js');assert.match(coach,/value="press"/);assert.match(coach,/value="raise"/);assert.match(coach,/armElevation/);assert.match(coach,/peakAngle/);assert.match(app,/\?'press':/);assert.match(app,/\?'raise':/);});

test('body modes distinguish complete repetitions, partial range, and invalid posture or tracking',()=>{
 const source=read('src/form-coach.js'),scope=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function newAngleCycle()'),source.indexOf('function supportsPose()')),scope);
 const run=(mode,angles,invalid=false)=>{const st=scope.newAngleCycle();return angles.map((a,i)=>scope.stepBodyCycle(st,invalid&&i===3?null:{angle:a,knee:160,horizontal:true,posture:20},i*.25,mode)).filter(Boolean)};
 for(const [mode,seq] of [['hinge',[170,170,140,95,140,170,170]],['pushup',[170,170,130,85,130,170,170]]]){const r=run(mode,seq);assert.equal(r.length,1);assert.equal(r[0].rangeTargetReached,true);assert.equal(run(mode,seq,true).length,0);assert.equal(run(mode,seq.slice(0,5)).length,0)}
 assert.equal(run('hinge',[170,170,140,115,140,170,170])[0].rangeTargetReached,false);
 assert.equal(run('pushup',[170,170,130,110,130,170,170])[0].rangeTargetReached,false);
 const st=scope.newAngleCycle();for(let i=0;i<7;i++)assert.equal(scope.stepBodyCycle(st,{angle:[170,170,130,85,130,170,170][i],horizontal:false,posture:0,knee:170},i*.25,'pushup'),null);
});

test('post-set summaries expose measured coverage, target counts and missing data without invented scores',()=>{
 const s=read('src/form-coach.js'),scope=vm.createContext({});
 vm.runInContext(s.slice(s.indexOf('function newAngleCycle()'),s.indexOf('function supportsPose()')),scope);
 vm.runInContext(s.slice(s.indexOf('function reviewAngle('),s.indexOf('function renderFormSet(')),scope);
 const result=scope.summarizeFormSet({exercise:'curl',samples:[{elbowAngle:90},{elbowAngle:null}],repEvents:[{durationSeconds:2,minElbowAngle:60,rangeTargetReached:true},{durationSeconds:4,minElbowAngle:95,rangeTargetReached:false,maxUpperArmDrift:30}]});
 assert.equal(result.count,2);assert.equal(result.reached,1);assert.equal(result.mean,3);assert.equal(result.coverage,.5);assert.equal(result.rows[1].observation,'Upper-arm movement');
 const empty=scope.summarizeFormSet({exercise:'squat',samples:[],repEvents:[]});assert.equal(empty.coverage,null);assert.equal(empty.mean,null);
 assert.equal(scope.reviewAngle('hinge',{hipAngle:100,elbowAngle:90}),100);assert.equal(scope.reviewAngle('raise',{armElevation:85}),85);
});

test('movement history stores only bounded validated summary fields',()=>{
 const s=read('src/form-coach.js'),scope=vm.createContext({});
 vm.runInContext(s.slice(s.indexOf('function newAngleCycle()'),s.indexOf('function supportsPose()')),scope);
 vm.runInContext(s.slice(s.indexOf('function reviewAngle('),s.indexOf('function renderFormSet(')),scope);
 const analysis={exercise:'curl',createdAt:'2026-12-10T12:00:00Z',samples:[{elbowAngle:60,landmarks:[1]}],repEvents:[{durationSeconds:2,rangeTargetReached:true,minElbowAngle:60}]};
 const row=scope.formHistoryEntry(analysis);assert.equal(row.count,1);assert.equal(row.coverage,1);assert.equal(row.reached,1);assert.equal(row.mean,2);
 const clean=scope.cleanFormHistory([{...row,landmarks:[1],video:'private'}]);assert.equal(clean[0].video,undefined);assert.equal(clean[0].landmarks,undefined);
 assert.throws(()=>scope.cleanFormHistory([row,row]));assert.throws(()=>scope.cleanFormHistory([{...row,reached:2}]));assert.throws(()=>scope.cleanFormHistory([{...row,coverage:2}]));assert.equal(scope.cleanFormHistory(undefined).length,0);
 assert.equal(scope.formHistoryEntry({...analysis,samples:[]}),null);
});
test('Focus Mode preserves complete exercise sheets and opens guidance without duplicate labels',()=>{const scope=vm.createContext({esc:s=>String(s)});vm.runInContext(read('src/exercise-library.js'),scope);vm.runInContext(read('src/app.js').split('\n').find(l=>l.startsWith('function focusPhoto(')),scope);for(const n of vm.runInContext('Object.keys(GUIDE_PHOTOS)',scope)){const html=scope.focusPhoto(n);assert.match(html,/focus-sheet/);assert.match(html,/<button type="button" class="focus-photo-frame" data-guide=/);assert.ok(html.includes(scope.guidePhotosFor(n)[0]+'-sheet.jpg'));assert.doesNotMatch(html,/focus-motion|motion-labels|motion-cue/);assert.match(html,/focus-visual-fallback" hidden/);assert.match(scope.guidePhotoPanel(n),/-sheet\.jpg/);}assert.match(scope.focusPhoto('Unknown exercise'),/No illustration yet/);const css=read('src/styles.css');const rule=css.match(/\.focus-sheet \.focus-photo\{([^}]+)\}/);assert.ok(rule);assert.match(rule[1],/object-fit:contain/);assert.match(rule[1],/transform:none/);assert.match(rule[1],/mask-image:none/);assert.doesNotMatch(rule[1],/object-fit:fill/);});
