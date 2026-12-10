function timedExercise(e){return /sec|second|minute|\bmin\b/i.test(e[3])}
function bodyweightExercise(name){return /plank|push.?up|pull.?up|chin.?up|dead bug|bird dog|bodyweight|wall sit/i.test(name)}
function buildWorkoutDraft(exercises,h,completed=false,goal=null){return exercises.map(e=>{const prev=h?.exercises.find(x=>x.name===e[0]);return Array.from({length:completed&&prev?.sets.length?prev.sets.length:e[4]||3},(_,i)=>{const s=prev?.sets[i];return {w:s&&(completed||s.c)?s.w:e[1],r:s&&(completed||s.c)&&(completed||!goal||goal==='program'||timedExercise(e))?s.r:e[2],c:!!(completed&&s?.c),...(completed&&validRIR(s?.rir)?{rir:s.rir}:{})}})})}
function findLastWorkoutSession(history,r,pid){return history.slice().reverse().find(h=>h.name===r.name&&(h.planId===pid||!h.planId)&&h.exercises.some(e=>e.sets.some(s=>s.c)))}

const EQUIPMENT_OPTIONS=[['dumbbells','Dumbbells'],['bench','Workout bench'],['treadmill','Treadmill'],['bike','Stationary bike'],['barbell','Barbell'],['rack','Squat rack'],['bands','Resistance bands'],['pullup','Pull-up bar'],['cable','Cable machine'],['kettlebell','Kettlebells'],['mat','Exercise mat'],['ball','Exercise ball']];
function cleanEquipment(value){return Array.isArray(value)?EQUIPMENT_OPTIONS.map(x=>x[0]).filter(id=>value.includes(id)):null}
const SWAP_EXERCISES=[
 ['Bench press','chest',['dumbbells','bench'],10,0],['Dumbbell bench press','chest',['dumbbells','bench'],10,0],['Incline press','chest',['dumbbells','bench'],10,0],['Push-up','chest',[],10,0],['Dumbbell floor press','chest',['dumbbells'],10,0],
 ['Single-arm row','row',['dumbbells','bench'],10,0],['Bent-over row','row',['dumbbells'],10,0],['Resistance band row','row',['bands'],12,0],
 ['Shoulder press','shoulder',['dumbbells'],10,0],['Resistance band overhead press','shoulder',['bands'],12,0],
 ['Bicep curl','curl',['dumbbells'],12,0],['Hammer curl','curl',['dumbbells'],12,0],['Resistance band curl','curl',['bands'],12,0],
 ['Skull crusher','triceps',['dumbbells','bench'],12,0],['Tricep extension','triceps',['dumbbells'],12,0],
 ['Goblet squat','squat',['dumbbells'],12,0],['Sumo squat','squat',['dumbbells'],12,0],['Bodyweight squat','squat',[],12,0],['Split squat','lunge',['dumbbells'],10,0],['Reverse lunge','lunge',['dumbbells'],10,0],['Bodyweight reverse lunge','lunge',[],10,0],
 ['Romanian deadlift','hinge',['dumbbells'],12,0],['Kettlebell Romanian deadlift','hinge',['kettlebell'],12,0],
 ['Plank','core',[],30,1],['Dead bug','core',[],10,0],['Glute bridge','glutes',[],12,0],['Calf raise','calves',[],15,0],['Lateral raise','lateral',['dumbbells'],12,0],['Resistance band lateral raise','lateral',['bands'],12,0],['Chest fly','fly',['dumbbells','bench'],12,0],['Reverse fly','rear',['dumbbells'],12,0],["Farmer's carry",'carry',['dumbbells'],45,1],['Treadmill walk','cardio',['treadmill'],300,1],['Stationary bike','cardio',['bike'],300,1],['Walking','cardio',[],300,1]
];
function exerciseAlternatives(name,equipment){const key=String(name).trim().toLowerCase(),source=SWAP_EXERCISES.find(x=>x[0].toLowerCase()===key),available=cleanEquipment(equipment);return source?SWAP_EXERCISES.filter(x=>x[1]===source[1]&&x[0].toLowerCase()!==key&&!(source[0].toLowerCase().includes('bench press')&&x[0].toLowerCase().includes('bench press'))).sort((a,b)=>Number(available!==null&&!a[2].every(k=>available.includes(k)))-Number(available!==null&&!b[2].every(k=>available.includes(k)))):[]}
function weekSlots(routine){return ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>({day,indices:routine.map((r,i)=>String(r.day).trim().toLowerCase().slice(0,3)===day.toLowerCase()?i:-1).filter(i=>i>=0)}))}
function replacementTuple(item,sets=3){return [item[0],0,item[3],item[4]?'sec':'reps',sets]}
