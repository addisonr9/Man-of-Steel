const TRAINING_GOALS={program:['Program targets','Follow your saved program’s targets.'],strength:['Strength','Typically 4–6 reps on compound lifts; use controlled technique and longer rests.'],muscle:['Muscle growth','Typically 8–12 reps; higher ranges also work.'],endurance:['Muscular endurance','Typically 12–20 reps with manageable loads. Higher reps alone do not make you lean.']};
function validGoal(g){return Object.prototype.hasOwnProperty.call(TRAINING_GOALS,g)?g:'program'}

function newProfilePreferences(){const w=prompt('Optional: body weight in pounds (leave blank to skip)',''),h=prompt('Optional: height in total inches (leave blank to skip)','');return {trainingGoal:'program',measurements:cleanMeasurements({weightLb:Number(w),heightIn:Number(h)})}}
function goalOptions(g){return Object.entries(TRAINING_GOALS).map(([k,v])=>'<option value="'+k+'" '+(validGoal(g)===k?'selected':'')+'>'+v[0]+'</option>').join('')}
function goalWorkoutPanel(){const g=validGoal(current().trainingGoal);return '<section class="card goal-panel"><h3>Training goal</h3><label for="workoutGoal">What are you training for?</label><select id="workoutGoal">'+goalOptions(g)+'</select><p class="muted">'+TRAINING_GOALS[g][1]+'</p><small>Rep targets adapt for new sets and workouts. Your saved program and logged sets are unchanged. Fat loss depends on overall energy balance, not a special rep range.</small></section>'}
function goalProfilePanel(){const p=current(),m=cleanMeasurements(p.measurements);return '<h2>Training preferences</h2><section class="card goal-panel"><label for="trainingGoal">Training goal</label><select id="trainingGoal">'+goalOptions(p.trainingGoal)+'</select><label for="bodyWeight">Body weight (lb) · optional</label><input id="bodyWeight" type="number" inputmode="decimal" min="30" max="1000" step=".1" value="'+(m.weightLb??'')+'"><label for="bodyHeight">Height (total inches) · optional</label><input id="bodyHeight" type="number" inputmode="decimal" min="24" max="108" step=".1" value="'+(m.heightIn??'')+'"><p class="muted">Used for bodyweight exercise context, not to estimate the exact load on your muscles. Saved only on this device.</p></section>'}


function goalRange(e,goal=current().trainingGoal){const g=validGoal(goal),isolation=/raise|curl|fly|crusher|extension|calf/i.test(e[0]);if(g==='strength')return isolation?[8,12]:[4,6];if(g==='muscle')return [8,12];if(g==='endurance')return [12,20];const m=String(e[3]).match(/(\d+)\s*[–—-]\s*(\d+)/);return m?[+m[1],+m[2]]:[e[2],e[2]]}
function assessExerciseProgression(e,history,planId,range){
 const last=history.slice().reverse().filter(h=>h.planId===planId||(!h.planId&&planId==='initial')).map(h=>h.exercises.find(x=>x.name===e[0]&&(typeof x.timed!=='boolean'||x.timed===timedExercise(e)))).find(x=>x?.sets.some(s=>s.c));
 if(!last)return {action:'start'};
 const sets=last.sets.filter(s=>s.c),planned=e[4]||3,first=sets[0].w,
  weight=first>0&&sets.every(s=>s.w===first)?first:null;
 if(sets.length!==planned||weight===null||!sets.every(s=>s.r>=range[1]))return {action:'repeat',reason:'build',weight,sets};
 if(sets.some(s=>validRIR(s.rir)&&s.rir===0))return {action:'repeat',reason:'effort',weight,sets};
 return {action:'increase',confirmed:sets.every(s=>validRIR(s.rir)&&s.rir>=2),weight,sets};
}
function nextExerciseTarget(e,finished){
 if(finished)return '';
 if(timedExercise(e)||bodyweightExercise(e[0]))return e[3];
 const range=goalRange(e),decision=assessExerciseProgression(e,data.history,current().activePlan,range),reps=(range[0]===range[1]?range[0]:range.join('–'))+' reps';
 if(decision.action==='increase')return decision.confirmed?'Try the smallest increase':'Consider the smallest increase if form was solid';
 if(decision.action==='repeat')return decision.weight===null?'Match last session’s loads':'Repeat '+decision.weight+' lb';
 return 'Start with your plan · '+reps;
}
function exerciseTip(e,rows,finished){
 let out='';
 if(bodyweightExercise(e[0])){const w=cleanMeasurements(current().measurements).weightLb;out+='<p class="progression-tip">Bodyweight exercise'+(w?' · profile weight '+w+' lb':'')+'. Log only extra weight; enter 0 if unweighted. Body weight is not the actual resistance at every joint.</p>'}
 if(finished||timedExercise(e)||bodyweightExercise(e[0]))return out;
 const range=goalRange(e),g=validGoal(current().trainingGoal);
 if(g!=='program')out+='<p class="muted">Goal range: '+range.join('–')+' reps · adjust your planned sets if desired.</p>';
 const decision=assessExerciseProgression(e,data.history,current().activePlan,range);
 if(decision.action==='start')return out;
 const {sets,weight}=decision;
 if(decision.reason==='effort')return out+'<p class="progression-tip"><b>Repeat the current weight.</b> You reached the rep target, but at least one set had no reps in reserve. Aim for controlled reps with some reserve before increasing.</p>';
 if(decision.action==='increase'&&decision.confirmed)return out+'<p class="progression-tip"><b>Ready to consider more weight.</b> All '+sets.length+' sets met the rep target with at least 2 reps in reserve. Try the smallest available increase if form remains controlled.</p>';
 if(decision.action==='increase')return out+'<p class="progression-tip"><b>Next workout: consider more weight.</b> Last session: '+sets.length+' sets at '+weight+' lb reached '+range[1]+' reps or more. If technique was controlled and you had 1–2 reps left, try the smallest available increase; otherwise repeat.</p>';
 return out+'<p class="progression-tip">Last session: '+sets.map(x=>x.w+' lb × '+x.r).join(' · ')+'. Aim for consistent reps before increasing weight.</p>';
}
function goalRepTarget(e,goal){if(timedExercise(e)||validGoal(goal)==='program')return e[2];const range=goalRange(e,goal);return Math.round((range[0]+range[1])/2)}
function goalTargetLabel(e,goal){return timedExercise(e)||validGoal(goal)==='program'?e[3]:goalRange(e,goal).join('–')+' reps'}
function goalDraftExercises(exercises,goal){return exercises.map(e=>[e[0],e[1],goalRepTarget(e,goal),e[3],e[4]])}
