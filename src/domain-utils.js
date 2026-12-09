function newerVersion(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);if(!/^\d+\.\d+(?:\.\d+)?$/.test(a)||!/^\d+\.\d+(?:\.\d+)?$/.test(b))return false;for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}

function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}

function formatSetTime(sec){sec=Math.max(0,Math.floor(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}

function validRIR(n){return Number.isInteger(n)&&n>=0&&n<=5}

function cleanMeasurements(m){const o={};if(Number.isFinite(m?.weightLb)&&m.weightLb>=30&&m.weightLb<=1000)o.weightLb=m.weightLb;if(Number.isFinite(m?.heightIn)&&m.heightIn>=24&&m.heightIn<=108)o.heightIn=m.heightIn;return o}

// Onboarding display policy: an internal fallback routine is not an active program.
function hasActiveWorkoutProgram(p){return !!(p&&!p.needsPlan&&Array.isArray(p.plans)&&p.plans.some(a=>a.id===p.activePlan&&Array.isArray(a.routine)&&a.routine.length));}
function workoutPageStats(tab,hasProgram,historyCount){if(tab==='Workout'&&hasProgram)return 'weekly';if(historyCount>0&&tab==='History')return 'history';if(historyCount>0&&tab==='Progress')return hasProgram?'full':'history';return 'none';}

function forgePageTitle(tab){return ({Workout:'Workout',Library:'Library',History:'History',Progress:'Progress',Coach:'ForgeForm',Profile:'Profile',Plan:'Training plan'})[tab]||'The Forge';}
