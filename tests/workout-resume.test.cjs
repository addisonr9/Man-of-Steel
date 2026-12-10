const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('src/app.js','utf8');
const goals = fs.readFileSync('src/training-goals.js','utf8');
const workout = fs.readFileSync('src/workout-domain.js','utf8');
const resumeSource = app.slice(app.indexOf('function workoutDraftStatus('),app.indexOf('\n}',app.indexOf('function resumeWorkoutFromHome('))+2);
const goalSource = goals.slice(goals.indexOf('function goalRange('));
const bench = ['Bench press',25,10,'8–12'];
const plank = ['Plank',0,30,'30–60 sec',1];
const set = (c=false,w=25,r=10) => ({w,r,c});
const context = (opts={}) => {
 const c = vm.createContext({
  routine:[{name:'Upper',ex:[bench]},{name:'Core',ex:[plank]}],
  data:{day:0,drafts:{},history:[]},
  current:()=>({activePlan:'p1',trainingGoal:'program'}),
  localDay: date => (date||new Date('2026-12-10T00:00:00Z')).toISOString().slice(0,10),
  validGoal:g=>g,validRIR:r=>Number.isInteger(r)&&r>=0&&r<=5,
  makeDraft:(last,done)=>c.buildWorkoutDraft(c.routine[c.data.day].ex,last,done),
  lastSession:()=>c.findLastWorkoutSession(c.data.history,c.routine[c.data.day],c.current().activePlan),
  completedToday:()=>null,
  trainingContext:()=>c.current().activePlan+'|'+c.data.day,
  selectToday:()=>{c.data.day=1;},
  save:()=>{}, render:()=>{},window:{scrollTo(){}}, ...opts
 });
 vm.runInContext(workout+'\n'+resumeSource+'\n'+goalSource,c);
 return c;
};
const serial = x=>JSON.parse(JSON.stringify(x));

test('only a meaningful active-plan draft can replace the fresh start route',()=>{
 const c=context();
 c.data.drafts={0:[[set(),set(),set()]]};
 assert.equal(c.workoutResume(),null);
 c.resumeWorkoutFromHome();
 assert.equal(c.data.day,1);
 assert.equal(c.exerciseFocus,null);
 c.data.drafts[0][0][0].w=27.5;
 assert.deepEqual(serial(c.workoutResume()),{day:0,exercise:0,set:0});
 c.resumeWorkoutFromHome();
 assert.equal(c.data.day,0);
 assert.equal(c.focusContext,'p1|0');
 assert.equal(c.exerciseFocus,0);
 assert.equal(c.focusResumeSet,0);
});
test('an existing draft jumps to the first unchecked row and a complete draft opens review',()=>{
 const c=context();
 c.data.drafts={0:[[set(true),set(false),set()]]};
 assert.deepEqual(serial(c.workoutResume()),{day:0,exercise:0,set:1});
 c.resumeWorkoutFromHome();
 assert.equal(c.focusResumeSet,1);
 assert.equal(c.tab,'Workout');
 c.data.drafts[0][0][1].c=c.data.drafts[0][0][2].c=true;
 c.resumeWorkoutFromHome();
 assert.equal(c.exerciseFocus,null);
 assert.equal(c.focusResumeSet,null);
});
test('reload restores the selected draft, including previous-date timed values, without reaching another plan’s finished session',()=>{
 const c=context();
 c.data.day=1;
 c.data.drafts={1:[[set(false,0,42)]],_dates:{1:'2026-12-09'}};
 c.data.history=[{planId:'p2',name:'Core',date:'2026-12-10T00:00:00Z',exercises:[{name:'Plank',sets:[set(true,0,32)]}]}];
 assert.deepEqual(serial(c.workoutResume()),{day:1,exercise:0,set:0});
 assert.equal(c.draft()[0][0].r,42);
 c.data.history[0].planId='p1';
 assert.equal(c.workoutResume(),null);
 c.data.drafts._new={1:c.data.history[0].date};
 assert.deepEqual(serial(c.workoutResume()),{day:1,exercise:0,set:0});
});
test('target and guidance share the progression decision without changing loads',()=>{
 const c=context();
 assert.equal(c.nextExerciseTarget(bench,false),'Start with your plan · 8–12 reps');
 assert.equal(c.nextExerciseTarget(plank,false),'30–60 sec');
 const prior=[{planId:'p1',exercises:[{name:bench[0],timed:false,sets:[0,2,2].map(rir=>({...set(true,25,12),rir}))}]}];
 c.data.history=prior;
 assert.equal(c.nextExerciseTarget(bench,false),'Repeat 25 lb');
 assert.match(c.exerciseTip(bench,[],false),/no reps in reserve/);
 prior[0].exercises[0].sets[0].rir=2;
 const before=JSON.stringify(prior);
 assert.equal(c.nextExerciseTarget(bench,false),'Try the smallest increase');
 assert.match(c.exerciseTip(bench,[],false),/smallest available increase/);
 assert.equal(JSON.stringify(prior),before);
 assert.equal(c.nextExerciseTarget(bench,true),'');
 prior[0].exercises[0].sets[0].rir=1;
 assert.match(c.nextExerciseTarget(bench,false),/Consider the smallest increase/);
});
