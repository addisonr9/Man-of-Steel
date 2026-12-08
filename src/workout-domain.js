function timedExercise(e){return /sec|second|minute|\bmin\b/i.test(e[3])}
function bodyweightExercise(name){return /plank|push.?up|pull.?up|chin.?up|dead bug|bird dog|bodyweight|wall sit/i.test(name)}
function buildWorkoutDraft(exercises,h,completed=false){return exercises.map(e=>{const prev=h?.exercises.find(x=>x.name===e[0]);return Array.from({length:completed&&prev?.sets.length?prev.sets.length:e[4]||3},(_,i)=>{const s=prev?.sets[i];return {w:s&&(completed||s.c)?s.w:e[1],r:s&&(completed||s.c)?s.r:e[2],c:!!(completed&&s?.c),...(completed&&validRIR(s?.rir)?{rir:s.rir}:{})}})})}
function findLastWorkoutSession(history,r,pid){return history.slice().reverse().find(h=>h.name===r.name&&(h.planId===pid||!h.planId)&&h.exercises.some(e=>e.sets.some(s=>s.c)))}
